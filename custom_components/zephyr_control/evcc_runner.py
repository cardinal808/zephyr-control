"""EVCC plans and drives the charger; Control reads it and reports the plan to ZEPHYR (read only).

Every 30 s Control reads EVCC's ``/api/state`` for one loadpoint and turns it into fixed blocks for
ZEPHYR (``plan_flexible`` with ``fixed_blocks``, ``origin: evcc``), so ZEPHYR plans the batteries
around the car:

- **smart with a plan** (a goal time): EVCC's planned slots, at the loadpoint's maximum power;
- **now**: one block from now to the estimated end (remaining time, or kWh ÷ power), kept up to date;
- **smart without a plan** (also the old pv/minpv, also with a price limit): no blocks — EVCC follows
  the sun live and ZEPHYR sees the charging live;
- **off**, no car, goal reached, plan gone: the blocks are cleared.

A block EVCC does not charge in (stopped early, car full) is taken away, so the battery does not
keep room for it for hours. Nothing changed: nothing is reported again. Control never sends EVCC
anything (D6).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import (
    DOMAIN,
    EVCC_NO_CAR,
    EVCC_NOW,
    EVCC_OFF,
    EVCC_PLANNED,
    EVCC_SOLAR,
    EVCC_UNREACHABLE,
    EVENT_PLAN_FEEDBACK,
    LOGGER,
    SIGNAL_UPDATE,
)
from .consumers import check_consumer
from .counters import check_counter
from .evcc import EvccError, EvccSource, Loadpoint, async_read_state, read_loadpoint, site_battery_control
from .feedback import PlanFeedback
from .link import ZephyrLink
from .overview import Overview
from .registered import Registrations
from .zephyr_fields import async_clear_old_plan, block_battery, sets_breaker

ZEPHYR: Final = "zephyr"
LOOP: Final = timedelta(seconds=30)
STOPPED_AFTER: Final = timedelta(minutes=5)
"""Not charging this long inside a block (or in *now*): the block goes."""
GONE_AFTER: Final = timedelta(minutes=2)
"""EVCC not reachable this long: what was reported goes (a block that does not come must not stay)."""
REFRESH: Final = timedelta(minutes=15)
"""In *now*: the one block is reported again after a quarter of charging, or when its end moves this much."""
DEFAULT_NOW: Final = timedelta(hours=1)
"""In *now* without an estimate from EVCC: a rolling hour."""

NO_FIXED_BLOCKS: Final = "no_fixed_blocks"
LOADPOINT_NOT_FOUND: Final = "loadpoint_not_found"


@dataclass(frozen=True)
class Block:
    start: datetime
    end: datetime
    power_w: int

    def as_contract(self) -> dict[str, Any]:
        return {"start": self.start.isoformat(), "end": self.end.isoformat(), "power_w": self.power_w}

    def as_dict(self) -> dict[str, Any]:
        return {"start": dt_util.as_local(self.start).isoformat(), "end": dt_util.as_local(self.end).isoformat(), "power_w": self.power_w}


def _merge(blocks: list[Block]) -> list[Block]:
    merged: list[Block] = []
    for block in sorted(blocks, key=lambda b: b.start):
        if merged and block.start <= merged[-1].end and block.power_w == merged[-1].power_w:
            merged[-1] = Block(merged[-1].start, max(merged[-1].end, block.end), block.power_w)
        else:
            merged.append(block)
    return merged


class EvccRunner:
    """One EVCC loadpoint, read every 30 s and reported to ZEPHYR."""

    def __init__(self, hass: HomeAssistant, link: ZephyrLink, source: EvccSource) -> None:
        self.hass = hass
        self.link = link
        self.source = source
        self.load = f"control_evcc_{source.loadpoint}"
        """The id in ZEPHYR: ours, or the user's own consumer with the same counter (register_load)."""
        self.known = False
        """The charger already was the user's consumer in ZEPHYR: Control cannot check its settings."""
        self.registered = False
        self.registrations: Registrations | None = None
        """The loads Control made in ZEPHYR (registered.py)."""
        self.state = EVCC_UNREACHABLE
        self.reason: str | None = None
        self.loadpoint: Loadpoint | None = None
        self.battery_control = False
        self.reported: list[Block] = []
        self.plan_feedback = PlanFeedback()
        self._reported_at: datetime | None = None
        self._unreachable_since: datetime | None = None
        self._logged_unreachable = False
        self._logged_error = False
        self._idle_since: datetime | None = None
        self._now_start: datetime | None = None
        self._first = True
        self._busy = False
        self._listeners: list[Callable[[], None]] = []
        self._shown: dict[str, Any] | None = None
        self.overview: Overview | None = None

    # --- lifecycle -------------------------------------------------------------------------

    @callback
    def async_start(self) -> Callable[[], None]:
        unsubs: list[CALLBACK_TYPE] = [
            async_track_time_interval(self.hass, self._tick, LOOP),
            self.hass.bus.async_listen(EVENT_PLAN_FEEDBACK, self._on_feedback),
            self.link.async_add_listener(self._on_link),
        ]
        self._check_power_meter()
        self._on_link()
        self.hass.async_create_task(self._loop(), f"{DOMAIN}: evcc")

        def stop() -> None:
            for unsub in unsubs:
                unsub()

        return stop

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @callback
    def _on_link(self) -> None:
        if not self.registered and self.source.energy_entity and self.link.has("register_load"):
            self.registered = True
            if check_counter(self.hass, self.source.id, self.source.name, self.source.energy_entity):
                self.hass.async_create_task(self._register(), f"{DOMAIN}: register the EVCC charger")
        self._update()

    async def _register(self) -> None:
        """The charger as a large consumer of ZEPHYR, *not from the battery*, with its meters."""
        data: dict[str, Any] = {
            "load": self.load,
            "kind": "ev",
            "energy_entity": self.source.energy_entity,
            "not_from_battery": True,
            "name": self.source.name,
        }
        if self.source.power_entity:
            data["power_entity"] = self.source.power_entity
        data.update(sets_breaker(self.source.sets_breaker, bool(self.source.power_entity), self.link))
        try:
            response = await self.hass.services.async_call(ZEPHYR, "register_load", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Registering the EVCC charger in ZEPHYR failed: %s", err)
            return
        if self.registrations is not None:
            await self.registrations.async_registered(self.source.id, data["load"], response)
        if isinstance(response, dict):
            load = response.get("load")
            if isinstance(load, str) and load and load != self.load:
                old, self.load = self.load, load
                await async_clear_old_plan(self.hass, self.link, old)  # no double plan under Control's own id
            self.known = bool(response.get("known"))
        check_consumer(self.hass, self.source.id, self.source.name, response)
        self._update()

    @callback
    def _on_feedback(self, event: Event[Any]) -> None:
        """Z9: what ZEPHYR finds in the reported plan (first only conflicts with the grid limit)."""
        if event.data.get("load") != self.load:
            return
        self.plan_feedback.update(dict(event.data))
        self._update()

    # --- the loop --------------------------------------------------------------------------

    async def _tick(self, _now: Any = None) -> None:
        await self._loop()

    async def _loop(self) -> None:
        if self._busy:
            return
        self._busy = True
        try:
            await self._step()
        except Exception:  # never stop Home Assistant for EVCC
            if not self._logged_error:
                LOGGER.exception("Reading EVCC failed")  # once; the next ones in the debug log
                self._logged_error = True
            else:
                LOGGER.debug("Reading EVCC failed again", exc_info=True)
        else:
            self._logged_error = False
        finally:
            self._busy = False

    async def _step(self) -> None:
        now = dt_util.utcnow()
        self.reason = None
        try:
            state = await async_read_state(self.hass, self.source.url)
        except EvccError as err:
            if not self._logged_unreachable:
                LOGGER.warning("EVCC is not reachable: %s", err)  # once; and once when it is back
                self._logged_unreachable = True
            else:
                LOGGER.debug("EVCC not reachable: %s", err)
            state = None
        else:
            if self._logged_unreachable:
                LOGGER.info("EVCC is reachable again")
                self._logged_unreachable = False
        loadpoint = read_loadpoint(state, self.source.loadpoint) if state is not None else None
        if loadpoint is None:
            self._unreachable_since = self._unreachable_since or now
            self.reason = LOADPOINT_NOT_FOUND if state is not None else None
            self.state = EVCC_UNREACHABLE
            if now - self._unreachable_since >= GONE_AFTER:
                await self._report([], now)
            self._show()
            return
        self._unreachable_since = None
        self.loadpoint = loadpoint
        self._check_battery_control(state or {})
        wanted = self._wanted(loadpoint, now)
        await self._report(wanted, now)
        self._show()

    def _wanted(self, lp: Loadpoint, now: datetime) -> list[Block]:
        """What EVCC will charge, as blocks; sets the state."""
        if lp.charging:
            self._idle_since = None
        else:
            self._idle_since = self._idle_since or now
        stopped = self._idle_since is not None and now - self._idle_since >= STOPPED_AFTER
        if lp.mode != "now":
            self._now_start = None
        if not lp.connected:
            self.state = EVCC_NO_CAR
            return []
        if lp.mode == "off":
            self.state = EVCC_OFF
            return []
        if lp.mode == "now":
            self.state = EVCC_NOW
            if stopped:
                return []  # car full or paused: no block
            power = round(lp.charge_power_w) if lp.charging and lp.charge_power_w > 0 else lp.max_w
            if lp.remaining_s and lp.remaining_s > 0:
                left = timedelta(seconds=lp.remaining_s)
            elif lp.remaining_wh and lp.remaining_wh > 0 and power > 0:
                left = timedelta(hours=lp.remaining_wh / power)
            else:
                left = DEFAULT_NOW
            self._now_start = self._now_start or now
            return [Block(self._now_start, now + left, power)]
        # smart (and the old pv, minpv)
        future = [s for s in lp.plan if s.end > now]
        if lp.plan_time is None or lp.plan_time <= now or not future:
            self.state = EVCC_SOLAR
            return []
        self.state = EVCC_PLANNED
        blocks = _merge([Block(s.start, s.end, lp.max_w) for s in future])
        idle = self._idle_since
        if blocks and blocks[0].start <= now and idle is not None and now - max(idle, blocks[0].start) >= STOPPED_AFTER:
            blocks = blocks[1:]  # EVCC does not charge in the block it is in: it goes
        return blocks

    # --- ZEPHYR ----------------------------------------------------------------------------

    def _same(self, wanted: list[Block], now: datetime) -> bool:
        if wanted == self.reported:
            return True
        if self.state != EVCC_NOW or len(wanted) != 1 or len(self.reported) != 1 or self._reported_at is None:
            return False
        new, old = wanted[0], self.reported[0]
        return (
            new.start == old.start
            and abs(new.end - old.end) < REFRESH
            and abs(new.power_w - old.power_w) < 0.2 * max(old.power_w, 1)
            and now - self._reported_at < REFRESH
        )

    async def _report(self, wanted: list[Block], now: datetime) -> None:
        first, self._first = self._first, False
        if not self.link.has("plan_flexible") or not self.link.has("fixed_blocks"):
            self.reason = self.reason or NO_FIXED_BLOCKS
            self.reported = []
            return
        if not wanted:
            if self.reported or first:  # also once after a start: what an earlier run reported
                await self._call("clear_flexible", {"load": self.load})
            self.reported, self._reported_at = [], None
            return
        if self._same(wanted, now):
            return
        data: dict[str, Any] = {
            "load": self.load,
            "fixed_blocks": [b.as_contract() for b in wanted],
            "origin": "evcc",
            "consumer": self.load,
            **block_battery(self.source.block_battery, self.source.block_battery_w, self.link),
        }
        if await self._call("plan_flexible", data, response=True):
            self.reported, self._reported_at = wanted, now

    async def _call(self, service: str, data: dict[str, Any], response: bool = False) -> bool:
        try:
            await self.hass.services.async_call(ZEPHYR, service, data, blocking=True, return_response=response)
        except HomeAssistantError as err:
            LOGGER.warning("Reporting EVCC's plan to ZEPHYR failed (%s): %s", service, err)
            return False
        return True

    # --- checks (a notice in Repairs, nothing blocked) -------------------------------------

    def _issue(self, key: str, on: bool) -> None:
        issue_id = f"{key}_{self.source.id}"
        if on:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                is_persistent=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=key,
                translation_placeholders={"name": self.source.name},
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)

    def _check_power_meter(self) -> None:
        self._issue("evcc_no_power_meter", self.source.power_entity is None)

    def _check_battery_control(self, state: dict[str, Any]) -> None:
        on = site_battery_control(state)
        if on != self.battery_control:
            self.battery_control = on
            self._issue("evcc_battery_control", on)

    # --- output ----------------------------------------------------------------------------

    @callback
    def _show(self) -> None:
        shown = self.as_dict()
        if shown != self._shown:
            self._shown = shown
            self._update()

    @callback
    def _update(self) -> None:
        for listener in list(self._listeners):
            listener()
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    def _feedback(self) -> PlanFeedback | None:
        """Z9: the last event, else what get_plan had (after a restart); None without feature plan_feedback."""
        if not self.link.has("plan_feedback"):
            return None
        if self.plan_feedback.data is None and self.overview is not None and self.load in self.overview.feedback:
            self.plan_feedback.update(self.overview.feedback[self.load])
        return self.plan_feedback

    def conflicts(self) -> list[dict[str, Any]] | None:
        feedback = self._feedback()
        return feedback.conflicts() if feedback is not None else None

    def as_dict(self) -> dict[str, Any]:
        lp = self.loadpoint
        kwh = sum(
            (b.end - max(b.start, dt_util.utcnow())).total_seconds() / 3600 * b.power_w / 1000
            for b in self.reported
            if b.end > dt_util.utcnow()
        )
        return {
            "state": self.state,
            "reason": self.reason,
            "evcc_mode": lp.mode if lp else None,
            "connected": lp.connected if lp else None,
            "charging": lp.charging if lp else None,
            "power_w": round(lp.charge_power_w) if lp else None,
            "plan_time": dt_util.as_local(lp.plan_time).isoformat() if lp and lp.plan_time else None,
            "blocks": [b.as_dict() for b in self.reported],
            "planned_kwh": round(kwh, 1) if self.reported else None,
            "reported": bool(self.reported),
            "battery_control": self.battery_control,
            "known_consumer": self.known,
            "conflicts": self.conflicts(),
            "feedback": feedback.as_dict() if (feedback := self._feedback()) is not None else None,
        }

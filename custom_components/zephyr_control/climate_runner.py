"""Boosting an airco, heat pump or hot water in ZEPHYR's blocks (C6a–C6c, ONTWERP-C6-warmtepomp-airco).

Each day Control asks ZEPHYR (``plan_flexible``) to place the *boost energy* of the device before
*ready by*; ZEPHYR picks the cheapest or sunniest quarters together with the batteries (E2: Control
picks no quarters itself). In those blocks Control raises the heating setpoint (or lowers the
cooling setpoint) by the offset, within the hard limit, and afterwards puts back the setpoint it
found. Every 30 s, and at once when the grid room drops below zero. How a device is read and
written (a setpoint, a water temperature, SG-ready relays, a switch) is in boosters.py.

Comfort and one captain (H1–H4):
- only a boost (never less heating), only while the device is already on in ``heat`` or ``cool``;
  Control never switches it on or off and never changes its mode;
- it puts back only what it changed; what it found before the boost is saved before the boost is
  written, kept over a restart, and forgotten only once the device shows it again (a device that is
  away or a write that fails: tried again later);
- after a restart nothing is decided on a device or ZEPHYR that is still starting (``SETTLE``);
- someone else changes the setpoint, the offset or the mode during a boost → no boosting until
  tomorrow; what they changed stays, only what they left alone (the offset when they changed the
  setpoint, or the other way round) is put back;
- with *boost after a change* on, Control boosts on from their value instead, and what they left
  alone keeps its boost (never boosted twice). A value they set back to the one from before the
  boost is not boosted again until tomorrow. It still lets go when they set back all of them, or
  change it more than ``AGAIN`` times in a block (without a daily maximum);
- the grid comes first: the boost stops when ``grid_headroom`` drops below zero;
- no ZEPHYR, or *off*: no boost. *Shadow* shows what it would do and writes nothing.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import datetime, time, timedelta
from typing import Any, Final

from homeassistant.components import persistent_notification
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .activity_log import ActivityLog
from .assumed import ASSUMED_STATE, is_assumed
from .avoid import Avoider, parse_off_at
from .boosters import (
    BACK,
    DEVICE_OFF,
    THEIRS,
    UNKNOWN,
    WAITING_DEVICE,
    WRITTEN,
    CurveBooster,
    Reading,
    Value,
    booster_for,
    sg_state,
)
from .climates import Climate
from .const import (
    BOOST_MODES,
    BOOST_OFF,
    BOOST_PLAN,
    BOOST_SHADOW,
    BOOST_SOLAR,
    CL_BLOCKED,
    CL_BOOSTING,
    CL_IDLE,
    CL_OFF,
    CL_PLANNED,
    CL_SHADOW,
    COMFORT_MARGIN,
    DOMAIN,
    EVENT_CONTROL_STATE,
    LOGGER,
    QUOTA_PLATFORMS,
    SIGNAL_UPDATE,
    ZEPHYR,
)
from .counters import check_counter
from .link import ZephyrLink
from .overview import Overview
from .registered import Registrations
from .shadow import Shadow
from .zephyr_fields import sets_breaker

LOOP: Final = timedelta(seconds=30)
FOREIGN_AFTER: Final = timedelta(minutes=2)
"""Cloud devices (an airco via its vendor cloud) can take a while to show what Control wrote."""
SETTLE: Final = timedelta(minutes=5)
"""After a restart: how long a kept boost waits for ZEPHYR and for the device to show it again."""
RETRY: Final = tuple(timedelta(minutes=m) for m in (2, 5, 15, 30, 60))
"""Putting back did not work (yet): wait this long before the next try (a cloud may count every call)."""
AGAIN: Final = 3
"""Without a daily maximum: boost again after someone else's change at most this many times in one block."""
HEADROOM: Final = "sensor.zephyr_grid_headroom"
PLAN_CHANGED: Final = "zephyr_plan_changed"
AVOID_CHANGED: Final = "zephyr_avoid_changed"
KINDS_IN_ZEPHYR: Final = {"airco": "airco", "heat_pump": "heat_pump"}
"""register_load kind per kind; others are ``other``."""

OTHER_CAPTAIN: Final = "other_captain"
KEPT_CHANGING: Final = "kept_changing"
"""*Boost after a change*: changed more than ``AGAIN`` times in a block (a schedule or automation): hands off."""
SET_BACK: Final = "set_back"
"""*Boost after a change*: set back to the values from before the boost: no boost again today."""
GRID_LIMIT: Final = "grid_limit"
NO_ZEPHYR: Final = "no_zephyr"
AT_LIMIT: Final = "at_limit"
BOOST_LIMIT: Final = "boost_limit"
WATER_COLD: Final = "water_cold"
"""The water is below its minimum: heating now, also outside a block (comfort)."""
"""Already the most boosts for today (a cloud with a daily quota, W2)."""


def _parse(value: Any) -> datetime | None:
    parsed = dt_util.parse_datetime(str(value)) if value else None
    return dt_util.as_utc(parsed) if parsed is not None else None


def _next(at: time, after: datetime | None = None) -> datetime:
    base = dt_util.as_local(after) if after is not None else dt_util.now()
    target = base.replace(hour=at.hour, minute=at.minute, second=0, microsecond=0)
    if target <= base:
        target += timedelta(days=1)
    return dt_util.as_utc(target)


class ClimateRunner:
    def __init__(
        self,
        hass: HomeAssistant,
        link: ZephyrLink,
        climate: Climate,
        stored: dict[str, Any] | None = None,
        save: Callable[[dict[str, Any]], None] | None = None,
        flush: Callable[[], Awaitable[None]] | None = None,
    ) -> None:
        self.hass = hass
        self.link = link
        self.climate = climate
        stored = stored or {}
        mode = stored.get("mode")
        default = BOOST_SHADOW if climate.zephyr_consumer else BOOST_PLAN  # taken over: first only show
        self.mode: str = mode if isinstance(mode, str) and mode in BOOST_MODES else default
        self.load = f"control_climate_{climate.id[-6:].lower()}"
        self.state = CL_IDLE
        self.reason: str | None = None
        self.blocks: list[dict[str, Any]] = []
        self.deadline: datetime | None = None
        self.planned_kwh: float | None = None
        self.cost: float | None = None
        self.booster = booster_for(hass, climate)
        self.shadow: Shadow | None = None
        self.registrations: Registrations | None = None
        """The loads Control made in ZEPHYR (registered.py)."""
        """Shadow mode for all devices (shadow.py): plan, but write nothing."""
        self.avoider = Avoider(self, stored)
        self.log: ActivityLog | None = None
        self.overview: Overview | None = None
        """ZEPHYR's timeline (prices), when its view *Prices and plan* is not there."""
        self.boosting: bool = bool(stored.get("boosting"))
        self._base: Value | None = _value(stored.get("base"), stored.get("hvac"))
        """What Control found before the boost (put back afterwards)."""
        self._written: Value | None = _value(stored.get("written"), stored.get("hvac"))
        entities = stored.get("entities")
        if isinstance(entities, list):  # another entity chosen during a boost: never put these values on that one
            self._base = self.booster.only_same(self._base, entities)
            self._written = self.booster.only_same(self._written, entities)
        self.registered = False
        self.blocked_until: datetime | None = _parse(stored.get("blocked_until"))
        self._blocked_reason: str | None = stored.get("blocked_reason") if self.blocked_until else None
        """Why Control waits until ``blocked_until`` (someone else, set back, kept changing)."""
        self._assumed_issue = False
        boosts = stored.get("boosts")
        self._boosts: tuple[str, int] = (str(boosts[0]), int(boosts[1])) if isinstance(boosts, list) and len(boosts) == 2 else ("", 0)
        """(local day, boosts started that day), for a cloud with a daily quota (W2)."""
        self._written_at: datetime | None = dt_util.utcnow() if self.boosting else None
        self.restoring: bool = self.boosting and bool(stored.get("restoring"))
        """The boost is over, but the device does not show the values from before yet."""
        self._restoring_since: datetime | None = dt_util.utcnow() if self.restoring else None
        self._tries = 0
        self._next_try: datetime | None = None
        self._again = int(stored.get("again") or 0)
        """Boosts after someone else's change in this block (``AGAIN``); kept over a restart."""
        self._warned_day = ""
        """The local day Control last notified that it kept being changed (once a day)."""
        left = stored.get("left")
        self._left: tuple[str, str, set[int]] = (
            (str(left[0]), str(left[1]), {int(i) for i in left[2]}) if isinstance(left, list) and len(left) == 3 else ("", "", set())
        )
        """(local day, mode, parts) someone set back to the value from before a boost: not boosted again that day."""
        self._reboost = False
        """Someone else changed a part during the boost: boost that part again, from their value."""
        self._seen = not self.boosting
        """The device showed the boost since the start (a kept boost: not yet)."""
        kept = self.boosting or self.avoider.lowered is not None
        self._settle_until: datetime = dt_util.utcnow() + (SETTLE if kept else timedelta(0))
        self._save = save
        self._flush = flush
        self._listeners: list[Callable[[], None]] = []
        self._busy = False
        self._shown: dict[str, Any] | None = None
        self._reported: str | None = None
        self._comforting = False

    # --- lifecycle ---------------------------------------------------------------------------

    @callback
    def async_start(self) -> Callable[[], None]:
        unsubs: list[CALLBACK_TYPE] = [
            async_track_time_interval(self.hass, self._tick, LOOP),
            async_track_state_change_event(self.hass, [HEADROOM], self._on_headroom),
            self.hass.bus.async_listen(PLAN_CHANGED, self._on_plan_changed),
            self.hass.bus.async_listen(AVOID_CHANGED, self._on_avoid_changed),
            self.link.async_add_listener(self._on_link),
        ]
        self._on_link()
        self.hass.async_create_task(self._loop(), f"{DOMAIN}: climate")

        def stop() -> None:
            for unsub in unsubs:
                unsub()

        return stop

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @property
    def base(self) -> float | None:
        """The setpoint from before the boost (devices with a setpoint)."""
        return self.booster.setpoint(self._base)

    @property
    def written(self) -> float | None:
        """The setpoint Control wrote for the boost (devices with a setpoint)."""
        return self.booster.setpoint(self._written)

    @callback
    def _on_link(self) -> None:
        if not self.registered and self.climate.energy_entity and self.link.has("register_load"):
            self.registered = True
            if check_counter(self.hass, self.climate.id, self.climate.name, self.climate.energy_entity):
                self.hass.async_create_task(self._register(), f"{DOMAIN}: register a heating device")

    async def _register(self) -> None:
        """The device as a large consumer of ZEPHYR (its house profile counts it; airco not from the battery)."""
        c = self.climate
        data: dict[str, Any] = {
            "load": self.load,
            "kind": KINDS_IN_ZEPHYR.get(c.kind, "other"),
            "energy_entity": c.energy_entity,
            "name": c.name,
        }
        if c.power_entity:
            data["power_entity"] = c.power_entity
        data.update(sets_breaker(c.sets_breaker, bool(c.power_entity), self.link))
        try:
            response = await self.hass.services.async_call(ZEPHYR, "register_load", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Registering a heating device in ZEPHYR failed: %s", err)
            return
        if self.registrations is not None:
            await self.registrations.async_registered(c.id, data["load"], response)
        load = response.get("load") if isinstance(response, dict) else None
        if isinstance(load, str) and load and load != self.load:
            await self._clear_plan()
            self.load = load  # the user already had it as a consumer: use that id
            self._update()

    async def async_set_rules(self, off_at: Any = ..., avoid: bool | None = None, solar: bool | None = None) -> None:
        """The airco's rules (panel *Rules*): off at a set time, off while expensive, only on solar."""
        if off_at is not ...:
            parsed = parse_off_at(off_at) if off_at is not None else None
            if off_at is not None and parsed is None:
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="invalid_time")
            self.avoider.set_off_at(parsed)
        if avoid is not None:
            await self.avoider.async_set(avoid)
        if solar is True and self.mode != BOOST_SOLAR:
            self.avoider.solar_before = self.mode
            await self.async_set_mode(BOOST_SOLAR)
        elif solar is False and self.mode == BOOST_SOLAR:
            back = self.avoider.solar_before if self.avoider.solar_before in BOOST_MODES else BOOST_OFF
            self.avoider.solar_before = None
            await self.async_set_mode(back or BOOST_OFF)
        self._persist()
        await self._loop()

    async def async_set_mode(self, mode: str) -> None:
        if mode not in BOOST_MODES:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="unknown_mode")
        self.mode = mode
        self.blocked_until = None  # a choice of the user takes the helm back
        self._left = ("", "", set())
        self.deadline = None  # ask again (another source)
        if mode == BOOST_OFF:
            await self._clear_plan()
        self._persist()
        await self._loop()

    # --- the loop ----------------------------------------------------------------------------

    async def _tick(self, _now: Any = None) -> None:
        await self._loop()

    @callback
    def _on_headroom(self, event: Event[EventStateChangedData]) -> None:
        new = event.data["new_state"]
        try:
            room = float(new.state) if new is not None else None
        except ValueError:
            room = None
        if room is not None and room < 0 and self.boosting:
            self.hass.async_create_task(self._loop(), f"{DOMAIN}: climate grid room")

    @callback
    def _on_plan_changed(self, event: Event[Any]) -> None:
        if event.data.get("load") == self.load:
            self._read_plan(event.data)
            self.avoider.read_plan(dict(event.data))
            self._update()

    @callback
    def _on_avoid_changed(self, event: Event[Any]) -> None:
        """ZEPHYR moved the expensive moments (``zephyr_avoid_changed``, the answer of ``plan_avoid``)."""
        if event.data.get("load") == self.load:
            self.avoider.read_answer(dict(event.data))
            self._persist()
            self.hass.async_create_task(self._loop(), f"{DOMAIN}: climate")

    async def _loop(self) -> None:
        if self._busy:
            return
        self._busy = True
        try:
            await self._step()
        except Exception:  # never stop Home Assistant for a climate device
            LOGGER.exception("Boosting a heating/cooling device failed")
        finally:
            self._busy = False

    async def _step(self) -> None:
        now = dt_util.utcnow()
        self.reason = None
        if is_assumed(self.hass, self.climate.climate_entity):
            # Infrared: Home Assistant only assumes its state. Refused for now (A1): nothing written.
            if not self._assumed_issue:
                self._assumed_issue = True
                ir.async_create_issue(
                    self.hass,
                    DOMAIN,
                    f"assumed_state_{self.climate.id}",
                    is_fixable=False,
                    is_persistent=False,
                    severity=ir.IssueSeverity.WARNING,
                    translation_key=ASSUMED_STATE,
                    translation_placeholders={"name": self.climate.name},
                )
            self.reason = ASSUMED_STATE
            self._set(CL_IDLE)
            return
        reading = self.booster.read()

        if self.mode == BOOST_OFF:
            # No boosting, but the rules (off at a set time, off while expensive) still apply.
            if await self.avoider.async_step(now, reading):
                return
            await self._end(reading)
            self._set(CL_OFF)
            return
        if self.blocked_until is not None:
            if now < self.blocked_until:
                await self._end(reading)  # what the other left alone and is not back yet
                self.reason = self.reason or self._blocked_reason  # why it waits, for as long as it waits
                self._set(CL_BLOCKED)
                return
            self.blocked_until = None
            self._persist()
        if await self.avoider.async_step(now, reading):
            return  # off at an expensive moment (C6d): the boost waits
        reading = self.booster.read()  # the avoider may have put its own setpoint back
        if not self._seen and not self._see(reading, now):
            self.reason = WAITING_DEVICE
            self._set(CL_IDLE if self.restoring else CL_BOOSTING)
            return
        if self.boosting and not self.restoring and self._foreign(reading):
            if not self.follows:
                await self._hands_off(reading, now)
                return
            if self._set_back(reading):
                await self._hands_off(reading, now, SET_BACK)
                return
            if reading.value is not None and self._written is not None and self.booster.mode_changed(reading.value, self._written):
                # Off or another mode: first the values from before (once it is on again), then a new boost from those.
                self._again += 1
                await self._end(reading)
                self._set(CL_IDLE)
                return
            self._follow(reading)
        if reading.value is None:
            return
        if not reading.ready and not self.boosting:
            self.reason = reading.reason or DEVICE_OFF
            self._set(CL_IDLE)
            return
        comfort = self._comfort()
        if not self.link.has("plan_flexible"):
            if comfort:
                await self._comfort_boost(reading, now)
                return
            self.reason = NO_ZEPHYR
            if self.boosting and not self.restoring and self.settling(now):
                self._set(CL_BOOSTING)  # just started: ZEPHYR may come in a moment, not down and up again
                return
            await self._end(reading)
            self._set(CL_IDLE)
            return

        deadline = _next(self.climate.ready_by)
        if self.deadline != deadline:
            await self._plan(deadline)

        if not self._in_block(now) and self._again:
            self._again = 0
            self._persist()
        planned = self._in_block(now) and not (self.avoider.on and self.avoider.current(now))
        wanted = planned or comfort
        if comfort and not planned:
            self.reason = WATER_COLD
        room = self._headroom()
        if wanted and room is not None and room < 0:
            wanted, self.reason = False, GRID_LIMIT
        if wanted and self.in_shadow:
            await self._end(reading)
            self._set(CL_SHADOW)
            return
        if wanted:
            await self._boost(reading, now)
        else:
            await self._end(reading)
            self._set(CL_PLANNED if self._block_ahead(now) else CL_IDLE)

    # --- comfort (a boiler with a water temperature) -------------------------------------------

    def _comfort(self) -> bool:
        """Below the minimum: heat until it is the margin above it. Unknown: no comfort boost."""
        c = self.climate
        if c.water_temp_entity is None or c.water_min is None:
            return False
        state = self.hass.states.get(c.water_temp_entity)
        try:
            temp = float(state.state) if state is not None else None
        except ValueError:
            temp = None
        if temp is None:
            self._comforting = False
        elif temp < c.water_min:
            self._comforting = True
        elif temp >= c.water_min + COMFORT_MARGIN:
            self._comforting = False
        return self._comforting

    async def _comfort_boost(self, reading: Reading, now: datetime) -> None:
        """Without ZEPHYR's plan: only the comfort boost, still within the grid (H2)."""
        room = self._headroom()
        if room is not None and room < 0:
            self.reason = GRID_LIMIT
            await self._end(reading)
            self._set(CL_IDLE)
            return
        if self.in_shadow:
            await self._end(reading)
            self._set(CL_SHADOW)
            return
        self.reason = WATER_COLD
        await self._boost(reading, now)

    # --- boost --------------------------------------------------------------------------------

    @property
    def max_boosts(self) -> int:
        """At most this many boosts a day; 0: no limit. Default from the integration's cloud quota (W2)."""
        if self.climate.max_boosts is not None:
            return self.climate.max_boosts
        entry = er.async_get(self.hass).async_get(self.climate.climate_entity)
        return QUOTA_PLATFORMS.get(entry.platform, 0) if entry is not None else 0

    def _boosts_today(self) -> int:
        today = dt_util.now().date().isoformat()
        return self._boosts[1] if self._boosts[0] == today else 0

    async def _boost(self, reading: Reading, now: datetime) -> None:
        if self.restoring:
            await self._end(reading)  # first the values from before; a new boost starts from those
            self._set(CL_IDLE)
            return
        if self.boosting and self._reboost and not await self._boost_again(reading, now):
            return
        if not self.boosting and self.follows and not self.max_boosts and self._again > AGAIN:
            await self._hands_off(reading, now, KEPT_CHANGING)  # the mode keeps changing
            return
        if not self.boosting and self.max_boosts and self._boosts_today() >= self.max_boosts:
            self.reason = BOOST_LIMIT  # the integration's cloud counts every call: no more boosts today
            self._set(CL_IDLE)
            return
        if not self.boosting and reading.value is not None:
            target = self._target(reading.value)
            if target is None:
                self.reason = AT_LIMIT  # already at or past the limit: nothing to gain
                self._set(CL_IDLE)
                return
            # Saved before it is written: a crash or restart right after must not lose what to put back.
            self._base = reading.value
            self.boosting, self._written, self._written_at = True, target, now
            await self.async_save_now()
            try:
                await self.booster.write(target)
            except Exception as err:  # any integration: a part may have arrived, so put back what did
                LOGGER.warning("Boosting %s failed: %s", self.climate.name, err)
                shown = self.booster.read().value
                if isinstance(err, ServiceValidationError) and shown is not None and not self.booster.differs(shown, reading.value):
                    self._let_go()  # refused before it reached the device (its action is not there yet): nothing to put back
                else:
                    self._start_restoring(now)
                self.reason = WAITING_DEVICE
                self._set(CL_IDLE)
                return
            self._boosts = (dt_util.now().date().isoformat(), self._boosts_today() + 1)  # only a boost that was written
            self._persist()
        self._set(CL_BOOSTING)

    async def _hands_off(self, reading: Reading, now: datetime, reason: str = OTHER_CAPTAIN) -> None:
        """Someone else steers: no boosting until tomorrow, theirs is not put back (H4)."""
        self.blocked_until = dt_util.as_utc(dt_util.start_of_local_day() + timedelta(days=1))
        self._hand_over(reading, now)
        await self._end(reading)
        self.reason = self._blocked_reason = reason
        self._persist()
        self._set(CL_BLOCKED)
        if reason == KEPT_CHANGING:
            await self._notify_kept_changing()

    async def _notify_kept_changing(self) -> None:
        """Once a day per device: something keeps changing it, so Control let go (a tug of war is worth knowing)."""
        day = dt_util.now().date().isoformat()
        if self._warned_day == day:
            return
        self._warned_day = day
        LOGGER.warning("%s kept being changed during a boost; Control lets go until tomorrow", self.climate.name)
        texts = await async_get_translations(self.hass, self.hass.config.language, "exceptions", [DOMAIN])
        template = texts.get(f"component.{DOMAIN}.exceptions.climate_kept_changing.message", "{name}")
        title = texts.get(f"component.{DOMAIN}.exceptions.notification_title.message", "ZEPHYR Control")
        persistent_notification.async_create(
            self.hass,
            template.format(name=self.climate.name, times=AGAIN),
            title=title,
            notification_id=f"{DOMAIN}_{self.climate.id}_kept_changing",
        )

    @property
    def follows(self) -> bool:
        """After someone else's change Control boosts on from their value (a setpoint device, when the user chose so)."""
        return self.climate.boost_after_change and self.booster.has_setpoint

    def _set_back(self, reading: Reading) -> bool:
        """They set back everything that was boosted (setpoint and offset) to the value from before: they want no boost."""
        value, base, written = reading.value, self._base, self._written
        if value is None or base is None or written is None or self.booster.mode_changed(value, written):
            return False
        return set(self.booster.parts(value, base, written).values()) == {BACK}

    def _left_alone(self, mode: Any) -> set[int]:
        """The parts someone set back today: not boosted again until tomorrow."""
        day, of_mode, parts = self._left
        return parts if self.follows and day == dt_util.now().date().isoformat() and of_mode == mode else set()

    def _target(self, base: Value) -> Value | None:
        """The value of a boost from ``base``, without the parts someone set back today."""
        target, left = self.booster.boost(base), self._left_alone(base[0])
        if target is None or not left:
            return target
        target = tuple(base[i] if i in left else part for i, part in enumerate(target))
        return target if self.booster.differs(target, base) else None

    def _follow(self, reading: Reading) -> None:
        """What someone else set is the new value to put back; what still shows the boost keeps its own."""
        if reading.value is None or self._base is None or self._written is None:
            return
        value = reading.value
        back = {i for i, part in self.booster.parts(value, self._base, self._written).items() if part == BACK}
        self._base, written = self.booster.follow(value, self._base, self._written)
        # Set back before and now another value: theirs, so boosted again.
        still = {i for i in self._left_alone(value[0]) if i < len(self._written) and self._written[i] == written[i]}
        self._written = written
        self._left = (dt_util.now().date().isoformat(), str(value[0]), still | back)
        self._reboost = True
        self._persist()

    async def _boost_again(self, reading: Reading, now: datetime) -> bool:
        """The boost on what someone else set. False when the boost is over (its state is set)."""
        value, base, written = reading.value, self._base, self._written
        if value is None or base is None or written is None:
            return True
        if not reading.ready or UNKNOWN in self.booster.parts(value, base, written).values():
            return True  # a part is away: once it is back
        target = self._target(base)
        if target is None:
            self.reason = AT_LIMIT  # theirs is at or past the limit: nothing left to boost
        elif not self.booster.differs(value, target):
            self._reboost = False  # what they changed is not boosted (e.g. only the offset is)
            return True
        elif self.max_boosts and self._boosts_today() >= self.max_boosts:
            self.reason = BOOST_LIMIT
        elif not self.max_boosts and self._again >= AGAIN:
            await self._hands_off(reading, now, KEPT_CHANGING)  # a schedule or automation that keeps writing: no tug of war
            return False
        else:
            self._written, self._written_at, self._reboost = target, now, False
            self._again += 1
            await self.async_save_now()
            try:
                await self.booster.write(target)
            except Exception as err:  # any integration: a part may have arrived, so put back what did
                LOGGER.warning("Boosting %s again after a change failed: %s", self.climate.name, err)
                self._start_restoring(now)
                self.reason = WAITING_DEVICE
                self._set(CL_IDLE)
                return False
            self._boosts = (dt_util.now().date().isoformat(), self._boosts_today() + 1)
            self._persist()
            return True
        await self._end(reading)
        self._set(CL_IDLE)
        return False

    async def _end(self, reading: Reading) -> bool:
        """Put back what Control found before the boost, where the device still has what Control wrote.

        True when nothing is left to put back. Otherwise the values from before are kept and it is
        called again: the device is away, a write failed, or its cloud does not show it yet.
        """
        if not self.boosting:
            return True
        base, written = self._base, self._written
        if base is None or written is None:
            self._let_go()
            return True
        now = dt_util.utcnow()
        if self._taken_over(reading, base, written, now):
            self._hand_over(reading, now)
            return await self._end(reading)
        if not self.restoring:
            self._start_restoring(now)
        if await self._put_back(reading, base, written, now):
            self._let_go()
            return True
        self.reason = self.reason or WAITING_DEVICE
        return False

    async def _put_back(self, reading: Reading, base: Value, written: Value, now: datetime) -> bool:
        value = reading.value
        if value is None:
            return False
        waits = False
        if self.booster.bound_to_mode(value, written):
            # Off: wait until it is on again (some devices switch on by a setpoint). Another mode: someone else's.
            if not self._seen and self.settling(now):
                return False
            if not self.follows:
                return not self.booster.is_off(value)
            # Boosting goes on later: a setpoint that is still boosted is kept until then, or it would become the next base.
            waits = not reading.ready
        parts = self.booster.parts(value, base, written)
        if waits:
            parts = {i: part for i, part in parts.items() if i in self.booster.any_mode(value)}
        if THEIRS in parts.values() and not self._seen and self.settling(now):
            return False  # just started: it may still show a default
        if WRITTEN not in parts.values() and UNKNOWN not in parts.values():
            # Shows the values from before. Right after a boost its cloud may still have to carry that out.
            late = BACK in parts.values() and self._tries == 0 and self._written_at is not None
            return not waits and not (late and self._written_at is not None and now < self._written_at + FOREIGN_AFTER)
        if WRITTEN not in parts.values() or (self._next_try is not None and now < self._next_try):
            return False
        self._next_try = now + RETRY[min(self._tries, len(RETRY) - 1)]
        self._tries += 1
        try:
            await self.booster.write(tuple(base[i] if parts.get(i) == WRITTEN else v for i, v in enumerate(value)))
        except Exception as err:  # any integration: kept, and tried again
            LOGGER.warning("Putting back %s after the boost failed, trying again later: %s", self.climate.name, err)
            return False
        shown = self.booster.read().value
        if shown is None:
            return False
        left = self.booster.parts(shown, base, written)
        if waits:
            if all(left.get(i) not in (WRITTEN, UNKNOWN) for i in self.booster.any_mode(value)):
                self._tries, self._next_try = 0, None  # that worked: the setpoint need not wait once it is on again
            return False
        return WRITTEN not in left.values() and UNKNOWN not in left.values()

    def _taken_over(self, reading: Reading, base: Value, written: Value, now: datetime) -> bool:
        """The boost ends, but someone else changed the mode or a value during it: that is theirs (H4)."""
        value = reading.value
        if value is None or (not self._seen and self.settling(now)):
            return False  # away, or just started: it may still show a default
        if self.booster.bound_to_mode(value, written):
            return not self.follows and not self.booster.is_off(value)
        return not self.restoring and THEIRS in self.booster.parts(value, base, written).values()

    def _hand_over(self, reading: Reading, now: datetime) -> None:
        """Someone else steers: what they changed stays, what they left alone is still Control's to put back."""
        value, base, written = reading.value, self._base, self._written
        kept = self.booster.untouched(value, base, written) if value is not None and base is not None and written is not None else None
        if kept is None:
            self._let_go()
            return
        self._base, self._written = kept
        self._start_restoring(now)

    def _start_restoring(self, now: datetime) -> None:
        self.restoring, self._restoring_since, self._reboost = True, now, False
        self._tries, self._next_try = 0, None
        self._persist()

    def _let_go(self) -> None:
        """Nothing (more) to put back."""
        self.boosting = self.restoring = self._reboost = False
        self._base = self._written = self._restoring_since = self._next_try = None
        self._tries, self._seen = 0, True
        self._persist()

    def settling(self, now: datetime) -> bool:
        """Shortly after a start with something to put back: devices and ZEPHYR may still have to come."""
        return now < self._settle_until

    def restoring_long(self, now: datetime) -> bool:
        """Putting back takes so long that switching off no longer waits for it."""
        return self._restoring_since is not None and now >= self._restoring_since + SETTLE

    def _see(self, reading: Reading, now: datetime) -> bool:
        """A boost kept over a restart: True once the device shows it, or after waiting long enough."""
        value, base, written = reading.value, self._base, self._written
        if value is not None and base is not None and written is not None and not self.booster.mode_changed(value, written):
            parts = set(self.booster.parts(value, base, written).values())
            if parts <= {WRITTEN} or (self.restoring and parts <= {WRITTEN, BACK}):
                self._seen = True
                return True
            if parts == {BACK} and self._written_at is not None and now >= self._written_at + FOREIGN_AFTER:
                self._let_go()  # the boost never arrived, or it was put back in the meantime
                return True
        self._seen = not self.settling(now)
        return self._seen

    def _foreign(self, reading: Reading) -> bool:
        written = self._written
        if reading.value is None or written is None:
            return False
        if self.booster.mode_changed(reading.value, written):
            return True
        if not self.booster.differs(reading.value, written):
            return False
        updated = reading.last_updated
        return self._written_at is None or (updated is not None and updated > self._written_at + FOREIGN_AFTER)

    # --- plan ---------------------------------------------------------------------------------

    async def _plan(self, deadline: datetime) -> None:
        c = self.climate
        data: dict[str, Any] = {
            "load": self.load,
            "energy_kwh": c.boost_kwh,
            "deadline": deadline.isoformat(),
            "max_w": c.power_w,
            "min_w": 0,
            "interruptible": True,
            "min_block_min": 30,
            "source": "solar_only" if self.mode == BOOST_SOLAR else "any",
        }
        if c.earliest is not None:
            earliest = _next(c.earliest)
            if earliest < deadline:
                data["earliest"] = earliest.isoformat()
        self.deadline = deadline
        try:
            response = await self.hass.services.async_call(ZEPHYR, "plan_flexible", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("ZEPHYR could not plan the boost: %s", err)
            self.blocks = []
            return
        self._read_plan(response)

    def _read_plan(self, data: Any) -> None:
        if not isinstance(data, dict):
            return
        self.blocks = [b for b in data.get("blocks") or [] if isinstance(b, dict)]
        self.planned_kwh = data.get("kwh")
        self.cost = data.get("cost")

    async def _clear_plan(self) -> None:
        self.blocks, self.deadline = [], None
        if not self.link.has("plan_flexible"):
            return
        try:
            await self.hass.services.async_call(ZEPHYR, "clear_flexible", {"load": self.load}, blocking=True)
        except HomeAssistantError as err:
            LOGGER.warning("Clearing the boost in ZEPHYR failed: %s", err)

    def _in_block(self, now: datetime) -> bool:
        for block in self.blocks:
            start, end = _parse(block.get("start")), _parse(block.get("end"))
            if start is not None and end is not None and start <= now < end and (block.get("power_w") or 0) > 0:
                return True
        return False

    def _block_ahead(self, now: datetime) -> bool:
        return any((_parse(b.get("start")) or now) > now for b in self.blocks)

    def _headroom(self) -> float | None:
        if not self.link.has("grid_headroom"):
            return None
        state = self.hass.states.get(HEADROOM)
        return _float(state.state) if state is not None else None

    # --- output -------------------------------------------------------------------------------

    @property
    def in_shadow(self) -> bool:
        """The boost mode *shadow*, or shadow mode for all devices."""
        return self.mode == BOOST_SHADOW or (self.shadow is not None and self.shadow.on)

    @callback
    def _set_reason_state(self, reason: str, state: str) -> None:
        self.reason = reason
        self._set(state)

    async def async_set_avoid(self, on: bool) -> None:
        """The setting *off at expensive moments* (C6d)."""
        await self.avoider.async_set(on)
        await self._loop()

    async def async_turn_on(self) -> None:
        """The user switches the airco on again after Control left it off (C6d, H9: the user's act)."""
        await self.avoider.async_turn_on()
        await self._loop()

    def _set(self, state: str) -> None:
        self.state = state
        self._report()
        shown = self.as_dict()
        if shown != self._shown:
            self._shown = shown
            self._update()

    @callback
    def _update(self) -> None:
        for listener in list(self._listeners):
            listener()
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    @callback
    def _report(self) -> None:
        if not self.link.has("register_load"):
            return
        state = {CL_BOOSTING: "running", CL_BLOCKED: "blocked", CL_OFF: "off"}.get(self.state, "paused")
        if state == self._reported:
            return
        self._reported = state
        by = "other" if self.state == CL_BLOCKED else "control"
        self.hass.bus.async_fire(EVENT_CONTROL_STATE, {"load": self.load, "state": state, "by": by})

    async def async_save_now(self) -> None:
        """On disk before going on (what to put back, before the device is changed)."""
        self._persist()
        if self._flush is not None:
            await self._flush()

    def _persist(self) -> None:
        if self._save is not None:
            self._save(
                {
                    "mode": self.mode,
                    "boosting": self.boosting,
                    "restoring": self.restoring,
                    "base": list(self._base) if self._base is not None else None,
                    "written": list(self._written) if self._written is not None else None,
                    "entities": self.booster.entities if self.boosting else None,
                    "blocked_until": self.blocked_until.isoformat() if self.blocked_until else None,
                    "blocked_reason": self._blocked_reason if self.blocked_until else None,
                    "boosts": list(self._boosts),
                    "again": self._again or None,
                    "left": [self._left[0], self._left[1], sorted(self._left[2])] if self._left[2] else None,
                    **self.avoider.store(),
                }
            )

    def _curve(self, reading: Reading) -> dict[str, float | None] | None:
        """The heating curve offset for the panel: now, before the boost, the boost, the limit."""
        if not isinstance(self.booster, CurveBooster):
            return None
        return {
            "now": self.booster.offset(reading.value),
            "base": self.booster.offset(self._base),
            "boost": self.climate.curve_boost,
            "max": self.booster._offset_state()[2],
        }

    def as_dict(self) -> dict[str, Any]:
        def iso(value: datetime | None) -> str | None:
            return dt_util.as_local(value).isoformat() if value else None

        reading = self.booster.read()
        device = self.hass.states.get(self.climate.climate_entity)
        setpoint_device = self.booster.has_setpoint and device is not None
        avoid = self.avoider.as_dict(dt_util.utcnow())
        return {
            "state": self.state,
            "mode": self.mode,
            "shadow": self.in_shadow,
            "reason": self.reason,
            "kind": self.climate.kind,
            "control": self.climate.control,
            "hvac": device.state if setpoint_device and device is not None else None,
            "setpoint": self.booster.setpoint(reading.value),
            "current_temperature": _float(device.attributes.get("current_temperature")) if setpoint_device and device is not None else None,
            "sg_state": sg_state(reading.value) if self.climate.relay2_entity else None,
            # Whether it heats: a switch that heats when off (holiday mode) shows the other way round.
            "switch_on": bool(reading.value[0]) != self.climate.switch_inverted
            if reading.value is not None and not self.booster.has_setpoint and not self.climate.relay2_entity
            else None,
            "base_setpoint": self.base,
            "boost_setpoint": self.written,
            "ready_by": iso(self.deadline),
            "boost_kwh": self.climate.boost_kwh,
            "planned_kwh": self.planned_kwh,
            "cost_eur": self.cost,
            "blocks": self.blocks,
            "blocked_until": iso(self.blocked_until),
            "curve_offset": self._curve(reading),
            "boosts_today": self._boosts_today(),
            "max_boosts": self.max_boosts or None,
            "water_min": self.climate.water_min,
            **avoid,
        }


def _float(value: Any) -> float | None:
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _value(stored: Any, hvac: Any) -> Value | None:
    """A stored value; C6a stored a bare setpoint with the mode beside it."""
    if isinstance(stored, list):
        return tuple(stored)
    if isinstance(stored, int | float) and isinstance(hvac, str):
        return (hvac, float(stored))
    return None

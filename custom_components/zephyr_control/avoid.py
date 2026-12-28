"""Rules per airco (C6d, ONTWERP-C6 §8): off at a set time, and off while energy is expensive.

- **Off at a set time** (``off_at``, every day): at that moment an airco that heats or cools goes
  off, once a day; already off: nothing. No room limits: it is the user's own time. No
  notification; *Turn on again* puts back the mode and setpoint from before.
- **Expensive = red** (the panel's colours, ``priceBands``): per local day the mean all-in import
  price of its quarters; a quarter at or above the mean + 10 % is red, and red quarters in a row
  make one block. Only known prices make blocks (no forecast). From ZEPHYR's view *Prices and
  plan* (``get_plan_view``, the same quarters the chart colours), else ``get_plan``'s timeline.
  Control decides this itself; ZEPHYR's ``plan_avoid`` is no longer asked (and cleared once).
- **Winter only** (October – March): in summer *off while expensive* does nothing.
- **Off for whole blocks:** red blocks at most 45 minutes apart are one block, and a red moment
  shorter than 30 minutes is skipped (``off_blocks``; both set per airco): off for a quarter, or on and off again in
  between, is not worth it. ``dear_blocks`` stays what the chart colours; ``avoid_blocks`` is this.
- **Off** (H6): at the start of a block, ``hvac_mode: off``, only when the airco heats or cools and
  the room is not below the lowest temperature (heating) or above the highest (cooling) (H8).
- **Never on again** (H9): Control does not switch it back on. After the block it stays off
  (``left_off``) with a notification; the user switches it on, in the panel with *Turn on again*
  (Control then puts back the mode and setpoint from before; that is the user's act).
- **One captain**: switched on by someone else during a block: no more off today. Already off:
  nothing. Only an airco with a ``climate`` entity (H10).
- **Or down** (H6, a choice per airco): the setpoint ``avoid_lower`` °C down (heating) or up
  (cooling) in the block, and back after it. The airco stays on; Control only puts back its own
  setting, and only when nobody changed the setpoint in between (then it leaves it and stops for
  today). The room limits apply: past them the setpoint goes back early.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import TYPE_CHECKING, Any, Final

from homeassistant.components import persistent_notification
from homeassistant.const import ATTR_TEMPERATURE, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .boosters import WAITING_DEVICE
from .const import AIRCO, AVOID_LOWER, CL_AVOIDING, CL_IDLE, CONTROL_CLIMATE, DOMAIN, LOGGER, ZEPHYR

if TYPE_CHECKING:
    from .boosters import Reading
    from .climate_runner import ClimateRunner

EXPENSIVE: Final = "expensive"
LEFT_OFF: Final = "left_off"
LATE: Final = timedelta(minutes=2)
"""A cloud can take a while to show what Control wrote."""
TOO_COLD: Final = "too_cold"
TOO_WARM: Final = "too_warm"
NO_PRICES: Final = "no_prices"
HEAT, COOL, OFF = "heat", "cool", "off"
WHY_TIME, WHY_EXPENSIVE = "time", "expensive"
WINTER_MONTHS: Final = (10, 11, 12, 1, 2, 3)
WINTER, SUMMER = "winter", "summer"
DEAR_SHARE: Final = 0.1
"""Red: at or above the day's mean + 10 % (the panel's ``PRICE_BAND``)."""
OFF_AT_LATE: Final = timedelta(minutes=30)
"""*Off at* still acts this long after its time (Home Assistant was restarting at that moment)."""
QUARTER: Final = timedelta(minutes=15)


def season(now: datetime) -> str:
    return WINTER if dt_util.as_local(now).month in WINTER_MONTHS else SUMMER


def dear_blocks(quarters: list[tuple[datetime, datetime, float | None, bool]]) -> list[tuple[datetime, datetime]]:
    """The red blocks, as the panel colours them: (start, end, all-in price, estimated) per quarter.

    The mean per local day counts every quarter with a price (also estimated ones, as the chart);
    only quarters with a known price make a block. A day with a mean at or below zero: none red.
    """
    days: dict[date, list[float]] = {}
    for start, _end, price, _est in quarters:
        if price is not None:
            days.setdefault(dt_util.as_local(start).date(), []).append(price)
    means = {day: sum(v) / len(v) for day, v in days.items()}
    blocks: list[tuple[datetime, datetime]] = []
    for start, end, price, estimated in sorted(quarters):
        mean = means.get(dt_util.as_local(start).date())
        if price is None or estimated or mean is None or mean <= 0 or price < mean + abs(mean) * DEAR_SHARE - 1e-9:
            continue
        if blocks and blocks[-1][1] == start:
            blocks[-1] = (blocks[-1][0], end)
        else:
            blocks.append((start, end))
    return blocks


def off_blocks(
    dear: list[tuple[datetime, datetime]], join: timedelta = timedelta(minutes=45), shortest: timedelta = timedelta(minutes=30)
) -> list[tuple[datetime, datetime]]:
    """The blocks to switch off for: red blocks at most *join* apart joined, then those shorter than *shortest* dropped.

    Off for a quarter, or on and off again in between, is not worth it. Both are set per airco.
    """
    joined: list[tuple[datetime, datetime]] = []
    for start, end in sorted(dear):
        if joined and start - joined[-1][1] <= join:
            joined[-1] = (joined[-1][0], max(end, joined[-1][1]))
        else:
            joined.append((start, end))
    return [(s, e) for s, e in joined if e - s >= shortest]


def view_quarters(view: Any) -> list[tuple[datetime, datetime, float | None, bool]]:
    """``get_plan_view`` → quarters (start, end, buy, indicative)."""
    rows = []
    for q in view.get("quarters") or [] if isinstance(view, dict) else []:
        start = _parse(q.get("start")) if isinstance(q, dict) else None
        if start is None:
            continue
        buy = q.get("buy")
        price = float(buy) if isinstance(buy, int | float) and not isinstance(buy, bool) else None
        rows.append((start, price, bool(q.get("indicative"))))
    rows.sort(key=lambda r: r[0])
    out = []
    for i, (start, price, est) in enumerate(rows):
        end = rows[i + 1][0] if i + 1 < len(rows) and rows[i + 1][0] - start <= timedelta(hours=1) else start + QUARTER
        out.append((start, end, price, est))
    return out


def parse_off_at(value: Any) -> time | None:
    """``HH:MM`` (or ``HH:MM:SS``) → a time; anything else None."""
    if not isinstance(value, str):
        return None
    parsed = dt_util.parse_time(value)
    return parsed.replace(second=0, microsecond=0) if parsed is not None else None


def _parse(value: Any) -> datetime | None:
    parsed = dt_util.parse_datetime(str(value)) if value else None
    return dt_util.as_utc(parsed) if parsed is not None else None


def _blocks(raw: Any) -> list[tuple[datetime, datetime]]:
    out = []
    for block in raw if isinstance(raw, list) else []:
        if isinstance(block, dict):
            start, end = _parse(block.get("start")), _parse(block.get("end"))
            if start is not None and end is not None and end > start:
                out.append((start, end))
    return sorted(out)


class Avoider:
    def __init__(self, runner: ClimateRunner, stored: dict[str, Any]) -> None:
        self.runner = runner
        self.hass = runner.hass
        self.on: bool = bool(stored.get("avoid", False))
        self.blocks: list[tuple[datetime, datetime]] = _blocks(stored.get("avoid_blocks"))
        self.saving_eur: float | None = stored.get("avoid_saving_eur")
        before = stored.get("before_off")
        self.before_off: dict[str, Any] | None = before if isinstance(before, dict) else None
        self.left_off_since: datetime | None = _parse(stored.get("left_off_since"))
        self.done: set[str] = set(stored.get("avoid_done") or [])
        """Blocks (their start) Control already acted on: one off per block."""
        self.paused_until: datetime | None = _parse(stored.get("avoid_paused_until"))
        self.notified: bool = bool(stored.get("avoid_notified"))
        lowered = stored.get("avoid_lowered")
        self.lowered: dict[str, Any] | None = lowered if isinstance(lowered, dict) else None
        """While turned down: ``{setpoint, written, until}`` (the setpoint from before, Control's, the block end)."""
        self.off_at: time | None = parse_off_at(stored.get("off_at"))
        self.off_done: str | None = stored.get("off_at_done")
        """The local day *off at* already acted (once a day)."""
        self.left_off_why: str = stored.get("left_off_why") or WHY_EXPENSIVE
        self.solar_before: str | None = stored.get("solar_before")
        """The boost mode before *Only on solar* was switched on (back to it when switched off)."""
        self.dear: list[tuple[datetime, datetime]] = []
        """The red blocks from now (known prices), whatever the season or setting."""
        self._raise_next: datetime | None = None
        """Putting the setpoint back did not work (yet): the next try."""
        self._zephyr_cleared = False

    @property
    def applies(self) -> bool:
        c = self.runner.climate
        return c.control == CONTROL_CLIMATE and c.kind == AIRCO  # H10: only the airco for now

    def store(self) -> dict[str, Any]:
        return {
            "avoid": self.on,
            "avoid_blocks": [{"start": s.isoformat(), "end": e.isoformat()} for s, e in self.blocks],
            "avoid_saving_eur": self.saving_eur,
            "before_off": self.before_off,
            "left_off_since": self.left_off_since.isoformat() if self.left_off_since else None,
            "avoid_done": sorted(self.done),
            "avoid_paused_until": self.paused_until.isoformat() if self.paused_until else None,
            "avoid_notified": self.notified,
            "avoid_lowered": self.lowered,
            "off_at": self.off_at.strftime("%H:%M") if self.off_at else None,
            "off_at_done": self.off_done,
            "left_off_why": self.left_off_why,
            "solar_before": self.solar_before,
        }

    # --- the user --------------------------------------------------------------------------

    async def async_set(self, on: bool) -> None:
        self.on = on
        if on:
            await self._clear_zephyr()
        else:
            self.blocks = []
            await self._raise_again(dt_util.utcnow())
        self.runner._persist()

    def set_off_at(self, value: time | None) -> None:
        self.off_at = value
        today = dt_util.as_local(dt_util.utcnow())
        # A time later today still acts today; a time already passed starts tomorrow.
        self.off_done = today.date().isoformat() if value is not None and today.time() >= value else None
        self.runner._persist()

    async def async_turn_on(self) -> None:
        """The user switches the airco on again (panel: *Turn on again*): the mode and setpoint from before."""
        state = self.hass.states.get(self.runner.climate.climate_entity)
        if self.before_off is None or state is None or state.state != OFF:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_left_off")
        entity = self.runner.climate.climate_entity
        before = self.before_off
        await self.hass.services.async_call("climate", "set_hvac_mode", {"entity_id": entity, "hvac_mode": before["hvac"]}, blocking=True)
        if before.get("setpoint") is not None:
            await self.hass.services.async_call(
                "climate", "set_temperature", {"entity_id": entity, ATTR_TEMPERATURE: before["setpoint"]}, blocking=True
            )
        self._forget()
        self.runner._persist()

    def _forget(self) -> None:
        self.before_off, self.left_off_since, self.notified, self.left_off_why = None, None, False, WHY_EXPENSIVE
        persistent_notification.async_dismiss(self.hass, f"{DOMAIN}_{self.runner.climate.id}_left_off")

    # --- prices ----------------------------------------------------------------------------

    def read_plan(self, data: dict[str, Any]) -> None:
        """ZEPHYR's plan no longer sets the blocks: Control colours the prices itself."""

    def read_answer(self, data: dict[str, Any]) -> None:
        """ZEPHYR's ``plan_avoid`` is no longer asked; an event from before is ignored."""

    async def _clear_zephyr(self) -> None:
        """Once: drop what ZEPHYR's ``plan_avoid`` still holds for this airco (it no longer decides)."""
        if self._zephyr_cleared or not self.runner.link.has("plan_avoid"):
            return
        self._zephyr_cleared = True
        try:
            await self.hass.services.async_call(ZEPHYR, "clear_avoid", {"load": self.runner.load}, blocking=True)
        except HomeAssistantError as err:
            LOGGER.debug("Clearing ZEPHYR's expensive moments failed: %s", err)

    async def _read_dear(self, now: datetime) -> bool:
        """The red blocks from now; False when there are no prices at all."""
        from .websocket_api import async_plan_view

        quarters = view_quarters(await async_plan_view(self.hass))
        if not quarters:
            overview = self.runner.overview
            slots = overview.slots if overview is not None else []
            quarters = [(s["start"], s["end"], s["price"], bool(s["indicative"])) for s in slots]
        self.dear = [(s, e) for s, e in dear_blocks(quarters) if e > now]
        return any(price is not None for _s, _e, price, _est in quarters)

    # --- the loop --------------------------------------------------------------------------

    def current(self, now: datetime) -> tuple[datetime, datetime] | None:
        return next(((s, e) for s, e in self.blocks if s <= now < e), None)

    async def async_step(self, now: datetime, reading: Reading) -> bool:
        """True when avoiding decides the state this round (the boost then waits)."""
        r = self.runner
        state = self.hass.states.get(r.climate.climate_entity)
        hvac = state.state if state is not None else None
        room = state.attributes.get("current_temperature") if state is not None else None
        room = float(room) if isinstance(room, int | float) else None

        if self.left_off_since is not None and hvac not in (OFF, None):
            self._forget()  # switched on again by the user (or someone else)
            r._persist()
        if not self.applies:
            return self._show_left_off(now)
        has_prices = await self._read_dear(now)
        if await self._step_off_at(now, hvac, reading):
            return True
        if not self.on or season(now) == SUMMER:
            self.blocks = []
            if self.lowered is not None:
                return await self._step_lower(now, None, hvac, room, reading)
            return self._show_left_off(now)
        await self._clear_zephyr()
        c = self.runner.climate
        self.blocks = off_blocks(self.dear, timedelta(minutes=c.avoid_join_min), timedelta(minutes=c.avoid_shortest_min))
        if not has_prices and self.left_off_since is None:
            r.reason = NO_PRICES
        self.done = {d for d in self.done if (_parse(d) or now) > now - timedelta(days=2)}

        block = self.current(now)
        if self.runner.climate.avoid_action == AVOID_LOWER or self.lowered is not None:
            return await self._step_lower(now, block, hvac, room, reading)
        if block is None:
            return self._show_left_off(now)
        key = block[0].isoformat()
        if self.paused_until is not None and now < self.paused_until:
            return self._show_left_off(now)
        if self.left_off_since is not None and hvac == OFF:
            r._set_reason_state(EXPENSIVE, CL_AVOIDING)
            await self._watch_room(room)
            return True
        if key in self.done:
            if hvac not in (OFF, None):
                # On again during a block Control acted in: someone else is captain; no more off today (H9).
                self.paused_until = dt_util.as_utc(dt_util.start_of_local_day() + timedelta(days=1))
                r._persist()
            return False
        if hvac not in (HEAT, COOL):
            return False  # already off, or another mode: nothing
        if hvac == HEAT and room is not None and room < r.climate.avoid_min_temp:
            r.reason = TOO_COLD
            return False
        if hvac == COOL and room is not None and room > r.climate.avoid_max_temp:
            r.reason = TOO_WARM
            return False
        # Off: put the boost back first, remember the mode and setpoint, then switch off.
        if not await r._end(reading) and not r.restoring_long(now):
            return False  # the next round: off only once the setpoint from before is back
        setpoint = self._before()
        self.done.add(key)
        if r.in_shadow:
            r._persist()
            r._set_reason_state(EXPENSIVE, CL_AVOIDING)
            return True
        await self._switch_off(now, hvac, setpoint, WHY_EXPENSIVE)
        r._set_reason_state(EXPENSIVE, CL_AVOIDING)
        return True

    async def _switch_off(self, now: datetime, hvac: str, setpoint: Any, why: str) -> None:
        r = self.runner
        self.before_off = {"hvac": hvac, "setpoint": setpoint}
        self.left_off_since = now
        self.left_off_why = why
        self.notified = why == WHY_TIME  # off at a set time: the user's own choice, no notification
        await self.hass.services.async_call(
            "climate", "set_hvac_mode", {"entity_id": r.climate.climate_entity, "hvac_mode": OFF}, blocking=True
        )
        if r.log is not None:
            r.log.add(r.climate.id, "switched_off", why)
        r._persist()

    async def _step_off_at(self, now: datetime, hvac: str | None, reading: Reading) -> bool:
        """*Off at a set time*: once a day, within half an hour after it; only an airco that heats or cools."""
        if self.off_at is None:
            return False
        local = dt_util.as_local(now)
        at = local.replace(hour=self.off_at.hour, minute=self.off_at.minute, second=0, microsecond=0)
        day = local.date().isoformat()
        if local < at or local - at > OFF_AT_LATE or self.off_done == day:
            return False
        r = self.runner
        if hvac in (None, STATE_UNAVAILABLE, STATE_UNKNOWN):
            return False  # not there (yet, after a restart): the next round
        if hvac not in (HEAT, COOL):
            self.off_done = day
            r._persist()
            return False  # already off (or another mode): nothing
        if not await r._end(reading) and not r.restoring_long(now):
            return False  # the boost back first; the next round
        self.off_done = day
        setpoint = self._before()
        if r.in_shadow:
            r._persist()
            return False
        self.lowered = None  # off anyway: the setpoint from before is kept in before_off
        await self._switch_off(now, hvac, setpoint, WHY_TIME)
        r._set_reason_state(LEFT_OFF, CL_IDLE)
        return True

    # --- or down --------------------------------------------------------------------------------

    def _setpoint(self) -> float | None:
        state = self.hass.states.get(self.runner.climate.climate_entity)
        value = state.attributes.get(ATTR_TEMPERATURE) if state is not None else None
        return float(value) if isinstance(value, int | float) else None

    def _before(self) -> float | None:
        """The user's own setpoint, also while Control's is still on the device."""
        if self.lowered is not None:
            return float(self.lowered["setpoint"])
        return self.runner.base if self.runner.base is not None else self._setpoint()

    async def _write(self, setpoint: float) -> None:
        await self.hass.services.async_call(
            "climate", "set_temperature", {"entity_id": self.runner.climate.climate_entity, ATTR_TEMPERATURE: setpoint}, blocking=True
        )

    async def _raise_again(self, now: datetime) -> bool:
        """Put back the setpoint from before, only when it is still Control's (one captain).

        False while the device is away or does not show it yet: kept, and tried again.
        """
        if self.lowered is None:
            return True
        before, written = float(self.lowered["setpoint"]), float(self.lowered["written"])
        if not self.lowered.get("raising"):
            self.lowered["raising"], self._raise_next = True, None
            self.runner._persist()
        now_sp = self._setpoint()
        if now_sp is not None and abs(now_sp - written) < 0.05:
            if self._raise_next is not None and now < self._raise_next:
                return False
            self._raise_next = now + LATE
            try:
                await self._write(before)
            except Exception as err:  # any integration: kept, and tried again
                LOGGER.warning("Putting back the setpoint of %s failed, trying again later: %s", self.runner.climate.name, err)
                return False
            now_sp = self._setpoint()
        if now_sp is None or abs(now_sp - written) < 0.05:
            return False
        self.lowered, self._raise_next = None, None
        self.runner._persist()
        return True

    def _waiting(self, now: datetime, hvac: str | None, now_sp: float | None) -> bool:
        """While turned down: the device is away, just started, or its cloud does not show Control's setpoint yet."""
        lowered = self.lowered or {}
        if hvac in (None, STATE_UNAVAILABLE, STATE_UNKNOWN) or (hvac in (HEAT, COOL) and now_sp is None):
            return True
        since = _parse(lowered.get("at"))
        late = since is not None and now < since + LATE and now_sp is not None and abs(now_sp - float(lowered["setpoint"])) < 0.05
        return late or self.runner.settling(now)

    async def _step_lower(
        self, now: datetime, block: tuple[datetime, datetime] | None, hvac: str | None, room: float | None, reading: Reading
    ) -> bool:
        r, c = self.runner, self.runner.climate
        if self.lowered is not None:
            until = _parse(self.lowered.get("until"))
            now_sp = self._setpoint()
            changed = now_sp is None or abs(now_sp - float(self.lowered["written"])) >= 0.05 or hvac not in (HEAT, COOL)
            if changed and self._waiting(now, hvac, now_sp):
                r._set_reason_state(WAITING_DEVICE, CL_AVOIDING)
                return True
            if changed and self.lowered.get("raising") and hvac in (HEAT, COOL):
                await self._raise_again(now)  # Control's own way back, shown late
                return False
            if changed:
                # Someone else set it (or switched mode or off): theirs now; no more today, nothing put back.
                self.lowered = None
                self.paused_until = dt_util.as_utc(dt_util.start_of_local_day() + timedelta(days=1))
                r._persist()
                return False
            too_far = (hvac == HEAT and room is not None and room < c.avoid_min_temp) or (
                hvac == COOL and room is not None and room > c.avoid_max_temp
            )
            over = until is None or now >= until or block is None or c.avoid_action != AVOID_LOWER
            if over or too_far or self.lowered.get("raising"):
                if not await self._raise_again(now):
                    r._set_reason_state(WAITING_DEVICE, CL_IDLE)
                    return True
                r.reason = (TOO_COLD if hvac == HEAT else TOO_WARM) if too_far else None
                return False
            r._set_reason_state(EXPENSIVE, CL_AVOIDING)
            return True
        if block is None or c.avoid_action != AVOID_LOWER:
            return False
        key = block[0].isoformat()
        if key in self.done or (self.paused_until is not None and now < self.paused_until):
            return False
        if hvac not in (HEAT, COOL):
            return False
        if hvac == HEAT and room is not None and room < c.avoid_min_temp:
            r.reason = TOO_COLD
            return False
        if hvac == COOL and room is not None and room > c.avoid_max_temp:
            r.reason = TOO_WARM
            return False
        if not await r._end(reading):
            return False  # the boost back first; the next round
        setpoint = self._setpoint()
        self.done.add(key)
        if setpoint is None:
            r._persist()
            return False
        if r.in_shadow:
            r._persist()
            r._set_reason_state(EXPENSIVE, CL_AVOIDING)
            return True
        written = setpoint - c.avoid_lower if hvac == HEAT else setpoint + c.avoid_lower
        self.lowered = {"setpoint": setpoint, "written": written, "until": block[1].isoformat(), "at": now.isoformat()}
        await r.async_save_now()  # saved first: a restart must not lose the setpoint from before
        await self._write(written)
        r._set_reason_state(EXPENSIVE, CL_AVOIDING)
        return True

    def _show_left_off(self, now: datetime) -> bool:
        if self.left_off_since is None:
            return False
        self.runner._set_reason_state(LEFT_OFF, CL_IDLE)
        if not self.notified:
            self.notified = True
            self.runner._persist()
            self.hass.async_create_task(self._notify(), f"{DOMAIN}: notify")
        return True

    async def _watch_room(self, room: float | None) -> None:
        c = self.runner.climate
        before = self.before_off or {}
        cold = before.get("hvac") == HEAT and room is not None and room < c.avoid_min_temp
        warm = before.get("hvac") == COOL and room is not None and room > c.avoid_max_temp
        if (cold or warm) and not self.notified:
            self.notified = True
            self.runner._persist()
            await self._notify()

    async def _notify(self) -> None:
        c = self.runner.climate
        texts = await async_get_translations(self.hass, self.hass.config.language, "exceptions", [DOMAIN])
        template = texts.get(f"component.{DOMAIN}.exceptions.climate_left_off.message", "{name}")
        before = self.before_off or {}
        since = dt_util.as_local(self.left_off_since).strftime("%H:%M") if self.left_off_since else "-"
        message = template.format(name=c.name, since=since, hvac=before.get("hvac") or "-", setpoint=before.get("setpoint") or "-")
        title = texts.get(f"component.{DOMAIN}.exceptions.notification_title.message", "ZEPHYR Control")
        persistent_notification.async_create(self.hass, message, title=title, notification_id=f"{DOMAIN}_{c.id}_left_off")

    def next_off(self, now: datetime) -> dict[str, str] | None:
        """When Control switches it off next (only while it heats or cools): ``{at, why}``, or None."""
        state = self.hass.states.get(self.runner.climate.climate_entity)
        if state is None or state.state not in (HEAT, COOL) or self.runner.in_shadow:
            return None
        found: list[tuple[datetime, str]] = []
        if self.off_at is not None:
            local = dt_util.as_local(now)
            at = local.replace(hour=self.off_at.hour, minute=self.off_at.minute, second=0, microsecond=0)
            if at <= local or self.off_done == local.date().isoformat():
                at += timedelta(days=1)
            found.append((dt_util.as_utc(at), WHY_TIME))
        if self.on and season(now) == WINTER:
            paused = self.paused_until if self.paused_until is not None and self.paused_until > now else None
            for start, _end in self.blocks:
                if start > now and start.isoformat() not in self.done and (paused is None or start >= paused):
                    found.append((start, WHY_EXPENSIVE))
                    break
        if not found:
            return None
        at, why = min(found)
        return {"at": dt_util.as_local(at).isoformat(), "why": why}

    def as_dict(self, now: datetime) -> dict[str, Any]:
        def iso(value: datetime | None) -> str | None:
            return dt_util.as_local(value).isoformat() if value else None

        c = self.runner.climate
        block = self.current(now)
        if not self.applies:
            return {"avoid": None}
        return {
            "avoid": self.on,
            "off_at": self.off_at.strftime("%H:%M") if self.off_at else None,
            "season": season(now),
            "dear_blocks": [{"start": iso(s), "end": iso(e)} for s, e in self.dear if e > now],
            "next_off": self.next_off(now),
            "avoid_blocks": [{"start": iso(s), "end": iso(e)} for s, e in self.blocks if e > now - timedelta(hours=12)],
            "avoid_until": iso(block[1]) if block and (self.left_off_since is not None or self.lowered is not None) else None,
            "avoid_action": c.avoid_action,
            "avoid_lower": c.avoid_lower,
            "lowered": {"setpoint": self.lowered["setpoint"], "written": self.lowered["written"]} if self.lowered else None,
            "avoid_saving_eur": self.saving_eur,
            "left_off_since": iso(self.left_off_since),
            "left_off_why": self.left_off_why if self.left_off_since else None,
            "before_off": self.before_off,
            "avoid_limits": {
                "block_min": c.avoid_block_min,
                "day_min": c.avoid_day_min,
                "shortest_min": c.avoid_shortest_min,
                "join_min": c.avoid_join_min,
                "min_temp": c.avoid_min_temp,
                "max_temp": c.avoid_max_temp,
            },
        }

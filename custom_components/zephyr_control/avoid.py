"""Off at expensive moments (C6d, ONTWERP-C6 §8): ZEPHYR picks the moments, Control only switches off.

- **ZEPHYR picks** (H7, E2): ``zephyr.plan_avoid`` (feature ``plan_avoid``) gives the blocks where
  using less really saves money with the home battery's plan. Without the feature nothing happens.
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

from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, Final

from homeassistant.components import persistent_notification
from homeassistant.const import ATTR_TEMPERATURE
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .const import AIRCO, AVOID_LOWER, CL_AVOIDING, CL_IDLE, CONTROL_CLIMATE, DOMAIN, LOGGER, ZEPHYR

if TYPE_CHECKING:
    from .boosters import Reading
    from .climate_runner import ClimateRunner

EXPENSIVE: Final = "expensive"
LEFT_OFF: Final = "left_off"
TOO_COLD: Final = "too_cold"
TOO_WARM: Final = "too_warm"
NO_ZEPHYR_AVOID: Final = "no_zephyr_avoid"
MIN_GAP_MIN: Final = 30
MIN_SAVING_EUR: Final = 0.05
HEAT, COOL, OFF = "heat", "cool", "off"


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
        self.planned_for: datetime | None = None
        lowered = stored.get("avoid_lowered")
        self.lowered: dict[str, Any] | None = lowered if isinstance(lowered, dict) else None
        """While turned down: ``{setpoint, written, until}`` (the setpoint from before, Control's, the block end)."""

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
        }

    # --- the user --------------------------------------------------------------------------

    async def async_set(self, on: bool) -> None:
        self.on = on
        if not on:
            await self._clear()
            await self._raise_again()
        self.planned_for = None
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
        self.before_off, self.left_off_since, self.notified = None, None, False
        persistent_notification.async_dismiss(self.hass, f"{DOMAIN}_{self.runner.climate.id}_left_off")

    # --- ZEPHYR ----------------------------------------------------------------------------

    def read_plan(self, data: dict[str, Any]) -> None:
        if "avoid_blocks" in data:
            self.blocks = _blocks(data.get("avoid_blocks"))
            if isinstance(data.get("avoid_saving_eur"), int | float):
                self.saving_eur = float(data["avoid_saving_eur"])

    def read_answer(self, data: dict[str, Any]) -> None:
        """The answer of ``plan_avoid``, or the event ``zephyr_avoid_changed`` (the same)."""
        self.blocks = _blocks(data.get("blocks"))
        saving = data.get("saving_eur")
        self.saving_eur = float(saving) if isinstance(saving, int | float) else None

    async def _plan(self, now: datetime) -> None:
        c = self.runner.climate
        data = {
            "load": self.runner.load,
            "power_w": c.power_w,
            "max_block_min": c.avoid_block_min,
            "max_day_min": c.avoid_day_min,
            "min_gap_min": MIN_GAP_MIN,
            "min_saving_eur": MIN_SAVING_EUR,
            "action": c.avoid_action,  # off, or lower: the airco stays on and uses less, not nothing
        }
        if c.avoid_action == AVOID_LOWER:
            data["lower_c"] = c.avoid_lower
        try:
            response = await self.hass.services.async_call(ZEPHYR, "plan_avoid", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Asking ZEPHYR for expensive moments failed: %s", err)
            return
        self.planned_for = dt_util.as_utc(dt_util.start_of_local_day() + timedelta(days=1))
        if isinstance(response, dict):
            self.read_answer(response)
        self.runner._persist()

    async def _clear(self) -> None:
        if self.blocks and self.runner.link.has("plan_avoid"):
            try:
                await self.hass.services.async_call(ZEPHYR, "clear_avoid", {"load": self.runner.load}, blocking=True)
            except HomeAssistantError as err:
                LOGGER.debug("Clearing ZEPHYR's expensive moments failed: %s", err)
        self.blocks, self.saving_eur = [], None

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
        if not self.on or not self.applies:
            return self._show_left_off(now)
        if not r.link.has("plan_avoid"):
            if self.left_off_since is None:
                r.reason = NO_ZEPHYR_AVOID
            return self._show_left_off(now)
        if self.planned_for is None or now >= self.planned_for:
            await self._plan(now)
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
        await r._end(reading)
        state = self.hass.states.get(r.climate.climate_entity)
        setpoint = state.attributes.get(ATTR_TEMPERATURE) if state is not None else None
        self.done.add(key)
        if r.in_shadow:
            r._persist()
            r._set_reason_state(EXPENSIVE, CL_AVOIDING)
            return True
        self.before_off = {"hvac": hvac, "setpoint": setpoint}
        self.left_off_since = now
        self.notified = False
        await self.hass.services.async_call(
            "climate", "set_hvac_mode", {"entity_id": r.climate.climate_entity, "hvac_mode": OFF}, blocking=True
        )
        r._persist()
        r._set_reason_state(EXPENSIVE, CL_AVOIDING)
        return True

    # --- or down --------------------------------------------------------------------------------

    def _setpoint(self) -> float | None:
        state = self.hass.states.get(self.runner.climate.climate_entity)
        value = state.attributes.get(ATTR_TEMPERATURE) if state is not None else None
        return float(value) if isinstance(value, int | float) else None

    async def _write(self, setpoint: float) -> None:
        await self.hass.services.async_call(
            "climate", "set_temperature", {"entity_id": self.runner.climate.climate_entity, ATTR_TEMPERATURE: setpoint}, blocking=True
        )

    async def _raise_again(self) -> None:
        """Put back the setpoint from before, only when it is still Control's (one captain)."""
        lowered, self.lowered = self.lowered, None
        if lowered is None:
            return
        now_sp = self._setpoint()
        if now_sp is not None and abs(now_sp - float(lowered["written"])) < 0.05:
            await self._write(float(lowered["setpoint"]))
        self.runner._persist()

    async def _step_lower(
        self, now: datetime, block: tuple[datetime, datetime] | None, hvac: str | None, room: float | None, reading: Reading
    ) -> bool:
        r, c = self.runner, self.runner.climate
        if self.lowered is not None:
            until = _parse(self.lowered.get("until"))
            now_sp = self._setpoint()
            changed = now_sp is None or abs(now_sp - float(self.lowered["written"])) >= 0.05 or hvac not in (HEAT, COOL)
            if changed:
                # Someone else set it (or switched mode or off): theirs now; no more today, nothing put back.
                self.lowered = None
                self.paused_until = dt_util.as_utc(dt_util.start_of_local_day() + timedelta(days=1))
                r._persist()
                return False
            too_far = (hvac == HEAT and room is not None and room < c.avoid_min_temp) or (
                hvac == COOL and room is not None and room > c.avoid_max_temp
            )
            if until is None or now >= until or block is None or c.avoid_action != AVOID_LOWER or too_far:
                await self._raise_again()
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
        await r._end(reading)  # the boost back first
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
        self.lowered = {"setpoint": setpoint, "written": written, "until": block[1].isoformat()}
        await self._write(written)
        r._persist()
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

    def as_dict(self, now: datetime) -> dict[str, Any]:
        def iso(value: datetime | None) -> str | None:
            return dt_util.as_local(value).isoformat() if value else None

        c = self.runner.climate
        block = self.current(now)
        if not self.applies:
            return {"avoid": None}
        return {
            "avoid": self.on,
            "avoid_blocks": [{"start": iso(s), "end": iso(e)} for s, e in self.blocks if e > now - timedelta(hours=12)],
            "avoid_until": iso(block[1]) if block and (self.left_off_since is not None or self.lowered is not None) else None,
            "avoid_action": c.avoid_action,
            "avoid_lower": c.avoid_lower,
            "lowered": {"setpoint": self.lowered["setpoint"], "written": self.lowered["written"]} if self.lowered else None,
            "avoid_saving_eur": self.saving_eur,
            "left_off_since": iso(self.left_off_since),
            "before_off": self.before_off,
            "avoid_limits": {
                "block_min": c.avoid_block_min,
                "day_min": c.avoid_day_min,
                "min_temp": c.avoid_min_temp,
                "max_temp": c.avoid_max_temp,
            },
        }

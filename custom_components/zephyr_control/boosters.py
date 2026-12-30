"""How Control boosts one heating or cooling device: per way of control, what it reads and writes.

Each booster reads the device as a *value* (what Control would put back) and knows the value of a
boost. The runner (climate_runner.py) does the rest the same for all: the plan, the blocks, one
captain and the grid.

- climate (C6a): ``(hvac, setpoint)``; boost the setpoint up while heating, down while cooling;
  with a heating curve offset (#59): ``(hvac, setpoint, offset)``, the offset up while heating,
  the setpoint too unless the user turned that off;
- water_heater (C6b): ``(operation, target)``; boost the target up;
- sg_ready (C6c): ``(contact 1, contact 2)``; only from state 2 (normal: off, off) to state 3
  (recommended on: off, on). State 1 (the grid operator's block) or 4 is someone else's: left alone;
- switch (C6c): ``(on,)``; only from off to on, or from on to off for a switch that heats when off
  (*on = do not heat*, a holiday mode).

Never on or off, never another mode (H3): a booster only boosts a device that is on (climate,
water heater) or in its normal state (SG-ready, switch).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from itertools import zip_longest
from typing import Any

from homeassistant.const import ATTR_TEMPERATURE, STATE_OFF, STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant

from .climates import Climate
from .const import CONTROL_CLIMATE, CONTROL_SG_READY, CONTROL_WATER

HEAT, COOL = "heat", "cool"
DEVICE_OFF = "device_off"
WAITING_DEVICE = "waiting_device"
"""The device, or its heating curve offset, does not show its values (yet): nothing is decided on that."""
OTHER_STATE = "other_state"
"""SG-ready not in state 2, or the switch already on: someone else steers it."""

WRITTEN, BACK, THEIRS, UNKNOWN = "written", "back", "theirs", "unknown"

Value = tuple[Any, ...]


@dataclass(frozen=True)
class Reading:
    value: Value | None
    """None: unavailable."""
    ready: bool = False
    """May be boosted now."""
    reason: str | None = None
    last_updated: datetime | None = None


def _float(value: Any) -> float | None:
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


class Booster:
    """A setpoint device: a climate entity."""

    domain = "climate"
    has_setpoint = True
    first_part = 1
    """Where the parts Control writes start in a value (0 is the mode)."""

    def __init__(self, hass: HomeAssistant, device: Climate) -> None:
        self.hass = hass
        self.device = device

    @property
    def entities(self) -> list[str]:
        return [self.device.climate_entity]

    def read(self) -> Reading:
        state = self.hass.states.get(self.device.climate_entity)
        if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return Reading(None)
        setpoint = _float(state.attributes.get(ATTR_TEMPERATURE))
        value = (state.state, setpoint)
        if not self._on(state.state) or setpoint is None:
            return Reading(value, reason=DEVICE_OFF, last_updated=state.last_updated)
        return Reading(value, ready=True, last_updated=state.last_updated)

    def _on(self, mode: str) -> bool:
        return mode in (HEAT, COOL)

    def step(self) -> float:
        state = self.hass.states.get(self.device.climate_entity)
        return (_float(state.attributes.get("target_temp_step")) if state is not None else None) or 0.5

    def boost(self, value: Value) -> Value | None:
        """The value of a boost from ``value``; None when there is nothing to gain (at the limit)."""
        mode, setpoint = value
        d = self.device
        step = self.step()
        target = min(setpoint + d.offset, d.max_heat) if mode != COOL else max(setpoint - d.offset, d.min_cool)
        target = round(round(target / step) * step, 2)
        gain = target > setpoint if mode != COOL else target < setpoint
        return (mode, target) if gain else None

    def _equal(self, part: int, a: Any, b: Any) -> bool:
        return abs(float(a) - float(b)) < (0.05 if part < 2 else 0.001)

    def differs(self, now: Value, written: Value) -> bool:
        """Does the device show something else than Control wrote? A part it does not show (yet) says nothing."""
        pairs = list(zip(now, written, strict=False))
        return any(n is not None and w is not None and not self._equal(i, n, w) for i, (n, w) in enumerate(pairs) if i >= self.first_part)

    def parts(self, now: Value, base: Value, written: Value) -> dict[int, str]:
        """Per part the boost changed: still ``written``, ``back``, ``theirs`` (someone else's) or ``unknown`` (not shown)."""
        found: dict[int, str] = {}
        for i, (n, b, w) in enumerate(zip(now, base, written, strict=False)):
            if i < self.first_part or b is None or w is None or self._equal(i, b, w):
                continue
            if n is None:
                found[i] = UNKNOWN
            elif self._equal(i, n, w):
                found[i] = WRITTEN
            else:
                found[i] = BACK if self._equal(i, n, b) else THEIRS
        return found

    def follow(self, now: Value, base: Value, written: Value) -> tuple[Value, Value]:
        """(base, written) after someone else changed a part: theirs is the new base, not boosted yet.

        A part that still shows the boost keeps its base from before, so it is never boosted twice.
        """
        new_base, new_written = [now[0]], [now[0]]
        for i, (n, b, w) in enumerate(zip_longest(now[1:], base[1:], written[1:]), 1):
            ours = n is None or (w is not None and self._equal(i, n, w))
            new_base.append(b if ours else n)
            new_written.append(w if ours else n)
        return tuple(new_base), tuple(new_written)

    def only_same(self, value: Value | None, entities: list[Any]) -> Value | None:
        """A kept value without the parts of entities the user has replaced since (never on another entity)."""
        if value is None:
            return None
        ours = dict(enumerate(self.entities, self.first_part))
        kept = dict(enumerate(entities, self.first_part))
        return tuple(v if i < self.first_part or (i in ours and ours[i] == kept.get(i)) else None for i, v in enumerate(value))

    def is_off(self, value: Value) -> bool:
        return bool(value[0] == STATE_OFF)

    def mode_changed(self, now: Value, written: Value) -> bool:
        """Another mode is someone else's at once; another setpoint only after the device had time to show ours."""
        return bool(now[0] != written[0])

    def bound_to_mode(self, now: Value, written: Value) -> bool:
        """Another mode now, and what is left to put back belongs to the mode of the boost."""
        return self.mode_changed(now, written)

    def any_mode(self, now: Value) -> set[int]:
        """The parts that can go back whatever the mode is now."""
        return set()

    def untouched(self, now: Value, base: Value, written: Value) -> tuple[Value, Value] | None:
        """Someone else took over: (base, written) of what they left alone. None: it is one whole, all theirs."""
        return None

    async def write(self, value: Value) -> None:
        await self.hass.services.async_call(
            self.domain, "set_temperature", {"entity_id": self.device.climate_entity, ATTR_TEMPERATURE: value[1]}, blocking=True
        )

    def setpoint(self, value: Value | None) -> float | None:
        return _float(value[1]) if value is not None and len(value) > 1 else None


class CurveBooster(Booster):
    """A heat pump with a heating curve offset: the water gets warmer, so the house warms faster.

    The setpoint often only decides on or off; the offset makes it work harder. Only up and only
    while heating (H1); Control puts back the offset it found, like the setpoint.
    """

    @property
    def entities(self) -> list[str]:
        return [self.device.climate_entity, str(self.device.curve_entity)]

    @property
    def _offset_is_climate(self) -> bool:
        """Some integrations show the offset as a climate entity whose setpoint is the offset (e.g. *leaving water offset*)."""
        return str(self.device.curve_entity).startswith("climate.")

    def _offset_state(self) -> tuple[float | None, float, float | None]:
        """(offset now, step, max) of the offset entity: a number, or a climate entity whose setpoint is the offset."""
        state = self.hass.states.get(str(self.device.curve_entity))
        if state is None:
            return None, 0.5, self.device.curve_max
        if self._offset_is_climate:
            top = self.device.curve_max if self.device.curve_max is not None else _float(state.attributes.get("max_temp"))
            step = _float(state.attributes.get("target_temp_step")) or 1.0
            return _float(state.attributes.get(ATTR_TEMPERATURE)), step, top
        top = self.device.curve_max if self.device.curve_max is not None else _float(state.attributes.get("max"))
        return _float(state.state), _float(state.attributes.get("step")) or 0.5, top

    def read(self) -> Reading:
        reading = super().read()
        if reading.value is None:
            return reading
        offset = self._offset_state()[0]
        curve = self.hass.states.get(str(self.device.curve_entity))
        updated = reading.last_updated
        if curve is not None and (updated is None or curve.last_updated > updated):
            updated = curve.last_updated  # a change of the offset counts like one of the setpoint (one captain)
        value = (*reading.value, offset)
        if reading.ready and offset is None and value[0] == HEAT:
            # The offset is not there (yet): a boost now would not know what to put back.
            return Reading(value, reason=WAITING_DEVICE, last_updated=updated)
        return Reading(value, ready=reading.ready, reason=reading.reason, last_updated=updated)

    def boost(self, value: Value) -> Value | None:
        mode, setpoint, offset = value[0], value[1], _offset(value)
        if self.device.curve_setpoint:
            boosted = super().boost((mode, setpoint))
            target_sp = boosted[1] if boosted is not None else setpoint
        else:
            target_sp = setpoint
        target_off = offset
        if mode == HEAT and offset is not None:
            _, step, top = self._offset_state()
            wanted = offset + self.device.curve_boost
            if top is not None:
                wanted = min(wanted, top)
            wanted = round(round(wanted / step) * step, 2)
            target_off = wanted if wanted > offset else offset
        if abs(target_sp - setpoint) < 0.05 and (offset is None or target_off is None or abs(target_off - offset) < 0.001):
            return None
        return (mode, target_sp, target_off)

    async def write(self, value: Value) -> None:
        now = self.read().value or (None, None, None)
        if value[1] is not None and (now[1] is None or not self._equal(1, now[1], value[1])):
            await super().write(value)
        offset, shown = _offset(value), _offset(now)
        if offset is not None and (shown is None or not self._equal(2, shown, offset)):
            entity = str(self.device.curve_entity)
            if self._offset_is_climate:
                await self.hass.services.async_call(
                    "climate", "set_temperature", {"entity_id": entity, ATTR_TEMPERATURE: offset}, blocking=True
                )
            else:
                await self.hass.services.async_call(
                    entity.split(".")[0], "set_value", {"entity_id": entity, "value": offset}, blocking=True
                )

    def bound_to_mode(self, now: Value, written: Value) -> bool:
        """The offset is an entity of its own: it can go back in any mode (as a climate entity: not while off)."""
        if written[1] is None and self.any_mode(now):
            return False
        return super().bound_to_mode(now, written)

    def any_mode(self, now: Value) -> set[int]:
        return set() if self._offset_is_climate and self.is_off(now) else {2}

    def untouched(self, now: Value, base: Value, written: Value) -> tuple[Value, Value] | None:
        """The setpoint and the offset are two entities: one changed by someone else leaves the other Control's."""
        parts = self.parts(now, base, written)
        kept = {i for i, part in parts.items() if part in (WRITTEN, UNKNOWN)}
        if self.mode_changed(now, written):
            kept.discard(1)  # the setpoint goes with the mode
        if not kept:
            return None

        def only(value: Value) -> Value:
            return tuple(v if i < self.first_part or i in kept else None for i, v in enumerate(value))

        return only(base), only(written)

    def offset(self, value: Value | None) -> float | None:
        return _offset(value) if value is not None else None


def _offset(value: Value) -> float | None:
    return _float(value[2]) if len(value) > 2 else None


class WaterBooster(Booster):
    """Hot water: the target temperature of a water_heater entity, only up."""

    domain = "water_heater"

    def _on(self, mode: str) -> bool:
        return mode != STATE_OFF


class RelayBooster(Booster):
    """Switches: SG-ready's two contacts, or one switch."""

    has_setpoint = False
    first_part = 0

    @property
    def entities(self) -> list[str]:
        return [e for e in (self.device.climate_entity, self.device.relay2_entity) if e]

    @property
    def normal(self) -> Value:
        if len(self.entities) == 1 and self.device.switch_inverted:
            return (True,)  # on = do not heat
        return tuple(False for _ in self.entities)

    @property
    def boosted(self) -> Value:
        if len(self.entities) == 2:
            return (False, True)
        return (not self.normal[0],)

    def read(self) -> Reading:
        states = [self.hass.states.get(e) for e in self.entities]
        if any(s is None or s.state not in (STATE_ON, STATE_OFF) for s in states):
            return Reading(None)
        value = tuple(s.state == STATE_ON for s in states if s is not None)
        updated = max(s.last_updated for s in states if s is not None)
        if value != self.normal:
            return Reading(value, reason=OTHER_STATE, last_updated=updated)
        return Reading(value, ready=True, last_updated=updated)

    def boost(self, value: Value) -> Value | None:
        return self.boosted if value == self.normal else None

    def mode_changed(self, now: Value, written: Value) -> bool:
        return False

    def is_off(self, value: Value) -> bool:
        return False

    async def write(self, value: Value) -> None:
        current = self.read().value
        for i, (entity, on) in enumerate(zip(self.entities, value, strict=True)):
            if current is not None and current[i] == on:
                continue
            domain = entity.split(".", 1)[0]
            await self.hass.services.async_call(domain, "turn_on" if on else "turn_off", {"entity_id": entity}, blocking=True)

    def setpoint(self, value: Value | None) -> float | None:
        return None


def booster_for(hass: HomeAssistant, device: Climate) -> Booster:
    if device.control == CONTROL_CLIMATE:
        return CurveBooster(hass, device) if device.curve_entity else Booster(hass, device)
    if device.control == CONTROL_WATER:
        return WaterBooster(hass, device)
    if device.control == CONTROL_SG_READY:
        return RelayBooster(hass, device)
    return RelayBooster(hass, device)


def sg_state(value: Value | None) -> int | None:
    """SG-ready's operating state (1–4) from the two contacts."""
    if value is None or len(value) != 2:
        return None
    return {(True, False): 1, (False, False): 2, (False, True): 3, (True, True): 4}[(bool(value[0]), bool(value[1]))]

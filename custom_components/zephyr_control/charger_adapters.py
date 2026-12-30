"""How Control reads and drives an EV charger (C4), from what the integration offers in HA.

- **Peblar** (core, local; documented on home-assistant.io): switch *Charge* (start/pause), number
  *Charge limit* (6 A … max, steps of 1 A), sensor *State* (charging, suspended, no_ev_connected,
  error, fault, invalid), *Power*, *Session energy*, select *Smart charging*: Control only steers
  while it is *Default* (otherwise the charger follows its own solar logic: one captain).
- **Generic**: the user's switch, an optional current number (A), *car connected* — a binary_sensor
  that is on while a car is plugged in, or any sensor with the states the user picked as "connected"
  (Wallbox, Easee, Zaptec, go-e, OCPP: no guessing per brand) — and optionally power and session
  energy. For any integration, HACS included.
"""

from __future__ import annotations

from dataclasses import replace
from typing import Final

from homeassistant.const import STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN, UnitOfEnergy, UnitOfPower
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .chargers import Charger
from .const import CHARGE_BY_BUTTONS, CHARGE_BY_SELECT, LOGGER, PEBLAR, ZAPTEC
from .evcc import MODE_SOLAR, EvccError, Loadpoint, async_read_state, async_set_mode, read_loadpoint

PEBLAR_CONNECTED: Final = frozenset({"charging", "suspended"})
PEBLAR_NOT_CONNECTED: Final = frozenset({"no_ev_connected"})
PEBLAR_FAULT: Final = frozenset({"error", "fault", "invalid"})
ZAPTEC_CONNECTED: Final = frozenset({"connected_requesting", "connected_charging", "connected_finished"})
ZAPTEC_NOT_CONNECTED: Final = frozenset({"disconnected"})
"""Zaptec's charger operation mode, lower case."""
ZAPTEC_ONE_PHASE: Final = 32
"""Zaptec's *3 to 1-phase switch current*: 32 = always one phase, 0 = always three (1–31: its own switchover)."""
CHARGING_W: Final = 100
"""Above this power the car charges."""

FOREIGN_SMART_MODE: Final = "charger_smart_mode"
"""The charger follows its own smart charging (solar, schedule): Control does not steer."""

_GONE: Final = (None, STATE_UNAVAILABLE, STATE_UNKNOWN)


class ChargerAdapter:
    def __init__(self, hass: HomeAssistant, charger: Charger) -> None:
        self.hass = hass
        self.charger = charger

    async def async_refresh(self) -> None:
        """Before each step: fetch what the adapter cannot read from Home Assistant (EVCC)."""

    def fixed_w(self) -> int | None:
        """What the charger draws when it does not take a current from Control (EVCC: its maximum)."""
        return None

    def _state(self, entity_id: str | None) -> str | None:
        if entity_id is None:
            return None
        state = self.hass.states.get(entity_id)
        return state.state if state is not None else None

    def _number(self, entity_id: str | None, kilo: str | None = None) -> float | None:
        if entity_id is None:
            return None
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _GONE:
            return None
        try:
            value = float(state.state)
        except ValueError:
            return None
        return value * 1000 if kilo and state.attributes.get("unit_of_measurement") == kilo else value

    def connected(self) -> bool | None:
        """Is a car plugged in? None: unknown (unavailable)."""
        if self.charger.connected_entity is None:
            return True if self.charger.assumed_connected else None
        state = self._state(self.charger.connected_entity)
        if state in _GONE:
            return None
        if self.charger.connected_states:
            return str(state).lower() in self.charger.connected_states
        return state == STATE_ON

    def fault(self) -> bool:
        return False

    def power_w(self) -> float | None:
        return self._number(self.charger.power_entity, UnitOfPower.KILO_WATT)

    def charging(self) -> bool | None:
        power = self.power_w()
        return None if power is None else power > CHARGING_W

    def session_kwh(self) -> float | None:
        wh = self._number(self.charger.session_energy_entity)
        if wh is None:
            return None
        state = self.hass.states.get(self.charger.session_energy_entity or "")
        unit = state.attributes.get("unit_of_measurement") if state else None
        return wh / 1000 if unit == UnitOfEnergy.WATT_HOUR else wh

    solar = False
    """The runner wants the charger's own solar mode (a select with a solar option, in *Solar only*)."""
    _pressed: bool | None = None
    """Start and stop buttons have no state: what Control pressed last."""

    def switch_on(self) -> bool | None:
        """Is *charge* on? A switch (inverted for a pause switch), a mode select, or the last button pressed."""
        c = self.charger
        if c.charge_by == CHARGE_BY_BUTTONS:
            return self._pressed
        state = self._state(c.charge_switch)
        if state in _GONE:
            return None
        if c.charge_by == CHARGE_BY_SELECT:
            return state in (c.select_charge, c.select_solar) and state != c.select_off
        return (state == STATE_ON) != c.charge_inverted

    def wanted_option(self, on: bool) -> str | None:
        c = self.charger
        if not on:
            return c.select_off
        return c.select_solar if self.solar and c.select_solar else c.select_charge

    def needs_write(self, on: bool) -> bool:
        """Does *charge* differ from what Control wants (for a select: also charge versus solar)?"""
        if self.charger.charge_by == CHARGE_BY_SELECT:
            return self._state(self.charger.charge_switch) != self.wanted_option(on)
        return self.switch_on() != on

    _amps: int | None = None
    """A script as the current: what Control asked last (a script has no value)."""

    def current_a(self) -> float | None:
        if (self.charger.current_entity or "").startswith("script."):
            return self._amps
        return self._number(self.charger.current_entity)

    def foreign_steering(self) -> str | None:
        """Why someone else steers the charger right now, or None."""
        return None

    def suspended(self) -> bool:
        """The charger allows charging but the car takes nothing (it says so); False when it cannot tell."""
        return False

    def single_phase(self) -> bool | None:
        """Is the charger forced to one phase? A switch (on), a number (1) or a select (the one-phase option)."""
        entity = self.charger.phase_switch_entity
        state = self._state(entity)
        if state in _GONE or entity is None:
            return None
        domain = entity.split(".")[0]
        if domain in ("number", "input_number"):
            value = self._number(entity)
            return None if value is None else value < 2
        if domain in ("select", "input_select"):
            return state == self.charger.phase_one
        return state == STATE_ON

    async def async_single_phase(self, on: bool) -> None:
        entity = self.charger.phase_switch_entity
        if entity is None:
            return
        domain = entity.split(".")[0]
        if domain in ("number", "input_number"):
            await self.hass.services.async_call(domain, "set_value", {"entity_id": entity, "value": 1 if on else 3}, blocking=True)
        elif domain in ("select", "input_select"):
            option = self.charger.phase_one if on else self.charger.phase_three
            await self.hass.services.async_call(domain, "select_option", {"entity_id": entity, "option": option}, blocking=True)
        else:
            await self.hass.services.async_call(
                "homeassistant" if domain == "input_boolean" else "switch",
                "turn_on" if on else "turn_off",
                {"entity_id": entity},
                blocking=True,
            )

    async def async_switch(self, on: bool) -> None:
        c = self.charger
        entity = c.charge_switch
        if entity is None:
            return  # external: never written
        domain = entity.split(".")[0]
        if c.charge_by == CHARGE_BY_SELECT:
            await self.hass.services.async_call(
                domain, "select_option", {"entity_id": entity, "option": self.wanted_option(on)}, blocking=True
            )
            return
        if c.charge_by == CHARGE_BY_BUTTONS:
            target = entity if on else str(c.stop_entity)
            target_domain = target.split(".")[0]
            service = "turn_on" if target_domain == "script" else "press"
            await self.hass.services.async_call(target_domain, service, {"entity_id": target}, blocking=True)
            self._pressed = on
            return
        service = "turn_on" if on != c.charge_inverted else "turn_off"
        await self.hass.services.async_call(
            "homeassistant" if domain == "input_boolean" else domain, service, {"entity_id": entity}, blocking=True
        )

    async def async_set_current(self, amps: int) -> None:
        entity = self.charger.current_entity
        if entity is None:
            return
        if entity.startswith("script."):
            # The brand's own action in the user's script (e.g. a dynamic current limit): Control passes `amps`.
            await self.hass.services.async_call("script", "turn_on", {"entity_id": entity, "variables": {"amps": amps}}, blocking=True)
            self._amps = amps
            return
        domain = entity.split(".")[0]
        await self.hass.services.async_call(domain, "set_value", {"entity_id": entity, "value": amps}, blocking=True)


class PeblarAdapter(ChargerAdapter):
    def connected(self) -> bool | None:
        state = self._state(self.charger.connected_entity)
        if state in PEBLAR_CONNECTED or state in PEBLAR_FAULT:
            return True
        if state in PEBLAR_NOT_CONNECTED:
            return False
        return None

    def fault(self) -> bool:
        return self._state(self.charger.connected_entity) in PEBLAR_FAULT

    def charging(self) -> bool | None:
        state = self._state(self.charger.connected_entity)
        if state == "charging":
            return True
        power = super().charging()
        if power is not None:
            return power
        return False if state in PEBLAR_CONNECTED | PEBLAR_NOT_CONNECTED else None

    def suspended(self) -> bool:
        return self._state(self.charger.connected_entity) == "suspended"

    def foreign_steering(self) -> str | None:
        mode = self._state(self.charger.smart_mode_entity)
        if mode in _GONE:
            return None
        return None if str(mode).lower() == "default" else FOREIGN_SMART_MODE


class AutomationAdapter(ChargerAdapter):
    """The user's automation drives the charger (#58): Control writes nothing to it.

    What Control would switch, set or force is kept here and shown as the sensors *Charge request*,
    *Wanted current* and *Wanted phases*; the automation follows them. Control reads only the
    charger's power (and *car connected*) to see whether it does.
    """

    def __init__(self, hass: HomeAssistant, charger: Charger) -> None:
        super().__init__(hass, charger)
        self.on = False
        self.amps: int | None = None
        self.single = False

    def switch_on(self) -> bool | None:
        return self.on

    def current_a(self) -> float | None:
        return self.amps

    def single_phase(self) -> bool | None:
        return self.single

    async def async_single_phase(self, on: bool) -> None:
        self.single = on

    async def async_switch(self, on: bool) -> None:
        self.on = on

    async def async_set_current(self, amps: int) -> None:
        self.amps = amps


class EvccAdapter(ChargerAdapter):
    """An EVCC loadpoint that Control steers: EVCC's mode is *charge* (off / now / solar).

    Read from EVCC's ``/api/state`` before every step; EVCC sets current and phases itself.
    """

    def __init__(self, hass: HomeAssistant, charger: Charger) -> None:
        super().__init__(hass, charger)
        self.lp: Loadpoint | None = None

    async def async_refresh(self) -> None:
        c = self.charger
        try:
            state = await async_read_state(self.hass, str(c.evcc_url))
        except EvccError as err:
            if self.lp is not None:
                LOGGER.warning("EVCC cannot be read: %s", err)
            self.lp = None
            return
        self.lp = read_loadpoint(state, int(c.evcc_loadpoint or 1))

    def _state(self, entity_id: str | None) -> str | None:
        if entity_id == self.charger.charge_switch:
            if self.lp is None:
                return None
            return MODE_SOLAR if self.lp.mode == "smart" else self.lp.mode  # EVCC reads its pv back as smart
        return super()._state(entity_id)

    def connected(self) -> bool | None:
        return None if self.lp is None else self.lp.connected

    def power_w(self) -> float | None:
        own = super().power_w()  # the meter for ZEPHYR, when set
        return own if own is not None else (None if self.lp is None else self.lp.charge_power_w)

    def charging(self) -> bool | None:
        return None if self.lp is None else self.lp.charging

    def session_kwh(self) -> float | None:
        return None if self.lp is None else self.lp.charged_kwh

    def fixed_w(self) -> int | None:
        return None if self.lp is None else self.lp.max_w

    async def async_switch(self, on: bool) -> None:
        c = self.charger
        mode = str(self.wanted_option(on))
        try:
            await async_set_mode(self.hass, str(c.evcc_url), int(c.evcc_loadpoint or 1), mode, c.evcc_api_key)
        except EvccError as err:
            raise HomeAssistantError(f"EVCC did not take mode {mode}: {err}") from err
        if self.lp is not None:
            self.lp = replace(self.lp, mode="smart" if mode == MODE_SOLAR else mode)

    async def async_set_current(self, amps: int) -> None:
        return  # EVCC sets the current itself


class ZaptecAdapter(ChargerAdapter):
    """Zaptec: *charger operation mode* tells connected and charging; resume and stop are buttons."""

    def _mode(self) -> str | None:
        state = self._state(self.charger.connected_entity)
        return None if state in _GONE else str(state).lower()

    def connected(self) -> bool | None:
        mode = self._mode()
        if mode in ZAPTEC_CONNECTED:
            return True
        if mode in ZAPTEC_NOT_CONNECTED:
            return False
        return None

    def charging(self) -> bool | None:
        mode = self._mode()
        if mode == "connected_charging":
            return True
        power = super().charging()
        if power is not None:
            return power
        return False if mode in ZAPTEC_CONNECTED | ZAPTEC_NOT_CONNECTED else None

    def single_phase(self) -> bool | None:
        if self.charger.phase_switch_entity is None:
            return None
        value = self._number(self.charger.phase_switch_entity)
        return None if value is None else value >= ZAPTEC_ONE_PHASE

    async def async_single_phase(self, on: bool) -> None:
        entity = self.charger.phase_switch_entity
        if entity is None:
            return
        domain = entity.split(".")[0]
        await self.hass.services.async_call(
            domain, "set_value", {"entity_id": entity, "value": ZAPTEC_ONE_PHASE if on else 0}, blocking=True
        )


def charger_adapter_for(hass: HomeAssistant, charger: Charger) -> ChargerAdapter:
    if charger.evcc:
        return EvccAdapter(hass, charger)
    if charger.automation:
        return AutomationAdapter(hass, charger)
    if charger.adapter == ZAPTEC:
        return ZaptecAdapter(hass, charger)
    return PeblarAdapter(hass, charger) if charger.adapter == PEBLAR else ChargerAdapter(hass, charger)

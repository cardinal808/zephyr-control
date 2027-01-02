"""How Control talks to an appliance (SPEC-zephyr-control C3): is it ready, start it, does it run?

Each adapter only uses what the brand integration offers in Home Assistant (its actions and
entities, as documented on home-assistant.io), never its code.

- **Home Connect** (Bosch, Siemens, Neff, Gaggenau): starts the program selected on the appliance
  (``home_connect.start_selected_program``); ready = *Remote start* on and the door closed; runs =
  *Operation state* ``run`` (or ``delayedstart``) or the power sensor.
- **Miele**: presses the appliance's *Start* button; ready = *Mobile start* on, the door closed and
  the Start button available; runs = the power sensor.
- **Electrolux** (Electrolux, AEG): presses the appliance's *Appliance start* button; ready = its
  *Remote control* sensor on ``enabled`` (when chosen; the integration refuses a start on any other
  value), the door closed and the button available; a refused start is tried again until *start at
  most later*; runs = the power sensor.
- **LG ThinQ**: presses the appliance's *Operation* button, which starts **and pauses**; so Control
  needs a power sensor and presses only while it shows the appliance stands still, never twice on
  a guess. Ready = *Remote start* on, the door closed (dishwasher) and the button available; runs =
  the power sensor.
- **Home Connect Local / Direct** (HACS, ``homeconnect_ws``; Bosch, Siemens, Neff over the local
  network): presses the appliance's *Start program* button, or without one calls
  ``homeconnect_ws.start_program`` (the selected program); ready = *Remote start allowed* on and the
  door closed; runs = *Operation state* ``run`` (or delayed start; spelled ``delayedstart`` or
  ``delayed_start`` depending on the version) or the power sensor.
- **Miele@LAN** (HACS, ``miele_lan``): presses the appliance's *Start* button, like Miele's own
  integration; ready = *Mobile start* on and the door closed; runs = the power sensor.
- **Smart plug**: switches the plug on (the appliance starts by itself when it gets power); runs =
  the power sensor.
- **Generic**: the user's own entities (a button, switch or script to start; optionally a ready
  binary_sensor, a door and a running binary_sensor). For any integration, HACS included.
"""

from __future__ import annotations

from typing import Final

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN, UnitOfPower
from homeassistant.core import HomeAssistant

from .appliances import Appliance
from .const import ELECTROLUX, GENERIC, HOME_CONNECT, HOME_CONNECT_LOCAL, LG_THINQ, MIELE, MIELE_LAN, PLUG

NOT_READY_UNAVAILABLE: Final = "unavailable"
NOT_READY_REMOTE_START_OFF: Final = "remote_start_off"
NOT_READY_DOOR_OPEN: Final = "door_open"
NOT_READY_START_UNAVAILABLE: Final = "start_unavailable"
NOT_READY_UNKNOWN_RUNNING: Final = "running_unknown"
"""LG: the power sensor does not tell whether it stands still, so its start/pause button is not pressed."""

HOME_CONNECT_RUNNING: Final = frozenset({"run", "delayedstart"})
HOME_CONNECT_NOT_RUNNING: Final = frozenset({"inactive", "ready", "pause", "actionrequired", "finished", "error", "aborting"})
"""Operation state options as documented for Home Connect."""

_GONE: Final = (None, STATE_UNAVAILABLE, STATE_UNKNOWN)
_MISSING: Final = (None, STATE_UNAVAILABLE)
"""For a start button or script: ``unknown`` is the normal state of a button never pressed."""


def _plain(state: str | None) -> str | None:
    """``Delayed Start``, ``delayed_start`` and ``delayedstart`` alike: the spelling changed between versions."""
    return None if state is None else state.lower().replace("_", "").replace(" ", "")


class Adapter:
    """The common part: ready entity, door, power sensor."""

    ready_state: str = STATE_ON
    """The state of the ready entity that allows a remote start."""

    def __init__(self, hass: HomeAssistant, appliance: Appliance) -> None:
        self.hass = hass
        self.appliance = appliance

    def _state(self, entity_id: str | None) -> str | None:
        if entity_id is None:
            return None
        state = self.hass.states.get(entity_id)
        return state.state if state is not None else None

    def readiness(self) -> str | None:
        """None when the appliance can be started now, otherwise why not (a NOT_READY_* reason)."""
        a = self.appliance
        if a.ready_entity is not None:
            ready = self._state(a.ready_entity)
            if ready in _GONE:
                return NOT_READY_UNAVAILABLE
            if ready != self.ready_state:
                return NOT_READY_REMOTE_START_OFF
        if a.door_entity is not None:
            door = self._state(a.door_entity)
            # binary_sensor (door class): on = open; Home Connect's sensor: open/closed/locked.
            if _plain(door) in (STATE_ON, "open"):
                return NOT_READY_DOOR_OPEN
        return None

    async def async_start(self) -> None:
        """Start the appliance; raises HomeAssistantError when the integration refuses."""
        raise NotImplementedError

    def running(self) -> bool | None:
        """True when it runs, False when it does not, None when there is nothing to tell it by."""
        votes = [v for v in (self._power_running(), self._status_running()) if v is not None]
        if not votes:
            return None
        return any(votes)

    def finished(self) -> bool:
        """The appliance itself says the program is finished (only where its status tells it)."""
        return False

    def power_w(self) -> float | None:
        """The power sensor in W (a kW sensor converted), or None."""
        a = self.appliance
        if a.power_entity is None:
            return None
        state = self.hass.states.get(a.power_entity)
        if state is None or state.state in _GONE:
            return None
        try:
            watts = float(state.state)
        except ValueError:
            return None
        if state.attributes.get("unit_of_measurement") == UnitOfPower.KILO_WATT:
            watts *= 1000
        return watts

    def _power_running(self) -> bool | None:
        watts = self.power_w()
        return None if watts is None else watts > self.appliance.limits.running_w

    def _status_running(self) -> bool | None:
        return None


class HomeConnectAdapter(Adapter):
    def finished(self) -> bool:
        return _plain(self._state(self.appliance.status_entity)) == "finished"

    async def async_start(self) -> None:
        await self.hass.services.async_call(HOME_CONNECT, "start_selected_program", {"device_id": self.appliance.device_id}, blocking=True)

    def _status_running(self) -> bool | None:
        status = self._state(self.appliance.status_entity)
        if status in HOME_CONNECT_RUNNING:
            return True
        if status in HOME_CONNECT_NOT_RUNNING:
            return False
        return None


class HomeConnectLocalAdapter(Adapter):
    def readiness(self) -> str | None:
        reason = super().readiness()
        if reason is not None:
            return reason
        if self.appliance.start_entity is not None and self._state(self.appliance.start_entity) in _MISSING:
            return NOT_READY_START_UNAVAILABLE
        return None

    async def async_start(self) -> None:
        a = self.appliance
        if a.start_entity is not None:
            await self.hass.services.async_call("button", "press", {"entity_id": a.start_entity}, blocking=True)
            return
        await self.hass.services.async_call(HOME_CONNECT_LOCAL, "start_program", {"device_id": a.device_id}, blocking=True)

    def finished(self) -> bool:
        return _plain(self._state(self.appliance.status_entity)) == "finished"

    def _status_running(self) -> bool | None:
        status = _plain(self._state(self.appliance.status_entity))
        if status in HOME_CONNECT_RUNNING:
            return True
        if status in HOME_CONNECT_NOT_RUNNING:
            return False
        return None


class MieleAdapter(Adapter):
    def readiness(self) -> str | None:
        reason = super().readiness()
        if reason is not None:
            return reason
        # Miele enables its Start button only when the appliance accepts a start.
        if self._state(self.appliance.start_entity) in _MISSING:
            return NOT_READY_START_UNAVAILABLE
        return None

    async def async_start(self) -> None:
        await self.hass.services.async_call("button", "press", {"entity_id": self.appliance.start_entity}, blocking=True)


class ElectroluxAdapter(MieleAdapter):
    """Like Miele: a start button; ready is a sensor (``enabled``, ``disabled``, ``temporary_locked``, ...)."""

    ready_state = "enabled"


class MieleLanAdapter(MieleAdapter):
    """Miele@LAN: the same as Miele's own integration (Start button, Mobile start, door), over the LAN."""


class LgThinqAdapter(MieleAdapter):
    def readiness(self) -> str | None:
        reason = super().readiness()
        if reason is not None:
            return reason
        if self._power_running() is None:
            return NOT_READY_UNKNOWN_RUNNING
        return None


class PlugAdapter(Adapter):
    def readiness(self) -> str | None:
        reason = super().readiness()
        if reason is not None:
            return reason
        if self._state(self.appliance.switch_entity) in _MISSING:
            return NOT_READY_UNAVAILABLE
        return None

    async def async_start(self) -> None:
        await self.hass.services.async_call("switch", "turn_on", {"entity_id": self.appliance.switch_entity}, blocking=True)


class GenericAdapter(Adapter):
    def readiness(self) -> str | None:
        reason = super().readiness()
        if reason is not None:
            return reason
        if self._state(self.appliance.start_entity) in _MISSING:
            return NOT_READY_START_UNAVAILABLE
        return None

    async def async_start(self) -> None:
        entity_id = self.appliance.start_entity
        assert entity_id is not None
        domain = entity_id.split(".", 1)[0]
        service = "press" if domain in ("button", "input_button") else "turn_on"
        await self.hass.services.async_call(domain, service, {"entity_id": entity_id}, blocking=True)

    def _status_running(self) -> bool | None:
        status = self._state(self.appliance.status_entity)
        if status == STATE_ON:
            return True
        if status == STATE_OFF:
            return False
        return None


ADAPTER_CLASSES: Final[dict[str, type[Adapter]]] = {
    HOME_CONNECT: HomeConnectAdapter,
    HOME_CONNECT_LOCAL: HomeConnectLocalAdapter,
    MIELE: MieleAdapter,
    MIELE_LAN: MieleLanAdapter,
    ELECTROLUX: ElectroluxAdapter,
    LG_THINQ: LgThinqAdapter,
    PLUG: PlugAdapter,
    GENERIC: GenericAdapter,
}


def adapter_for(hass: HomeAssistant, appliance: Appliance) -> Adapter:
    return ADAPTER_CLASSES[appliance.adapter](hass, appliance)

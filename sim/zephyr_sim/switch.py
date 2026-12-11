from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .entity import SimEntity
from .sim import Device


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    sim = entry.runtime_data
    async_add_entities(
        [
            Flag(sim.charger, "charger", "charge", "switch_on"),
            Flag(sim.charger, "charger", "car_plugged", "plugged"),
            Flag(sim.evcc, "evcc", "car_plugged", "plugged"),
            Flag(sim.evcc, "evcc", "plan", "plan_on"),
            Flag(sim.evcc, "evcc", "battery_control", "battery_control"),
        ]
    )


class Flag(SimEntity, SwitchEntity):
    """A flag of the simulated device: the charge switch, the car plugged in, EVCC's plan."""

    def __init__(self, device: Device, which: str, key: str, attr: str) -> None:
        super().__init__(device, which, key)
        self._attr = attr

    @property
    def is_on(self) -> bool:
        return bool(getattr(self.device, self._attr))

    async def async_turn_on(self, **kwargs: Any) -> None:
        setattr(self.device, self._attr, True)
        self.device.changed()

    async def async_turn_off(self, **kwargs: Any) -> None:
        setattr(self.device, self._attr, False)
        self.device.changed()

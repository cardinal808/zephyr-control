from __future__ import annotations

from datetime import time

from homeassistant.components.time import TimeEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .entity import SimEntity
from .sim import Evcc


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    evcc = entry.runtime_data.evcc
    async_add_entities([PlanTime(evcc, "evcc", "plan_start", "plan_start"), PlanTime(evcc, "evcc", "plan_end", "plan_end")])


class PlanTime(SimEntity, TimeEntity):
    """The start or end of EVCC's planned window (smart mode with the plan on)."""

    device: Evcc

    def __init__(self, device: Evcc, which: str, key: str, attr: str) -> None:
        super().__init__(device, which, key)
        self._attr = attr

    @property
    def native_value(self) -> time:
        value: time = getattr(self.device, self._attr)
        return value

    async def async_set_value(self, value: time) -> None:
        setattr(self.device, self._attr, value)
        self.device.changed()

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .entity import SimEntity
from .sim import Evcc


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    async_add_entities([EvccMode(entry.runtime_data.evcc, "evcc", "mode")])


class EvccMode(SimEntity, SelectEntity):
    """EVCC's mode of the simulated loadpoint: off, now or smart."""

    device: Evcc

    def __init__(self, device: Evcc, which: str, key: str) -> None:
        super().__init__(device, which, key)
        self._attr_options = ["off", "now", "smart"]

    @property
    def current_option(self) -> str:
        return self.device.mode

    async def async_select_option(self, option: str) -> None:
        self.device.mode = option
        self.device.changed()

"""Shared base: an entity of the simulated charger or the simulated EVCC."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .sim import Device


class SimEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, device: Device, which: str, key: str) -> None:
        self.device = device
        self._attr_translation_key = key
        self._attr_unique_id = f"{which}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, which)}, name="Sim laadpaal" if which == "charger" else "Sim EVCC", model="simulator"
        )

    async def async_added_to_hass(self) -> None:
        self.device.listeners.append(self.async_write_ha_state)
        self.async_on_remove(lambda: self.device.listeners.remove(self.async_write_ha_state))

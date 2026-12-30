"""The switch *Shadow mode*: plan everything, switch nothing (shadow.py)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .const import DOMAIN

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([ShadowSwitch(entry)])


class ShadowSwitch(SwitchEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "shadow"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_should_poll = False

    def __init__(self, entry: ZephyrControlConfigEntry) -> None:
        self._shadow = entry.runtime_data.shadow
        self._attr_unique_id = f"{entry.entry_id}_shadow"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="ZEPHYR Control", entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._shadow.add_listener(self.async_write_ha_state))

    @property
    def is_on(self) -> bool:
        return self._shadow.on

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._shadow.set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._shadow.set(False)

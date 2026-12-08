"""The link with ZEPHYR as a sensor: ok, missing, too old, unsupported or error."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .const import DOMAIN
from .link import STATES


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([ZephyrLinkSensor(entry)])


class ZephyrLinkSensor(SensorEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "zephyr_link"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_should_poll = False

    def __init__(self, entry: ZephyrControlConfigEntry) -> None:
        self._link = entry.runtime_data.link
        self._attr_options = list(STATES)
        self._attr_unique_id = f"{entry.entry_id}_zephyr_link"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="ZEPHYR Control", entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._link.async_add_listener(self.async_write_ha_state))

    @property
    def native_value(self) -> str:
        return self._link.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"api_version": self._link.api_version, "zephyr_version": self._link.zephyr_version, "features": list(self._link.features)}

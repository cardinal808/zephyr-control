"""The device of an appliance in Control, shared by its sensor and buttons."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .runner import ApplianceRunner


class ApplianceEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, runner: ApplianceRunner, key: str) -> None:
        self.runner = runner
        appliance = runner.appliance
        self._attr_translation_key = key
        self._attr_unique_id = f"{appliance.id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, appliance.id)}, name=appliance.name, model=appliance.kind)

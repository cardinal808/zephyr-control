"""The device of an appliance in Control, shared by its sensor and buttons."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity import Entity

from .charger_runner import ChargerRunner
from .climate_runner import ClimateRunner
from .const import DOMAIN
from .evcc_runner import EvccRunner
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


class ChargerEntity(Entity):
    """An entity of the EV charger's device in Control (C4)."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, runner: ChargerRunner, key: str) -> None:
        self.runner = runner
        charger = runner.charger
        self._attr_translation_key = key
        self._attr_unique_id = f"{charger.id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, charger.id)}, name=charger.name, model="ev_charger")

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.runner.async_add_listener(self.async_write_ha_state))


class ClimateBoostEntity(Entity):
    """An entity of a boosted airco or heat pump in Control (C6a)."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, runner: ClimateRunner, key: str) -> None:
        self.runner = runner
        climate = runner.climate
        self._attr_translation_key = key
        self._attr_unique_id = f"{climate.id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, climate.id)}, name=climate.name, model=climate.kind)

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.runner.async_add_listener(self.async_write_ha_state))


class EvccEntity(Entity):
    """An entity of a charger EVCC drives; Control only reads it."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, runner: EvccRunner, key: str) -> None:
        self.runner = runner
        source = runner.source
        self._attr_translation_key = key
        self._attr_unique_id = f"{source.id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, source.id)}, name=source.name, model="evcc")

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.runner.async_add_listener(self.async_write_ha_state))

"""The link with ZEPHYR as a sensor, and per appliance the state of its run (C3)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory, UnitOfElectricCurrent, UnitOfPower
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .climate_runner import ClimateRunner
from .const import APPLIANCE_STATES, CLIMATE_STATES, DOMAIN, EV_STATES, EVCC_STATES, REQUESTS
from .entity import ApplianceEntity, ChargerEntity, ClimateBoostEntity, EvccEntity
from .evcc_runner import EvccRunner
from .link import STATES
from .runner import ApplianceRunner

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([ZephyrLinkSensor(entry)])
    for subentry_id, runner in entry.runtime_data.runners.items():
        async_add_entities([ApplianceStateSensor(runner)], config_subentry_id=subentry_id)
    for subentry_id, charger in entry.runtime_data.chargers.items():
        async_add_entities([ChargerStateSensor(charger)], config_subentry_id=subentry_id)
        if charger.charger.follows_solar:  # with *Wants solar* (binary_sensor.py): what the charger needs to start
            async_add_entities([SolarStartPowerSensor(charger)], config_subentry_id=subentry_id)
        if charger.charger.automation:  # what the user's automation follows (#58)
            async_add_entities(
                [ChargeRequestSensor(charger), WantedCurrentSensor(charger), WantedPhasesSensor(charger)], config_subentry_id=subentry_id
            )
    for subentry_id, evcc in entry.runtime_data.evcc.items():
        async_add_entities([EvccStateSensor(evcc)], config_subentry_id=subentry_id)
    for subentry_id, climate in entry.runtime_data.climates.items():
        async_add_entities([ClimateStateSensor(climate)], config_subentry_id=subentry_id)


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


class ApplianceStateSensor(ApplianceEntity, SensorEntity):
    """Idle, planned, waiting, starting, running, done, failed or shadow; with the why and the times."""

    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, runner: ApplianceRunner) -> None:
        super().__init__(runner, "appliance_state")
        self._attr_options = list(APPLIANCE_STATES)

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.runner.async_add_listener(self.async_write_ha_state))

    @property
    def native_value(self) -> str:
        return self.runner.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.runner.as_dict()
        data.pop("state")
        data["mode"] = self.runner.appliance.mode
        return data


class ChargerStateSensor(ChargerEntity, SensorEntity):
    """No car, connected, charging, done or blocked; with the goal, the plan and why."""

    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "charger_state")
        self._attr_options = list(EV_STATES)

    @property
    def native_value(self) -> str:
        return self.runner.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.runner.as_dict()
        data.pop("state")
        return data


class SolarStartPowerSensor(ChargerEntity, SensorEntity):
    """The surplus the charger needs to start on the sun (W): its minimum current on the phases it would use."""

    _attr_device_class = SensorDeviceClass.POWER
    _attr_native_unit_of_measurement = UnitOfPower.WATT
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "solar_start_power")

    @property
    def native_value(self) -> int:
        return self.runner.solar_start_w()


class ChargeRequestSensor(ChargerEntity, SensorEntity):
    """What Control asks of the user's automation: off, charge (from the grid or the plan) or solar."""

    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "charge_request")
        self._attr_options = list(REQUESTS)

    @property
    def native_value(self) -> str | None:
        return self.runner.request()


class WantedCurrentSensor(ChargerEntity, SensorEntity):
    """The current per phase Control wants (A); 0 when it asks for nothing."""

    _attr_device_class = SensorDeviceClass.CURRENT
    _attr_native_unit_of_measurement = UnitOfElectricCurrent.AMPERE

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "target_current")

    @property
    def native_value(self) -> float | None:
        value = self.runner.as_dict()["target_current"]
        return float(value) if value is not None else None


class WantedPhasesSensor(ChargerEntity, SensorEntity):
    """1 when Control wants one phase (little sun, or the grid), else the charger's phases."""

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "target_phases")

    @property
    def native_value(self) -> int | None:
        value = self.runner.as_dict()["target_phases"]
        return int(value) if value is not None else None


class ClimateStateSensor(ClimateBoostEntity, SensorEntity):
    """Idle, planned, boosting, blocked, shadow or off; with the setpoints, the plan and why."""

    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, runner: ClimateRunner) -> None:
        super().__init__(runner, "climate_state")
        self._attr_options = list(CLIMATE_STATES)

    @property
    def native_value(self) -> str:
        return self.runner.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.runner.as_dict()
        data.pop("state")
        return data


class EvccStateSensor(EvccEntity, SensorEntity):
    """What EVCC does with the charger, and what Control reported to ZEPHYR."""

    _attr_device_class = SensorDeviceClass.ENUM

    def __init__(self, runner: EvccRunner) -> None:
        super().__init__(runner, "evcc_state")
        self._attr_options = list(EVCC_STATES)

    @property
    def native_value(self) -> str:
        return self.runner.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.runner.as_dict()
        data.pop("state")
        return data

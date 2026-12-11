from __future__ import annotations

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, UnitOfEnergy, UnitOfPower
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .entity import SimEntity
from .sim import Device


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    sim = entry.runtime_data
    entities: list[SensorEntity] = []
    for which, device in (("charger", sim.charger), ("evcc", sim.evcc)):
        entities += [Power(device, which, "power"), Energy(device, which, "energy"), Soc(device, which, "car_soc")]
    async_add_entities(entities)


class Power(SimEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.POWER
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = UnitOfPower.WATT

    @property
    def native_value(self) -> float:
        return round(self.device.power_w)


class Energy(SimEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENERGY
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_native_unit_of_measurement = UnitOfEnergy.KILO_WATT_HOUR

    @property
    def native_value(self) -> float:
        return round(self.device.energy_kwh, 3)


class Soc(SimEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.BATTERY
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = PERCENTAGE

    def __init__(self, device: Device, which: str, key: str) -> None:
        super().__init__(device, which, key)

    @property
    def native_value(self) -> float:
        return round(self.device.car.soc, 1)

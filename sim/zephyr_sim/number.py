from __future__ import annotations

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, UnitOfElectricCurrent, UnitOfEnergy
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .entity import SimEntity
from .sim import Device


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    sim = entry.runtime_data
    async_add_entities(
        [
            Value(sim.charger, "charger", "current", "current_a", 6, 16, 1, UnitOfElectricCurrent.AMPERE),
            Value(sim.charger, "charger", "phases", "phases", 1, 3, 2, None),
            Value(sim.charger, "charger", "car_battery", "car.battery_kwh", 10, 120, 1, UnitOfEnergy.KILO_WATT_HOUR),
            Value(sim.charger, "charger", "car_soc_set", "car.soc", 0, 100, 1, PERCENTAGE),
            Value(sim.evcc, "evcc", "target_soc", "target_soc", 20, 100, 5, PERCENTAGE),
            Value(sim.evcc, "evcc", "max_current", "max_a", 6, 16, 1, UnitOfElectricCurrent.AMPERE),
            Value(sim.evcc, "evcc", "car_soc_set", "car.soc", 0, 100, 1, PERCENTAGE),
        ]
    )


class Value(SimEntity, NumberEntity):
    """A setting of the simulated device; ZEPHYR Control writes *current* like a real charger's."""

    _attr_mode = NumberMode.BOX

    def __init__(self, device: Device, which: str, key: str, attr: str, low: float, high: float, step: float, unit: str | None) -> None:
        super().__init__(device, which, key)
        self._path = attr.split(".")
        self._attr_native_min_value, self._attr_native_max_value, self._attr_native_step = low, high, step
        self._attr_native_unit_of_measurement = unit

    def _owner(self) -> object:
        owner: object = self.device
        for part in self._path[:-1]:
            owner = getattr(owner, part)
        return owner

    @property
    def native_value(self) -> float:
        return float(getattr(self._owner(), self._path[-1]))

    async def async_set_native_value(self, value: float) -> None:
        name = self._path[-1]
        setattr(self._owner(), name, int(value) if name == "phases" else float(value))
        self.device.changed()

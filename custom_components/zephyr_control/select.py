"""The EV charger's mode: plan, charge now, solar only, don't charge (C4)."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .climate_runner import ClimateRunner
from .const import BOOST_MODES, CHARGE_MODES
from .entity import ChargerEntity, ClimateBoostEntity

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.chargers.items():
        selects: list[SelectEntity] = [] if runner.charger.external else [ChargerModeSelect(runner)]
        if runner.cars:
            selects.append(ChargerCarSelect(runner))
        async_add_entities(selects, config_subentry_id=subentry_id)
    for subentry_id, climate in entry.runtime_data.climates.items():
        async_add_entities([BoostModeSelect(climate)], config_subentry_id=subentry_id)


class ChargerModeSelect(ChargerEntity, SelectEntity):
    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "charge_mode")
        self._attr_options = list(CHARGE_MODES)

    @property
    def current_option(self) -> str:
        return self.runner.mode

    async def async_select_option(self, option: str) -> None:
        await self.runner.async_set_mode(option)


class BoostModeSelect(ClimateBoostEntity, SelectEntity):
    def __init__(self, runner: ClimateRunner) -> None:
        super().__init__(runner, "boost_mode")
        self._attr_options = list(BOOST_MODES)

    @property
    def current_option(self) -> str:
        return self.runner.mode

    async def async_select_option(self, option: str) -> None:
        await self.runner.async_set_mode(option)


class ChargerCarSelect(ChargerEntity, SelectEntity):
    """Which car is at this charger (C9)."""

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "car")
        self._by_name = {car.name: car.id for car in runner.cars.values()}
        self._attr_options = list(self._by_name)

    @property
    def current_option(self) -> str | None:
        car = self.runner.car
        return car.name if car is not None else None

    async def async_select_option(self, option: str) -> None:
        await self.runner.async_set_car(self._by_name.get(option))

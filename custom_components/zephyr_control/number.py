"""The EV charger's goal for this session: kWh to add, or the % to reach with a SOC sensor (C4)."""

from __future__ import annotations

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .entity import ChargerEntity

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.chargers.items():
        async_add_entities([ChargeGoalNumber(runner)], config_subentry_id=subentry_id)


class ChargeGoalNumber(ChargerEntity, NumberEntity):
    _attr_mode = NumberMode.BOX

    def __init__(self, runner: ChargerRunner) -> None:
        soc = runner.uses_soc()
        super().__init__(runner, "goal_soc" if soc else "goal_kwh")
        self._attr_native_unit_of_measurement = "%" if soc else "kWh"
        self._attr_native_min_value = 10 if soc else 1
        self._attr_native_max_value = 100 if soc else 150
        self._attr_native_step = 5 if soc else 1

    @property
    def native_value(self) -> float:
        session = self.runner.session
        if session is not None:
            return session.target
        charger = self.runner.charger
        return float(charger.target_soc if self.runner.uses_soc() else charger.target_kwh)

    async def async_set_native_value(self, value: float) -> None:
        await self.runner.async_set_goal(target=value)

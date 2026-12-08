"""The EV charger's mode: plan, charge now, solar only, don't charge (C4)."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .const import CHARGE_MODES
from .entity import ChargerEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.chargers.items():
        async_add_entities([ChargerModeSelect(runner)], config_subentry_id=subentry_id)


class ChargerModeSelect(ChargerEntity, SelectEntity):
    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "charge_mode")
        self._attr_options = list(CHARGE_MODES)

    @property
    def current_option(self) -> str:
        return self.runner.mode

    async def async_select_option(self, option: str) -> None:
        await self.runner.async_set_mode(option)

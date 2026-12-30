"""The EV charger's goal for this session: ready by (C4)."""

from __future__ import annotations

from datetime import time

from homeassistant.components.time import TimeEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .entity import ChargerEntity

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.chargers.items():
        async_add_entities([ReadyByTime(runner)], config_subentry_id=subentry_id)


class ReadyByTime(ChargerEntity, TimeEntity):
    """This session's *ready by*; without a car the default of the next session."""

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "ready_by")

    @property
    def native_value(self) -> time:
        session = self.runner.session
        if session is None:
            return self.runner.charger.ready_by
        local = dt_util.as_local(session.ready_by)
        return time(local.hour, local.minute)

    async def async_set_value(self, value: time) -> None:
        await self.runner.async_set_goal(ready_by=value)

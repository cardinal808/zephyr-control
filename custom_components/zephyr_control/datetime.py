"""The EV charger's goal for this session as a date and time: a later day for one session."""

from __future__ import annotations

from datetime import datetime

from homeassistant.components.datetime import DateTimeEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner, _next
from .entity import ChargerEntity

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.chargers.items():
        async_add_entities([ReadyByDateTime(runner)], config_subentry_id=subentry_id)


class ReadyByDateTime(ChargerEntity, DateTimeEntity):
    """This session's *ready by* with its date; without a car the next moment of the default.

    Set it to a later day for this session only (up to the end of ZEPHYR's plan); the next session
    gets the time from the settings again.
    """

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "ready_by_date")

    @property
    def native_value(self) -> datetime:
        session = self.runner.session
        return session.ready_by if session is not None else _next(self.runner.charger.ready_by)

    @property
    def extra_state_attributes(self) -> dict[str, str]:
        return {"latest": self.runner.latest_ready_by().isoformat()}

    async def async_set_value(self, value: datetime) -> None:
        await self.runner.async_set_goal(ready_by=value)

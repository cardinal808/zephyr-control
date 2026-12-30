"""Per EV charger: *Wants solar* — the car is plugged in and the charger follows the sun by itself.

For ZEPHYR's battery: with this sensor as the condition of its *solar charging of the car*, ZEPHYR
leaves the surplus to the charger instead of charging the battery with it, so the charger sees
enough to start. Off when Control steers the current itself (it already counts the battery's share
of the sun), when the car is full or at its goal, or for a charger the car's app steers. The
attribute ``start_power`` is the surplus the charger needs to start (W), also its own sensor.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_state_change_event

from . import ZephyrControlConfigEntry
from .charger_runner import ChargerRunner
from .entity import ChargerEntity

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, charger in entry.runtime_data.chargers.items():
        if charger.charger.follows_solar:
            async_add_entities([WantsSolarSensor(charger)], config_subentry_id=subentry_id)


class WantsSolarSensor(ChargerEntity, BinarySensorEntity):
    """On: the car wants the sun now, by the charger's own solar mode."""

    def __init__(self, runner: ChargerRunner) -> None:
        super().__init__(runner, "wants_solar")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        c = self.runner.charger
        watched = [e for e in (c.charge_switch, c.connected_entity, self.runner.soc_entity()) if e]
        if watched:
            self.async_on_remove(async_track_state_change_event(self.hass, watched, self._changed))

    @callback
    def _changed(self, _event: Event[EventStateChangedData]) -> None:
        self.async_write_ha_state()

    @property
    def is_on(self) -> bool:
        return self.runner.wants_solar()[0]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"reason": self.runner.wants_solar()[1], "start_power": self.runner.solar_start_w()}

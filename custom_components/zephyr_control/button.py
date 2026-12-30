"""Per appliance: Plan (ask ZEPHYR), Start now, Cancel (SPEC-zephyr-control C3)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ZephyrControlConfigEntry
from .entity import ApplianceEntity
from .runner import ApplianceRunner

# Control writes on its own schedule and HA polls nothing here: no limit on parallel updates.
PARALLEL_UPDATES = 0

BUTTONS: dict[str, Callable[[ApplianceRunner], Awaitable[None]]] = {
    "plan": ApplianceRunner.async_plan,
    "start_now": ApplianceRunner.async_start_now,
    "cancel": ApplianceRunner.async_cancel,
}


async def async_setup_entry(
    hass: HomeAssistant, entry: ZephyrControlConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    for subentry_id, runner in entry.runtime_data.runners.items():
        async_add_entities([ApplianceButton(runner, key) for key in BUTTONS], config_subentry_id=subentry_id)


class ApplianceButton(ApplianceEntity, ButtonEntity):
    async def async_press(self) -> None:
        await BUTTONS[self._attr_translation_key or ""](self.runner)

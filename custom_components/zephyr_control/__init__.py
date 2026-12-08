"""ZEPHYR Control: starts appliances and drives an EV charger at the moments ZEPHYR plans.

ZEPHYR plans (prices, solar, batteries, grid limits); Control carries out, per brand. They meet
only in ZEPHYR's contract (its docs/API.md). This first release checks that contract
(SPEC-zephyr-control C1); the appliances follow.
"""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .appliances import Appliance, appliances_of
from .link import ZephyrLink

PLATFORMS: list[Platform] = [Platform.SENSOR]


@dataclass
class ControlRuntime:
    link: ZephyrLink
    appliances: dict[str, Appliance]


type ZephyrControlConfigEntry = ConfigEntry[ControlRuntime]


async def async_setup_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    link = ZephyrLink(hass)
    entry.runtime_data = ControlRuntime(link, appliances_of(entry))
    entry.async_on_unload(link.async_start())
    # An appliance added, changed or removed (subentries) reloads Control with the new set.
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def _async_reload(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> None:
    hass.config_entries.async_schedule_reload(entry.entry_id)

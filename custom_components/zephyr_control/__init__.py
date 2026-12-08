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

from .link import ZephyrLink

PLATFORMS: list[Platform] = [Platform.SENSOR]


@dataclass
class ControlRuntime:
    link: ZephyrLink


type ZephyrControlConfigEntry = ConfigEntry[ControlRuntime]


async def async_setup_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    link = ZephyrLink(hass)
    entry.runtime_data = ControlRuntime(link)
    entry.async_on_unload(link.async_start())
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)

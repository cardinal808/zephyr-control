"""ZEPHYR Control: starts appliances and drives an EV charger at the moments ZEPHYR plans.

ZEPHYR plans (prices, solar, batteries, grid limits); Control carries out, per brand. They meet
only in ZEPHYR's contract (its docs/API.md). Control checks that contract (C1), holds the
appliances the user sets up here (C2), starts them at the planned moment (C3, runner.py) and serves
the panel (C8, websocket_api.py).
"""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .appliances import Appliance, appliances_of
from .const import SIGNAL_UPDATE, STORAGE_KEY, STORAGE_VERSION
from .link import ZephyrLink
from .runner import ApplianceRunner
from .websocket_api import async_register_commands

PLATFORMS: list[Platform] = [Platform.BUTTON, Platform.SENSOR]


@dataclass
class ControlRuntime:
    link: ZephyrLink
    appliances: dict[str, Appliance]
    runners: dict[str, ApplianceRunner]
    store: Store[dict[str, dict[str, str]]]


type ZephyrControlConfigEntry = ConfigEntry[ControlRuntime]


async def async_setup_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    async_register_commands(hass)
    link = ZephyrLink(hass)
    appliances = appliances_of(entry)
    # What a run leaves behind over a restart: when it last finished (for the panel).
    store: Store[dict[str, dict[str, str]]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    kept = await store.async_load() or {}

    @callback
    def finished(runner: ApplianceRunner) -> None:
        if runner.last_finished is not None:
            kept[runner.appliance.id] = {"last_finished": runner.last_finished.isoformat()}
            store.async_delay_save(lambda: {k: v for k, v in kept.items() if k in appliances}, 10)

    runners = {
        sid: ApplianceRunner(hass, link, appliance, dt_util.parse_datetime(kept.get(sid, {}).get("last_finished", "")), finished)
        for sid, appliance in appliances.items()
    }
    entry.runtime_data = ControlRuntime(link, appliances, runners, store)
    entry.async_on_unload(link.async_start())
    entry.async_on_unload(link.async_add_listener(lambda: async_dispatcher_send(hass, SIGNAL_UPDATE)))
    for runner in runners.values():
        entry.async_on_unload(runner.async_start())
    # An appliance added, changed or removed (subentries) reloads Control with the new set.
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_dispatcher_send(hass, SIGNAL_UPDATE)  # a reload: the panel gets the new set of appliances
    # The panel (C8): shown while Control is loaded; a reload keeps it.
    from .panel import async_register_panel

    await async_register_panel(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    if entry.disabled_by is not None:
        # Disabled: the panel goes too (C8). A plain reload keeps it.
        from .panel import async_remove_panel

        async_remove_panel(hass)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> None:
    """Control removed: the panel goes too (C8)."""
    from .panel import async_remove_panel

    async_remove_panel(hass)


async def _async_reload(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> None:
    hass.config_entries.async_schedule_reload(entry.entry_id)

"""ZEPHYR Control: starts appliances and drives an EV charger at the moments ZEPHYR plans.

ZEPHYR plans (prices, solar, batteries, grid limits); Control carries out, per brand. They meet
only in ZEPHYR's contract (its docs/API.md). Control checks that contract (C1), holds the
appliances the user sets up here (C2), starts them at the planned moment (C3, runner.py) and serves
the panel (C8, websocket_api.py).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .activity_log import ActivityLog
from .appliances import Appliance, appliances_of
from .cars import Car, cars_of
from .charger_runner import ChargerRunner
from .chargers import chargers_of
from .climate_runner import ClimateRunner
from .climates import climates_of
from .const import (
    CHARGER_STORAGE_KEY,
    CLIMATE_STORAGE_KEY,
    DOMAIN,
    LOAD_EV,
    LOGGER,
    SETTINGS_STORAGE_KEY,
    SHADOW,
    SIGNAL_UPDATE,
    STORAGE_KEY,
    STORAGE_VERSION,
)
from .consumers import async_get_appliances, async_get_consumers, is_ours
from .counters import counter_problem
from .evcc import evcc_sources_of
from .evcc_runner import EvccRunner
from .grid_share import GridShare
from .importer import async_take_over, async_tell
from .link import ZephyrLink
from .overview import Overview
from .previews import Previews
from .registered import Registrations, async_remove_all
from .runner import ApplianceRunner
from .shadow import Shadow
from .websocket_api import async_register_commands
from .zephyr_appliances import async_add_missing

PLATFORMS: list[Platform] = [
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.DATETIME,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SENSOR,
    Platform.SWITCH,
    Platform.TIME,
]


@dataclass
class ControlRuntime:
    link: ZephyrLink
    appliances: dict[str, Appliance]
    runners: dict[str, ApplianceRunner]
    store: Store[dict[str, dict[str, str]]]
    chargers: dict[str, ChargerRunner]
    overview: Overview
    log: ActivityLog
    evcc: dict[str, EvccRunner]
    climates: dict[str, ClimateRunner]
    cars: dict[str, Car]
    shadow: Shadow
    unusable_chargers: dict[str, str] = field(default_factory=dict)
    """Chargers whose settings Control cannot use: subentry id → why (shown in the panel and in Repairs)."""


type ZephyrControlConfigEntry = ConfigEntry[ControlRuntime]


async def async_setup_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> bool:
    async_register_commands(hass)
    link = ZephyrLink(hass)
    appliances = appliances_of(entry)
    # What a run leaves behind over a restart: when it last finished (for the panel).
    store: Store[dict[str, dict[str, str]]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    # Shadow mode for all devices (plan, switch nothing), kept over a restart.
    settings_store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, SETTINGS_STORAGE_KEY)
    settings = await settings_store.async_load() or {}

    def save_shadow(on: bool) -> None:
        settings[SHADOW] = on
        settings_store.async_delay_save(lambda: dict(settings), 1)

    shadow = Shadow(bool(settings.get(SHADOW, False)), save_shadow)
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
    # The EV charger (C4): its mode and the session over a restart.
    charger_store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, CHARGER_STORAGE_KEY)
    charger_kept = await charger_store.async_load() or {}

    def saver(charger_id: str) -> Callable[[dict[str, Any]], None]:
        def save(data: dict[str, Any]) -> None:
            charger_kept[charger_id] = data
            charger_store.async_delay_save(lambda: dict(charger_kept), 5)

        return save

    # C9: more chargers share the grid room and the user's cars; the first keeps the load id it always had.
    cars = cars_of(entry)
    share = GridShare()
    unusable: dict[str, str] = {}
    chargers = {
        sid: ChargerRunner(
            hass,
            link,
            charger,
            charger_kept.get(sid),
            saver(sid),
            cars=cars,
            share=share,
            load=LOAD_EV if index == 0 else f"{LOAD_EV}_{sid[-6:].lower()}",
        )
        for index, (sid, charger) in enumerate(chargers_of(entry, unusable).items())
    }
    # A charger with settings Control cannot use: a repair says which and why (else it is just missing).
    for sid, subentry in entry.subentries.items():
        issue = f"charger_unusable_{sid}"
        if sid in unusable:
            ir.async_create_issue(
                hass,
                DOMAIN,
                issue,
                is_fixable=False,
                severity=ir.IssueSeverity.ERROR,
                translation_key="charger_unusable",
                translation_placeholders={"name": subentry.title, "error": unusable[sid]},
            )
        else:
            ir.async_delete_issue(hass, DOMAIN, issue)
    # The panel's overview (C8): ZEPHYR's prices and solar per quarter, and what Control did today.
    overview = Overview(hass, link)
    log = ActivityLog(hass)
    await log.async_load()
    previews = Previews(hass)
    """ZEPHYR's proposals, shared by all browsers: one at a time, kept 5 minutes."""
    for runner in runners.values():
        runner.log, runner.overview = log, overview
        runner.previews = previews
    for charger_runner in chargers.values():
        charger_runner.log, charger_runner.overview = log, overview
    # EVCC drives a charger; Control reads it and reports its plan to ZEPHYR (read only).
    evcc = {sid: EvccRunner(hass, link, source) for sid, source in evcc_sources_of(entry).items()}
    # Heating and cooling (C6a): the boost state (setpoint to put back) over a restart.
    climate_store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, CLIMATE_STORAGE_KEY)
    climate_kept = await climate_store.async_load() or {}

    def climate_saver(climate_id: str) -> Callable[[dict[str, Any]], None]:
        def save(data: dict[str, Any]) -> None:
            climate_kept[climate_id] = data
            climate_store.async_delay_save(lambda: dict(climate_kept), 2)

        return save

    async def climate_flush() -> None:
        await climate_store.async_save(dict(climate_kept))

    climates = {
        sid: ClimateRunner(hass, link, climate, climate_kept.get(sid), climate_saver(sid), climate_flush)
        for sid, climate in climates_of(entry).items()
    }
    for runner in runners.values():
        runner.shadow = shadow
    for charger_runner in chargers.values():
        charger_runner.shadow = shadow
    for climate_runner in climates.values():
        climate_runner.shadow = shadow
        climate_runner.log = log
        climate_runner.overview = overview
    shadow.add_listener(lambda: async_dispatcher_send(hass, SIGNAL_UPDATE))
    # The loads Control made in ZEPHYR: kept, and taken out when their device is gone.
    registrations = await Registrations.async_load(hass)
    meters: dict[str, tuple[str | None, str]] = {}
    """Device → (its kWh counter, the load id Control asks for), for the clean-up at start."""
    for charger_runner in chargers.values():
        charger_runner.registrations = registrations
        meters[charger_runner.charger.id] = (charger_runner.charger.energy_entity, charger_runner.load)
    for evcc_runner in evcc.values():
        evcc_runner.registrations = registrations
        meters[evcc_runner.source.id] = (evcc_runner.source.energy_entity, evcc_runner.load)
    for climate_runner in climates.values():
        climate_runner.registrations = registrations
        meters[climate_runner.climate.id] = (climate_runner.climate.energy_entity, climate_runner.load)
    entry.runtime_data = ControlRuntime(link, appliances, runners, store, chargers, overview, log, evcc, climates, cars, shadow, unusable)
    entry.async_on_unload(overview.async_start())
    entry.async_on_unload(previews.async_start())
    entry.async_on_unload(link.async_start())
    entry.async_on_unload(link.async_add_listener(lambda: async_dispatcher_send(hass, SIGNAL_UPDATE)))
    clean_up = _clean_up_once(hass, entry, link, registrations, meters)
    entry.async_on_unload(link.async_add_listener(clean_up))
    clean_up()
    for runner in runners.values():
        entry.async_on_unload(runner.async_start())
    for charger_runner in chargers.values():
        entry.async_on_unload(charger_runner.async_start())
    for evcc_runner in evcc.values():
        evcc_runner.overview = overview
        entry.async_on_unload(evcc_runner.async_start())
    for climate_runner in climates.values():
        entry.async_on_unload(climate_runner.async_start())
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
    # A reload reads the store again at once: what to put back after a boost must be on disk by then.
    for climate_runner in entry.runtime_data.climates.values():
        await climate_runner.async_save_now()
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> None:
    """Control removed: the panel goes too (C8), and the loads it made in ZEPHYR."""
    from .panel import async_remove_panel

    async_remove_panel(hass)
    await async_remove_all(hass)


def _clean_up_once(
    hass: HomeAssistant,
    entry: ZephyrControlConfigEntry,
    link: ZephyrLink,
    registrations: Registrations,
    meters: dict[str, tuple[str | None, str]],
) -> Callable[[], None]:
    """Once ZEPHYR can take loads: out with the loads of devices that are gone or whose counter does not fit."""
    done = False

    @callback
    def check() -> None:
        nonlocal done
        if done or not link.has("register_load"):
            return
        done = True
        hass.async_create_task(_clean_up(hass, entry, link, registrations, meters), f"{DOMAIN}: clean up loads in ZEPHYR")

    return check


async def _clean_up(
    hass: HomeAssistant,
    entry: ZephyrControlConfigEntry,
    link: ZephyrLink,
    registrations: Registrations,
    meters: dict[str, tuple[str | None, str]],
) -> None:
    keep = {owner for owner, (counter, _) in meters.items() if counter and counter_problem(hass, counter) is None}
    await registrations.async_clean_up(keep)
    for owner, (counter, load) in meters.items():
        if counter and owner not in keep:
            await registrations.async_unregister(load)  # made by an earlier version, before the list was kept
    # With ZEPHYR's list: any load of Control's that no device here uses any more (also from older versions).
    consumers = await async_get_consumers(hass, link.has("list_consumers"))
    in_use = {meters[owner][1] for owner in keep} | set(registrations.loads.values())
    for consumer in consumers or []:
        if is_ours(consumer) and consumer["id"] not in in_use:
            await registrations.async_unregister(consumer["id"])
    # ZEPHYR's own aircos, heat pumps and boilers that Control can steer: taken over (a reload follows).
    appliances = await async_get_appliances(hass, link.has("list_appliances"))
    if consumers is None and appliances is None:
        return
    names = await async_take_over(hass, entry, consumers or [], appliances)
    if names:
        await async_tell(hass, names)
    # Control's appliances that ZEPHYR does not know (no plug or meter there): add them to ZEPHYR.
    added = await async_add_missing(hass, entry, link, appliances)
    if added:
        LOGGER.info("Added to ZEPHYR: %s", ", ".join(added))


async def _async_reload(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> None:
    hass.config_entries.async_schedule_reload(entry.entry_id)

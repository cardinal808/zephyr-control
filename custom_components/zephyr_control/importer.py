"""Devices ZEPHYR knows and Control can drive are taken over (feature list_consumers).

ZEPHYR's own large consumers (``registered: false``) with an entity Control can steer become
heating or cooling devices in Control:

| ZEPHYR ``kind`` | entity | in Control |
|---|---|---|
| ``airco``, ``heat_pump`` | ``climate.*`` | the same kind, steered by its setpoint |
| ``boiler_electric``, ``boiler_heatpump`` | ``water_heater.*`` | a boiler, by its setpoint |

With ZEPHYR's counter (so ``register_load`` uses that consumer, no second one) and its power
meter. A device taken over starts in boost mode *shadow*: it shows what it would do until the user
picks *plan*. One the user removes in Control is not taken over again. Not taken over: a charger
(Control needs its charger's integration), a Quooker or *other* (nothing to steer), and planned
appliances without a brand device or a plug.

Planned appliances (``zephyr.get_appliances``, with their entities since ZEPHYR 0.8.57x) become
appliances in Control, in mode *shadow*:

- a brand device (the HA device of its power sensor belongs to Home Connect, Miele, Electrolux or
  LG ThinQ): that adapter, with the entities Control finds on the device as when adding one;
- else a plug (a switch and a power sensor): the adapter *plug*;
- else nothing (Control could not start it).
"""

from __future__ import annotations

import asyncio
from types import MappingProxyType
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry, ConfigEntryState, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.storage import Store
from homeassistant.helpers.translation import async_get_translations

from .appliances import ApplianceConfigError, validate, zephyr_name_taken
from .assumed import is_assumed
from .const import (
    AIRCO,
    BOILER,
    CONF_ADAPTER,
    CONF_CLIMATE,
    CONF_CONTROL,
    CONF_DEVICE,
    CONF_ENERGY,
    CONF_KIND,
    CONF_MODE,
    CONF_POWER,
    CONF_SWITCH,
    CONF_ZEPHYR_APPLIANCE,
    CONF_ZEPHYR_CONSUMER,
    CONTROL_CLIMATE,
    CONTROL_WATER,
    DOMAIN,
    ELECTROLUX,
    HEAT_PUMP,
    HOME_CONNECT,
    HOME_CONNECT_LOCAL,
    IMPORTED_STORAGE_KEY,
    KINDS,
    LG_THINQ,
    LOGGER,
    MIELE,
    MIELE_LAN,
    MODE_SHADOW,
    PLUG,
    STORAGE_VERSION,
    SUBENTRY_APPLIANCE,
    SUBENTRY_CLIMATE,
)
from .counters import counter_problem

_KINDS: dict[str, tuple[str, str, str]] = {
    AIRCO: (AIRCO, CONTROL_CLIMATE, "climate."),
    HEAT_PUMP: (HEAT_PUMP, CONTROL_CLIMATE, "climate."),
    "boiler_electric": (BOILER, CONTROL_WATER, "water_heater."),
    "boiler_heatpump": (BOILER, CONTROL_WATER, "water_heater."),
}
"""ZEPHYR kind → (kind in Control, how it is steered, the entity it needs)."""


def climate_skip(hass: HomeAssistant, consumer: dict[str, Any]) -> str | None:
    """Why Control does not take a ZEPHYR consumer over (for the diagnostics), or None when it can."""
    if consumer.get("registered"):
        return "registered"  # made by an integration (Control itself, or another one): not the user's device here
    kind = _KINDS.get(str(consumer.get("kind")))
    if kind is None:
        return "not_steerable"  # a charger, a Quooker, other
    entity = consumer.get("climate_entity")
    if not isinstance(entity, str) or not entity.startswith(kind[2]) or hass.states.get(entity) is None:
        return "no_entity"
    if is_assumed(hass, entity):
        return "assumed_state"  # infrared: refused for now (assumed.py)
    return None


def climate_data(hass: HomeAssistant, consumer: dict[str, Any]) -> dict[str, Any] | None:
    """The subentry data for a ZEPHYR consumer, or None when Control cannot drive it."""
    if climate_skip(hass, consumer) is not None:
        return None
    kind = _KINDS[str(consumer.get("kind"))]
    entity = consumer["climate_entity"]
    data: dict[str, Any] = {CONF_KIND: kind[0], CONF_CONTROL: kind[1], CONF_CLIMATE: entity, CONF_ZEPHYR_CONSUMER: consumer["id"]}
    energy = consumer.get("energy_entity")
    if isinstance(energy, str) and counter_problem(hass, energy) is None:
        data[CONF_ENERGY] = energy
    power = consumer.get("power_entity")
    if isinstance(power, str):
        data[CONF_POWER] = power
    return data


async def async_take_over(
    hass: HomeAssistant, entry: ConfigEntry[Any], consumers: list[dict[str, Any]], appliances: list[dict[str, Any]] | None = None
) -> list[str]:
    """Add what is new; returns the names taken over. Adding reloads Control (its update listener)."""
    for _ in range(120):  # adding reloads Control: not while its setup still runs
        if entry.state is not ConfigEntryState.SETUP_IN_PROGRESS:
            break
        await asyncio.sleep(0.5)
    if entry.state is not ConfigEntryState.LOADED:
        return []
    store: Store[dict[str, list[str]]] = Store(hass, STORAGE_VERSION, IMPORTED_STORAGE_KEY)
    kept = await store.async_load() or {}
    taken = set(kept.get("taken", []))
    declined = set(kept.get("declined", []))
    climates = [s for s in entry.subentries.values() if s.subentry_type == SUBENTRY_CLIMATE]
    present = {s.data.get(CONF_ZEPHYR_CONSUMER) for s in climates} - {None}
    entities = {s.data.get(CONF_CLIMATE) for s in climates}
    owned = {str(s.data.get(CONF_ZEPHYR_APPLIANCE, "")).strip() for s in entry.subentries.values() if s.subentry_type == SUBENTRY_APPLIANCE}
    declined |= taken - present - owned  # taken over once and removed by the user: not again
    taken &= present | owned
    added: list[str] = []
    for consumer in consumers:
        data = climate_data(hass, consumer)
        if data is None or consumer["id"] in declined or consumer["id"] in present or data[CONF_CLIMATE] in entities:
            continue
        title = str(consumer.get("name") or consumer["id"])
        hass.config_entries.async_add_subentry(
            entry, ConfigSubentry(data=MappingProxyType(data), subentry_type=SUBENTRY_CLIMATE, title=title, unique_id=None)
        )
        taken.add(consumer["id"])
        entities.add(data[CONF_CLIMATE])
        added.append(title)
    for appliance in appliances or []:
        data = appliance_data(hass, appliance)
        zid = str(appliance.get("appliance_id") or "")
        name = str(appliance.get("name") or zid)
        if data is None or zid in declined or zephyr_name_taken(entry, zid) or zephyr_name_taken(entry, name):
            continue
        hass.config_entries.async_add_subentry(
            entry, ConfigSubentry(data=MappingProxyType(data), subentry_type=SUBENTRY_APPLIANCE, title=name, unique_id=None)
        )
        taken.add(zid)
        added.append(name)
    await store.async_save({"taken": sorted(taken), "declined": sorted(declined)})
    if added:
        LOGGER.info("Took over %d device(s) from ZEPHYR", len(added))
    return added


async def async_tell(hass: HomeAssistant, names: list[str]) -> None:
    texts = await async_get_translations(hass, hass.config.language, "exceptions", [DOMAIN])
    template = texts.get(f"component.{DOMAIN}.exceptions.taken_over.message", "{names}")
    title = texts.get(f"component.{DOMAIN}.exceptions.notification_title.message", "ZEPHYR Control")
    persistent_notification.async_create(hass, template.format(names=", ".join(names)), title=title, notification_id=f"{DOMAIN}_taken_over")


_BRANDS: dict[str, str] = {
    "home_connect": HOME_CONNECT,
    HOME_CONNECT_LOCAL: HOME_CONNECT_LOCAL,
    "miele": MIELE,
    MIELE_LAN: MIELE_LAN,
    "electrolux": ELECTROLUX,
    "lg_thinq": LG_THINQ,
}
"""The integration of a brand device → Control's adapter for it."""


def appliance_data(hass: HomeAssistant, appliance: dict[str, Any]) -> dict[str, Any] | None:
    """The subentry data for a planned appliance of ZEPHYR, or None when Control cannot start it."""
    from .config_flow import _suggest  # the same entities as when the user adds one

    kind, zid = appliance.get("kind"), appliance.get("appliance_id")
    if kind not in KINDS or not isinstance(zid, str) or not zid:
        return None
    power, switch, device_id = appliance.get("power_entity"), appliance.get("switch_entity"), appliance.get("device_id")
    base: dict[str, Any] = {CONF_KIND: kind, CONF_ZEPHYR_APPLIANCE: zid, CONF_MODE: MODE_SHADOW}
    if isinstance(power, str):
        base[CONF_POWER] = power
    candidates: list[dict[str, Any]] = []
    device = dr.async_get(hass).async_get(device_id) if isinstance(device_id, str) else None
    if device is not None:
        for entry_id in device.config_entries:
            config_entry = hass.config_entries.async_get_entry(entry_id)
            adapter = _BRANDS.get(config_entry.domain) if config_entry is not None else None
            if adapter is not None:
                candidates.append({**base, CONF_ADAPTER: adapter, CONF_DEVICE: device.id, **_suggest(hass, adapter, device.id)})
    if isinstance(switch, str):
        candidates.append({**base, CONF_ADAPTER: PLUG, CONF_SWITCH: switch})
    for data in candidates:
        try:
            validate(data)
        except ApplianceConfigError:
            continue
        return data
    return None


# --- one by one, from the panel (the button *Take over*) ---------------------------------------

_ENTITY_KEYS = ("switch_entity", "power_entity", "energy_entity", "device_id")
"""Fields ZEPHYR gives per planned appliance since 0.8.57x; without them ZEPHYR is too old."""
NO_ENTITIES = "no_entities"
NO_BRAND_OR_PLUG = "no_brand_or_plug"
REMOVED_BEFORE = "removed_before"


async def _kept(hass: HomeAssistant) -> tuple[Store[dict[str, list[str]]], set[str], set[str]]:
    store: Store[dict[str, list[str]]] = Store(hass, STORAGE_VERSION, IMPORTED_STORAGE_KEY)
    kept = await store.async_load() or {}
    return store, set(kept.get("taken", [])), set(kept.get("declined", []))


def _in_control(entry: ConfigEntry[Any], appliance: dict[str, Any]) -> bool:
    zid = str(appliance.get("appliance_id") or "")
    name = str(appliance.get("name") or "")
    return zephyr_name_taken(entry, zid) or bool(name and zephyr_name_taken(entry, name))


async def async_candidates(hass: HomeAssistant, entry: ConfigEntry[Any], appliances: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """ZEPHYR's planned appliances not in Control yet: what Control would use for each, or why not."""
    _, _, declined = await _kept(hass)
    found: list[dict[str, Any]] = []
    for appliance in appliances:
        zid = appliance.get("appliance_id")
        if not isinstance(zid, str) or not zid or _in_control(entry, appliance):
            continue
        data = appliance_data(hass, appliance)
        if data is not None:
            reason = REMOVED_BEFORE if zid in declined else None
        elif not any(key in appliance for key in _ENTITY_KEYS):
            reason = NO_ENTITIES
        else:
            reason = NO_BRAND_OR_PLUG
        found.append(
            {
                "appliance_id": zid,
                "name": str(appliance.get("name") or zid),
                "kind": appliance.get("kind"),
                "adapter": data[CONF_ADAPTER] if data is not None else None,
                "reason": reason,
            }
        )
    return found


async def async_take_over_one(hass: HomeAssistant, entry: ConfigEntry[Any], appliance: dict[str, Any]) -> str:
    """Take one planned appliance over now, in mode *shadow* (also one the user removed before). Returns its subentry id."""
    data = appliance_data(hass, appliance)
    if data is None:
        raise ValueError("cannot_take_over")
    if _in_control(entry, appliance):
        raise ValueError("already_in_control")
    zid = str(appliance["appliance_id"])
    subentry = ConfigSubentry(
        data=MappingProxyType(data), subentry_type=SUBENTRY_APPLIANCE, title=str(appliance.get("name") or zid), unique_id=None
    )
    store, taken, declined = await _kept(hass)
    await store.async_save({"taken": sorted(taken | {zid}), "declined": sorted(declined - {zid})})
    hass.config_entries.async_add_subentry(entry, subentry)
    return subentry.subentry_id

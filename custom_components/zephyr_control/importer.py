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
appliances (ZEPHYR does not know their entities).
"""

from __future__ import annotations

import asyncio
from types import MappingProxyType
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry, ConfigEntryState, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.helpers.translation import async_get_translations

from .const import (
    AIRCO,
    BOILER,
    CONF_CLIMATE,
    CONF_CONTROL,
    CONF_ENERGY,
    CONF_KIND,
    CONF_POWER,
    CONF_ZEPHYR_CONSUMER,
    CONTROL_CLIMATE,
    CONTROL_WATER,
    DOMAIN,
    HEAT_PUMP,
    IMPORTED_STORAGE_KEY,
    LOGGER,
    STORAGE_VERSION,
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


def climate_data(hass: HomeAssistant, consumer: dict[str, Any]) -> dict[str, Any] | None:
    """The subentry data for a ZEPHYR consumer, or None when Control cannot drive it."""
    if consumer.get("registered"):
        return None  # made by an integration (Control itself, or another one): not the user's device here
    kind = _KINDS.get(str(consumer.get("kind")))
    entity = consumer.get("climate_entity")
    if kind is None or not isinstance(entity, str) or not entity.startswith(kind[2]) or hass.states.get(entity) is None:
        return None
    data: dict[str, Any] = {CONF_KIND: kind[0], CONF_CONTROL: kind[1], CONF_CLIMATE: entity, CONF_ZEPHYR_CONSUMER: consumer["id"]}
    energy = consumer.get("energy_entity")
    if isinstance(energy, str) and counter_problem(hass, energy) is None:
        data[CONF_ENERGY] = energy
    power = consumer.get("power_entity")
    if isinstance(power, str):
        data[CONF_POWER] = power
    return data


async def async_take_over(hass: HomeAssistant, entry: ConfigEntry[Any], consumers: list[dict[str, Any]]) -> list[str]:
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
    declined |= taken - present  # taken over once and removed by the user: not again
    taken &= present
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
    await store.async_save({"taken": sorted(taken), "declined": sorted(declined)})
    if added:
        LOGGER.info("Took over %d device(s) from ZEPHYR", len(added))
    return added


async def async_tell(hass: HomeAssistant, names: list[str]) -> None:
    texts = await async_get_translations(hass, hass.config.language, "exceptions", [DOMAIN])
    template = texts.get(f"component.{DOMAIN}.exceptions.taken_over.message", "{names}")
    title = texts.get(f"component.{DOMAIN}.exceptions.notification_title.message", "ZEPHYR Control")
    persistent_notification.async_create(hass, template.format(names=", ".join(names)), title=title, notification_id=f"{DOMAIN}_taken_over")

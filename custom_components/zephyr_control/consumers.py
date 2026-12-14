"""How ZEPHYR has a charger as a large consumer, for a plan another planner made (EVCC, the car's app).

ZEPHYR's ``register_load`` answers ``not_from_battery`` and ``has_power`` (docs/API.md), also for the
user's own consumer (``known``). A load with fixed blocks needs both: otherwise the home battery
feeds the car live. Control does not change the user's consumer; it says so in *Repairs*.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN, LOGGER, ZEPHYR

CONSUMER_SETTINGS = "consumer_settings"


def check_consumer(hass: HomeAssistant, device_id: str, name: str, response: Any) -> None:
    """A notice when ZEPHYR's consumer may be fed by the battery or has no power meter; none when it is right."""
    issue_id = f"{CONSUMER_SETTINGS}_{device_id}"
    if not isinstance(response, dict) or "not_from_battery" not in response:
        return  # an older ZEPHYR: only Control's own settings are checked
    problems = []
    if response.get("not_from_battery") is False:
        problems.append("not_from_battery")
    if response.get("has_power") is False:
        problems.append("has_power")
    if not problems:
        ir.async_delete_issue(hass, DOMAIN, issue_id)
        return
    ir.async_create_issue(
        hass,
        DOMAIN,
        issue_id,
        is_fixable=False,
        is_persistent=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=f"{CONSUMER_SETTINGS}_{'both' if len(problems) == 2 else problems[0]}",
        translation_placeholders={"name": name, "consumer": str(response.get("load") or "")},
    )


# --- what ZEPHYR already knows (feature list_consumers) -------------------------------------------

OURS = "control_"
"""Loads Control makes start with this (control_ev, control_evcc_1, control_climate_…)."""


async def async_get_consumers(hass: HomeAssistant, has_feature: bool) -> list[dict[str, Any]] | None:
    """ZEPHYR's large consumers (``zephyr.get_consumers``), or None without the feature or on an error."""
    if not has_feature or not hass.services.has_service(ZEPHYR, "get_consumers"):
        return None
    try:
        response = await hass.services.async_call(ZEPHYR, "get_consumers", {}, blocking=True, return_response=True)
    except HomeAssistantError as err:
        LOGGER.warning("Asking ZEPHYR for its large consumers failed: %s", err)
        return None
    consumers = response.get("consumers") if isinstance(response, dict) else None
    return [c for c in consumers if isinstance(c, dict) and isinstance(c.get("id"), str)] if isinstance(consumers, list) else None


def is_ours(consumer: dict[str, Any]) -> bool:
    return bool(consumer.get("registered")) and str(consumer["id"]).startswith(OURS)


def existing_consumer(hass: HomeAssistant, consumers: list[dict[str, Any]], entities: dict[str, str | None]) -> dict[str, Any] | None:
    """The user's (or another integration's) consumer for this device, when it has another counter.

    ``entities``: ``energy``, ``power``, ``climate`` as chosen in Control. A match on the counter
    is no problem (``register_load`` then answers ``known``); a match on the power meter, the
    climate entity or the Home Assistant device of one of them is.
    """
    others = [c for c in consumers if not is_ours(c)]
    energy = entities.get("energy")
    if energy and any(c.get("energy_entity") == energy for c in others):
        return None
    registry = er.async_get(hass)
    devices = {e.device_id for e in (registry.async_get(x) for x in entities.values() if x) if e is not None and e.device_id}
    for c in others:
        if (entities.get("power") and c.get("power_entity") == entities["power"]) or (
            entities.get("climate") and c.get("climate_entity") == entities["climate"]
        ):
            return c
        if c.get("device_id") and c["device_id"] in devices:
            return c
    return None


async def async_get_appliances(hass: HomeAssistant, has_feature: bool) -> list[dict[str, Any]] | None:
    """ZEPHYR's planned appliances (``zephyr.get_appliances``), or None without the feature or on an error."""
    if not has_feature or not hass.services.has_service(ZEPHYR, "get_appliances"):
        return None
    try:
        response = await hass.services.async_call(ZEPHYR, "get_appliances", {}, blocking=True, return_response=True)
    except HomeAssistantError as err:
        LOGGER.warning("Asking ZEPHYR for its planned appliances failed: %s", err)
        return None
    listed = response.get("appliances") if isinstance(response, dict) else None
    return [a for a in listed if isinstance(a, dict)] if isinstance(listed, list) else None

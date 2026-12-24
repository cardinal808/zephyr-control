"""Appliances of Control that ZEPHYR does not know: Control adds them (``zephyr.add_appliance``).

An appliance without a plug or power sensor in ZEPHYR (Home Connect, Miele, Electrolux, ...) could
not be added in ZEPHYR itself, so ZEPHYR made no plan and gave no proposal. With the feature
``add_appliance`` Control adds it by name and kind, and keeps ZEPHYR's id: a rename in ZEPHYR then
keeps the link (``plan_appliance`` takes a name or an id). An appliance of that name that ZEPHYR
already has comes back unchanged (``created: false``): the user's settings there stay.
"""

from __future__ import annotations

from typing import Any, Final

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .const import CONF_KIND, CONF_ZEPHYR_APPLIANCE, DISHWASHER, DRYER, LOGGER, SUBENTRY_APPLIANCE, WASHER, ZEPHYR
from .link import ZephyrLink

# Control's kinds to ZEPHYR's. A dryer: a heat pump dryer, the most common now; ZEPHYR learns the
# real use from a run, and the user can change the kind in ZEPHYR.
KINDS: Final = {DISHWASHER: "dishwasher", WASHER: "washer", DRYER: "dryer_heat_pump"}


def known(appliances: list[dict[str, Any]], name_or_id: str) -> bool:
    """Does ZEPHYR know this appliance, by id (``appliance_id`` in ``get_appliances``) or by name (as ZEPHYR matches a name)?"""
    wanted = name_or_id.strip().lower()
    return any(name_or_id in (a.get("appliance_id"), a.get("id")) or str(a.get("name") or "").strip().lower() == wanted for a in appliances)


async def async_add_missing(
    hass: HomeAssistant, entry: ConfigEntry[Any], link: ZephyrLink, appliances: list[dict[str, Any]] | None
) -> list[str]:
    """Add Control's appliances that ZEPHYR does not know; store ZEPHYR's id. Returns the names added.

    Nothing without the feature or without ZEPHYR's list: an older ZEPHYR keeps the message it has.
    """
    if appliances is None or not link.has("add_appliance") or not hass.services.has_service(ZEPHYR, "add_appliance"):
        return []
    added: list[str] = []
    for sub in list(entry.subentries.values()):
        if sub.subentry_type != SUBENTRY_APPLIANCE:
            continue
        current = str(sub.data.get(CONF_ZEPHYR_APPLIANCE) or "").strip()
        name = current or sub.title
        if not name or known(appliances, name):
            continue
        data: dict[str, Any] = {"name": name, "kind": KINDS.get(str(sub.data.get(CONF_KIND)), "other")}
        try:
            response = await hass.services.async_call(ZEPHYR, "add_appliance", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Adding an appliance to ZEPHYR failed: %s", err)
            continue
        appliance_id = response.get("appliance_id") if isinstance(response, dict) else None
        if not isinstance(appliance_id, str) or not appliance_id:
            continue
        appliances.append({"appliance_id": appliance_id, "name": name})
        if response.get("created"):  # type: ignore[union-attr]
            added.append(name)
        # Keep ZEPHYR's id: the link holds when the user renames it there (this reloads Control).
        hass.config_entries.async_update_subentry(entry, sub, data={**sub.data, CONF_ZEPHYR_APPLIANCE: appliance_id})
    return added

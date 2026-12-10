"""How ZEPHYR has a charger as a large consumer, for a plan another planner made (EVCC, the car's app).

ZEPHYR's ``register_load`` answers ``not_from_battery`` and ``has_power`` (docs/API.md), also for the
user's own consumer (``known``). A load with fixed blocks needs both: otherwise the home battery
feeds the car live. Control does not change the user's consumer; it says so in *Repairs*.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN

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

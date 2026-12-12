"""Is a kWh counter one ZEPHYR can use as a large consumer's meter?

ZEPHYR counts a consumer by the rise of its counter over the day. A counter that starts again at
0 for every run, session or day (``…_energy_usage_cycle``, ``…_session_energy``, ``…_today``)
is not such a counter. Only clear signs count: words in the entity, or a ``state_class`` that is
not a total. A counter without a ``state_class`` passes.
"""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN

ENERGY_PER_RUN = "energy_per_run"
ENERGY_NOT_TOTAL = "energy_not_total"

_PER_RUN_WORDS = ("cycle", "session", "program", "today", "daily", "this_month", "this_year")
_TOTALS = ("total", "total_increasing")


def counter_problem(hass: HomeAssistant, entity_id: str | None) -> str | None:
    if not entity_id:
        return None
    entry = er.async_get(hass).async_get(entity_id)
    text = " ".join(filter(None, (entity_id, entry.unique_id if entry else None, entry.translation_key if entry else None))).lower()
    if any(word in text for word in _PER_RUN_WORDS):
        return ENERGY_PER_RUN
    state = hass.states.get(entity_id)
    state_class = state.attributes.get("state_class") if state is not None else None
    if state_class is not None and state_class not in _TOTALS:
        return ENERGY_NOT_TOTAL
    return None


def check_counter(hass: HomeAssistant, device_id: str, name: str, entity_id: str | None) -> bool:
    """True when the counter may go to ZEPHYR; otherwise a notice in *Repairs* (and no registration)."""
    problem = counter_problem(hass, entity_id)
    issue_id = f"energy_counter_{device_id}"
    if problem is None:
        ir.async_delete_issue(hass, DOMAIN, issue_id)
        return True
    ir.async_create_issue(
        hass,
        DOMAIN,
        issue_id,
        is_fixable=False,
        is_persistent=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=problem,
        translation_placeholders={"name": name},
    )
    return False

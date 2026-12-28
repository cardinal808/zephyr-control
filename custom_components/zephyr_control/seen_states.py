"""The states a sensor had lately, from the recorder: to offer as *car connected* states.

A status sensor without a list of options (no enum) shows only its state of the moment; a car that
is not plugged in now hides the states that mean *connected*. The history has them.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Final

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import LOGGER

DAYS: Final = 30
"""How far back: long enough for a car that is not charged every day."""


async def async_seen_states(hass: HomeAssistant, entity_id: str | None, days: int = DAYS) -> list[str]:
    """The distinct states of ``entity_id`` in the last ``days`` days, oldest first; [] without a recorder."""
    if not entity_id or "recorder" not in hass.config.components:
        return []
    from homeassistant.components.recorder import history
    from homeassistant.helpers.recorder import get_instance

    start = dt_util.utcnow() - timedelta(days=days)

    def read() -> list[str]:
        found = history.state_changes_during_period(hass, start, entity_id=entity_id, no_attributes=True, include_start_time_state=True)
        return [s.state for s in found.get(entity_id, [])]

    try:
        states = await get_instance(hass).async_add_executor_job(read)
    except Exception as err:
        LOGGER.debug("Reading the history of %s failed: %s", entity_id, err)
        return []
    return list(dict.fromkeys(s for s in states if s not in (STATE_UNAVAILABLE, STATE_UNKNOWN, "")))

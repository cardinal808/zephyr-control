"""Diagnostics: the link with ZEPHYR (no entity names, serials or addresses)."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from . import ZephyrControlConfigEntry


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> dict[str, Any]:
    return {"version": 1, "link": entry.runtime_data.link.as_dict()}

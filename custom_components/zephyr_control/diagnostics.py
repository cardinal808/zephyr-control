"""Diagnostics: the link with ZEPHYR and the appliances (no names, entities, devices, serials or addresses)."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from . import ZephyrControlConfigEntry


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> dict[str, Any]:
    runtime = entry.runtime_data
    return {
        "version": 1,
        "link": runtime.link.as_dict(),
        "appliances": [
            {**a.as_diagnostics(), "run": runtime.runners[sid].as_dict() if sid in runtime.runners else None}
            for sid, a in runtime.appliances.items()
        ],
        "evcc": [
            {**runner.source.as_diagnostics(), "run": {k: v for k, v in runner.as_dict().items() if k not in ("blocks", "conflicts")}}
            for runner in runtime.evcc.values()
        ],
        "climates": [
            {**runner.climate.as_diagnostics(), "run": {k: v for k, v in runner.as_dict().items() if k != "blocks"}}
            for runner in runtime.climates.values()
        ],
        "cars": [
            {"battery_kwh": c.battery_kwh, "charge_power_w": c.charge_power_w, "has_soc": c.soc_entity is not None}
            for c in runtime.cars.values()
        ],
        "chargers": [
            {**runner.charger.as_diagnostics(), "run": {k: v for k, v in runner.as_dict().items() if k != "blocks"}}
            for runner in runtime.chargers.values()
        ],
    }

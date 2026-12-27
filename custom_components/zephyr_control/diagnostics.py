"""Diagnostics: the link with ZEPHYR and the devices (no names, entities, devices, serials or addresses).

Per device what is set, how it runs, and its *shape* (shape.py): the integration, make and model
behind each entity Control uses and what it offers. Also what ZEPHYR knows that Control did not
take over, and why. The same data goes to the panel (``zephyr_control/diagnostics``).
"""

from __future__ import annotations

from typing import Any

from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.loader import async_get_integration

from . import ZephyrControlConfigEntry
from .const import DOMAIN
from .consumers import async_get_appliances, async_get_consumers
from .importer import async_candidates, climate_skip
from .shape import device_shape


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> dict[str, Any]:
    runtime = entry.runtime_data
    integration = await async_get_integration(hass, DOMAIN)
    return {
        "version": 2,
        "control_version": str(integration.version) if integration.version else None,
        "home_assistant": HA_VERSION,
        "link": runtime.link.as_dict(),
        "appliances": [
            {
                **a.as_diagnostics(),
                "shape": device_shape(hass, a),
                "run": runtime.runners[sid].as_dict() if sid in runtime.runners else None,
            }
            for sid, a in runtime.appliances.items()
        ],
        "evcc": [
            {
                **runner.source.as_diagnostics(),
                "shape": device_shape(hass, runner.source),
                "run": {k: v for k, v in runner.as_dict().items() if k not in ("blocks", "conflicts")},
            }
            for runner in runtime.evcc.values()
        ],
        "climates": [
            {
                **runner.climate.as_diagnostics(),
                "shape": device_shape(hass, runner.climate),
                "run": {k: v for k, v in runner.as_dict().items() if k != "blocks"},
            }
            for runner in runtime.climates.values()
        ],
        "cars": [
            {
                "battery_kwh": c.battery_kwh,
                "charge_power_w": c.charge_power_w,
                "has_soc": c.soc_entity is not None,
                "shape": device_shape(hass, c),
            }
            for c in runtime.cars.values()
        ],
        "chargers": [
            {
                **runner.charger.as_diagnostics(),
                "shape": device_shape(hass, runner.charger),
                "run": {k: v for k, v in runner.as_dict().items() if k != "blocks"},
            }
            for runner in runtime.chargers.values()
        ],
        "unusable_chargers": sorted(runtime.unusable_chargers.values()),
        "not_taken_over": await _not_taken_over(hass, entry),
        "issues": sorted(
            (
                {"key": issue.translation_key, "severity": str(issue.severity)}
                for issue in ir.async_get(hass).issues.values()
                if issue.domain == DOMAIN and issue.active
            ),
            key=lambda issue: (str(issue["key"]), issue["severity"]),
        ),
    }


async def _not_taken_over(hass: HomeAssistant, entry: ZephyrControlConfigEntry) -> dict[str, list[dict[str, Any]]]:
    """ZEPHYR's devices that are not in Control, with the reason: kinds and reasons only, no ids or names."""
    link = entry.runtime_data.link
    runtime = entry.runtime_data
    # In Control: an airco by its consumer, a charger (also via EVCC) by the load ZEPHYR gave it.
    in_control = (
        {r.climate.zephyr_consumer for r in runtime.climates.values()}
        | {r.load for r in runtime.chargers.values()}
        | {r.load for r in runtime.evcc.values()}
    ) - {None}
    consumers = await async_get_consumers(hass, link.has("list_consumers")) or []
    appliances = await async_get_appliances(hass, link.has("list_appliances")) or []
    return {
        "consumers": [
            {"kind": c.get("kind"), "reason": climate_skip(hass, c) or "removed_or_pending"}
            for c in consumers
            if c.get("id") not in in_control and not c.get("registered")
        ],
        "appliances": [
            {"kind": a.get("kind"), "adapter": a.get("adapter"), "reason": a.get("reason")}
            for a in await async_candidates(hass, entry, appliances)
        ],
    }

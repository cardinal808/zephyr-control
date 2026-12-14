"""What a device looks like to Control, for the diagnostics: never which entity, device or name (B18).

For each entity a device in Control uses: its domain, the integration behind it, whether it is
there, and what it offers (a climate's modes and limits, a number's range, a select's options).
With the make and model of its device, so a report shows *which* integration and model it is,
not whose. A helper's own options (``input_select``) are counted, not listed: the user typed them.
"""

from __future__ import annotations

from dataclasses import fields, is_dataclass
from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

_CLIMATE_ATTRS = (
    "hvac_modes",
    "preset_modes",
    "fan_modes",
    "swing_modes",
    "min_temp",
    "max_temp",
    "target_temp_step",
    "operation_list",
)
_NUMBER_ATTRS = ("min", "max", "step", "mode")
_EXTRA_ENTITY_FIELDS = ("charge_switch",)
"""Entity fields whose name does not end in ``_entity``."""


def entity_shape(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    """One entity, described without its id or name."""
    domain = entity_id.split(".", 1)[0]
    entry = er.async_get(hass).async_get(entity_id)
    state = hass.states.get(entity_id)
    shape: dict[str, Any] = {
        "domain": domain,
        "platform": entry.platform if entry is not None else None,
        "state": "missing" if state is None else "unavailable" if state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN) else "ok",
    }
    if entry is not None and entry.device_id is not None:
        shape.update(make(hass, entry.device_id))
    if state is None:
        return shape
    attrs = state.attributes
    if "supported_features" in attrs:
        shape["supported_features"] = attrs["supported_features"]
    if attrs.get("assumed_state"):
        shape["assumed_state"] = True
    if "unit_of_measurement" in attrs:
        shape["unit"] = attrs["unit_of_measurement"]
    if domain in ("climate", "water_heater"):
        shape["hvac"] = state.state if domain == "climate" else None
        shape.update({key: attrs[key] for key in _CLIMATE_ATTRS if key in attrs})
    elif domain in ("number", "input_number"):
        shape.update({key: attrs[key] for key in _NUMBER_ATTRS if key in attrs})
    elif domain == "select":
        shape["options"] = list(attrs.get("options") or [])
    elif domain == "input_select":
        shape["options_count"] = len(attrs.get("options") or [])
    elif domain in ("sensor", "binary_sensor"):
        shape["device_class"] = attrs.get("device_class")
        if domain == "sensor" and isinstance(attrs.get("options"), list):
            shape["options"] = list(attrs["options"])
    return shape


def make(hass: HomeAssistant, device_id: str) -> dict[str, Any]:
    """The make, model and firmware of a device (no name, serial or address)."""
    device = dr.async_get(hass).async_get(device_id)
    if device is None:
        return {}
    return {"manufacturer": device.manufacturer, "model": device.model, "sw_version": device.sw_version}


def device_shape(hass: HomeAssistant, device: Any) -> dict[str, dict[str, Any]]:
    """Every entity a device in Control uses, keyed by its role (``climate``, ``current``, ``power``…)."""
    if not is_dataclass(device):
        return {}
    found: dict[str, dict[str, Any]] = {}
    for field in fields(device):
        value = getattr(device, field.name)
        if field.name == "device_id" and isinstance(value, str):
            found["device"] = {"domain": "device", **make(hass, value)}
            continue
        if not isinstance(value, str) or "." not in value:
            continue
        if field.name.endswith("_entity"):
            role = field.name.removesuffix("_entity")
        elif field.name in _EXTRA_ENTITY_FIELDS:
            role = field.name
        else:
            continue
        found[role] = entity_shape(hass, value)
    return found

"""Infrared climate entities: Home Assistant only assumes their state (plan A1, refused for now).

An infrared integration (the core *… Infrared* integrations, SmartIR and the like) shows the last
command it sent, not what the airco does. Control cannot see then whether the airco is on, nor
someone else's hand on the remote, and *off at expensive moments* would leave it off unseen. For
now Control refuses such an entity: the flow says so, the take-over from ZEPHYR skips it, and one
set up earlier does nothing (with a notice in *Repairs*). Allowing it with limits is kept for later.
"""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

ASSUMED_STATE = "assumed_state"
_IR_PLATFORMS = ("smartir",)


def is_assumed(hass: HomeAssistant, entity_id: str | None) -> bool:
    """Does Home Assistant only assume this entity's state (infrared)?"""
    if not entity_id or not entity_id.startswith("climate."):
        return False
    state = hass.states.get(entity_id)
    if state is not None and state.attributes.get(ASSUMED_STATE) is True:
        return True
    entry = er.async_get(hass).async_get(entity_id)
    platform = entry.platform if entry is not None else ""
    return platform.endswith("_infrared") or platform in _IR_PLATFORMS

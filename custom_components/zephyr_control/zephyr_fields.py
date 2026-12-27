"""Fields Control adds for ZEPHYR: the batteries in another planner's blocks, and the sets' breaker; and
clearing a plan under a load id Control no longer uses."""

from __future__ import annotations

from typing import Any

from awesomeversion import AwesomeVersion, AwesomeVersionException
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .const import (
    BLOCK_BATTERY_HOLD,
    BLOCK_BATTERY_LIMIT,
    CONF_SETS_BREAKER,
    LOGGER,
    SETS_BREAKER_SINCE,
    ZEPHYR,
)
from .link import ZephyrLink


def block_battery(choice: str | None, watts: int | None, link: ZephyrLink) -> dict[str, Any]:
    """``battery`` (and its limit) for ``plan_flexible`` with ``fixed_blocks``; default *hold*.

    A charge point the batteries must never feed: by default they neither charge from the grid nor
    deliver in the blocks of EVCC or the app. Empty without the feature (ZEPHYR as before).
    """
    if not link.has("fixed_block_battery"):
        return {}
    choice = choice or BLOCK_BATTERY_HOLD
    if choice == BLOCK_BATTERY_LIMIT:
        if not watts:
            return {"battery": BLOCK_BATTERY_HOLD}
        return {"battery": BLOCK_BATTERY_LIMIT, "battery_max_charge_w": int(watts)}
    return {"battery": choice}


def sets_breaker(choice: str | None, has_power: bool, link: ZephyrLink) -> dict[str, Any]:
    """``sets_breaker`` for ``register_load``: only when chosen, with a power meter, and ZEPHYR knows it."""
    if not choice or (choice != "none" and not has_power):
        return {}
    try:
        if link.zephyr_version is None or AwesomeVersion(link.zephyr_version) < AwesomeVersion(SETS_BREAKER_SINCE):
            return {}
    except AwesomeVersionException:
        return {}
    return {CONF_SETS_BREAKER: choice.upper() if choice in ("l1", "l2", "l3") else choice}


async def async_clear_old_plan(hass: HomeAssistant, link: ZephyrLink, load: str) -> None:
    """Clear ZEPHYR's flexible plan under a load id Control no longer uses (nothing there is fine).

    A charger plans under Control's own id until ZEPHYR says the user already has it as a consumer;
    then Control uses that id, and a plan under the old one would make ZEPHYR plan the car twice.
    """
    if not link.has("plan_flexible"):
        return
    try:
        await hass.services.async_call(ZEPHYR, "clear_flexible", {"load": load}, blocking=True)
    except HomeAssistantError as err:
        LOGGER.warning("Clearing an old plan in ZEPHYR failed: %s", err)

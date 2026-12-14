"""Fields Control adds for ZEPHYR: the batteries in another planner's blocks, and the sets' breaker."""

from __future__ import annotations

from typing import Any

from awesomeversion import AwesomeVersion, AwesomeVersionException

from .const import (
    BLOCK_BATTERY_HOLD,
    BLOCK_BATTERY_LIMIT,
    CONF_SETS_BREAKER,
    SETS_BREAKER_SINCE,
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

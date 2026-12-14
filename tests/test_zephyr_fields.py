"""The batteries in another planner's blocks, and the sets' breaker, as sent to ZEPHYR."""

from __future__ import annotations

from types import SimpleNamespace
from typing import Any

from custom_components.zephyr_control.zephyr_fields import block_battery, sets_breaker


def _link(features: tuple[str, ...] = (), version: str | None = "0.8.559") -> Any:
    return SimpleNamespace(has=lambda f: f in features, zephyr_version=version)


def test_block_battery() -> None:
    with_feature = _link(("fixed_block_battery",))
    assert block_battery(None, None, _link()) == {}  # an older ZEPHYR: as before
    assert block_battery(None, None, with_feature) == {"battery": "hold"}  # never feed the car
    assert block_battery("no_charge", None, with_feature) == {"battery": "no_charge"}
    assert block_battery("free", None, with_feature) == {"battery": "free"}
    assert block_battery("limit", 2000, with_feature) == {"battery": "limit", "battery_max_charge_w": 2000}
    assert block_battery("limit", None, with_feature) == {"battery": "hold"}


def test_sets_breaker() -> None:
    assert sets_breaker(None, True, _link()) == {}
    assert sets_breaker("L2", True, _link()) == {"sets_breaker": "L2"}
    assert sets_breaker("all", False, _link()) == {}  # no power meter: ZEPHYR cannot use it
    assert sets_breaker("none", False, _link()) == {"sets_breaker": "none"}  # clearing needs no meter
    assert sets_breaker("L1", True, _link(version="0.8.497")) == {}  # ZEPHYR does not know the field yet
    assert sets_breaker("L1", True, _link(version=None)) == {}

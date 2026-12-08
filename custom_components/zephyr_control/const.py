"""Constants of ZEPHYR Control."""

from __future__ import annotations

import logging
from typing import Final

DOMAIN: Final = "zephyr_control"
LOGGER = logging.getLogger(__package__)

ZEPHYR: Final = "zephyr"
"""The integration that plans (prices, solar, batteries, grid limits); its contract is docs/API.md there."""
SUPPORTED_API: Final = frozenset({1})
"""The versions of ZEPHYR's contract this release understands."""
REQUIRED_FEATURES: Final = ("plan_appliance", "appliance_start_event")
"""What this release needs from ZEPHYR (SPEC-zephyr-control C1/C3)."""

ISSUE_MISSING: Final = "zephyr_missing"
ISSUE_TOO_OLD: Final = "zephyr_too_old"
ISSUE_UNSUPPORTED: Final = "zephyr_unsupported"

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

# The appliances Control drives (SPEC-zephyr-control C2): one subentry each.
SUBENTRY_APPLIANCE: Final = "appliance"

CONF_NAME: Final = "name"
CONF_KIND: Final = "kind"
CONF_ADAPTER: Final = "adapter"
CONF_ZEPHYR_APPLIANCE: Final = "zephyr_appliance"
"""The appliance's name in ZEPHYR (``plan_appliance``, event ``zephyr_appliance_start``)."""
CONF_DEVICE: Final = "device_id"
"""The appliance's device in its brand integration (Home Connect, Miele)."""
CONF_SWITCH: Final = "switch_entity"
CONF_POWER: Final = "power_entity"
CONF_DONE_BY: Final = "done_by"
CONF_MODE: Final = "mode"
CONF_RUNNING_W: Final = "running_w"
CONF_CONFIRM_MIN: Final = "confirm_within"
CONF_GRACE_MIN: Final = "start_grace"

WASHER: Final = "washer"
DRYER: Final = "dryer"
DISHWASHER: Final = "dishwasher"
KINDS: Final = (WASHER, DRYER, DISHWASHER)
"""Later steps add the EV charger (C4), the heat pump (C6) and switched loads."""

HOME_CONNECT: Final = "home_connect"
MIELE: Final = "miele"
PLUG: Final = "plug"
ADAPTERS: Final = (HOME_CONNECT, MIELE, PLUG)
"""How Control talks to the appliance: its brand integration, or a smart plug (switch + power)."""
BRAND_ADAPTERS: Final = (HOME_CONNECT, MIELE)
"""Adapters that work through a device of the brand integration of the same name."""

MODE_CONTROL: Final = "control"
"""Control starts the appliance at the planned moment."""
MODE_SHADOW: Final = "shadow"
"""Control only shows and logs what it would do; it writes nothing."""
MODES: Final = (MODE_CONTROL, MODE_SHADOW)

DEFAULT_RUNNING_W: Final = 20
DEFAULT_CONFIRM_MIN: Final = 10
DEFAULT_GRACE_MIN: Final = 30

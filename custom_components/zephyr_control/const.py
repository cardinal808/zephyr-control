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
CONF_START: Final = "start_entity"
"""What starts the appliance: Miele's start button, or for the generic adapter a button, switch or script."""
CONF_READY: Final = "ready_entity"
"""A binary_sensor that is on when the appliance may be started remotely (remote start, mobile start)."""
CONF_DOOR: Final = "door_entity"
"""The door: a binary_sensor (on = open) or a sensor (state open/closed/locked)."""
CONF_STATUS: Final = "status_entity"
"""Home Connect: the operation-state sensor. Generic: a binary_sensor that is on while the appliance runs."""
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
GENERIC: Final = "generic"
ADAPTERS: Final = (HOME_CONNECT, MIELE, PLUG, GENERIC)
"""How Control talks to the appliance: its brand integration, a smart plug (switch + power), or entities the user picks."""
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

# Running an appliance (C3).
EVENT_APPLIANCE_START: Final = "zephyr_appliance_start"
"""ZEPHYR's event at the planned start of a run (contract v1, feature appliance_start_event)."""
EVENT_CONTROL_APPLIANCE: Final = "zephyr_control_appliance"
"""Control's own event when an appliance changes state: {appliance, appliance_id, state, reason, by}."""

STATE_IDLE: Final = "idle"
STATE_PLANNED: Final = "planned"
STATE_WAITING: Final = "waiting"
"""The planned start has come; Control waits until the appliance is ready (remote start on, door closed)."""
STATE_STARTING: Final = "starting"
"""Control has started it and waits for confirmation (power or status)."""
STATE_RUNNING: Final = "running"
STATE_DONE: Final = "done"
STATE_FAILED: Final = "failed"
STATE_SHADOW: Final = "shadow"
"""Shadow mode: Control would have started the appliance now."""
APPLIANCE_STATES: Final = (
    STATE_IDLE,
    STATE_PLANNED,
    STATE_WAITING,
    STATE_STARTING,
    STATE_RUNNING,
    STATE_DONE,
    STATE_FAILED,
    STATE_SHADOW,
)

BY_CONTROL: Final = "control"
BY_OTHER: Final = "other"
"""Someone else (the user, the brand's app) started it: Control does nothing (one captain)."""

# The panel (C8): Control's websocket API and the signal that something changed.
SIGNAL_UPDATE: Final = f"{DOMAIN}_update"
"""Dispatcher signal: a run, the link or the set of appliances changed (the panel's subscription resends)."""
EVENT_APPLIANCE_PLAN_CHANGED: Final = "zephyr_appliance_plan_changed"
"""ZEPHYR's event when the chosen start or the costs of a planned run change (feature appliance_plan)."""
STORAGE_KEY: Final = f"{DOMAIN}.runs"
STORAGE_VERSION: Final = 1

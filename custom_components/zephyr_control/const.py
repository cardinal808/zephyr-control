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
CONF_DURATION: Final = "duration_entity"
"""The chosen program's duration (a duration sensor, or the finish time), sent to ZEPHYR as ``minutes``."""
CONF_AUTO_PLAN: Final = "auto_plan"
"""Plan a run by itself once the appliance is ready (remote start on, door closed)."""
CONF_AUTO_NOT_BEFORE: Final = "auto_not_before"
CONF_AUTO_DAYS: Final = "auto_days"
WEEKDAYS: Final = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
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
ELECTROLUX: Final = "electrolux"
LG_THINQ: Final = "lg_thinq"
HOME_CONNECT_LOCAL: Final = "homeconnect_ws"
"""Home Connect Local and Home Connect Direct (HACS): Bosch, Siemens, Neff over the local network."""
MIELE_LAN: Final = "miele_lan"
"""Miele@LAN (HACS): Miele over the local network."""
PLUG: Final = "plug"
GENERIC: Final = "generic"
ADAPTERS: Final = (HOME_CONNECT, HOME_CONNECT_LOCAL, MIELE, MIELE_LAN, ELECTROLUX, LG_THINQ, PLUG, GENERIC)
"""How Control talks to the appliance: its brand integration, a smart plug (switch + power), or entities the user picks."""
BRAND_ADAPTERS: Final = (HOME_CONNECT, HOME_CONNECT_LOCAL, MIELE, MIELE_LAN, ELECTROLUX, LG_THINQ)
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
CHARGER_STORAGE_KEY: Final = f"{DOMAIN}.charger"

# The EV charger (C4): one subentry; Control follows ZEPHYR's plan for a flexible load.
SUBENTRY_CHARGER: Final = "charger"
PEBLAR: Final = "peblar"
AUTOMATION: Final = "automation"
ZAPTEC: Final = "zaptec"
"""Zaptec (HACS, cloud): resume and stop buttons, the installation's available current."""
CONF_CURRENT_INTERVAL: Final = "current_interval_min"
"""Change the charging current at most every this many minutes (0: as often as needed); down for the grid at once."""
DEFAULT_ZAPTEC_INTERVAL: Final = 15
"""A charger the user's own automation drives, from the request sensors Control sets (#58)."""
CHARGER_ADAPTERS: Final = (PEBLAR, ZAPTEC, GENERIC, "external", AUTOMATION)
"""Peblar (core, local) and generic (the user's own switch, current and connected entities)."""

CONF_CHARGE_SWITCH: Final = "charge_switch"
CONF_CURRENT: Final = "current_entity"
"""A number (A) that sets the charging current; without it Control only switches on and off."""
CONF_CONNECTED: Final = "connected_entity"
"""Peblar: its State sensor. Generic: a binary_sensor that is on while a car is plugged in."""
CONF_CONNECTED_STATES: Final = "connected_states"
"""Generic, with a sensor as *car connected*: the states that mean a car is plugged in (picked by the user)."""
CONF_SESSION_ENERGY: Final = "session_energy_entity"
CONF_ENERGY: Final = "energy_entity"
"""The charger's lifetime kWh counter: with it Control registers the charger in ZEPHYR (register_load)."""
CONF_PHASE_SWITCH: Final = "phase_switch_entity"
"""A switch that forces one phase (Peblar: Force single phase): Control uses it on little sun."""
CONF_SMART_MODE: Final = "smart_mode_entity"
"""Peblar's Smart charging select: Control only steers while it is Default (one captain)."""
CONF_PHASES: Final = "phases"
CONF_MIN_A: Final = "min_current"
CONF_MAX_A: Final = "max_current"
CONF_SOC: Final = "soc_entity"
CONF_BATTERY_KWH: Final = "battery_kwh"
CONF_EFFICIENCY: Final = "efficiency"
CONF_READY_BY: Final = "ready_by"
CONF_TARGET_KWH: Final = "target_kwh"
CONF_TARGET_SOC: Final = "target_soc"

DEFAULT_PHASES: Final = 3
DEFAULT_MIN_A: Final = 6
DEFAULT_MAX_A: Final = 16
DEFAULT_EFFICIENCY: Final = 90
DEFAULT_READY_BY: Final = "07:00:00"
DEFAULT_TARGET_KWH: Final = 20
DEFAULT_TARGET_SOC: Final = 80
VOLTAGE: Final = 230

LOAD_EV: Final = "control_ev"
"""The id of the charger's flexible load in ZEPHYR (plan_flexible; entities sensor.zephyr_control_ev_…)."""

CHARGE_PLAN: Final = "plan"
CHARGE_NOW: Final = "now"
CHARGE_SOLAR: Final = "solar"
CHARGE_OFF: Final = "off"
CHARGE_MODES: Final = (CHARGE_PLAN, CHARGE_NOW, CHARGE_SOLAR, CHARGE_OFF)

EV_IDLE: Final = "idle"
"""No car plugged in."""
EV_CONNECTED: Final = "connected"
"""Plugged in, no charging planned now (waiting for a block, or the goal is reached)."""
EV_CHARGING: Final = "charging"
EV_DONE: Final = "done"
EV_BLOCKED: Final = "blocked"
"""Someone else steers the charger (its own smart mode, an app, EVCC): Control does nothing."""
EV_STATES: Final = (EV_IDLE, EV_CONNECTED, EV_CHARGING, EV_DONE, EV_BLOCKED)
EVENT_CONTROL_STATE: Final = "zephyr_control_state"
"""Control's event for ZEPHYR (feature register_load): {load, state: running/paused/off/blocked, power_w, by}."""

# EVCC, read only (OPDRACHT-control-evcc-adapter): Control reads EVCC's REST API and reports its
# plan to ZEPHYR as fixed blocks; it never sends EVCC anything (D6).
EVCC: Final = "evcc"
"""Charger adapter: EVCC plans and drives the charger; Control only reads it."""
CONF_EVCC_URL: Final = "url"
CONF_LOADPOINT: Final = "loadpoint"
DEFAULT_EVCC_URL: Final = "http://evcc.local:7070"
EVCC_UNREACHABLE: Final = "unreachable"
EVCC_NO_CAR: Final = "no_car"
EVCC_OFF: Final = "off"
EVCC_NOW: Final = "now"
EVCC_SOLAR: Final = "solar"
"""smart without a plan (also the old pv and minpv): EVCC follows the sun live, ZEPHYR sees it live only."""
EVCC_PLANNED: Final = "planned"
EVCC_STATES: Final = (EVCC_UNREACHABLE, EVCC_NO_CAR, EVCC_OFF, EVCC_NOW, EVCC_SOLAR, EVCC_PLANNED)
EVENT_PLAN_FEEDBACK: Final = "zephyr_plan_feedback"
# Heating and cooling (C6a, ONTWERP-C6-warmtepomp-airco): boost a climate entity in ZEPHYR's blocks.
SUBENTRY_CLIMATE: Final = "climate"
AIRCO: Final = "airco"
HEAT_PUMP: Final = "heat_pump"
CLIMATE_KINDS: Final = (AIRCO, HEAT_PUMP, "boiler")
CONF_CLIMATE: Final = "climate_entity"
CONF_OFFSET: Final = "offset"
CONF_MAX_HEAT: Final = "max_heat"
CONF_MIN_COOL: Final = "min_cool"
CONF_BOOST_KWH: Final = "boost_kwh"
CONF_POWER_W: Final = "power_w"
CONF_EARLIEST: Final = "earliest"
DEFAULT_OFFSET: Final = 1.5
DEFAULT_MAX_HEAT: Final = 23.0
DEFAULT_MIN_COOL: Final = 22.0
DEFAULT_BOOST_KWH: Final = 1.5
DEFAULT_POWER_W: Final = 1500
DEFAULT_CLIMATE_READY_BY: Final = "17:00:00"

BOOST_PLAN: Final = "plan"
BOOST_SOLAR: Final = "solar"
BOOST_SHADOW: Final = "shadow"
BOOST_OFF: Final = "off"
BOOST_MODES: Final = (BOOST_PLAN, BOOST_SOLAR, BOOST_SHADOW, BOOST_OFF)

CL_IDLE: Final = "idle"
"""Nothing to boost now (no block, or the device is off or in another mode)."""
CL_PLANNED: Final = "planned"
CL_BOOSTING: Final = "boosting"
CL_BLOCKED: Final = "blocked"
"""Someone changed the setpoint or mode during a boost: no boosting until tomorrow (H4)."""
CL_SHADOW: Final = "shadow"
CL_OFF: Final = "off"
CLIMATE_STATES: Final = (CL_IDLE, CL_PLANNED, CL_BOOSTING, CL_BLOCKED, CL_SHADOW, CL_OFF, "avoiding")
CLIMATE_STORAGE_KEY: Final = f"{DOMAIN}.climate"

# Two cars, a switch and a car steered by its app (C9, OPDRACHT-control-api-twee-autos).
SUBENTRY_CAR: Final = "car"
CONF_CHARGE_POWER: Final = "charge_power_w"
"""What a car draws while charging (W): the fixed power of a charger with only a switch."""
CONF_CONTINUOUS: Final = "continuous"
EXTERNAL: Final = "external"
"""Charger adapter: steered by the car's app; Control only reads it, counts it and advises."""
CONF_ASSUMED: Final = "assumed_connected"
"""No *car connected* entity: a car is always there (a session per day)."""
CONF_DEFAULT_CAR: Final = "default_car"
CONF_FIXED_W: Final = "fixed_power_w"
CONF_PHASE_LINE: Final = "phase_line"
"""The phase a one-phase charger is on (L1, L2, L3), for the grid room per phase."""
PHASE_LINES: Final = ("L1", "L2", "L3")
CONF_PLAN_START: Final = "planned_start_entity"
CONF_PLAN_END: Final = "planned_end_entity"
DEFAULT_EXTERNAL_W: Final = 2300
"""A car on a socket, one phase, 10 A, until measured (B4)."""
FULL_OR_ABSENT: Final = "full_or_absent"
EXTERNAL_CAPTAIN: Final = "external_captain"
# Hot water, SG-ready and a switch (C6b, C6c): how Control boosts a heating device.
BOILER: Final = "boiler"
"""An electric water heater (register_load kind ``other``)."""
CONF_CONTROL: Final = "control"
CONTROL_CLIMATE: Final = "climate"
"""Setpoint of a climate entity: up while heating, down while cooling (C6a)."""
CONTROL_WATER: Final = "water_heater"
"""Target temperature of a water_heater entity: up (C6b)."""
CONTROL_SG_READY: Final = "sg_ready"
"""Two relays of a heat pump's SG-ready input: state 3 (recommended on) in a block, state 2 (normal) after (C6c)."""
CONTROL_SWITCH: Final = "switch"
"""A switch that boosts (a boost input, a heating element): on in a block, off after (C6c)."""
CONTROLS: Final = (CONTROL_CLIMATE, CONTROL_WATER, CONTROL_SG_READY, CONTROL_SWITCH)
CONF_RELAY_2: Final = "relay2_entity"
CONF_SWITCH_INVERTED: Final = "switch_inverted"
"""A switch that heats when off (a holiday mode: on = do not heat)."""
CONF_WATER_TEMP: Final = "water_temp_entity"
"""The water temperature of a boiler steered by a switch (optional)."""
CONF_WATER_MIN: Final = "water_min_temp"
"""Below this the switch heats, also outside a block (comfort); back above it plus COMFORT_MARGIN."""
COMFORT_MARGIN: Final = 2.0
"""SG-ready contact 2; contact 1 is the main entity."""
DEFAULT_WATER_OFFSET: Final = 5.0
DEFAULT_MAX_WATER: Final = 55.0
DEFAULT_WATER_KWH: Final = 2.0
DEFAULT_WATER_READY_BY: Final = "18:00:00"

# Off at expensive moments (C6d, ONTWERP-C6 §8, H6–H9).
CL_AVOIDING: Final = "avoiding"
CONF_AVOID_BLOCK: Final = "avoid_block_min"
CONF_AVOID_DAY: Final = "avoid_day_min"
CONF_AVOID_MIN_TEMP: Final = "avoid_min_temp"
CONF_AVOID_MAX_TEMP: Final = "avoid_max_temp"
DEFAULT_AVOID_BLOCK: Final = 60
DEFAULT_AVOID_DAY: Final = 120
DEFAULT_AVOID_MIN_TEMP: Final = 19.0
DEFAULT_AVOID_MAX_TEMP: Final = 27.0
CONF_AVOID_SHORTEST: Final = "avoid_shortest_min"
"""Off while expensive: a red moment shorter than this is skipped (per airco)."""
CONF_AVOID_JOIN: Final = "avoid_join_min"
"""Off while expensive: red blocks at most this far apart are one block (per airco)."""
DEFAULT_AVOID_SHORTEST: Final = 30
DEFAULT_AVOID_JOIN: Final = 45

# Shadow mode for all devices: plan, but switch nothing.
SETTINGS_STORAGE_KEY: Final = f"{DOMAIN}.settings"
SHADOW: Final = "shadow"

# The loads Control made in ZEPHYR (register_load), to take them out again (registered.py).
REGISTERED_STORAGE_KEY: Final = f"{DOMAIN}.registered"

# Devices taken over from ZEPHYR's large consumers (importer.py).
CONF_ZEPHYR_CONSUMER: Final = "zephyr_consumer"
"""The id of the ZEPHYR consumer a device was taken over from."""
IMPORTED_STORAGE_KEY: Final = f"{DOMAIN}.imported"

# Off at expensive moments: switch off, or turn the setpoint down and back (H6, ONTWERP-C6 §8.3).
CONF_AVOID_ACTION: Final = "avoid_action"
CONF_AVOID_LOWER: Final = "avoid_lower"
AVOID_OFF: Final = "off"
AVOID_LOWER: Final = "lower"
AVOID_ACTIONS: Final = (AVOID_OFF, AVOID_LOWER)
DEFAULT_AVOID_LOWER: Final = 2.0
# The home batteries in the blocks of EVCC or the car's app (feature fixed_block_battery).
CONF_BLOCK_BATTERY: Final = "block_battery"
CONF_BLOCK_BATTERY_W: Final = "block_battery_max_w"
BLOCK_BATTERY_HOLD: Final = "hold"
BLOCK_BATTERY_LIMIT: Final = "limit"
BLOCK_BATTERIES: Final = (BLOCK_BATTERY_HOLD, "no_charge", "free", BLOCK_BATTERY_LIMIT)
# The device is on the same breaker as the home batteries (register_load, ZEPHYR 0.8.498).
CONF_SETS_BREAKER: Final = "sets_breaker"
SETS_BREAKERS: Final = ("none", "l1", "l2", "l3", "all")
"""Lower case in Control (translation keys); ZEPHYR wants L1, L2, L3."""
SETS_BREAKER_SINCE: Final = "0.8.498"

# A charger driven by the user's automation (#58): what Control asks, as sensors.
CONF_SELF_SOLAR: Final = "follows_solar_itself"
# The charger balances its load against the grid connection itself: a full grid does not stop it.
CONF_SELF_BALANCING: Final = "balances_load_itself"
READY_BY_DAYS: Final = ("ready_by_mon", "ready_by_tue", "ready_by_wed", "ready_by_thu", "ready_by_fri", "ready_by_sat", "ready_by_sun")
"""A charger's week: *ready by* per weekday (Monday first); none set = ``ready_by`` every day, empty = no departure."""
CONF_KEEP_ON_FULL: Final = "keep_on_when_full"
CONF_FULL_A: Final = "full_current"
"""With *leave on when full*: the current after the goal (empty: the least current)."""
"""Leave charging on once the goal is reached: the car tops itself up and can precondition."""
REQUEST_OFF: Final = "off"
REQUEST_CHARGE: Final = "charge"
REQUEST_SOLAR: Final = "solar"
REQUESTS: Final = (REQUEST_OFF, REQUEST_CHARGE, REQUEST_SOLAR)
AUTOMATION_NOT_FOLLOWING: Final = "automation_not_following"
# Heat pump: boost the heating curve offset too (issue #59).
CONF_CURVE: Final = "curve_offset_entity"
CONF_CURVE_BOOST: Final = "curve_offset_boost"
CONF_CURVE_MAX: Final = "curve_offset_max"
CONF_CURVE_SETPOINT: Final = "curve_with_setpoint"
DEFAULT_CURVE_BOOST: Final = 3.0

# More shapes of a generic charger (plan L1, L2, L4): what *charge* is, besides a switch.
CONF_CHARGE_INVERTED: Final = "charge_inverted"
"""The switch pauses: on = paused (e.g. *pause session*)."""
CONF_STOP: Final = "stop_entity"
"""With a start button as *charge*: the button (or script) that stops."""
CONF_SELECT_OFF: Final = "select_off"
CONF_SELECT_CHARGE: Final = "select_charge"
CONF_SELECT_SOLAR: Final = "select_solar"
"""With a mode select as *charge*: its options for off, charge and (optionally) the charger's own solar mode."""
CONF_PHASE_ONE: Final = "phase_one_option"
CONF_PHASE_THREE: Final = "phase_three_option"
"""With a select as the phase switch: its options for one and three phases."""
CHARGE_BY_SWITCH: Final = "switch"
CHARGE_BY_SELECT: Final = "select"
CHARGE_BY_BUTTONS: Final = "buttons"
SELECT_DOMAINS: Final = ("select", "input_select")
BUTTON_DOMAINS: Final = ("button", "input_button", "script")

# Cloud integrations with a daily API quota: at most this many boosts a day (plan W2).
CONF_MAX_BOOSTS: Final = "max_boosts_per_day"
QUOTA_PLATFORMS: Final = {"vicare": 4, "tado": 4}
"""Integrations whose cloud counts every call in a daily quota: their default limit of boosts per day."""

CONF_BOOST_AFTER_CHANGE: Final = "boost_after_change"
"""Someone else changes the setpoint or offset during a boost: boost from their value instead of letting go."""

# EVCC as the hands of ZEPHYR's plan: who steers an EVCC loadpoint.
CONF_EVCC_CAPTAIN: Final = "evcc_captain"
CONF_EVCC_API_KEY: Final = "evcc_api_key"
CAPTAIN_EVCC: Final = "evcc"
"""EVCC plans and steers; Control reads it and reports EVCC's plan to ZEPHYR (the default)."""
CAPTAIN_CONTROL: Final = "control"
"""Control steers EVCC by ZEPHYR's plan: it sets EVCC's mode (off, now, solar); EVCC sets current and phases."""
EVCC_CAPTAINS: Final = (CAPTAIN_EVCC, CAPTAIN_CONTROL)

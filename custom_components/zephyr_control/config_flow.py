"""Setup: one ZEPHYR Control per Home Assistant, with an appliance subentry per driven appliance (C2)."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, ConfigSubentryFlow, SubentryFlowResult
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import selector

from .appliances import ApplianceConfigError, validate, zephyr_name_taken
from .assumed import ASSUMED_STATE, is_assumed
from .cars import validate_car
from .chargers import validate_charger
from .climates import validate_climate
from .const import (
    ADAPTERS,
    AIRCO,
    AUTOMATION,
    AVOID_ACTIONS,
    AVOID_OFF,
    BLOCK_BATTERIES,
    BLOCK_BATTERY_HOLD,
    BLOCK_BATTERY_LIMIT,
    BOILER,
    BRAND_ADAPTERS,
    BUTTON_DOMAINS,
    CAPTAIN_EVCC,
    CHARGER_ADAPTERS,
    CLIMATE_KINDS,
    CONF_ADAPTER,
    CONF_ASSUMED,
    CONF_AUTO_DAYS,
    CONF_AUTO_NOT_BEFORE,
    CONF_AUTO_PLAN,
    CONF_AVOID_ACTION,
    CONF_AVOID_BLOCK,
    CONF_AVOID_DAY,
    CONF_AVOID_JOIN,
    CONF_AVOID_LOWER,
    CONF_AVOID_MAX_TEMP,
    CONF_AVOID_MIN_TEMP,
    CONF_AVOID_SHORTEST,
    CONF_BATTERY_KWH,
    CONF_BLOCK_BATTERY,
    CONF_BLOCK_BATTERY_W,
    CONF_BOOST_AFTER_CHANGE,
    CONF_BOOST_KWH,
    CONF_CHARGE_INVERTED,
    CONF_CHARGE_POWER,
    CONF_CHARGE_SWITCH,
    CONF_CLIMATE,
    CONF_CONFIRM_MIN,
    CONF_CONNECTED,
    CONF_CONNECTED_STATES,
    CONF_CONTINUOUS,
    CONF_CONTROL,
    CONF_CURRENT,
    CONF_CURRENT_INTERVAL,
    CONF_CURVE,
    CONF_CURVE_BOOST,
    CONF_CURVE_MAX,
    CONF_CURVE_SETPOINT,
    CONF_DEFAULT_CAR,
    CONF_DEVICE,
    CONF_DONE_BY,
    CONF_DOOR,
    CONF_DURATION,
    CONF_EARLIEST,
    CONF_EFFICIENCY,
    CONF_ENERGY,
    CONF_EVCC_API_KEY,
    CONF_EVCC_CAPTAIN,
    CONF_EVCC_URL,
    CONF_FIXED_W,
    CONF_FULL_A,
    CONF_GRACE_MIN,
    CONF_KEEP_ON_FULL,
    CONF_KIND,
    CONF_LOADPOINT,
    CONF_MAX_A,
    CONF_MAX_BOOSTS,
    CONF_MAX_HEAT,
    CONF_MIN_A,
    CONF_MIN_COOL,
    CONF_MODE,
    CONF_NAME,
    CONF_OFFSET,
    CONF_PHASE_LINE,
    CONF_PHASE_ONE,
    CONF_PHASE_SWITCH,
    CONF_PHASE_THREE,
    CONF_PHASES,
    CONF_PLAN_END,
    CONF_PLAN_START,
    CONF_POWER,
    CONF_POWER_W,
    CONF_READY,
    CONF_READY_BY,
    CONF_RELAY_2,
    CONF_RUNNING_W,
    CONF_SELECT_CHARGE,
    CONF_SELECT_OFF,
    CONF_SELECT_SOLAR,
    CONF_SELF_BALANCING,
    CONF_SELF_SOLAR,
    CONF_SESSION_ENERGY,
    CONF_SETS_BREAKER,
    CONF_SMART_MODE,
    CONF_SOC,
    CONF_START,
    CONF_STATUS,
    CONF_STOP,
    CONF_SWITCH,
    CONF_SWITCH_INVERTED,
    CONF_TARGET_KWH,
    CONF_TARGET_SOC,
    CONF_WATER_MIN,
    CONF_WATER_TEMP,
    CONF_ZEPHYR_APPLIANCE,
    CONTROL_CLIMATE,
    CONTROL_SG_READY,
    CONTROL_SWITCH,
    CONTROL_WATER,
    CONTROLS,
    DEFAULT_AVOID_JOIN,
    DEFAULT_AVOID_LOWER,
    DEFAULT_AVOID_MAX_TEMP,
    DEFAULT_AVOID_MIN_TEMP,
    DEFAULT_AVOID_SHORTEST,
    DEFAULT_BOOST_KWH,
    DEFAULT_CLIMATE_READY_BY,
    DEFAULT_CONFIRM_MIN,
    DEFAULT_CURVE_BOOST,
    DEFAULT_EFFICIENCY,
    DEFAULT_EVCC_URL,
    DEFAULT_GRACE_MIN,
    DEFAULT_MAX_A,
    DEFAULT_MAX_HEAT,
    DEFAULT_MAX_WATER,
    DEFAULT_MIN_A,
    DEFAULT_MIN_COOL,
    DEFAULT_OFFSET,
    DEFAULT_PHASES,
    DEFAULT_POWER_W,
    DEFAULT_READY_BY,
    DEFAULT_RUNNING_W,
    DEFAULT_TARGET_KWH,
    DEFAULT_TARGET_SOC,
    DEFAULT_WATER_KWH,
    DEFAULT_WATER_OFFSET,
    DEFAULT_WATER_READY_BY,
    DEFAULT_ZAPTEC_INTERVAL,
    DOMAIN,
    ELECTROLUX,
    EVCC,
    EVCC_CAPTAINS,
    EXTERNAL,
    GENERIC,
    HEAT_PUMP,
    HOME_CONNECT,
    HOME_CONNECT_LOCAL,
    KINDS,
    LG_THINQ,
    MIELE,
    MIELE_LAN,
    MODE_CONTROL,
    MODES,
    PEBLAR,
    PHASE_LINES,
    PLUG,
    READY_BY_DAYS,
    SELECT_DOMAINS,
    SETS_BREAKERS,
    SUBENTRY_APPLIANCE,
    SUBENTRY_CAR,
    SUBENTRY_CHARGER,
    SUBENTRY_CLIMATE,
    WASHER,
    WEEKDAYS,
    ZAPTEC,
    ZEPHYR,
)
from .consumers import async_get_consumers, existing_consumer
from .counters import counter_problem
from .evcc import EvccError, async_read_state, normalize_url, read_loadpoint, validate_evcc
from .seen_states import async_seen_states


class ZephyrControlConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, config_entry: ConfigEntry[Any]) -> dict[str, type[ConfigSubentryFlow]]:
        return {
            SUBENTRY_APPLIANCE: ApplianceSubentryFlow,
            SUBENTRY_CHARGER: ChargerSubentryFlow,
            SUBENTRY_CLIMATE: ClimateSubentryFlow,
            SUBENTRY_CAR: CarSubentryFlow,
        }

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(title="ZEPHYR Control", data={})
        return self.async_show_form(step_id="user")


def _select(options: tuple[str, ...], key: str) -> selector.SelectSelector:
    return selector.SelectSelector(
        selector.SelectSelectorConfig(options=list(options), translation_key=key, mode=selector.SelectSelectorMode.DROPDOWN)
    )


def _minutes(maximum: int) -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(min=1, max=maximum, step=1, unit_of_measurement="min", mode=selector.NumberSelectorMode.BOX)
    )


# Words that point to the right entity of a brand's device (its entity ids, unique ids and translation keys):
# only a suggestion, the user confirms.
_HINTS: dict[str, dict[str, tuple[str, tuple[str, ...]]]] = {
    HOME_CONNECT: {
        CONF_READY: ("binary_sensor", ("remote_start", "remote_control_start")),
        CONF_DOOR: ("sensor", ("door",)),
        CONF_STATUS: ("sensor", ("operation_state",)),
    },
    HOME_CONNECT_LOCAL: {
        CONF_START: ("button", ("start_program",)),
        CONF_READY: ("binary_sensor", ("remote_start",)),
        CONF_DOOR: ("binary_sensor", ("door_state",)),
        CONF_STATUS: ("sensor", ("operation_state",)),
        CONF_DURATION: ("sensor", ("sensor_remaining_program_time",)),  # before the start: the chosen program
    },
    MIELE_LAN: {
        CONF_START: ("button", ("start_process",)),
        CONF_READY: ("binary_sensor", ("mobile_start",)),
        CONF_DOOR: ("binary_sensor", ("door_open",)),
    },
    MIELE: {
        CONF_START: ("button", ("start",)),
        CONF_READY: ("binary_sensor", ("mobile_start",)),
        CONF_DOOR: ("binary_sensor", ("door",)),
    },
    ELECTROLUX: {
        CONF_START: ("button", ("appliance_start", "start")),
        CONF_READY: ("sensor", ("remote_control",)),
        CONF_DOOR: ("binary_sensor", ("door",)),
    },
    LG_THINQ: {
        CONF_START: ("button", ("operation",)),
        CONF_READY: ("binary_sensor", ("remote_start", "remote_control")),
        CONF_DOOR: ("binary_sensor", ("door",)),
    },
}


def _opt(key: str, values: dict[str, Any]) -> vol.Optional:
    value = values.get(key)
    return vol.Optional(key, description={"suggested_value": value}) if value not in (None, "") else vol.Optional(key)


def _req(key: str, values: dict[str, Any]) -> vol.Required:
    value = values.get(key)
    return vol.Required(key, description={"suggested_value": value}) if value not in (None, "") else vol.Required(key)


def _counter_errors(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, str]:
    """A kWh counter that starts again per run or day is no meter for ZEPHYR (counters.py); and the ZEPHYR fields."""
    problem = counter_problem(hass, data.get(CONF_ENERGY))
    if problem:
        return {CONF_ENERGY: problem}
    return _zephyr_field_errors(data)


def _zephyr_field_errors(data: dict[str, Any]) -> dict[str, str]:
    if data.get(CONF_BLOCK_BATTERY) == BLOCK_BATTERY_LIMIT and not data.get(CONF_BLOCK_BATTERY_W):
        return {CONF_BLOCK_BATTERY_W: "block_battery_w_needed"}
    if data.get(CONF_SETS_BREAKER) not in (None, "none") and not data.get(CONF_POWER):
        return {CONF_SETS_BREAKER: "sets_breaker_needs_power"}
    return {}


def _zephyr_fields(values: dict[str, Any], blocks: bool) -> dict[Any, Any]:
    """The sets' breaker (all devices ZEPHYR counts); with ``blocks`` also the batteries in another planner's blocks."""
    fields: dict[Any, Any] = {}
    if blocks:
        fields[vol.Required(CONF_BLOCK_BATTERY, default=values.get(CONF_BLOCK_BATTERY, BLOCK_BATTERY_HOLD))] = _select(
            BLOCK_BATTERIES, "block_battery"
        )
        fields[_opt(CONF_BLOCK_BATTERY_W, values)] = _box(100, 20000, 100, "W")
    fields[_opt(CONF_SETS_BREAKER, values)] = _select(SETS_BREAKERS, "sets_breaker")
    return fields


class _ZephyrKnows:
    """Is this device already a large consumer in ZEPHYR, with another counter (feature list_consumers)?

    Then the form says so and proposes ZEPHYR's counter: with the same counter ``register_load``
    uses that consumer (``known``) and adds no second one. A second submit with the user's own
    choice is accepted, and so is any choice when ZEPHYR's counter would not fit (counters.py).
    """

    def __init__(self) -> None:
        self.warned: tuple[str, Any] | None = None
        self.placeholders: dict[str, str] = {"consumer": "", "counter": ""}

    async def check(self, hass: HomeAssistant, entry: ConfigEntry[Any], data: dict[str, Any], climate: str | None = None) -> dict[str, str]:
        link = getattr(getattr(entry, "runtime_data", None), "link", None)
        consumers = await async_get_consumers(hass, link is not None and link.has("list_consumers"))
        if not consumers:
            return {}
        found = existing_consumer(hass, consumers, {"energy": data.get(CONF_ENERGY), "power": data.get(CONF_POWER), "climate": climate})
        theirs = found.get("energy_entity") if found is not None else None
        if found is None or not isinstance(theirs, str) or counter_problem(hass, theirs) is not None:
            return {}
        key = (str(found["id"]), data.get(CONF_ENERGY))
        if self.warned == key:
            return {}  # told once: the user keeps their own choice
        self.warned = key
        self.placeholders = {"consumer": str(found.get("name") or found["id"]), "counter": theirs}
        data[CONF_ENERGY] = theirs  # proposed in the form
        return {CONF_ENERGY: "consumer_in_zephyr"}


def _entity(domains: list[str], device_class: str | None = None, include: list[str] | None = None) -> selector.EntitySelector:
    config = selector.EntitySelectorConfig(domain=domains)
    if device_class is not None:
        config = selector.EntitySelectorConfig(domain=domains, device_class=device_class)
    if include is not None:
        config = selector.EntitySelectorConfig(include_entities=include)
    return selector.EntitySelector(config)


def _zephyr_field(values: dict[str, Any], choices: list[selector.SelectOptionDict] | None) -> Any:
    """The ZEPHYR appliance: a list from ZEPHYR (feature list_appliances, stored by id), else its name typed."""
    current = str(values.get(CONF_ZEPHYR_APPLIANCE, ""))
    if not choices:
        return selector.TextSelector()
    if current and current not in [c["value"] for c in choices]:
        # Set up before the list existed (a name) or gone from ZEPHYR: keep it choosable.
        choices = [*choices, selector.SelectOptionDict(value=current, label=current)]
    return selector.SelectSelector(selector.SelectSelectorConfig(options=choices, mode=selector.SelectSelectorMode.DROPDOWN))


def _common_fields(values: dict[str, Any], choices: list[selector.SelectOptionDict] | None = None) -> dict[Any, Any]:
    return {
        vol.Required(CONF_ZEPHYR_APPLIANCE, default=values.get(CONF_ZEPHYR_APPLIANCE, "")): _zephyr_field(values, choices),
        _opt(CONF_DONE_BY, values): selector.TimeSelector(),
        vol.Optional(CONF_AUTO_PLAN, default=bool(values.get(CONF_AUTO_PLAN, False))): selector.BooleanSelector(),
        _opt(CONF_AUTO_NOT_BEFORE, values): selector.TimeSelector(),
        vol.Optional(CONF_AUTO_DAYS, default=list(values.get(CONF_AUTO_DAYS, WEEKDAYS))): selector.SelectSelector(
            selector.SelectSelectorConfig(
                options=list(WEEKDAYS), translation_key="weekday", multiple=True, mode=selector.SelectSelectorMode.LIST
            )
        ),
        vol.Required(CONF_MODE, default=values.get(CONF_MODE, MODE_CONTROL)): _select(MODES, "mode"),
        vol.Required(CONF_RUNNING_W, default=values.get(CONF_RUNNING_W, DEFAULT_RUNNING_W)): selector.NumberSelector(
            selector.NumberSelectorConfig(min=1, max=500, step=1, unit_of_measurement="W", mode=selector.NumberSelectorMode.BOX)
        ),
        vol.Required(CONF_CONFIRM_MIN, default=values.get(CONF_CONFIRM_MIN, DEFAULT_CONFIRM_MIN)): _minutes(60),
        vol.Required(CONF_GRACE_MIN, default=values.get(CONF_GRACE_MIN, DEFAULT_GRACE_MIN)): _minutes(240),
    }


def _device_entities(hass: HomeAssistant, device_id: str | None, domain: str) -> list[str]:
    if not device_id:
        return []
    return [e.entity_id for e in er.async_entries_for_device(er.async_get(hass), device_id) if e.domain == domain]


def _suggest(hass: HomeAssistant, adapter: str, device_id: str | None) -> dict[str, str]:
    """The likely entities of the brand's device for each field (by id and translation key)."""
    found: dict[str, str] = {}
    if not device_id:
        return found
    entries = er.async_entries_for_device(er.async_get(hass), device_id)
    for key, (domain, words) in _HINTS.get(adapter, {}).items():
        for e in entries:
            text = f"{e.entity_id} {e.unique_id} {e.translation_key or ''}".lower()
            # A disabled entity has no state: suggested, it would keep the appliance from ever being ready.
            if e.domain == domain and e.disabled_by is None and any(w in text for w in words):
                found[key] = e.entity_id
                break
    return found


def _entity_fields(hass: HomeAssistant, adapter: str, values: dict[str, Any]) -> dict[Any, Any]:
    """The entities Control uses, per adapter; for a brand only the entities of its device."""
    # A program's duration for ZEPHYR's plan (ZEPHYR stretches the learned profile to it).
    power = {_opt(CONF_POWER, values): _entity(["sensor"], "power"), _opt(CONF_DURATION, values): _entity(["sensor"])}
    device = values.get(CONF_DEVICE)
    if adapter == HOME_CONNECT:
        return {
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "sensor")),
            _opt(CONF_STATUS, values): _entity([], include=_device_entities(hass, device, "sensor")),
            **power,
        }
    if adapter == HOME_CONNECT_LOCAL:
        return {
            _opt(CONF_START, values): _entity([], include=_device_entities(hass, device, "button")),
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity(
                [], include=_device_entities(hass, device, "binary_sensor") + _device_entities(hass, device, "sensor")
            ),
            _opt(CONF_STATUS, values): _entity([], include=_device_entities(hass, device, "sensor")),
            **power,
        }
    if adapter in (MIELE, MIELE_LAN):
        return {
            _req(CONF_START, values): _entity([], include=_device_entities(hass, device, "button")),
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            **power,
        }
    if adapter == ELECTROLUX:
        return {
            _req(CONF_START, values): _entity([], include=_device_entities(hass, device, "button")),
            # Its *Remote control* is a sensor (enabled, disabled, ...), not a binary_sensor.
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            **power,
        }
    if adapter == LG_THINQ:
        return {
            _req(CONF_START, values): _entity([], include=_device_entities(hass, device, "button")),
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _req(CONF_POWER, values): _entity(["sensor"], "power"),
            _opt(CONF_DURATION, values): _entity(["sensor"]),
        }
    if adapter == PLUG:
        return {
            _req(CONF_SWITCH, values): _entity(["switch"]),
            _req(CONF_POWER, values): _entity(["sensor"], "power"),
        }
    return {
        _req(CONF_START, values): _entity(["button", "input_button", "switch", "input_boolean", "script"]),
        _opt(CONF_READY, values): _entity(["binary_sensor"]),
        _opt(CONF_DOOR, values): _entity(["binary_sensor", "sensor"]),
        _opt(CONF_STATUS, values): _entity(["binary_sensor"]),
        **power,
    }


def _matching(choices: list[selector.SelectOptionDict], name: str) -> str:
    """The ZEPHYR appliance with the same name as the one being added, else the first."""
    for choice in choices:
        if choice["label"].strip().lower() == name.strip().lower():
            return choice["value"]
    return choices[0]["value"]


def _clean(base: dict[str, Any], user_input: dict[str, Any]) -> dict[str, Any]:
    data = {**base, **{k: v for k, v in user_input.items() if v not in (None, "")}}
    data[CONF_ZEPHYR_APPLIANCE] = str(data.get(CONF_ZEPHYR_APPLIANCE, "")).strip()
    for key in (CONF_CONFIRM_MIN, CONF_GRACE_MIN):
        if key in data:
            data[key] = int(data[key])
    if CONF_RUNNING_W in data:
        data[CONF_RUNNING_W] = float(data[CONF_RUNNING_W])
    return data


class ApplianceSubentryFlow(ConfigSubentryFlow):
    """An appliance Control drives: what it is and how Control reaches it, the details, and (for a brand) its entities."""

    def __init__(self) -> None:
        self._base: dict[str, Any] = {}
        self._name = ""

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            self._base = {CONF_KIND: user_input[CONF_KIND], CONF_ADAPTER: user_input[CONF_ADAPTER]}
            self._name = str(user_input[CONF_NAME]).strip()
            return await self.async_step_details()
        schema = vol.Schema(
            {
                vol.Required(CONF_NAME): selector.TextSelector(),
                vol.Required(CONF_KIND, default=WASHER): _select(KINDS, "kind"),
                vol.Required(CONF_ADAPTER, default=HOME_CONNECT): _select(ADAPTERS, "adapter"),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    async def async_step_details(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """The ZEPHYR appliance, goal, mode and limits; for a brand its device, otherwise the entities too."""
        adapter = self._base[CONF_ADAPTER]
        brand = adapter in BRAND_ADAPTERS
        errors: dict[str, str] = {}
        values: dict[str, Any] = {CONF_ZEPHYR_APPLIANCE: self._name}
        if user_input is not None:
            data = _clean(self._base, user_input)
            values = data
            if brand:
                errors = self._check_name(data, except_id=None)
                if not errors:
                    self._base = data
                    return await self.async_step_entities()
            else:
                errors = self._check(data, except_id=None)
                if not errors:
                    return self.async_create_entry(title=self._name, data=data)
        choices = await self._zephyr_choices()
        if choices and user_input is None:
            values[CONF_ZEPHYR_APPLIANCE] = _matching(choices, self._name)
        fields = _common_fields(values, choices)
        if brand:
            fields = {
                vol.Required(CONF_DEVICE, default=values.get(CONF_DEVICE, vol.UNDEFINED)): selector.DeviceSelector(
                    selector.DeviceSelectorConfig(integration=adapter)
                ),
                **fields,
            }
        else:
            fields = {**fields, **_entity_fields(self.hass, adapter, values)}
        return self.async_show_form(
            step_id="details", data_schema=vol.Schema(fields), errors=errors, description_placeholders={"adapter": adapter}
        )

    async def async_step_entities(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """A brand: which entities of its device tell ready, door and status (suggested, the user confirms)."""
        adapter = self._base[CONF_ADAPTER]
        values = {**_suggest(self.hass, adapter, self._base.get(CONF_DEVICE)), **self._base}
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean(self._base, user_input)
            values = data
            errors = self._check(data, except_id=None)
            if not errors:
                return self.async_create_entry(title=self._name, data=data)
        return self.async_show_form(
            step_id="entities",
            data_schema=vol.Schema(_entity_fields(self.hass, adapter, values)),
            errors=errors,
            description_placeholders={"adapter": adapter},
        )

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Change everything but the kind, the adapter and the device (for those: remove and add again)."""
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        base = {k: subentry.data[k] for k in (CONF_KIND, CONF_ADAPTER, CONF_DEVICE) if k in subentry.data}
        adapter = base[CONF_ADAPTER]
        values: dict[str, Any] = dict(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean(base, user_input)
            values = data
            errors = self._check(data, except_id=subentry.subentry_id)
            if not errors:
                return self.async_update_and_abort(entry, subentry, data=data)
        fields = {**_common_fields(values, await self._zephyr_choices()), **_entity_fields(self.hass, adapter, values)}
        return self.async_show_form(
            step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors, description_placeholders={"adapter": adapter}
        )

    async def _zephyr_choices(self) -> list[selector.SelectOptionDict] | None:
        """ZEPHYR's planned appliances (feature list_appliances), or None to type the name."""
        runtime = getattr(self._get_entry(), "runtime_data", None)
        if runtime is None or not runtime.link.has("list_appliances"):
            return None
        try:
            response = await self.hass.services.async_call(ZEPHYR, "get_appliances", {}, blocking=True, return_response=True)
        except HomeAssistantError:
            return None
        listed = response.get("appliances") if isinstance(response, dict) else None
        if not isinstance(listed, list):
            return None
        choices = [
            selector.SelectOptionDict(value=str(a["appliance_id"]), label=str(a.get("name") or a["appliance_id"]))
            for a in listed
            if isinstance(a, dict) and a.get("appliance_id")
        ]
        return choices or None

    def _check_name(self, data: dict[str, Any], except_id: str | None) -> dict[str, str]:
        if not data.get(CONF_ZEPHYR_APPLIANCE):
            return {"base": "zephyr_appliance_required"}
        if zephyr_name_taken(self._get_entry(), data[CONF_ZEPHYR_APPLIANCE], except_id):
            return {CONF_ZEPHYR_APPLIANCE: "zephyr_appliance_taken"}
        return {}

    def _check(self, data: dict[str, Any], except_id: str | None) -> dict[str, str]:
        try:
            validate(data)
        except ApplianceConfigError as err:
            return {"base": str(err.args[0])}
        return self._check_name(data, except_id)


# --- the EV charger (C4) -----------------------------------------------------------------------

# Peblar's entities by words in their ids and translation keys (include, exclude): only a suggestion.
_PEBLAR_HINTS: dict[str, tuple[str, tuple[str, ...], tuple[str, ...]]] = {
    CONF_CHARGE_SWITCH: ("switch", ("charge",), ("force", "phase", "lock", "solar")),
    CONF_PHASE_SWITCH: ("switch", ("force_single_phase", "single_phase"), ()),
    CONF_CURRENT: ("number", ("limit", "current"), ("solar", "threshold", "target")),
    CONF_CONNECTED: ("sensor", ("cp_state", "state"), ("limit", "source", "phase", "uptime")),
    CONF_POWER: ("sensor", ("power",), ("phase", "factor")),
    CONF_SESSION_ENERGY: ("sensor", ("session",), ()),
    CONF_ENERGY: ("sensor", ("lifetime", "energy_total", "total_energy"), ("session",)),
    CONF_SMART_MODE: ("select", ("smart_charging", "smart", "charging_mode"), ()),
}


def _suggest_peblar(hass: HomeAssistant, device_id: str | None) -> dict[str, str]:
    found: dict[str, str] = {}
    if not device_id:
        return found
    entries = er.async_entries_for_device(er.async_get(hass), device_id)
    for key, (domain, words, unless) in _PEBLAR_HINTS.items():
        for e in entries:
            text = f"{e.entity_id} {e.unique_id} {e.translation_key or ''}".lower()
            if e.domain == domain and any(w in text for w in words) and not any(u in text for u in unless):
                found[key] = e.entity_id
                break
    return found


# Zaptec's entities by their translation keys (HACS ``zaptec``): the charger's device, and its installation's
# device for the available current. Only a suggestion.
_ZAPTEC_HINTS: dict[str, tuple[str, str]] = {
    CONF_CHARGE_SWITCH: ("button", "resume_charging"),
    CONF_STOP: ("button", "stop_charging"),
    CONF_CONNECTED: ("sensor", "charger_operation_mode"),
    CONF_POWER: ("sensor", "total_charge_power"),
    CONF_SESSION_ENERGY: ("sensor", "total_charge_power_session"),
    CONF_ENERGY: ("sensor", "signed_meter_value"),
}


def _zaptec_entries(hass: HomeAssistant, device_id: str | None) -> list[er.RegistryEntry]:
    """The entities of the Zaptec config entry the charger's device belongs to (its installation too)."""
    device = dr.async_get(hass).async_get(device_id) if device_id else None
    if device is None:
        return []
    registry = er.async_get(hass)
    found: list[er.RegistryEntry] = []
    for entry_id in device.config_entries:
        found.extend(e for e in er.async_entries_for_config_entry(registry, entry_id) if e.platform == ZAPTEC)
    return found


def _suggest_zaptec(hass: HomeAssistant, device_id: str | None) -> dict[str, str]:
    entries = _zaptec_entries(hass, device_id)
    own = [e for e in entries if e.device_id == device_id and e.disabled_by is None]
    found: dict[str, str] = {}
    for key, (domain, translation_key) in _ZAPTEC_HINTS.items():
        for e in own:
            if e.domain == domain and e.translation_key == translation_key:
                found[key] = e.entity_id
                break
    # The current: the installation's *available current* when it has this one charger, else the charger's own maximum.
    chargers = {e.device_id for e in entries if e.domain == "sensor" and e.translation_key == "charger_operation_mode"}
    wanted = "available_current" if len(chargers) <= 1 else "charger_max_current"
    for key, translation_key in ((CONF_CURRENT, wanted), (CONF_PHASE_SWITCH, "three_to_one_phase_switch_current")):
        for e in entries:
            mine = e.device_id == device_id or translation_key != "charger_max_current"
            if e.domain == "number" and e.translation_key == translation_key and e.disabled_by is None and mine:
                found[key] = e.entity_id
                break
    return found


def _charger_entity_fields(hass: HomeAssistant, adapter: str, values: dict[str, Any]) -> dict[Any, Any]:
    device = values.get(CONF_DEVICE)
    if adapter == ZAPTEC:
        entries = _zaptec_entries(hass, device)

        def zaptec(domain: str, anywhere: bool = False) -> selector.EntitySelector:
            ids = [e.entity_id for e in entries if e.domain == domain and (anywhere or e.device_id == device)]
            return _entity([], include=ids)

        return {
            _req(CONF_CHARGE_SWITCH, values): zaptec("button"),
            _req(CONF_STOP, values): zaptec("button"),
            _opt(CONF_CURRENT, values): zaptec("number", anywhere=True),
            _req(CONF_CONNECTED, values): zaptec("sensor"),
            _opt(CONF_POWER, values): zaptec("sensor"),
            _opt(CONF_SESSION_ENERGY, values): zaptec("sensor"),
            _opt(CONF_ENERGY, values): zaptec("sensor"),
            _opt(CONF_PHASE_SWITCH, values): zaptec("number", anywhere=True),
        }
    if adapter == PEBLAR:

        def own(domain: str) -> selector.EntitySelector:
            return _entity([], include=_device_entities(hass, device, domain))

        return {
            _req(CONF_CHARGE_SWITCH, values): own("switch"),
            _opt(CONF_CURRENT, values): own("number"),
            _req(CONF_CONNECTED, values): own("sensor"),
            _opt(CONF_POWER, values): own("sensor"),
            _opt(CONF_SESSION_ENERGY, values): own("sensor"),
            _opt(CONF_ENERGY, values): own("sensor"),
            _opt(CONF_SMART_MODE, values): own("select"),
            _opt(CONF_PHASE_SWITCH, values): own("switch"),
        }
    if adapter == EXTERNAL:
        moments = ["sensor", "input_datetime", "datetime", "time"]
        return {
            _req(CONF_PLAN_START, values): _entity(moments),
            _req(CONF_PLAN_END, values): _entity(moments),
            _opt(CONF_CONNECTED, values): _entity(["binary_sensor", "sensor"]),
            vol.Optional(CONF_ASSUMED, default=bool(values.get(CONF_ASSUMED, False))): selector.BooleanSelector(),
            _opt(CONF_POWER, values): _entity(["sensor"], "power"),
            _opt(CONF_ENERGY, values): _entity(["sensor"], "energy"),
        }
    if adapter == AUTOMATION:  # Control writes nothing: only what it needs to see whether the automation follows
        return {
            _req(CONF_POWER, values): _entity(["sensor"], "power"),
            _opt(CONF_CONNECTED, values): _entity(["binary_sensor", "sensor"]),
            vol.Optional(CONF_ASSUMED, default=bool(values.get(CONF_ASSUMED, False))): selector.BooleanSelector(),
            _opt(CONF_SESSION_ENERGY, values): _entity(["sensor"], "energy"),
            _opt(CONF_ENERGY, values): _entity(["sensor"], "energy"),
            vol.Optional(CONF_SELF_SOLAR, default=bool(values.get(CONF_SELF_SOLAR, False))): selector.BooleanSelector(),
        }
    return {
        _req(CONF_CHARGE_SWITCH, values): _entity(["switch", "input_boolean", *SELECT_DOMAINS, *BUTTON_DOMAINS]),
        vol.Optional(CONF_CHARGE_INVERTED, default=bool(values.get(CONF_CHARGE_INVERTED, False))): selector.BooleanSelector(),
        _opt(CONF_STOP, values): _entity(list(BUTTON_DOMAINS)),
        _opt(CONF_CURRENT, values): _entity(["number", "input_number", "script"]),
        _opt(CONF_CONNECTED, values): _entity(["binary_sensor", "sensor"]),
        vol.Optional(CONF_ASSUMED, default=bool(values.get(CONF_ASSUMED, False))): selector.BooleanSelector(),
        _opt(CONF_POWER, values): _entity(["sensor"], "power"),
        _opt(CONF_SESSION_ENERGY, values): _entity(["sensor"], "energy"),
        _opt(CONF_ENERGY, values): _entity(["sensor"], "energy"),
        _opt(CONF_PHASE_SWITCH, values): _entity(["switch", "input_boolean", "number", "input_number", *SELECT_DOMAINS]),
    }


def _option_select(hass: HomeAssistant, entity_id: str | None, chosen: str | None) -> selector.SelectSelector:
    return selector.SelectSelector(
        selector.SelectSelectorConfig(
            options=_state_options(hass, entity_id, [chosen] if chosen else []),
            custom_value=True,
            mode=selector.SelectSelectorMode.DROPDOWN,
        )
    )


def _needs_options(values: dict[str, Any]) -> bool:
    """A mode select as *charge*, or a select as the phase switch: which options mean what."""
    return any(str(values.get(key) or "").split(".")[0] in SELECT_DOMAINS for key in (CONF_CHARGE_SWITCH, CONF_PHASE_SWITCH))


def _option_fields(hass: HomeAssistant, values: dict[str, Any]) -> dict[Any, Any]:
    fields: dict[Any, Any] = {}
    charge = values.get(CONF_CHARGE_SWITCH)
    if str(charge or "").split(".")[0] in SELECT_DOMAINS:
        for key in (CONF_SELECT_OFF, CONF_SELECT_CHARGE):
            fields[_req(key, values)] = _option_select(hass, charge, values.get(key))
        fields[_opt(CONF_SELECT_SOLAR, values)] = _option_select(hass, charge, values.get(CONF_SELECT_SOLAR))
    phase = values.get(CONF_PHASE_SWITCH)
    if str(phase or "").split(".")[0] in SELECT_DOMAINS:
        for key in (CONF_PHASE_ONE, CONF_PHASE_THREE):
            fields[_req(key, values)] = _option_select(hass, phase, values.get(key))
    return fields


def _state_options(hass: HomeAssistant, entity_id: str | None, chosen: list[str], seen: list[str] | None = None) -> list[str]:
    """The states a status sensor can have: its enum options, else what it shows now and what it showed
    lately (``seen``, from the history), plus what was chosen."""
    state = hass.states.get(entity_id) if entity_id else None
    options: list[str] = []
    if state is not None:
        listed = state.attributes.get("options")
        if isinstance(listed, list):
            options = [str(o) for o in listed]
        elif state.state not in ("unavailable", "unknown"):
            options = [state.state]
    return list(dict.fromkeys([*options, *(seen or []), *chosen]))


def _connected_states_selector(hass: HomeAssistant, values: dict[str, Any], seen: list[str] | None = None) -> selector.SelectSelector:
    chosen = [str(v) for v in values.get(CONF_CONNECTED_STATES) or []]
    return selector.SelectSelector(
        selector.SelectSelectorConfig(
            options=_state_options(hass, values.get(CONF_CONNECTED), chosen, seen),
            multiple=True,
            custom_value=True,
            mode=selector.SelectSelectorMode.DROPDOWN,
        )
    )


def _connected_states_field(hass: HomeAssistant, values: dict[str, Any], seen: list[str] | None = None) -> dict[Any, Any]:
    chosen = [str(v) for v in values.get(CONF_CONNECTED_STATES) or []]
    return {vol.Required(CONF_CONNECTED_STATES, default=chosen): _connected_states_selector(hass, values, seen)}


def _uses_states(adapter: str, values: dict[str, Any]) -> bool:
    return adapter not in (PEBLAR, ZAPTEC) and str(values.get(CONF_CONNECTED, "")).startswith("sensor.")


def _amps() -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(min=6, max=63, step=1, unit_of_measurement="A", mode=selector.NumberSelectorMode.BOX)
    )


def _charger_settings_fields(values: dict[str, Any], cars: list[selector.SelectOptionDict] | None = None) -> dict[Any, Any]:
    external = values.get(CONF_ADAPTER) == EXTERNAL

    def box(minimum: float, maximum: float, step: float, unit: str) -> selector.NumberSelector:
        return selector.NumberSelector(
            selector.NumberSelectorConfig(
                min=minimum, max=maximum, step=step, unit_of_measurement=unit, mode=selector.NumberSelectorMode.BOX
            )
        )

    return {
        vol.Required(CONF_PHASES, default=str(values.get(CONF_PHASES, DEFAULT_PHASES))): _select(("1", "3"), "phases"),
        vol.Required(CONF_MIN_A, default=values.get(CONF_MIN_A, DEFAULT_MIN_A)): _amps(),
        vol.Required(CONF_MAX_A, default=values.get(CONF_MAX_A, DEFAULT_MAX_A)): _amps(),
        **(
            {}
            if external or values.get(CONF_ADAPTER) == AUTOMATION  # Control writes no current there
            else {
                vol.Required(
                    CONF_CURRENT_INTERVAL,
                    default=values.get(CONF_CURRENT_INTERVAL, DEFAULT_ZAPTEC_INTERVAL if values.get(CONF_ADAPTER) == ZAPTEC else 0),
                ): box(0, 60, 5, "min")
            }
        ),
        **(
            {}
            if external  # the car's app steers it: Control never stops it anyway
            else {vol.Optional(CONF_SELF_BALANCING, default=bool(values.get(CONF_SELF_BALANCING, False))): selector.BooleanSelector()}
        ),
        **_week_fields(values),
        vol.Required(CONF_TARGET_KWH, default=values.get(CONF_TARGET_KWH, DEFAULT_TARGET_KWH)): box(1, 150, 1, "kWh"),
        _opt(CONF_SOC, values): _entity(["sensor"], "battery"),
        _opt(CONF_BATTERY_KWH, values): box(5, 200, 0.5, "kWh"),
        vol.Required(CONF_TARGET_SOC, default=values.get(CONF_TARGET_SOC, DEFAULT_TARGET_SOC)): box(20, 100, 5, "%"),
        vol.Required(CONF_EFFICIENCY, default=values.get(CONF_EFFICIENCY, DEFAULT_EFFICIENCY)): box(50, 100, 1, "%"),
        **(
            {}
            if external
            else {
                vol.Optional(CONF_KEEP_ON_FULL, default=bool(values.get(CONF_KEEP_ON_FULL, False))): selector.BooleanSelector(),
                _opt(CONF_FULL_A, values): _amps(),
            }
        ),
        **(
            {
                _opt(CONF_DEFAULT_CAR, values): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=cars, mode=selector.SelectSelectorMode.DROPDOWN)
                )
            }
            if cars
            else {}
        ),
        _opt(CONF_FIXED_W, values): box(500, 22000, 100, "W"),
        _opt(CONF_PHASE_LINE, values): selector.SelectSelector(
            selector.SelectSelectorConfig(options=list(PHASE_LINES), mode=selector.SelectSelectorMode.DROPDOWN)
        ),
        **_zephyr_fields(values, blocks=external),
    }


def _week_fields(values: dict[str, Any]) -> dict[Any, Any]:
    """*Ready by* per weekday; a charger from before the week gets its one time on every day."""
    week = any(values.get(key) for key in READY_BY_DAYS)
    one = values.get(CONF_READY_BY, DEFAULT_READY_BY)
    return {_opt(key, {key: values.get(key) if week else one}): selector.TimeSelector() for key in READY_BY_DAYS}


def _week_errors(data: dict[str, Any]) -> dict[str, str]:
    """The form's week all empty: never a departure (older settings without a week keep their one time)."""
    if data.get(CONF_ADAPTER) == EVCC or any(data.get(key) for key in READY_BY_DAYS):
        return {}
    return {"base": "ready_by_day_required"}


def _clean_charger(base: dict[str, Any], user_input: dict[str, Any]) -> dict[str, Any]:
    data = {**base, **{k: v for k, v in user_input.items() if v not in (None, "", [])}}
    days = [data[key] for key in READY_BY_DAYS if data.get(key)]
    if days:
        data[CONF_READY_BY] = days[0]  # the one time for what has no week (the panel's default, *next time*)
    if not _uses_states(str(data.get(CONF_ADAPTER)), data):
        data.pop(CONF_CONNECTED_STATES, None)
    if data.get(CONF_ASSUMED):
        data.pop(CONF_CONNECTED_STATES, None)
    domain = str(data.get(CONF_CHARGE_SWITCH) or "").split(".")[0]
    if domain not in SELECT_DOMAINS:
        for key in (CONF_SELECT_OFF, CONF_SELECT_CHARGE, CONF_SELECT_SOLAR):
            data.pop(key, None)
    if domain not in BUTTON_DOMAINS:
        data.pop(CONF_STOP, None)
    if str(data.get(CONF_PHASE_SWITCH) or "").split(".")[0] not in SELECT_DOMAINS:
        data.pop(CONF_PHASE_ONE, None)
        data.pop(CONF_PHASE_THREE, None)
    if CONF_KEEP_ON_FULL in user_input and user_input.get(CONF_FULL_A) in (None, ""):
        data.pop(CONF_FULL_A, None)  # emptied in the settings: the least current again
    for key in (
        CONF_PHASES,
        CONF_MIN_A,
        CONF_MAX_A,
        CONF_TARGET_SOC,
        CONF_FIXED_W,
        CONF_BLOCK_BATTERY_W,
        CONF_CURRENT_INTERVAL,
        CONF_FULL_A,
    ):
        if key in data:
            data[key] = int(data[key])
    for key in (CONF_TARGET_KWH, CONF_BATTERY_KWH, CONF_EFFICIENCY):
        if key in data:
            data[key] = float(data[key])
    return data


def _evcc_fields(values: dict[str, Any]) -> dict[Any, Any]:
    return {
        _req(CONF_EVCC_URL, values): selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.URL)),
        vol.Required(CONF_LOADPOINT, default=values.get(CONF_LOADPOINT, 1)): selector.NumberSelector(
            selector.NumberSelectorConfig(min=1, max=20, step=1, mode=selector.NumberSelectorMode.BOX)
        ),
        _req(CONF_ENERGY, values): _entity(["sensor"], "energy"),
        _opt(CONF_POWER, values): _entity(["sensor"], "power"),
        vol.Required(CONF_EVCC_CAPTAIN, default=values.get(CONF_EVCC_CAPTAIN, CAPTAIN_EVCC)): _select(EVCC_CAPTAINS, "evcc_captain"),
        _opt(CONF_EVCC_API_KEY, values): selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD)),
        **_zephyr_fields(values, blocks=True),
    }


def _clean_evcc(user_input: dict[str, Any]) -> dict[str, Any]:
    data = {k: v for k, v in user_input.items() if v not in (None, "")}
    data[CONF_ADAPTER] = EVCC
    data[CONF_EVCC_URL] = normalize_url(str(data.get(CONF_EVCC_URL, "")))
    data[CONF_LOADPOINT] = int(data.get(CONF_LOADPOINT, 1))
    if CONF_BLOCK_BATTERY_W in data:
        data[CONF_BLOCK_BATTERY_W] = int(data[CONF_BLOCK_BATTERY_W])
    return data


class ChargerSubentryFlow(ConfigSubentryFlow):
    """The EV charger (one in version 1, D4): how Control reaches it, then the installation, car and goal."""

    def __init__(self) -> None:
        self._known = _ZephyrKnows()
        self._base: dict[str, Any] = {}
        self._name = ""

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        entry = self._get_entry()
        if user_input is not None:
            self._name = str(user_input[CONF_NAME]).strip()
            self._base = {CONF_ADAPTER: user_input[CONF_ADAPTER]}
            if user_input[CONF_ADAPTER] == EVCC:
                return await self.async_step_evcc()
            if user_input[CONF_ADAPTER] in (PEBLAR, ZAPTEC):
                return await self.async_step_device()
            return await self.async_step_entities()
        # More chargers at once since C9 (D4 is gone): they share the grid room and the cars.
        driven = any(s.subentry_type == SUBENTRY_CHARGER and s.data.get(CONF_ADAPTER) == PEBLAR for s in entry.subentries.values())
        schema = vol.Schema(
            {
                vol.Required(CONF_NAME): selector.TextSelector(),
                vol.Required(CONF_ADAPTER, default=GENERIC if driven else PEBLAR): _select((*CHARGER_ADAPTERS, EVCC), "charger_adapter"),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    async def async_step_evcc(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """EVCC drives the charger: where Control reads it, and the charger's meters for ZEPHYR."""
        errors: dict[str, str] = {}
        values: dict[str, Any] = {CONF_EVCC_URL: DEFAULT_EVCC_URL, CONF_LOADPOINT: 1}
        if user_input is not None:
            data = _clean_evcc(user_input)
            values = data
            errors = await self._check_evcc(data, None) or await self._known.check(self.hass, self._get_entry(), data)
            if not errors:
                return self.async_create_entry(title=self._name, data=data)
        return self.async_show_form(
            step_id="evcc",
            data_schema=vol.Schema(_evcc_fields(values)),
            errors=errors,
            description_placeholders={"example": DEFAULT_EVCC_URL, **self._known.placeholders},
        )

    async def _check_evcc(self, data: dict[str, Any], except_id: str | None) -> dict[str, str]:
        try:
            validate_evcc(data)
        except ApplianceConfigError as err:
            return {"base": str(err.args[0])}
        taken = any(
            s.subentry_type == SUBENTRY_CHARGER
            and s.subentry_id != except_id
            and s.data.get(CONF_ADAPTER) == EVCC
            and normalize_url(str(s.data.get(CONF_EVCC_URL))) == data[CONF_EVCC_URL]
            and s.data.get(CONF_LOADPOINT) == data[CONF_LOADPOINT]
            for s in self._get_entry().subentries.values()
        )
        if taken:
            return {CONF_LOADPOINT: "evcc_taken"}
        try:
            state = await async_read_state(self.hass, data[CONF_EVCC_URL])
        except EvccError:
            return {CONF_EVCC_URL: "evcc_cannot_connect"}
        if read_loadpoint(state, data[CONF_LOADPOINT]) is None:
            return {CONF_LOADPOINT: "loadpoint_not_found"}
        return _counter_errors(self.hass, data)

    async def async_step_reconfigure_evcc(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """The form's own step: Home Assistant sends the submitted EVCC form here."""
        return await self._reconfigure_evcc(user_input)

    async def _reconfigure_evcc(self, user_input: dict[str, Any] | None) -> SubentryFlowResult:
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        values: dict[str, Any] = dict(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean_evcc(user_input)
            values = data
            errors = await self._check_evcc(data, subentry.subentry_id) or await self._known.check(self.hass, entry, data)
            if not errors:
                return self.async_update_and_abort(entry, subentry, data=data)
        return self.async_show_form(
            step_id="reconfigure_evcc",
            data_schema=vol.Schema(_evcc_fields(values)),
            errors=errors,
            description_placeholders={"example": DEFAULT_EVCC_URL, **self._known.placeholders},
        )

    async def async_step_device(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            self._base[CONF_DEVICE] = user_input[CONF_DEVICE]
            return await self.async_step_entities()
        integration = self._base[CONF_ADAPTER]  # PEBLAR or ZAPTEC
        schema = vol.Schema({vol.Required(CONF_DEVICE): selector.DeviceSelector(selector.DeviceSelectorConfig(integration=integration))})
        return self.async_show_form(step_id="device", data_schema=schema)

    async def async_step_entities(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        adapter = self._base[CONF_ADAPTER]
        suggest = _suggest_zaptec if adapter == ZAPTEC else _suggest_peblar
        values = {**suggest(self.hass, self._base.get(CONF_DEVICE)), **self._base}
        errors: dict[str, str] = {}
        if user_input is not None:
            user_input = dict(user_input)
            errors = _counter_errors(self.hass, user_input) or await self._known.check(self.hass, self._get_entry(), user_input)
        if user_input is not None and not errors:
            self._base = _clean_charger(self._base, user_input)
            if _needs_options(self._base):
                return await self.async_step_options()
            if _uses_states(adapter, self._base):
                return await self.async_step_connected_states()
            self._base.pop(CONF_CONNECTED_STATES, None)
            return await self.async_step_settings()
        return self.async_show_form(
            step_id="entities",
            data_schema=vol.Schema(_charger_entity_fields(self.hass, adapter, {**values, **(user_input or {})})),
            errors=errors,
            description_placeholders={"adapter": adapter, **self._known.placeholders},
        )

    async def async_step_options(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """A mode select as *charge* or a select for the phases: which of its options mean what."""
        if user_input is not None:
            self._base = _clean_charger(self._base, user_input)
            if _uses_states(self._base[CONF_ADAPTER], self._base):
                return await self.async_step_connected_states()
            self._base.pop(CONF_CONNECTED_STATES, None)
            return await self.async_step_settings()
        return self.async_show_form(step_id="options", data_schema=vol.Schema(_option_fields(self.hass, self._base)))

    async def async_step_connected_states(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """*Car connected* is a status sensor: which of its states mean a car is plugged in."""
        errors: dict[str, str] = {}
        if user_input is not None:
            states = [str(v).strip() for v in user_input.get(CONF_CONNECTED_STATES) or [] if str(v).strip()]
            if states:
                self._base[CONF_CONNECTED_STATES] = states
                return await self.async_step_settings()
            errors = {"base": "connected_states_required"}
        state = self.hass.states.get(str(self._base.get(CONF_CONNECTED)))
        seen = await async_seen_states(self.hass, self._base.get(CONF_CONNECTED))
        return self.async_show_form(
            step_id="connected_states",
            data_schema=vol.Schema(_connected_states_field(self.hass, self._base, seen)),
            errors=errors,
            description_placeholders={"now": state.state if state is not None else "-"},
        )

    async def async_step_settings(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        errors: dict[str, str] = {}
        values: dict[str, Any] = dict(self._base)
        if user_input is not None:
            data = _clean_charger(self._base, user_input)
            values = data
            try:
                validate_charger(data)
            except ApplianceConfigError as err:
                errors = {"base": str(err.args[0])}
            else:
                errors = _week_errors(data) or _zephyr_field_errors(data)
            if not errors:
                return self.async_create_entry(title=self._name, data=data)
        return self.async_show_form(
            step_id="settings", data_schema=vol.Schema(_charger_settings_fields(values, _car_choices(self._get_entry()))), errors=errors
        )

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Everything but the adapter and the device (for those: remove and add again)."""
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        if subentry.data.get(CONF_ADAPTER) == EVCC:
            return await self._reconfigure_evcc(user_input)
        base = {k: subentry.data[k] for k in (CONF_ADAPTER, CONF_DEVICE) if k in subentry.data}
        values: dict[str, Any] = dict(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean_charger(base, user_input)
            values = data
            try:
                validate_charger(data)
            except ApplianceConfigError as err:
                errors = {"base": str(err.args[0])}
            else:
                errors = _week_errors(data) or _counter_errors(self.hass, data) or await self._known.check(self.hass, entry, data)
            if not errors:
                return self.async_update_and_abort(entry, subentry, data=data)
        fields = _charger_entity_fields(self.hass, base[CONF_ADAPTER], values)
        if base[CONF_ADAPTER] not in (PEBLAR, ZAPTEC):
            seen = await async_seen_states(self.hass, values.get(CONF_CONNECTED))
            fields = {
                **fields,
                vol.Optional(CONF_CONNECTED_STATES, default=list(values.get(CONF_CONNECTED_STATES) or [])): _connected_states_selector(
                    self.hass, values, seen
                ),
            }
        fields = {**fields, **_option_fields(self.hass, values), **_charger_settings_fields(values, _car_choices(entry))}
        return self.async_show_form(
            step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors, description_placeholders=self._known.placeholders
        )


def _box(minimum: float, maximum: float, step: float, unit: str) -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(min=minimum, max=maximum, step=step, unit_of_measurement=unit, mode=selector.NumberSelectorMode.BOX)
    )


def _climate_fields(values: dict[str, Any]) -> dict[Any, Any]:
    """The device, optional meters, and how far and how much Control may boost; per way of control."""
    control = values.get(CONF_CONTROL, CONTROL_CLIMATE)
    water = control == CONTROL_WATER
    switches = ["switch", "input_boolean"]
    device: dict[Any, Any]
    if control == CONTROL_CLIMATE:
        device = {_req(CONF_CLIMATE, values): _entity(["climate"])}
    elif water:
        device = {_req(CONF_CLIMATE, values): _entity(["water_heater"])}
    elif control == CONTROL_SG_READY:
        device = {_req(CONF_CLIMATE, values): _entity(switches), _req(CONF_RELAY_2, values): _entity(switches)}
    else:
        device = {
            _req(CONF_CLIMATE, values): _entity([*switches, "light"]),
            vol.Required(CONF_SWITCH_INVERTED, default=bool(values.get(CONF_SWITCH_INVERTED, False))): selector.BooleanSelector(),
        }
        if values.get(CONF_KIND) == BOILER:  # comfort: heat below a minimum, also outside a block
            device.update(
                {
                    _opt(CONF_WATER_TEMP, values): _entity(["sensor"], "temperature"),
                    _opt(CONF_WATER_MIN, values): _box(10, 70, 1, "°C"),
                }
            )
    meters = {
        _opt(CONF_POWER, values): _entity(["sensor"], "power"),
        _opt(CONF_ENERGY, values): _entity(["sensor"], "energy"),
        **_zephyr_fields(values, blocks=False),
    }
    boost: dict[Any, Any] = {}
    if control == CONTROL_CLIMATE:
        boost = {
            _opt(CONF_MAX_BOOSTS, values): _box(0, 48, 1, "×"),
            vol.Required(CONF_OFFSET, default=values.get(CONF_OFFSET, DEFAULT_OFFSET)): _box(0.5, 5, 0.5, "°C"),
            vol.Required(CONF_MAX_HEAT, default=values.get(CONF_MAX_HEAT, DEFAULT_MAX_HEAT)): _box(15, 28, 0.5, "°C"),
            vol.Required(CONF_MIN_COOL, default=values.get(CONF_MIN_COOL, DEFAULT_MIN_COOL)): _box(16, 28, 0.5, "°C"),
        }
        if values.get(CONF_KIND) == HEAT_PUMP:  # a heating curve offset, boosted too (#59)
            boost.update(
                {
                    _opt(CONF_CURVE, values): _entity(["number", "input_number", "climate"]),
                    vol.Required(CONF_CURVE_BOOST, default=values.get(CONF_CURVE_BOOST, DEFAULT_CURVE_BOOST)): _box(0.5, 10, 0.5, "K"),
                    _opt(CONF_CURVE_MAX, values): _box(-10, 20, 0.5, "K"),
                    vol.Required(CONF_CURVE_SETPOINT, default=values.get(CONF_CURVE_SETPOINT, True)): selector.BooleanSelector(),
                }
            )
        if values.get(CONF_KIND) == AIRCO:  # off at expensive moments: only the airco for now (H10)
            boost.update(
                {
                    vol.Required(CONF_AVOID_ACTION, default=values.get(CONF_AVOID_ACTION, AVOID_OFF)): _select(
                        AVOID_ACTIONS, "avoid_action"
                    ),
                    vol.Required(CONF_AVOID_LOWER, default=values.get(CONF_AVOID_LOWER, DEFAULT_AVOID_LOWER)): _box(0.5, 5, 0.5, "°C"),
                }
            )
            boost.update(
                {
                    vol.Required(CONF_AVOID_SHORTEST, default=values.get(CONF_AVOID_SHORTEST, DEFAULT_AVOID_SHORTEST)): _box(
                        0, 120, 15, "min"
                    ),
                    vol.Required(CONF_AVOID_JOIN, default=values.get(CONF_AVOID_JOIN, DEFAULT_AVOID_JOIN)): _box(0, 180, 15, "min"),
                    vol.Required(CONF_AVOID_MIN_TEMP, default=values.get(CONF_AVOID_MIN_TEMP, DEFAULT_AVOID_MIN_TEMP)): _box(
                        10, 25, 0.5, "°C"
                    ),
                    vol.Required(CONF_AVOID_MAX_TEMP, default=values.get(CONF_AVOID_MAX_TEMP, DEFAULT_AVOID_MAX_TEMP)): _box(
                        20, 35, 0.5, "°C"
                    ),
                }
            )
    elif water:
        boost = {
            vol.Required(CONF_OFFSET, default=values.get(CONF_OFFSET, DEFAULT_WATER_OFFSET)): _box(1, 20, 1, "°C"),
            vol.Required(CONF_MAX_HEAT, default=values.get(CONF_MAX_HEAT, DEFAULT_MAX_WATER)): _box(35, 75, 1, "°C"),
        }
    if control in (CONTROL_CLIMATE, CONTROL_WATER):
        after_change = bool(values.get(CONF_BOOST_AFTER_CHANGE, False))
        boost[vol.Required(CONF_BOOST_AFTER_CHANGE, default=after_change)] = selector.BooleanSelector()
    kwh = DEFAULT_BOOST_KWH if control == CONTROL_CLIMATE else DEFAULT_WATER_KWH
    ready_by = DEFAULT_WATER_READY_BY if water else DEFAULT_CLIMATE_READY_BY
    return {
        **device,
        **meters,
        **boost,
        vol.Required(CONF_BOOST_KWH, default=values.get(CONF_BOOST_KWH, kwh)): _box(0.5, 30, 0.5, "kWh"),
        vol.Required(CONF_POWER_W, default=values.get(CONF_POWER_W, DEFAULT_POWER_W)): _box(200, 10000, 50, "W"),
        _opt(CONF_EARLIEST, values): selector.TimeSelector(),
        vol.Required(CONF_READY_BY, default=values.get(CONF_READY_BY, ready_by)): selector.TimeSelector(),
    }


def _clean_climate(base: dict[str, Any], user_input: dict[str, Any]) -> dict[str, Any]:
    data = {**base, **{k: v for k, v in user_input.items() if v not in (None, "")}}
    for key in (CONF_POWER, CONF_ENERGY, CONF_EARLIEST, CONF_CURVE, CONF_CURVE_MAX, CONF_WATER_TEMP, CONF_WATER_MIN):
        if user_input.get(key) in (None, ""):
            data.pop(key, None)
    if not data.get(CONF_CURVE):
        for key in (CONF_CURVE_BOOST, CONF_CURVE_MAX, CONF_CURVE_SETPOINT):
            data.pop(key, None)
    for key in (
        CONF_OFFSET,
        CONF_MAX_HEAT,
        CONF_MIN_COOL,
        CONF_BOOST_KWH,
        CONF_AVOID_MIN_TEMP,
        CONF_AVOID_MAX_TEMP,
        CONF_AVOID_LOWER,
        CONF_CURVE_BOOST,
        CONF_CURVE_MAX,
        CONF_WATER_MIN,
    ):
        if key in data:
            data[key] = float(data[key])
    if user_input.get(CONF_MAX_BOOSTS) in (None, ""):
        data.pop(CONF_MAX_BOOSTS, None)
    for key in (CONF_POWER_W, CONF_AVOID_BLOCK, CONF_AVOID_DAY, CONF_AVOID_SHORTEST, CONF_AVOID_JOIN, CONF_MAX_BOOSTS):
        if key in data:
            data[key] = int(data[key])
    return data


_CONTROL_STEPS = {
    CONTROL_CLIMATE: "climate",
    CONTROL_WATER: "water_heater",
    CONTROL_SG_READY: "sg_ready",
    CONTROL_SWITCH: "switch",
}


def _climate_of(data: dict[str, Any]) -> str | None:
    """The climate or water heater entity (not the relays of SG-ready or a switch)."""
    return data.get(CONF_CLIMATE) if data.get(CONF_CONTROL) in (CONTROL_CLIMATE, CONTROL_WATER) else None


class ClimateSubentryFlow(ConfigSubentryFlow):
    """A heating or cooling device Control may boost (C6a–C6c): never on or off, never another mode."""

    def __init__(self) -> None:
        self._known = _ZephyrKnows()
        self._base: dict[str, Any] = {}
        self._name = ""

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            self._name = str(user_input.get(CONF_NAME, "")).strip()
            self._base = {CONF_KIND: user_input[CONF_KIND], CONF_CONTROL: user_input[CONF_CONTROL]}
            return await self._step_device(None)
        schema = vol.Schema(
            {
                vol.Optional(CONF_NAME): selector.TextSelector(),
                vol.Required(CONF_KIND, default=AIRCO): _select(CLIMATE_KINDS, "climate_kind"),
                vol.Required(CONF_CONTROL, default=CONTROL_CLIMATE): _select(CONTROLS, "climate_control"),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    async def async_step_climate(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self._step_device(user_input)

    async def async_step_water_heater(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self._step_device(user_input)

    async def async_step_sg_ready(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self._step_device(user_input)

    async def async_step_switch(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self._step_device(user_input)

    async def _step_device(self, user_input: dict[str, Any] | None) -> SubentryFlowResult:
        errors: dict[str, str] = {}
        values: dict[str, Any] = dict(self._base)
        if user_input is not None:
            data = _clean_climate(self._base, user_input)
            values = data
            errors = self._check(data, None) or await self._known.check(self.hass, self._get_entry(), data, _climate_of(data))
            if not errors:
                return self.async_create_entry(title=self._name or self._title(data), data=data)
        step = _CONTROL_STEPS.get(self._base[CONF_CONTROL], "climate")
        return self.async_show_form(
            step_id=step, data_schema=vol.Schema(_climate_fields(values)), errors=errors, description_placeholders=self._known.placeholders
        )

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        control = subentry.data.get(CONF_CONTROL, CONTROL_CLIMATE)
        values: dict[str, Any] = {CONF_CONTROL: control, **subentry.data}
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean_climate({CONF_KIND: subentry.data[CONF_KIND], CONF_CONTROL: control}, user_input)
            values = data
            errors = self._check(data, subentry.subentry_id) or await self._known.check(self.hass, entry, data, _climate_of(data))
            if not errors:
                return self.async_update_and_abort(entry, subentry, data=data)
        step = "reconfigure" if control == CONTROL_CLIMATE else f"reconfigure_{_CONTROL_STEPS[control]}"
        return self.async_show_form(
            step_id=step, data_schema=vol.Schema(_climate_fields(values)), errors=errors, description_placeholders=self._known.placeholders
        )

    async def async_step_reconfigure_water_heater(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self.async_step_reconfigure(user_input)

    async def async_step_reconfigure_sg_ready(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self.async_step_reconfigure(user_input)

    async def async_step_reconfigure_switch(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        return await self.async_step_reconfigure(user_input)

    def _title(self, data: dict[str, Any]) -> str:
        state = self.hass.states.get(str(data.get(CONF_CLIMATE)))
        return str(state.name) if state is not None else str(data.get(CONF_CLIMATE))

    def _check(self, data: dict[str, Any], except_id: str | None) -> dict[str, str]:
        try:
            validate_climate(data)
        except ApplianceConfigError as err:
            return {"base": str(err.args[0])}
        taken = any(
            s.subentry_type == SUBENTRY_CLIMATE and s.subentry_id != except_id and s.data.get(CONF_CLIMATE) == data.get(CONF_CLIMATE)
            for s in self._get_entry().subentries.values()
        )
        if taken:
            return {CONF_CLIMATE: "climate_taken"}
        if is_assumed(self.hass, data.get(CONF_CLIMATE)):
            return {CONF_CLIMATE: ASSUMED_STATE}  # infrared: its state is only assumed (A1, refused for now)
        return _counter_errors(self.hass, data)


def _car_choices(entry: ConfigEntry[Any]) -> list[selector.SelectOptionDict]:
    return [
        selector.SelectOptionDict(value=sub.subentry_id, label=sub.title)
        for sub in entry.subentries.values()
        if sub.subentry_type == SUBENTRY_CAR
    ]


def _car_fields(values: dict[str, Any]) -> dict[Any, Any]:
    return {
        _opt(CONF_BATTERY_KWH, values): _box(5, 200, 0.5, "kWh"),
        _opt(CONF_SOC, values): _entity(["sensor"], "battery"),
        _opt(CONF_CHARGE_POWER, values): _box(500, 22000, 100, "W"),
        vol.Optional(CONF_CONTINUOUS, default=bool(values.get(CONF_CONTINUOUS, False))): selector.BooleanSelector(),
    }


def _clean_car(user_input: dict[str, Any]) -> dict[str, Any]:
    data = {k: v for k, v in user_input.items() if v not in (None, "") and k != CONF_NAME}
    if CONF_BATTERY_KWH in data:
        data[CONF_BATTERY_KWH] = float(data[CONF_BATTERY_KWH])
    if CONF_CHARGE_POWER in data:
        data[CONF_CHARGE_POWER] = int(data[CONF_CHARGE_POWER])
    return data


class CarSubentryFlow(ConfigSubentryFlow):
    """A car (C9): its battery, its state of charge and what it draws; per session at a charger of choice."""

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        errors: dict[str, str] = {}
        values: dict[str, Any] = {}
        if user_input is not None:
            name = str(user_input.get(CONF_NAME, "")).strip()
            data = _clean_car(user_input)
            values = {**data, CONF_NAME: name}
            try:
                validate_car(data)
            except ApplianceConfigError as err:
                errors = {"base": str(err.args[0])}
            else:
                return self.async_create_entry(title=name, data=data)
        schema = vol.Schema({_req(CONF_NAME, values): selector.TextSelector(), **_car_fields(values)})
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        values: dict[str, Any] = dict(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean_car(user_input)
            values = data
            try:
                validate_car(data)
            except ApplianceConfigError as err:
                errors = {"base": str(err.args[0])}
            else:
                return self.async_update_and_abort(entry, subentry, data=data)
        return self.async_show_form(step_id="reconfigure", data_schema=vol.Schema(_car_fields(values)), errors=errors)

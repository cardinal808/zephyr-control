"""Setup: one ZEPHYR Control per Home Assistant, with an appliance subentry per driven appliance (C2)."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, ConfigSubentryFlow, SubentryFlowResult
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import selector

from .appliances import ApplianceConfigError, validate, zephyr_name_taken
from .const import (
    ADAPTERS,
    BRAND_ADAPTERS,
    CONF_ADAPTER,
    CONF_CONFIRM_MIN,
    CONF_DEVICE,
    CONF_DONE_BY,
    CONF_DOOR,
    CONF_GRACE_MIN,
    CONF_KIND,
    CONF_MODE,
    CONF_NAME,
    CONF_POWER,
    CONF_READY,
    CONF_RUNNING_W,
    CONF_START,
    CONF_STATUS,
    CONF_SWITCH,
    CONF_ZEPHYR_APPLIANCE,
    DEFAULT_CONFIRM_MIN,
    DEFAULT_GRACE_MIN,
    DEFAULT_RUNNING_W,
    DOMAIN,
    HOME_CONNECT,
    KINDS,
    MIELE,
    MODE_CONTROL,
    MODES,
    PLUG,
    SUBENTRY_APPLIANCE,
    WASHER,
)


class ZephyrControlConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, config_entry: ConfigEntry[Any]) -> dict[str, type[ConfigSubentryFlow]]:
        return {SUBENTRY_APPLIANCE: ApplianceSubentryFlow}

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
    MIELE: {
        CONF_START: ("button", ("start",)),
        CONF_READY: ("binary_sensor", ("mobile_start",)),
        CONF_DOOR: ("binary_sensor", ("door",)),
    },
}


def _opt(key: str, values: dict[str, Any]) -> vol.Optional:
    value = values.get(key)
    return vol.Optional(key, description={"suggested_value": value}) if value not in (None, "") else vol.Optional(key)


def _req(key: str, values: dict[str, Any]) -> vol.Required:
    value = values.get(key)
    return vol.Required(key, description={"suggested_value": value}) if value not in (None, "") else vol.Required(key)


def _entity(domains: list[str], device_class: str | None = None, include: list[str] | None = None) -> selector.EntitySelector:
    config = selector.EntitySelectorConfig(domain=domains)
    if device_class is not None:
        config = selector.EntitySelectorConfig(domain=domains, device_class=device_class)
    if include is not None:
        config = selector.EntitySelectorConfig(include_entities=include)
    return selector.EntitySelector(config)


def _common_fields(values: dict[str, Any]) -> dict[Any, Any]:
    return {
        vol.Required(CONF_ZEPHYR_APPLIANCE, default=values.get(CONF_ZEPHYR_APPLIANCE, "")): selector.TextSelector(),
        _opt(CONF_DONE_BY, values): selector.TimeSelector(),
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
            if e.domain == domain and any(w in text for w in words):
                found[key] = e.entity_id
                break
    return found


def _entity_fields(hass: HomeAssistant, adapter: str, values: dict[str, Any]) -> dict[Any, Any]:
    """The entities Control uses, per adapter; for a brand only the entities of its device."""
    power = {_opt(CONF_POWER, values): _entity(["sensor"], "power")}
    device = values.get(CONF_DEVICE)
    if adapter == HOME_CONNECT:
        return {
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "sensor")),
            _opt(CONF_STATUS, values): _entity([], include=_device_entities(hass, device, "sensor")),
            **power,
        }
    if adapter == MIELE:
        return {
            _req(CONF_START, values): _entity([], include=_device_entities(hass, device, "button")),
            _opt(CONF_READY, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            _opt(CONF_DOOR, values): _entity([], include=_device_entities(hass, device, "binary_sensor")),
            **power,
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
        fields = _common_fields(values)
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
        fields = {**_common_fields(values), **_entity_fields(self.hass, adapter, values)}
        return self.async_show_form(
            step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors, description_placeholders={"adapter": adapter}
        )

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

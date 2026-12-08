"""Setup: one ZEPHYR Control per Home Assistant, with an appliance subentry per driven appliance (C2)."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, ConfigSubentryFlow, SubentryFlowResult
from homeassistant.core import callback
from homeassistant.helpers import selector

from .appliances import ApplianceConfigError, validate, zephyr_name_taken
from .const import (
    ADAPTERS,
    CONF_ADAPTER,
    CONF_CONFIRM_MIN,
    CONF_DEVICE,
    CONF_DONE_BY,
    CONF_GRACE_MIN,
    CONF_KIND,
    CONF_MODE,
    CONF_NAME,
    CONF_POWER,
    CONF_RUNNING_W,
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


def _details_schema(adapter: str, values: dict[str, Any]) -> vol.Schema:
    """The second step: which entities, the goal, the limits and the mode; the entities depend on the adapter."""

    def opt(key: str) -> vol.Optional:
        value = values.get(key)
        return vol.Optional(key, description={"suggested_value": value}) if value not in (None, "") else vol.Optional(key)

    fields: dict[Any, Any] = {
        vol.Required(CONF_ZEPHYR_APPLIANCE, default=values.get(CONF_ZEPHYR_APPLIANCE, "")): selector.TextSelector(),
    }
    if adapter in (HOME_CONNECT, MIELE):
        fields[vol.Required(CONF_DEVICE, default=values.get(CONF_DEVICE, vol.UNDEFINED))] = selector.DeviceSelector(
            selector.DeviceSelectorConfig(integration=adapter)
        )
        fields[opt(CONF_POWER)] = selector.EntitySelector(selector.EntitySelectorConfig(domain="sensor", device_class="power"))
    else:
        fields[vol.Required(CONF_SWITCH, default=values.get(CONF_SWITCH, vol.UNDEFINED))] = selector.EntitySelector(
            selector.EntitySelectorConfig(domain="switch")
        )
        fields[vol.Required(CONF_POWER, default=values.get(CONF_POWER, vol.UNDEFINED))] = selector.EntitySelector(
            selector.EntitySelectorConfig(domain="sensor", device_class="power")
        )
    fields[opt(CONF_DONE_BY)] = selector.TimeSelector()
    fields[vol.Required(CONF_MODE, default=values.get(CONF_MODE, MODE_CONTROL))] = _select(MODES, "mode")
    fields[vol.Required(CONF_RUNNING_W, default=values.get(CONF_RUNNING_W, DEFAULT_RUNNING_W))] = selector.NumberSelector(
        selector.NumberSelectorConfig(min=1, max=500, step=1, unit_of_measurement="W", mode=selector.NumberSelectorMode.BOX)
    )
    fields[vol.Required(CONF_CONFIRM_MIN, default=values.get(CONF_CONFIRM_MIN, DEFAULT_CONFIRM_MIN))] = _minutes(60)
    fields[vol.Required(CONF_GRACE_MIN, default=values.get(CONF_GRACE_MIN, DEFAULT_GRACE_MIN))] = _minutes(240)
    return vol.Schema(fields)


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
    """An appliance Control drives: first what it is and how Control reaches it, then the details."""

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
        adapter = self._base[CONF_ADAPTER]
        errors: dict[str, str] = {}
        values: dict[str, Any] = {CONF_ZEPHYR_APPLIANCE: self._name}
        if user_input is not None:
            data = _clean(self._base, user_input)
            values = data
            errors = self._check(data, except_id=None)
            if not errors:
                return self.async_create_entry(title=self._name, data=data)
        return self.async_show_form(
            step_id="details",
            data_schema=_details_schema(adapter, values),
            errors=errors,
            description_placeholders={"adapter": adapter},
        )

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Change everything but the kind and the adapter (for those: remove and add again)."""
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        base = {CONF_KIND: subentry.data[CONF_KIND], CONF_ADAPTER: subentry.data[CONF_ADAPTER]}
        values: dict[str, Any] = dict(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = _clean(base, user_input)
            values = data
            errors = self._check(data, except_id=subentry.subentry_id)
            if not errors:
                return self.async_update_and_abort(entry, subentry, data=data)
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_details_schema(base[CONF_ADAPTER], values),
            errors=errors,
            description_placeholders={"adapter": base[CONF_ADAPTER]},
        )

    def _check(self, data: dict[str, Any], except_id: str | None) -> dict[str, str]:
        try:
            validate(data)
        except ApplianceConfigError as err:
            return {"base": str(err.args[0])}
        if zephyr_name_taken(self._get_entry(), data[CONF_ZEPHYR_APPLIANCE], except_id):
            return {CONF_ZEPHYR_APPLIANCE: "zephyr_appliance_taken"}
        return {}

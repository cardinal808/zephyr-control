"""The link with ZEPHYR (SPEC-zephyr-control C1): its contract is checked, issues say what to do."""

from __future__ import annotations

from typing import Any

import pytest
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.zephyr_control.const import DOMAIN
from custom_components.zephyr_control.diagnostics import async_get_config_entry_diagnostics

FEATURES = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"]


def _zephyr(hass: HomeAssistant, api: dict[str, Any] | None) -> None:
    """ZEPHYR's actions: ``get_plan`` always, ``get_api`` when it has the contract."""

    async def get_plan(call: ServiceCall) -> dict[str, Any]:
        return {"state": None, "blocks": [], "timeline": []}

    hass.services.async_register("zephyr", "get_plan", get_plan, supports_response=SupportsResponse.ONLY)
    if api is not None:

        async def get_api(call: ServiceCall) -> dict[str, Any]:
            return api

        hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _issue(hass: HomeAssistant, key: str) -> ir.IssueEntry | None:
    return ir.async_get(hass).async_get_issue(DOMAIN, key)


async def test_the_flow_makes_one_entry(hass: HomeAssistant) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    second = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert second["type"] is FlowResultType.ABORT and second["reason"] == "single_instance_allowed"


async def test_a_fitting_zephyr(hass: HomeAssistant) -> None:
    _zephyr(hass, {"api_version": 1, "zephyr_version": "0.8.400", "features": FEATURES})
    entry = await _setup(hass)
    link = entry.runtime_data.link
    assert link.ok and link.has("plan_appliance") and link.zephyr_version == "0.8.400"
    state = hass.states.get("sensor.zephyr_control_zephyr_link")
    assert state is not None and state.state == "ok" and state.attributes["api_version"] == 1
    assert all(_issue(hass, k) is None for k in ("zephyr_missing", "zephyr_too_old", "zephyr_unsupported"))
    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["link"]["state"] == "ok"


async def test_no_zephyr_then_it_arrives(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    assert entry.runtime_data.link.state == "missing" and _issue(hass, "zephyr_missing") is not None
    # ZEPHYR is installed and starts: its actions are registered, Control checks again by itself.
    _zephyr(hass, {"api_version": 1, "zephyr_version": "0.8.400", "features": FEATURES})
    await hass.async_block_till_done()
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=3))
    await hass.async_block_till_done()
    assert entry.runtime_data.link.ok and _issue(hass, "zephyr_missing") is None


@pytest.mark.parametrize(
    ("api", "state", "issue"),
    [
        (None, "too_old", "zephyr_too_old"),  # a ZEPHYR from before the contract
        ({"api_version": 1, "zephyr_version": "0.8.390", "features": ["get_plan"]}, "too_old", "zephyr_too_old"),
        ({"api_version": 2, "zephyr_version": "1.0.0", "features": FEATURES}, "unsupported", "zephyr_unsupported"),
    ],
)
async def test_a_zephyr_that_does_not_fit(hass: HomeAssistant, api: dict[str, Any] | None, state: str, issue: str) -> None:
    _zephyr(hass, api)
    entry = await _setup(hass)
    assert entry.runtime_data.link.state == state
    found = _issue(hass, issue)
    assert found is not None
    if api is not None and state == "too_old":
        assert found.translation_placeholders is not None and "appliance_start_event" in found.translation_placeholders["missing"]

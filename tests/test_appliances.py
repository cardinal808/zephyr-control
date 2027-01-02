"""The appliances Control drives (SPEC-zephyr-control C2): set up as subentries, read into the model."""

from __future__ import annotations

from datetime import time
from typing import Any

import pytest
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.zephyr_control.appliances import Appliance, ApplianceConfigError, validate
from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_APPLIANCE
from custom_components.zephyr_control.diagnostics import async_get_config_entry_diagnostics

PLUG_DATA: dict[str, Any] = {
    "kind": "washer",
    "adapter": "plug",
    "zephyr_appliance": "Wasmachine",
    "switch_entity": "switch.test_plug",
    "power_entity": "sensor.test_plug_power",
}


def _entry(hass: HomeAssistant, subentries: list[ConfigSubentryData] | None = None) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control", subentries_data=subentries or [])
    entry.add_to_hass(hass)
    return entry


async def _setup(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()


def _sub(data: dict[str, Any], title: str = "Wasmachine") -> ConfigSubentryData:
    return ConfigSubentryData(data=data, subentry_type=SUBENTRY_APPLIANCE, title=title, unique_id=None)


async def _add(hass: HomeAssistant, entry: MockConfigEntry, first: dict[str, Any], details: dict[str, Any]) -> Any:
    result = await hass.config_entries.subentries.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "user"
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], first)
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "details"
    return await hass.config_entries.subentries.async_configure(result["flow_id"], details)


async def test_a_plug_appliance_is_added(hass: HomeAssistant) -> None:
    entry = _entry(hass)
    await _setup(hass, entry)
    result = await _add(
        hass,
        entry,
        {"name": "Wasmachine", "kind": "washer", "adapter": "plug"},
        {
            "zephyr_appliance": " Wasmachine ",
            "switch_entity": "switch.test_plug",
            "power_entity": "sensor.test_plug_power",
            "done_by": "17:00:00",
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()  # the entry reloads with the new appliance
    (appliance,) = entry.runtime_data.appliances.values()
    assert appliance.name == "Wasmachine" and appliance.zephyr_appliance == "Wasmachine"
    assert appliance.adapter == "plug" and appliance.acts and appliance.can_confirm
    assert appliance.done_by == time(17, 0)
    assert appliance.limits.running_w == 20 and appliance.limits.confirm_within_min == 10 and appliance.limits.start_grace_min == 30


async def test_a_brand_appliance_picks_entities_of_its_device(hass: HomeAssistant) -> None:
    brand = MockConfigEntry(domain="home_connect")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("home_connect", "test")})
    registry = er.async_get(hass)
    ready = registry.async_get_or_create(
        "binary_sensor", "home_connect", "test-remote_start", config_entry=brand, device_id=device.id, translation_key="remote_start"
    )
    status = registry.async_get_or_create(
        "sensor", "home_connect", "test-operation_state", config_entry=brand, device_id=device.id, translation_key="operation_state"
    )
    entry = _entry(hass)
    await _setup(hass, entry)
    result = await hass.config_entries.subentries.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"], {"name": "Vaatwasser", "kind": "dishwasher", "adapter": "home_connect"}
    )
    assert result["step_id"] == "details"
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"], {"zephyr_appliance": "Vaatwasser", "device_id": device.id, "mode": "shadow"}
    )
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "entities"
    suggested = {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}
    assert suggested == {"ready_entity": ready.entity_id, "status_entity": status.entity_id}
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"], {"ready_entity": ready.entity_id, "status_entity": status.entity_id}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    (appliance,) = entry.runtime_data.appliances.values()
    assert appliance.device_id == device.id and appliance.ready_entity == ready.entity_id and appliance.power_entity is None
    assert not appliance.acts and appliance.can_confirm


async def test_one_control_appliance_per_zephyr_appliance(hass: HomeAssistant) -> None:
    entry = _entry(hass, [_sub(PLUG_DATA)])
    await _setup(hass, entry)
    result = await _add(
        hass,
        entry,
        {"name": "Andere", "kind": "washer", "adapter": "plug"},
        {"zephyr_appliance": "WASMACHINE", "switch_entity": "switch.other", "power_entity": "sensor.other_power"},
    )
    assert result["type"] is FlowResultType.FORM and result["errors"] == {"zephyr_appliance": "zephyr_appliance_taken"}


async def test_reconfigure_keeps_kind_and_adapter(hass: HomeAssistant) -> None:
    entry = _entry(hass, [_sub(PLUG_DATA)])
    await _setup(hass, entry)
    (subentry_id,) = entry.subentries
    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "reconfigure", "subentry_id": subentry_id}
    )
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "reconfigure"
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"],
        {"zephyr_appliance": "Wasmachine", "switch_entity": "switch.test_plug", "power_entity": "sensor.test_plug_power", "mode": "shadow"},
    )
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "reconfigure_successful"
    await hass.async_block_till_done()
    appliance = entry.runtime_data.appliances[subentry_id]
    assert appliance.mode == "shadow" and appliance.kind == "washer" and appliance.adapter == "plug"


async def test_diagnostics_hold_no_names_or_entities(hass: HomeAssistant) -> None:
    entry = _entry(hass, [_sub(PLUG_DATA)])
    await _setup(hass, entry)
    diag = await async_get_config_entry_diagnostics(hass, entry)
    (appliance,) = diag["appliances"]
    assert appliance["adapter"] == "plug" and appliance["has_switch"] and appliance["has_power"]
    text = repr(diag)
    assert "Wasmachine" not in text and "switch." not in text and "sensor." not in text


async def test_an_unusable_appliance_is_skipped(hass: HomeAssistant) -> None:
    entry = _entry(hass, [_sub({**PLUG_DATA, "adapter": "gone"}), _sub({**PLUG_DATA, "zephyr_appliance": "Droger"}, "Droger")])
    await _setup(hass, entry)
    assert [a.name for a in entry.runtime_data.appliances.values()] == ["Droger"]


@pytest.mark.parametrize(
    ("change", "error"),
    [
        ({"kind": "oven"}, "unknown_kind"),
        ({"adapter": "lg"}, "unknown_adapter"),
        ({"zephyr_appliance": "  "}, "zephyr_appliance_required"),
        ({"power_entity": None}, "plug_entities_required"),
        ({"adapter": "miele"}, "device_required"),
        ({"adapter": "miele", "device_id": "x"}, "start_entity_required"),
        ({"adapter": "generic"}, "start_entity_required"),
        ({"adapter": "lg_thinq", "device_id": "x", "start_entity": "button.x", "power_entity": None}, "power_entity_required"),
        ({"mode": "maybe"}, "unknown_mode"),
        ({"running_w": 0}, "running_w_positive"),
    ],
)
def test_validate(change: dict[str, Any], error: str) -> None:
    with pytest.raises(ApplianceConfigError) as err:
        validate({**PLUG_DATA, **change})
    assert err.value.args[0] == error


def test_matches_zephyr_by_name_or_id() -> None:
    appliance = Appliance.from_data("x", "Wasmachine", PLUG_DATA)
    assert appliance.matches("wasmachine ") and appliance.matches(None, "Wasmachine")
    assert not appliance.matches("Droger") and not appliance.matches(None, None)


async def test_removing_an_appliance_reloads(hass: HomeAssistant) -> None:
    entry = _entry(hass, [_sub(PLUG_DATA)])
    await _setup(hass, entry)
    (subentry_id,) = entry.subentries
    assert hass.config_entries.async_remove_subentry(entry, subentry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.appliances == {}


async def test_an_electrolux_appliance_gets_its_entities_suggested(hass: HomeAssistant) -> None:
    brand = MockConfigEntry(domain="electrolux")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("electrolux", "test")})
    registry = er.async_get(hass)
    for domain, uid in (
        ("button", "appliance_pause"),
        ("button", "appliance_start"),
        ("binary_sensor", "door_state"),
        ("sensor", "appliance_state"),
        ("sensor", "remote_control"),
    ):
        registry.async_get_or_create(domain, "electrolux", f"test-{uid}", config_entry=brand, device_id=device.id, translation_key=uid)
    entry = _entry(hass)
    await _setup(hass, entry)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Wasmachine", "kind": "washer", "adapter": "electrolux"})
    result = await flows.async_configure(result["flow_id"], {"zephyr_appliance": "Wasmachine", "device_id": device.id})
    assert result["step_id"] == "entities"
    suggested = {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}
    # The start button, not pause; remote control (a sensor); the door.
    assert suggested == {
        "start_entity": "button.electrolux_test_appliance_start",
        "ready_entity": "sensor.electrolux_test_remote_control",
        "door_entity": "binary_sensor.electrolux_test_door_state",
    }
    result = await flows.async_configure(result["flow_id"], suggested)
    assert result["type"] is FlowResultType.CREATE_ENTRY


async def test_pick_the_zephyr_appliance_from_its_list(hass: HomeAssistant) -> None:
    from homeassistant.core import ServiceCall, ServiceResponse, SupportsResponse

    async def get_api(call: ServiceCall) -> ServiceResponse:
        features = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "list_appliances"]
        return {"api_version": 1, "zephyr_version": "0.8.394", "features": features}

    async def get_plan(call: ServiceCall) -> ServiceResponse:
        return {"state": None, "blocks": [], "timeline": []}

    async def get_appliances(call: ServiceCall) -> ServiceResponse:
        return {
            "appliances": [
                {"appliance_id": "z-dish", "name": "Vaatwasser", "kind": "dishwasher"},
                {"appliance_id": "z-wash", "name": "Wasmachine", "kind": "washer"},
            ]
        }

    for name, handler in (("get_api", get_api), ("get_plan", get_plan), ("get_appliances", get_appliances)):
        hass.services.async_register("zephyr", name, handler, supports_response=SupportsResponse.ONLY)
    entry = _entry(hass)
    await _setup(hass, entry)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "wasmachine", "kind": "washer", "adapter": "plug"})
    field = next(v for k, v in result["data_schema"].schema.items() if str(k) == "zephyr_appliance")
    assert [o["label"] for o in field.config["options"]] == ["Vaatwasser", "Wasmachine"]
    default = next(k for k in result["data_schema"].schema if str(k) == "zephyr_appliance").default()
    assert default == "z-wash"  # the one with the same name
    result = await flows.async_configure(
        result["flow_id"], {"zephyr_appliance": "z-wash", "switch_entity": "switch.test_plug", "power_entity": "sensor.test_plug_power"}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    (appliance,) = entry.runtime_data.appliances.values()
    assert appliance.zephyr_appliance == "z-wash"
    # ZEPHYR's events carry the id too: a rename in ZEPHYR does not break the link.
    assert appliance.matches("Washing machine (renamed)", "z-wash") and not appliance.matches("Wasmachine", "z-dish")


async def test_a_home_connect_local_appliance_gets_its_entities_suggested(hass: HomeAssistant) -> None:
    """Home Connect Local / Direct (homeconnect_ws): its translation keys; a disabled entity is not suggested."""
    brand = MockConfigEntry(domain="homeconnect_ws")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("homeconnect_ws", "test")})
    registry = er.async_get(hass)
    for domain, uid in (
        ("button", "button_abort_program"),
        ("button", "button_start_program"),
        ("binary_sensor", "binary_sensor_door_not_lockable"),
        ("binary_sensor", "binary_sensor_door_state"),
        ("binary_sensor", "binary_remote_start_allowed"),
        ("sensor", "sensor_door_state"),
        ("sensor", "sensor_operation_state"),
        ("sensor", "sensor_estimated_remaining_program_time"),
        ("sensor", "sensor_remaining_program_time"),
    ):
        registry.async_get_or_create(domain, "homeconnect_ws", f"test-{uid}", config_entry=brand, device_id=device.id, translation_key=uid)
    # As the integration ships it: Remote start allowed disabled.
    registry.async_update_entity(
        "binary_sensor.homeconnect_ws_test_binary_remote_start_allowed", disabled_by=er.RegistryEntryDisabler.INTEGRATION
    )
    entry = _entry(hass)
    await _setup(hass, entry)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Vaatwasser", "kind": "dishwasher", "adapter": "homeconnect_ws"})
    result = await flows.async_configure(result["flow_id"], {"zephyr_appliance": "Vaatwasser", "device_id": device.id})
    assert result["step_id"] == "entities"
    suggested = {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}
    assert suggested == {
        "start_entity": "button.homeconnect_ws_test_button_start_program",
        "door_entity": "binary_sensor.homeconnect_ws_test_binary_sensor_door_state",
        "status_entity": "sensor.homeconnect_ws_test_sensor_operation_state",
        "duration_entity": "sensor.homeconnect_ws_test_sensor_remaining_program_time",
    }
    result = await flows.async_configure(result["flow_id"], suggested)
    assert result["type"] is FlowResultType.CREATE_ENTRY


async def test_a_miele_lan_appliance_gets_its_entities_suggested(hass: HomeAssistant) -> None:
    brand = MockConfigEntry(domain="miele_lan")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("miele_lan", "test")})
    registry = er.async_get(hass)
    for domain, uid in (
        ("button", "wake"),
        ("button", "stop_process"),
        ("button", "start_process"),
        ("binary_sensor", "smart_grid"),
        ("binary_sensor", "mobile_start"),
        ("binary_sensor", "door_open"),
        ("sensor", "status"),
    ):
        registry.async_get_or_create(domain, "miele_lan", f"test-{uid}", config_entry=brand, device_id=device.id, translation_key=uid)
    entry = _entry(hass)
    await _setup(hass, entry)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Wasmachine", "kind": "washer", "adapter": "miele_lan"})
    result = await flows.async_configure(result["flow_id"], {"zephyr_appliance": "Wasmachine", "device_id": device.id})
    suggested = {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}
    assert suggested == {
        "start_entity": "button.miele_lan_test_start_process",
        "ready_entity": "binary_sensor.miele_lan_test_mobile_start",
        "door_entity": "binary_sensor.miele_lan_test_door_open",
    }
    result = await flows.async_configure(result["flow_id"], suggested)
    assert result["type"] is FlowResultType.CREATE_ENTRY

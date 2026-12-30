"""Running an appliance at ZEPHYR's planned moment (SPEC-zephyr-control C3)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import Event, HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed, async_mock_service

from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_APPLIANCE
from custom_components.zephyr_control.runner import ApplianceRunner

FEATURES = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"]

PLUG: dict[str, Any] = {
    "kind": "washer",
    "adapter": "plug",
    "zephyr_appliance": "Wasmachine",
    "switch_entity": "switch.test_plug",
    "power_entity": "sensor.test_plug_power",
}
HOME_CONNECT: dict[str, Any] = {
    "kind": "dishwasher",
    "adapter": "home_connect",
    "zephyr_appliance": "Vaatwasser",
    "device_id": "test-device",
    "ready_entity": "binary_sensor.test_remote_start",
    "door_entity": "sensor.test_door",
    "status_entity": "sensor.test_operation_state",
}


class Zephyr:
    """ZEPHYR stood in for by its contract: get_api, plan_appliance, clear_appliance."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.planned: list[dict[str, Any]] = []
        self.cleared: list[str] = []

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.400", "features": FEATURES}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            return {"state": None, "blocks": [], "timeline": []}

        async def plan(call: ServiceCall) -> ServiceResponse:
            self.planned.append(dict(call.data))
            return {
                "planned": [
                    {
                        "appliance": call.data["appliance"],
                        "window_start": "2026-12-08T13:15:00+00:00",
                        "window_end": "2026-12-08T15:10:00+00:00",
                    }
                ]
            }

        async def clear(call: ServiceCall) -> None:
            self.cleared.append(call.data["appliance"])

        hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "get_plan", get_plan, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "plan_appliance", plan, supports_response=SupportsResponse.OPTIONAL)
        hass.services.async_register("zephyr", "clear_appliance", clear)


async def _setup(hass: HomeAssistant, data: dict[str, Any], title: str = "Wasmachine") -> ApplianceRunner:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[ConfigSubentryData(data=data, subentry_type=SUBENTRY_APPLIANCE, title=title, unique_id=None)],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    (runner,) = entry.runtime_data.runners.values()
    return runner


def _entity(hass: HomeAssistant, runner: ApplianceRunner, key: str) -> str:
    domain = "sensor" if key == "appliance_state" else "button"
    entity_id = er.async_get(hass).async_get_entity_id(domain, DOMAIN, f"{runner.appliance.id}_{key}")
    assert entity_id is not None
    return entity_id


def _fire(hass: HomeAssistant, name: str, start_ago: timedelta = timedelta(0)) -> None:
    start = dt_util.utcnow() - start_ago
    hass.bus.async_fire(
        "zephyr_appliance_start",
        {
            "appliance": name,
            "appliance_id": "z1",
            "kind": "washer",
            "start": start.isoformat(),
            "finish": (start + timedelta(hours=2)).isoformat(),
        },
    )


async def _later(hass: HomeAssistant, freezer: FrozenDateTimeFactory, delta: timedelta) -> None:
    freezer.tick(delta)
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_plug_starts_confirms_and_finishes(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    runner = await _setup(hass, PLUG)
    turn_on = async_mock_service(hass, "switch", "turn_on")
    events: list[str] = []

    @callback
    def record(event: Event[Any]) -> None:
        events.append(event.data["state"])

    hass.bus.async_listen("zephyr_control_appliance", record)

    _fire(hass, "wasmachine")  # ZEPHYR's name, matched case-insensitively
    await hass.async_block_till_done()
    assert len(turn_on) == 1 and turn_on[0].data["entity_id"] == "switch.test_plug"
    assert runner.state == "starting" and runner.by == "control"
    assert hass.states.get(_entity(hass, runner, "appliance_state")).state == "starting"  # type: ignore[union-attr]

    hass.states.async_set("sensor.test_plug_power", "1900", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"

    hass.states.async_set("sensor.test_plug_power", "1", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(minutes=1))
    await _later(hass, freezer, timedelta(minutes=10))
    assert runner.state == "done"
    assert events == ["waiting", "starting", "running", "done"]


async def test_home_connect_waits_until_ready(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("binary_sensor.test_remote_start", "off")
    hass.states.async_set("sensor.test_door", "closed")
    hass.states.async_set("sensor.test_operation_state", "ready")
    start = async_mock_service(hass, "home_connect", "start_selected_program")
    runner = await _setup(hass, HOME_CONNECT, "Vaatwasser")

    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    assert runner.state == "waiting" and runner.reason == "remote_start_off" and not start

    hass.states.async_set("binary_sensor.test_remote_start", "on")
    hass.states.async_set("sensor.test_door", "open")
    await _later(hass, freezer, timedelta(seconds=30))
    assert runner.reason == "door_open" and not start

    hass.states.async_set("sensor.test_door", "closed")
    await _later(hass, freezer, timedelta(seconds=30))
    assert len(start) == 1 and start[0].data == {"device_id": "test-device"}
    hass.states.async_set("sensor.test_operation_state", "run")
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"


async def test_not_ready_in_time_fails_with_a_notification(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("binary_sensor.test_remote_start", "off")
    runner = await _setup(hass, HOME_CONNECT, "Vaatwasser")
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    for _ in range(61):  # 30 minutes of retries
        await _later(hass, freezer, timedelta(seconds=30))
    assert runner.state == "failed" and runner.reason == "not_ready: remote_start_off"
    found = persistent_notification._async_get_or_create_notifications(hass)
    notification = found[f"{DOMAIN}_{runner.appliance.id}"]
    assert "Vaatwasser" in notification["message"] and "remote start is off" in notification["message"]


async def test_already_running_is_left_alone(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "on")
    hass.states.async_set("sensor.test_plug_power", "2000", {"unit_of_measurement": "W"})
    runner = await _setup(hass, PLUG)
    turn_on = async_mock_service(hass, "switch", "turn_on")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert runner.state == "running" and runner.by == "other" and not turn_on


async def test_shadow_writes_nothing(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0")
    runner = await _setup(hass, {**PLUG, "mode": "shadow"})
    turn_on = async_mock_service(hass, "switch", "turn_on")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert runner.state == "shadow" and not turn_on


async def test_other_appliance_and_late_events(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    runner = await _setup(hass, PLUG)
    turn_on = async_mock_service(hass, "switch", "turn_on")
    _fire(hass, "Droger")
    await hass.async_block_till_done()
    assert runner.state == "idle"
    _fire(hass, "Wasmachine", start_ago=timedelta(hours=2))  # e.g. after a restart: past start + 30 min
    await hass.async_block_till_done()
    assert runner.state == "failed" and runner.reason == "too_late" and not turn_on


async def test_no_confirmation_fails(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0")
    runner = await _setup(hass, PLUG)
    async_mock_service(hass, "switch", "turn_on")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    for _ in range(41):  # 10 minutes of confirmation polls
        await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "failed" and runner.reason == "not_running"


async def test_a_refused_start_is_retried_then_fails(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    calls: list[ServiceCall] = []

    async def refuse(call: ServiceCall) -> None:
        calls.append(call)
        raise HomeAssistantError("not allowed")

    hass.services.async_register("home_connect", "start_selected_program", refuse)
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    runner = await _setup(hass, {**HOME_CONNECT, "start_grace": 1}, "Vaatwasser")
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    assert runner.state == "waiting" and runner.reason == "start_refused"
    await _later(hass, freezer, timedelta(seconds=30))
    await _later(hass, freezer, timedelta(seconds=30))
    assert len(calls) == 3 and runner.state == "failed" and runner.reason == "start_refused: not allowed"


async def test_buttons_plan_start_now_and_cancel(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0")
    runner = await _setup(hass, {**PLUG, "done_by": "17:00:00"})
    turn_on = async_mock_service(hass, "switch", "turn_on")

    await hass.services.async_call("button", "press", {"entity_id": _entity(hass, runner, "plan")}, blocking=True)
    assert zephyr.planned[0]["appliance"] == "Wasmachine" and "T17:00:00" in zephyr.planned[0]["done_before"]
    # Contract v1 gives the window, not the chosen start: no planned start yet, the window is kept.
    assert runner.state == "planned" and runner.planned_start is None
    assert runner.window_start is not None and runner.window_start.hour == 13

    await hass.services.async_call("button", "press", {"entity_id": _entity(hass, runner, "cancel")}, blocking=True)
    assert zephyr.cleared == ["Wasmachine"] and runner.state == "idle"

    await hass.services.async_call("button", "press", {"entity_id": _entity(hass, runner, "start_now")}, blocking=True)
    await hass.async_block_till_done()
    assert zephyr.cleared == ["Wasmachine", "Wasmachine"] and len(turn_on) == 1 and runner.state == "starting"


async def test_plan_without_zephyr_says_so(hass: HomeAssistant) -> None:
    runner = await _setup(hass, PLUG)
    with pytest.raises(HomeAssistantError) as err:
        await hass.services.async_call("button", "press", {"entity_id": _entity(hass, runner, "plan")}, blocking=True)
    assert err.value.translation_key == "zephyr_not_ready"


async def test_miele_waits_for_its_start_button(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("button.test_start", "unavailable")
    hass.states.async_set("binary_sensor.test_mobile_start", "on")
    hass.states.async_set("binary_sensor.test_door", "off")
    data = {
        "kind": "washer",
        "adapter": "miele",
        "zephyr_appliance": "Wasmachine",
        "device_id": "test-device",
        "start_entity": "button.test_start",
        "ready_entity": "binary_sensor.test_mobile_start",
        "door_entity": "binary_sensor.test_door",
    }
    runner = await _setup(hass, data)
    # After the setup: Control's own buttons register the real button.press; this stands in for Miele's.
    press = async_mock_service(hass, "button", "press")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert runner.reason == "start_unavailable" and not press
    hass.states.async_set("button.test_start", "unknown")  # a button never pressed: available
    await _later(hass, freezer, timedelta(seconds=30))
    assert [c.data["entity_id"] for c in press] == ["button.test_start"]
    # No power sensor and no status: started, but not confirmable.
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running" and runner.reason == "unconfirmed"


async def test_generic_runs_a_script(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("script.test_start", "off")
    hass.states.async_set("binary_sensor.test_running", "off")
    turn_on = async_mock_service(hass, "script", "turn_on")
    data = {
        "kind": "dryer",
        "adapter": "generic",
        "zephyr_appliance": "Droger",
        "start_entity": "script.test_start",
        "status_entity": "binary_sensor.test_running",
    }
    runner = await _setup(hass, data, "Droger")
    _fire(hass, "Droger")
    await hass.async_block_till_done()
    assert [c.data["entity_id"] for c in turn_on] == ["script.test_start"] and runner.state == "starting"


async def test_diagnostics_include_the_run(hass: HomeAssistant) -> None:
    from custom_components.zephyr_control.diagnostics import async_get_config_entry_diagnostics

    runner = await _setup(hass, PLUG)
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["appliances"][0]["run"]["state"] == "idle"
    assert runner.appliance.name not in repr(diag)


async def test_electrolux_presses_its_start_button(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("button.test_appliance_start", "unavailable")
    hass.states.async_set("binary_sensor.test_door", "on")  # open
    hass.states.async_set("sensor.test_power", "0", {"unit_of_measurement": "W"})
    data = {
        "kind": "dishwasher",
        "adapter": "electrolux",
        "zephyr_appliance": "Vaatwasser",
        "device_id": "test-device",
        "start_entity": "button.test_appliance_start",
        "door_entity": "binary_sensor.test_door",
        "power_entity": "sensor.test_power",
    }
    runner = await _setup(hass, data, "Vaatwasser")
    press = async_mock_service(hass, "button", "press")
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    assert runner.reason == "door_open" and not press
    hass.states.async_set("binary_sensor.test_door", "off")
    await _later(hass, freezer, timedelta(seconds=30))
    assert runner.reason == "start_unavailable" and not press
    hass.states.async_set("button.test_appliance_start", "unknown")
    await _later(hass, freezer, timedelta(seconds=30))
    assert [c.data["entity_id"] for c in press] == ["button.test_appliance_start"] and runner.state == "starting"
    hass.states.async_set("sensor.test_power", "1800", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"


async def test_home_connect_local_presses_its_start_button(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Remote start allowed and the door, then Start program; Delayed Start in either spelling counts as started."""
    Zephyr(hass)
    hass.states.async_set("button.test_start_program", "unknown")
    hass.states.async_set("binary_sensor.test_remote_start_allowed", "off")
    hass.states.async_set("binary_sensor.test_door_state", "off")
    hass.states.async_set("sensor.test_operation_state", "ready")
    data = {
        "kind": "washer",
        "adapter": "homeconnect_ws",
        "zephyr_appliance": "Wasmachine",
        "device_id": "test-device",
        "start_entity": "button.test_start_program",
        "ready_entity": "binary_sensor.test_remote_start_allowed",
        "door_entity": "binary_sensor.test_door_state",
        "status_entity": "sensor.test_operation_state",
    }
    runner = await _setup(hass, data)
    press = async_mock_service(hass, "button", "press")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert runner.reason == "remote_start_off" and not press
    hass.states.async_set("binary_sensor.test_remote_start_allowed", "on")
    await _later(hass, freezer, timedelta(seconds=30))
    assert [c.data["entity_id"] for c in press] == ["button.test_start_program"] and runner.state == "starting"
    hass.states.async_set("sensor.test_operation_state", "delayed_start")
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"


async def test_home_connect_local_without_a_button_calls_start_program(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("sensor.test_operation_state", "ready")
    data = {
        "kind": "washer",
        "adapter": "homeconnect_ws",
        "zephyr_appliance": "Wasmachine",
        "device_id": "test-device",
        "status_entity": "sensor.test_operation_state",
    }
    runner = await _setup(hass, data)
    start = async_mock_service(hass, "homeconnect_ws", "start_program")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert [c.data for c in start] == [{"device_id": "test-device"}] and runner.state == "starting"
    hass.states.async_set("sensor.test_operation_state", "run")
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"


async def test_miele_lan_presses_start_with_mobile_start_on(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("button.test_start_process", "unknown")
    hass.states.async_set("binary_sensor.test_mobile_start", "on")
    hass.states.async_set("binary_sensor.test_door_open", "on")
    hass.states.async_set("sensor.test_power", "0", {"unit_of_measurement": "W"})
    data = {
        "kind": "dryer",
        "adapter": "miele_lan",
        "zephyr_appliance": "Droger",
        "device_id": "test-device",
        "start_entity": "button.test_start_process",
        "ready_entity": "binary_sensor.test_mobile_start",
        "door_entity": "binary_sensor.test_door_open",
        "power_entity": "sensor.test_power",
    }
    runner = await _setup(hass, data, "Droger")
    press = async_mock_service(hass, "button", "press")
    _fire(hass, "Droger")
    await hass.async_block_till_done()
    assert runner.reason == "door_open" and not press
    hass.states.async_set("binary_sensor.test_door_open", "off")
    await _later(hass, freezer, timedelta(seconds=30))
    assert [c.data["entity_id"] for c in press] == ["button.test_start_process"] and runner.state == "starting"
    hass.states.async_set("sensor.test_power", "2000", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"


async def test_lg_presses_only_while_it_stands_still(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("button.test_operation", "unknown")
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    hass.states.async_set("sensor.test_power", "unavailable")
    data = {
        "kind": "washer",
        "adapter": "lg_thinq",
        "zephyr_appliance": "Wasmachine",
        "device_id": "test-device",
        "start_entity": "button.test_operation",
        "ready_entity": "binary_sensor.test_remote_start",
        "power_entity": "sensor.test_power",
    }
    runner = await _setup(hass, data)
    press = async_mock_service(hass, "button", "press")
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    # Its button starts and pauses: without knowing it stands still, Control does not press.
    assert runner.reason == "running_unknown" and not press
    hass.states.async_set("sensor.test_power", "1", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=30))
    assert [c.data["entity_id"] for c in press] == ["button.test_operation"] and runner.state == "starting"
    # Not confirmed: Control does not press again (that could pause it); it reports.
    for _ in range(41):
        await _later(hass, freezer, timedelta(seconds=15))
    assert len(press) == 1 and runner.state == "failed" and runner.reason == "not_running"


async def test_shadow_mode_for_all_starts_nothing(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    hass_storage["zephyr_control.settings"] = {"version": 1, "minor_version": 1, "key": "zephyr_control.settings", "data": {"shadow": True}}
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0")
    runner = await _setup(hass, PLUG)  # the appliance itself is in mode control
    turn_on = async_mock_service(hass, "switch", "turn_on")
    assert runner.shadow is not None and runner.shadow.on  # kept over a restart
    _fire(hass, "Wasmachine")
    await hass.async_block_till_done()
    assert runner.state == "shadow" and not turn_on

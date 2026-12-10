"""Control's websocket API for the panel (C8, OPDRACHT-control-api-panel)."""

from __future__ import annotations

import asyncio
from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed, async_mock_service
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.zephyr_control.const import DOMAIN, STORAGE_KEY, SUBENTRY_APPLIANCE

V1 = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"]
PLUG: dict[str, Any] = {
    "kind": "washer",
    "adapter": "plug",
    "zephyr_appliance": "Wasmachine",
    "switch_entity": "switch.test_plug",
    "power_entity": "sensor.test_plug_power",
    "done_by": "17:00:00",
}
SID = "01TESTAPPLIANCE"


class Zephyr:
    """ZEPHYR by its contract; with ``details`` its plan_appliance also answers the chosen start and costs."""

    def __init__(self, hass: HomeAssistant, features: list[str], details: bool = False) -> None:
        self.calls: list[dict[str, Any]] = []
        self.cleared: list[str] = []

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.400", "features": features}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            return {"state": None, "blocks": [], "timeline": []}

        async def plan(call: ServiceCall) -> ServiceResponse:
            self.calls.append(dict(call.data))
            run: dict[str, Any] = {
                "appliance": call.data["appliance"],
                "window_start": "2026-12-08T13:15:00+00:00",
                "window_end": "2026-12-08T17:00:00+00:00",
            }
            if details:
                run |= {
                    "best_start": "2026-12-09T00:15:00+00:00",
                    "finish": "2026-12-09T02:20:00+00:00",
                    "cost": 0.21,
                    "cost_now": 0.35,
                    "solar_share": 0.1,
                    "kwh": 1.1,
                    "minutes": 125,
                }
            return {"planned": [run]}

        async def clear(call: ServiceCall) -> None:
            self.cleared.append(call.data["appliance"])

        hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "get_plan", get_plan, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "plan_appliance", plan, supports_response=SupportsResponse.OPTIONAL)
        hass.services.async_register("zephyr", "clear_appliance", clear)


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(data=PLUG, subentry_type=SUBENTRY_APPLIANCE, title="Wasmachine", unique_id=None, subentry_id=SID)
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_subscribe_sends_everything_and_again_on_change(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, V1)
    await _setup(hass)
    async_mock_service(hass, "switch", "turn_on")
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    assert (await client.receive_json())["success"]
    first = (await client.receive_json())["event"]
    assert first["link"] == {"state": "ok", "zephyr_version": "0.8.400"}
    assert dt_util.parse_datetime(first["horizon_end"]) - dt_util.parse_datetime(first["now"]) == timedelta(hours=24)  # type: ignore[operator]
    (appliance,) = first["appliances"]
    assert appliance["id"] == SID and appliance["name"] == "Wasmachine" and appliance["kind"] == "washer"
    assert appliance["state"] == "idle" and appliance["done_by"] == "17:00" and appliance["mode"] == "control"
    assert appliance["cost_eur"] is None and appliance["profile"] is None and appliance["last_finished"] is None

    hass.bus.async_fire("zephyr_appliance_start", {"appliance": "Wasmachine", "start": dt_util.utcnow().isoformat()})
    states = []
    for _ in range(2):  # waiting, then starting
        states.append((await client.receive_json())["event"]["appliances"][0]["state"])
    assert states == ["waiting", "starting"]


async def test_not_loaded(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await hass.config_entries.async_unload(entry.entry_id)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    msg = await client.receive_json()
    assert not msg["success"] and msg["error"]["code"] == "not_loaded"


async def test_plan_with_the_dialog_values(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    zephyr = Zephyr(hass, V1)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan", "appliance_id": SID, "earliest": "13:00", "done_by": "18:00", "runs": 2})
    assert (await client.receive_json())["success"]
    (call,) = zephyr.calls
    start_after = dt_util.parse_datetime(call["start_after"])
    done_before = dt_util.parse_datetime(call["done_before"])
    assert start_after is not None and done_before is not None and call["runs"] == 2
    assert (start_after.hour, done_before.hour) == (13, 18) and timedelta(0) < done_before - start_after <= timedelta(hours=24)

    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    (appliance,) = (await client.receive_json())["event"]["appliances"]
    # Contract v1: the window, no chosen start and no costs yet.
    assert appliance["state"] == "planned" and appliance["planned_start"] is None and appliance["window_start"] is not None


async def test_plan_with_zephyrs_figures(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, [*V1, "appliance_plan"], details=True)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan", "appliance_id": SID})
    assert (await client.receive_json())["success"]
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    (appliance,) = (await client.receive_json())["event"]["appliances"]
    assert dt_util.parse_datetime(appliance["planned_start"]) == dt_util.parse_datetime("2026-12-09T00:15:00+00:00")
    assert appliance["cost_eur"] == 0.21 and appliance["cost_now_eur"] == 0.35 and appliance["solar_share"] == 0.1
    assert appliance["profile"] == {"duration_min": 125, "energy_kwh": 1.1}

    # ZEPHYR moves the run (new prices): the panel follows.
    hass.bus.async_fire(
        "zephyr_appliance_plan_changed",
        {"appliance": "Wasmachine", "planned": [{"best_start": "2026-12-09T03:00:00+00:00", "minutes": 125, "cost": 0.18}]},
    )
    (appliance,) = (await client.receive_json())["event"]["appliances"]
    assert dt_util.parse_datetime(appliance["planned_finish"]) == dt_util.parse_datetime("2026-12-09T05:05:00+00:00")
    assert appliance["cost_eur"] == 0.18


async def test_preview(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    zephyr = Zephyr(hass, [*V1, "appliance_plan", "appliance_preview"], details=True)
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan_preview", "appliance_id": SID, "earliest": "13:00", "done_by": "18:00"})
    msg = await client.receive_json()
    assert msg["success"]
    result = msg["result"]
    assert result["cost_eur"] == 0.21 and result["solar_share"] == 0.1
    assert result["reachable"] is True and result["start"] is not None and result["cost_now_eur"] == 0.35
    assert zephyr.calls[0]["preview"] is True
    assert entry.runtime_data.runners[SID].state == "idle"  # nothing fixed


async def test_preview_unsupported(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    zephyr = Zephyr(hass, V1)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan_preview", "appliance_id": SID})
    msg = await client.receive_json()
    assert not msg["success"] and msg["error"]["code"] == "preview_unsupported"
    assert msg["error"]["translation_key"] == "preview_unsupported" and not zephyr.calls


async def test_start_now_cancel_and_errors(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    zephyr = Zephyr(hass, V1)
    entry = await _setup(hass)
    turn_on = async_mock_service(hass, "switch", "turn_on")
    client = await hass_ws_client(hass)

    await client.send_json_auto_id({"type": "zephyr_control/start_now", "appliance_id": SID})
    assert (await client.receive_json())["success"]
    await hass.async_block_till_done()
    assert len(turn_on) == 1 and zephyr.cleared == ["Wasmachine"]

    await client.send_json_auto_id({"type": "zephyr_control/cancel", "appliance_id": SID})
    assert (await client.receive_json())["success"]
    assert entry.runtime_data.runners[SID].state == "idle"

    await client.send_json_auto_id({"type": "zephyr_control/cancel", "appliance_id": "nope"})
    msg = await client.receive_json()
    assert msg["error"]["code"] == "unknown_appliance"


async def test_plan_without_zephyr(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan", "appliance_id": SID})
    msg = await client.receive_json()
    assert not msg["success"] and msg["error"]["code"] == "zephyr_not_ready"


async def test_last_finished_is_kept(hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory) -> None:
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 1,
        "key": STORAGE_KEY,
        "data": {SID: {"last_finished": "2026-12-08T09:40:00+00:00"}},
    }
    Zephyr(hass, V1)
    entry = await _setup(hass)
    runner = entry.runtime_data.runners[SID]
    assert runner.last_finished == dt_util.parse_datetime("2026-12-08T09:40:00+00:00")

    # A run to the end: the new time is saved.
    async_mock_service(hass, "switch", "turn_on")
    hass.bus.async_fire("zephyr_appliance_start", {"appliance": "Wasmachine", "start": dt_util.utcnow().isoformat()})
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_plug_power", "1900", {"unit_of_measurement": "W"})
    for delta in (timedelta(seconds=15), timedelta(minutes=1)):
        freezer.tick(delta)
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done()
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    stopped = dt_util.utcnow()
    for delta in (timedelta(minutes=1), timedelta(minutes=10), timedelta(seconds=11)):
        freezer.tick(delta)
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done()
    assert runner.state == "done"
    saved = dt_util.parse_datetime(hass_storage[STORAGE_KEY]["data"][SID]["last_finished"])
    assert saved is not None and saved >= stopped


async def test_errors_in_the_language_of_home_assistant(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    hass.config.language = "nl"
    Zephyr(hass, V1)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan_preview", "appliance_id": SID})
    error = (await client.receive_json())["error"]
    assert error["code"] == "preview_unsupported" and error["message"].startswith("Deze ZEPHYR kan nog geen voorstel tonen")
    await client.send_json_auto_id({"type": "zephyr_control/cancel", "appliance_id": "nope"})
    error = (await client.receive_json())["error"]
    assert error["code"] == "unknown_appliance" and error["message"] == "Dit apparaat staat niet in ZEPHYR Control."


async def test_adding_an_appliance_reaches_the_panel_at_once(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, V1)
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    assert len((await client.receive_json())["event"]["appliances"]) == 1

    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_APPLIANCE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Droger", "kind": "dryer", "adapter": "plug"})
    result = await flows.async_configure(
        result["flow_id"], {"zephyr_appliance": "Droger", "switch_entity": "switch.test_dryer", "power_entity": "sensor.test_dryer_power"}
    )
    await hass.async_block_till_done()  # the reload
    names: list[str] = []
    async with asyncio.timeout(5):  # the update at the end of the reload, without a new subscription
        while "Droger" not in names:
            names = [a["name"] for a in (await client.receive_json())["event"]["appliances"]]
    assert names == ["Droger", "Wasmachine"]


async def test_plan_view_passes_zephyrs_view_on(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    """C8: ZEPHYR's view "Prices and plan" unchanged, cached 30 s; null without ZEPHYR's action."""
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/plan_view"})
    msg = await client.receive_json()
    assert msg["success"] and msg["result"] is None

    calls: list[int] = []

    async def get_plan_view(call: ServiceCall) -> ServiceResponse:
        calls.append(1)
        return {"state": "ok", "soc_now": 48.5, "quarters": [{"start": "2026-12-11T00:00:00+00:00", "action": "L"}]}

    hass.services.async_register("zephyr", "get_plan_view", get_plan_view, supports_response=SupportsResponse.ONLY)
    hass.data.pop("zephyr_control_plan_view", None)
    for _ in range(2):
        await client.send_json_auto_id({"type": "zephyr_control/plan_view"})
        msg = await client.receive_json()
        assert msg["success"] and msg["result"]["soc_now"] == 48.5 and msg["result"]["quarters"][0]["action"] == "L"
    assert calls == [1]  # the second within 30 s from the cache

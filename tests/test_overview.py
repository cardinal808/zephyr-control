"""Data for the panel's overview (C8, OPDRACHT-control-api-overview): timeline, power, SOC, log, today."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed, async_mock_service
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_APPLIANCE, SUBENTRY_CHARGER

SID = "01TESTWASHER"
CID = "01TESTCHARGER"
PLUG: dict[str, Any] = {
    "kind": "washer",
    "adapter": "plug",
    "zephyr_appliance": "Wasmachine",
    "switch_entity": "switch.test_plug",
    "power_entity": "sensor.test_plug_power",
}
CHARGER: dict[str, Any] = {
    "adapter": "generic",
    "charge_switch": "switch.test_charge",
    "connected_entity": "binary_sensor.test_car",
    "power_entity": "sensor.test_charger_power",
    "soc_entity": "sensor.test_car_soc",
    "battery_kwh": 60,
    "target_soc": 80,
    "phases": 3,
    "min_current": 6,
    "max_current": 16,
}


def _quarter(now: Any) -> Any:
    return now.replace(minute=now.minute - now.minute % 15, second=0, microsecond=0)


class Zephyr:
    """ZEPHYR with a plan of four quarters at € 0,30, € 0,20, € 0,25, € 0,40 and solar in the second."""

    def __init__(self, hass: HomeAssistant, features: list[str], flat: float | None = None) -> None:
        """``flat``: one price for every quarter (for the cost tests: no quarter boundary to worry about)."""
        self.calculated = "2026-12-08T12:00:00+00:00"

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.400", "features": features}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            first = _quarter(dt_util.utcnow())
            prices = ((0.30, 0.0), (0.20, 0.5), (0.25, 0.1), (0.40, 0.0))
            if flat is not None:
                prices = tuple((flat, 0.0) for _ in range(8))
            timeline = [
                {"start": (first + timedelta(minutes=15 * i)).isoformat(), "buy": price, "solar": solar, "indicative": i == 3}
                for i, (price, solar) in enumerate(prices)
            ]
            for row, (action, kw, soc) in zip(timeline, (("L", 2.4, 48.5), ("H", 0.0, 48.5), ("N", -0.8, 46.0)), strict=False):
                row.update({"action": action, "battery_kw": kw, "soc": soc})
            return {"state": "ok", "calculated_at": self.calculated, "blocks": [], "timeline": timeline}

        async def plan(call: ServiceCall) -> ServiceResponse:
            start = dt_util.utcnow() + timedelta(hours=1)
            return {
                "planned": [{"appliance": "x", "best_start": start.isoformat(), "minutes": 60, "kwh": 0.9, "cost": 0.12, "cost_now": 0.30}]
            }

        async def clear(call: ServiceCall) -> None:
            return None

        hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "get_plan", get_plan, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "plan_appliance", plan, supports_response=SupportsResponse.OPTIONAL)
        hass.services.async_register("zephyr", "clear_appliance", clear)


async def _setup(hass: HomeAssistant, subentries: list[ConfigSubentryData]) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control", subentries_data=subentries)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _washer() -> ConfigSubentryData:
    return ConfigSubentryData(data=PLUG, subentry_type=SUBENTRY_APPLIANCE, title="Wasmachine", unique_id=None, subentry_id=SID)


async def _snapshot(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> dict[str, Any]:
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    return (await client.receive_json())["event"]  # type: ignore[no-any-return]


async def _later(hass: HomeAssistant, freezer: FrozenDateTimeFactory, delta: timedelta) -> None:
    freezer.tick(delta)
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_timeline_from_zephyrs_plan(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"])
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    await _setup(hass, [_washer()])
    data = await _snapshot(hass, hass_ws_client)
    timeline = data["timeline"]
    assert [q["price"] for q in timeline] == [0.30, 0.20, 0.25, 0.40]
    assert [q["solar_kw"] for q in timeline] == [0.0, 2.0, 0.4, 0.0]  # kWh per quarter × 4
    assert [q["indicative"] for q in timeline] == [False, False, False, True]
    # ZEPHYR's battery plan as it gives it; null where it gives none.
    assert [q["action"] for q in timeline] == ["L", "H", "N", None]
    assert [q["battery_kw"] for q in timeline] == [2.4, 0.0, -0.8, None]
    assert [q["soc"] for q in timeline] == [48.5, 48.5, 46.0, None]
    assert data["battery_now"] is None  # a ZEPHYR without grid_headroom
    assert data["log"] == [] and data["today"] == {"cost_eur": None, "saved_eur": None}
    assert data["appliances"][0]["power_w"] == 0


async def test_battery_now_from_zephyrs_grid_room(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "grid_headroom"])
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000", {"battery_w": -400, "grid_w": 300})
    await _setup(hass, [_washer()])
    data = await _snapshot(hass, hass_ws_client)
    assert data["battery_now"] == {"power_kw": -0.4, "soc": None}  # no SOC from ZEPHYR yet
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000", {"battery_w": 2400, "battery_soc": 48.5})
    data = await _snapshot(hass, hass_ws_client)
    assert data["battery_now"] == {"power_kw": 2.4, "soc": 48.5}


async def test_no_plan_no_timeline(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    await _setup(hass, [_washer()])
    data = await _snapshot(hass, hass_ws_client)
    assert data["timeline"] == [] and data["appliances"][0]["power_w"] is None


async def test_a_run_in_the_log_with_its_cost_and_saving(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass, ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "appliance_plan"], flat=0.30)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    entry = await _setup(hass, [_washer()])
    async_mock_service(hass, "switch", "turn_on")
    runner = entry.runtime_data.runners[SID]
    await runner.async_plan()
    assert runner.plan["cost_now"] == 0.30

    hass.bus.async_fire("zephyr_appliance_start", {"appliance": "Wasmachine", "start": dt_util.utcnow().isoformat()})
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_plug_power", "2000", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))  # confirmed: running
    for _ in range(6):  # six minutes at 2 kW (€ 0,30)
        await _later(hass, freezer, timedelta(seconds=60))
    hass.states.async_set("sensor.test_plug_power", "1", {"unit_of_measurement": "W"})
    for _ in range(12):
        await _later(hass, freezer, timedelta(seconds=60))
    assert runner.state == "done"

    data = await _snapshot(hass, hass_ws_client)
    done, started = data["log"]
    assert started["event"] == "started" and started["by"] == "plan" and started["id"] == SID
    assert done["event"] == "done" and 0.2 <= done["energy_kwh"] <= 0.25  # ~6.25 min × 2 kW
    assert done["cost_eur"] is not None and 0.05 <= done["cost_eur"] <= 0.08
    assert data["today"]["cost_eur"] == round(done["cost_eur"], 2) and data["today"]["saved_eur"] == 0.18  # 0,30 − 0,12
    await _later(hass, freezer, timedelta(seconds=10))
    assert [line["event"] for line in hass_storage["zephyr_control.log"]["data"]] == ["started", "done"]


async def test_start_now_and_failures_in_the_log(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass, ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"])
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    entry = await _setup(hass, [_washer()])
    async_mock_service(hass, "switch", "turn_on")
    runner = entry.runtime_data.runners[SID]
    await runner.async_start_now()
    await hass.async_block_till_done()
    for _ in range(41):  # never confirmed
        await _later(hass, freezer, timedelta(seconds=15))
    data = await _snapshot(hass, hass_ws_client)
    assert [(line["event"], line["by"]) for line in data["log"]] == [("failed", None), ("started", "user")]
    assert data["today"] == {"cost_eur": None, "saved_eur": None}


async def test_charger_soc_and_charged_in_the_log(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass, ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event"], flat=0.30)
    hass.states.async_set("binary_sensor.test_car", "off")
    hass.states.async_set("switch.test_charge", "off")
    hass.states.async_set("sensor.test_charger_power", "0", {"unit_of_measurement": "W"})
    hass.states.async_set("sensor.test_car_soc", "42", {"unit_of_measurement": "%"})
    entry = await _setup(
        hass, [ConfigSubentryData(data=CHARGER, subentry_type=SUBENTRY_CHARGER, title="Laadpaal", unique_id=None, subentry_id=CID)]
    )
    async_mock_service(hass, "switch", "turn_on")
    async_mock_service(hass, "switch", "turn_off")
    runner = entry.runtime_data.chargers[CID]
    await runner.async_set_mode("now")
    hass.states.async_set("binary_sensor.test_car", "on")
    await _later(hass, freezer, timedelta(seconds=10))
    hass.states.async_set("sensor.test_charger_power", "4140", {"unit_of_measurement": "W"})
    for _ in range(30):  # five minutes at 4,14 kW (no grid room known: the minimum, 6 A)
        await _later(hass, freezer, timedelta(seconds=10))
    data = await _snapshot(hass, hass_ws_client)
    (charger,) = data["chargers"]
    assert charger["soc"] == 42 and charger["soc_target"] == 80
    hass.states.async_set("binary_sensor.test_car", "off")
    await _later(hass, freezer, timedelta(seconds=10))
    data = await _snapshot(hass, hass_ws_client)
    charged, started = data["log"]
    assert started["event"] == "started" and started["by"] == "user" and started["id"] == CID
    assert charged["event"] == "charged" and 0.3 <= charged["energy_kwh"] <= 0.4
    assert charged["cost_eur"] is not None and 0.08 <= charged["cost_eur"] <= 0.12  # at € 0,30

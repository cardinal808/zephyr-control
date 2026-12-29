"""Two chargers, cars, a charger with only a switch and one the car's app steers (C9)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_charger import PLAN_FLEXIBLE_FIELDS

from custom_components.zephyr_control.charger_runner import ChargerRunner
from custom_components.zephyr_control.const import DOMAIN, READY_BY_DAYS, SUBENTRY_CAR, SUBENTRY_CHARGER

FEATURES = [
    "get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "plan_flexible",
    "plan_changed_event", "grid_headroom", "register_load", "fixed_blocks",
]  # fmt: skip
A, B, EUP, NIRO = "01CHARGERA", "01CHARGERB", "01CAREUP", "01CARNIRO"
SWITCH_A: dict[str, Any] = {
    "adapter": "generic",
    "charge_switch": "switch.ev",
    "assumed_connected": True,
    "power_entity": "sensor.ev_power",
    "phases": 3,
    "min_current": 6,
    "max_current": 16,
    "ready_by": "07:00:00",
    "target_kwh": 12,
    "efficiency": 100,
    "default_car": EUP,
}
APP_B: dict[str, Any] = {
    "adapter": "external",
    "planned_start_entity": "sensor.niro_start",
    "planned_end_entity": "sensor.niro_end",
    "assumed_connected": True,
    "phases": 1,
    "min_current": 6,
    "max_current": 16,
    "ready_by": "07:00:00",
    "target_kwh": 10,
    "target_soc": 80,
    "efficiency": 100,
    "default_car": NIRO,
}
CARS = [
    ConfigSubentryData(data={"charge_power_w": 3000}, subentry_type=SUBENTRY_CAR, title="E-up", unique_id=None, subentry_id=EUP),
    ConfigSubentryData(
        data={"battery_kwh": 64, "soc_entity": "sensor.niro_soc"},
        subentry_type=SUBENTRY_CAR,
        title="Niro",
        unique_id=None,
        subentry_id=NIRO,
    ),
]


@pytest.fixture(autouse=True)
async def amsterdam(hass: HomeAssistant) -> None:
    await hass.config.async_set_time_zone("Europe/Amsterdam")


class Zephyr:
    def __init__(self, hass: HomeAssistant, prices: list[float] | None = None) -> None:
        self.requests: list[dict[str, Any]] = []
        self.cleared: list[str] = []
        self.prices = prices

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.460", "features": FEATURES}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            now = dt_util.utcnow()
            first = now.replace(minute=now.minute - now.minute % 15, second=0, microsecond=0)
            timeline = [
                {"start": (first + timedelta(minutes=15 * i)).isoformat(), "buy": p, "solar": 0.0} for i, p in enumerate(self.prices or [])
            ]
            return {"state": "ok", "calculated_at": "x", "blocks": [], "timeline": timeline}

        async def plan_flexible(call: ServiceCall) -> ServiceResponse:
            assert set(call.data) <= PLAN_FLEXIBLE_FIELDS, set(call.data) - PLAN_FLEXIBLE_FIELDS
            self.requests.append(dict(call.data))
            if "fixed_blocks" in call.data:
                return {"load": call.data["load"], "blocks": call.data["fixed_blocks"], "fixed": True}
            now = dt_util.utcnow()
            block = {
                "start": (now - timedelta(minutes=1)).isoformat(),
                "end": (now + timedelta(hours=4)).isoformat(),
                "power_w": call.data["max_w"],
            }
            return {"load": call.data["load"], "blocks": [block], "kwh": call.data["energy_kwh"], "cost": 1.0, "reachable": True}

        async def clear_flexible(call: ServiceCall) -> None:
            self.cleared.append(call.data["load"])

        async def register_load(call: ServiceCall) -> ServiceResponse:
            return {"load": call.data["load"], "known": False, "changed": False, "reload": False}

        for name, handler in (
            ("get_api", get_api),
            ("get_plan", get_plan),
            ("plan_flexible", plan_flexible),
            ("register_load", register_load),
        ):
            hass.services.async_register("zephyr", name, handler, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "clear_flexible", clear_flexible)


class Switches:
    """Switches that follow what is written; with a car that draws its power while on (until full)."""

    def __init__(self, hass: HomeAssistant, draws: dict[str, tuple[str, float]]) -> None:
        self.hass = hass
        self.draws = draws
        self.writes: list[tuple[str, bool]] = []
        self.full: set[str] = set()
        for switch, (power, _) in draws.items():
            hass.states.async_set(switch, "off")
            hass.states.async_set(power, "0", {"unit_of_measurement": "W"})

    def register(self) -> None:
        async def switch(call: ServiceCall) -> None:
            ids = call.data["entity_id"]
            entity = ids[0] if isinstance(ids, list) else ids
            on = call.service == "turn_on"
            self.writes.append((entity, on))
            self.hass.states.async_set(entity, "on" if on else "off")
            if entity in self.draws:
                power, watts = self.draws[entity]
                drawing = watts if on and entity not in self.full else 0
                self.hass.states.async_set(power, str(drawing), {"unit_of_measurement": "W"})

        self.hass.services.async_register("switch", "turn_on", switch)
        self.hass.services.async_register("switch", "turn_off", switch)


async def _setup(hass: HomeAssistant, chargers: list[tuple[str, dict[str, Any]]], cars: bool = True) -> MockConfigEntry:
    subs = [
        ConfigSubentryData(data=data, subentry_type=SUBENTRY_CHARGER, title=sid, unique_id=None, subentry_id=sid) for sid, data in chargers
    ]
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control", subentries_data=[*(CARS if cars else []), *subs])
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _runner(entry: MockConfigEntry, sid: str) -> ChargerRunner:
    runner: ChargerRunner = entry.runtime_data.chargers[sid]
    return runner


async def _tick(hass: HomeAssistant, freezer: FrozenDateTimeFactory, seconds: float = 10) -> None:
    freezer.tick(timedelta(seconds=seconds))
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_a_switch_and_a_car_of_3_kw(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Charger A: only a switch, a car always there (the E-up, 3 kW, nothing to read)."""
    zephyr = Zephyr(hass)
    switches = Switches(hass, {"switch.ev": ("sensor.ev_power", 3000)})
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    entry = await _setup(hass, [(A, SWITCH_A)])
    switches.register()
    runner = _runner(entry, A)
    await _tick(hass, freezer)

    (request,) = zephyr.requests
    assert (request["min_w"], request["max_w"], request["step_w"]) == (3000, 3000, 0)
    assert request["energy_kwh"] == 12.0 and request["load"] == "control_ev"
    assert switches.writes == [("switch.ev", True)] and runner.target_w == 3000
    data = runner.as_dict()
    assert data["control"] == "switch" and data["car"]["name"] == "E-up" and data["assumed_connected"] is True

    # The E-up is full: the switch is on but it takes nothing. Done, no fault, switch off.
    switches.full.add("switch.ev")
    hass.states.async_set("sensor.ev_power", "0", {"unit_of_measurement": "W"})
    for _ in range(32):
        await _tick(hass, freezer)
    assert runner.state == "done" and runner.as_dict()["reason"] == "full_or_absent"
    assert switches.writes[-1] == ("switch.ev", False) and zephyr.cleared == ["control_ev"]

    # After *ready by* a new session with the default goal.
    assert runner.session is not None
    freezer.move_to(runner.session.ready_by + timedelta(minutes=1))
    switches.full.clear()
    await _tick(hass, freezer)
    assert runner.last_session is not None and runner.session is not None and runner.session.full is False


async def test_two_chargers_raise_one_at_a_time(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    switches = Switches(hass, {"switch.ev": ("sensor.ev_power", 3000), "switch.ev2": ("sensor.ev2_power", 3000)})
    hass.states.async_set("sensor.zephyr_grid_headroom", "4000")
    second = {**SWITCH_A, "charge_switch": "switch.ev2", "power_entity": "sensor.ev2_power", "ready_by": "06:00:00"}
    entry = await _setup(hass, [(A, SWITCH_A), (B, second)])
    switches.register()
    a, b = _runner(entry, A), _runner(entry, B)
    assert b.load != a.load and a.load == "control_ev"
    await _tick(hass, freezer)
    # B must be ready first: it takes the room; A keeps what it draws (nothing) until B has what it wants.
    assert ("switch.ev2", True) in switches.writes and ("switch.ev", True) not in switches.writes
    hass.states.async_set("sensor.zephyr_grid_headroom", "1000")  # B draws 3 kW now: 1 kW left
    await _tick(hass, freezer)
    assert ("switch.ev", True) not in switches.writes and a.as_dict()["reason"] == "grid_limit"
    hass.states.async_set("sensor.zephyr_grid_headroom", "3500")
    await _tick(hass, freezer, 70)  # a minute after its own *off*
    assert ("switch.ev", True) in switches.writes


async def test_one_phase_counts_its_own_phase(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    switches = Switches(hass, {"switch.ev": ("sensor.ev_power", 3000)})
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000", {"phases_w": [5000, 1500, 5000]})
    entry = await _setup(hass, [(A, {**SWITCH_A, "phases": 1, "phase_line": "L2"})])
    switches.register()
    await _tick(hass, freezer)
    assert switches.writes == [] and _runner(entry, A).as_dict()["reason"] == "grid_limit"


async def test_pick_another_car(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass)
    Switches(hass, {"switch.ev": ("sensor.ev_power", 3000)}).register()
    hass.states.async_set("sensor.niro_soc", "54", {"unit_of_measurement": "%"})
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    entry = await _setup(hass, [(A, SWITCH_A)])
    await _tick(hass, freezer)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/charger_car", "charger_id": A, "car_id": NIRO})
    assert (await client.receive_json())["success"]
    data = _runner(entry, A).as_dict()
    assert data["car"] == {"id": NIRO, "name": "Niro", "soc": 54.0} and data["goal_unit"] == "%" and data["goal"] == 80
    assert data["remaining_kwh"] == round(0.26 * 64, 2)


async def test_another_captain_gets_a_notification(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    switches = Switches(hass, {"switch.ev": ("sensor.ev_power", 3000)})
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    entry = await _setup(hass, [(A, SWITCH_A)])
    switches.register()
    await _tick(hass, freezer)
    await _tick(hass, freezer, 60)
    hass.states.async_set("switch.ev", "off")  # the user's own automation
    await _tick(hass, freezer)
    await hass.async_block_till_done()
    assert _runner(entry, A).state == "blocked"
    notes = persistent_notification._async_get_or_create_notifications(hass)
    assert any("automation" in n["message"] for n in notes.values())


async def test_the_apps_window_is_counted_and_advised(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Charger B: the Kia app plans 01:00–05:45; Control counts it and shows a cheaper window."""
    freezer.move_to("2026-12-10T20:00:00+01:00")
    prices = [0.30] * 16 + [0.10] * 8 + [0.25] * 60  # cheapest from 00:00 to 02:00
    zephyr = Zephyr(hass, prices)
    hass.states.async_set("sensor.niro_start", "01:00:00")
    hass.states.async_set("sensor.niro_end", "05:45:00")
    hass.states.async_set("sensor.niro_soc", "54", {"unit_of_measurement": "%"})
    entry = await _setup(hass, [(B, APP_B)])
    runner = _runner(entry, B)
    await _tick(hass, freezer)
    await entry.runtime_data.overview.async_refresh()
    await _tick(hass, freezer)

    (request,) = zephyr.requests
    assert request["origin"] == "app" and request["consumer"] == runner.load and "energy_kwh" not in request
    (block,) = request["fixed_blocks"]
    assert block["power_w"] == 2300
    start = dt_util.as_local(dt_util.parse_datetime(block["start"]))  # type: ignore[arg-type]
    assert (start.hour, start.minute) == (1, 0)
    data = runner.as_dict()
    assert data["control"] == "external" and data["reason"] == "external_captain"
    assert data["external_window"] is not None
    advice = data["advice"]
    assert advice is not None and advice["kwh"] == round(0.26 * 64, 1)
    # 16.6 kWh at 2.3 kW: 29 quarters before 07:00, around the cheap hours after midnight.
    assert advice["start"].endswith("T23:45:00+01:00") and advice["end"].endswith("T07:00:00+01:00")
    assert advice["saving_eur"] is not None and advice["saving_eur"] > 0


async def test_the_apps_power_is_measured_not_taken_silently(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_ws_client: WebSocketGenerator
) -> None:
    freezer.move_to("2026-12-11T01:00:00+01:00")
    Zephyr(hass)
    hass.states.async_set("sensor.niro_start", "01:00:00")
    hass.states.async_set("sensor.niro_end", "05:45:00")
    hass.states.async_set("sensor.niro_soc", "50", {"unit_of_measurement": "%"})
    entry = await _setup(hass, [(B, APP_B)])
    runner = _runner(entry, B)
    await _tick(hass, freezer)
    hass.states.async_set("sensor.niro_soc", "52.1", {"unit_of_measurement": "%"})  # 2.1 % of 64 kWh in 40 min
    await _tick(hass, freezer, 40 * 60)
    assert runner.power_estimate_w == 2000 and runner.as_dict()["power_estimate_w"] == 2000
    assert runner.fixed_w() == 2300  # not used before the user takes it over
    await runner.async_accept_power()  # the panel: charger_accept_power
    assert runner.fixed_w() == 2000 and runner.as_dict()["power_estimate_w"] is None


async def test_add_a_car_and_an_app_charger(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("sensor.niro_start", "01:00:00")
    hass.states.async_set("sensor.niro_end", "05:45:00")
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CAR), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "E-up", "charge_power_w": 3000})
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"] == {"charge_power_w": 3000, "continuous": False}

    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Stekker", "adapter": "external"})
    assert result["step_id"] == "entities"
    result = await flows.async_configure(
        result["flow_id"], {"planned_start_entity": "sensor.niro_start", "planned_end_entity": "sensor.niro_end", "assumed_connected": True}
    )
    assert result["step_id"] == "settings"
    result = await flows.async_configure(
        result["flow_id"],
        {
            "phases": "1",
            "min_current": 6,
            "max_current": 10,
            **{day: "07:00:00" for day in READY_BY_DAYS},
            "target_kwh": 10,
            "target_soc": 80,
            "efficiency": 95,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"]["adapter"] == "external"

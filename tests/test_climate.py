"""An airco or heat pump boosted in ZEPHYR's cheap or sunny hours (C6a): only up when heating, never on or off."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_charger import ALL, Zephyr

from custom_components.zephyr_control.avoid import dear_blocks, off_blocks
from custom_components.zephyr_control.climate_runner import ClimateRunner
from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CLIMATE

KID = "01TESTCLIMATE"
ENTITY = "climate.test_airco"
AIRCO: dict[str, Any] = {
    "kind": "airco",
    "climate_entity": ENTITY,
    "offset": 1.5,
    "max_heat": 23.0,
    "min_cool": 22.0,
    "boost_kwh": 1.5,
    "power_w": 1500,
    "ready_by": "17:00:00",
}


class Airco:
    """The climate entity; the setpoint follows what is written, like the real one."""

    def __init__(self, hass: HomeAssistant, hvac: str = "heat", setpoint: float = 20.0) -> None:
        self.hass = hass
        self.writes: list[float] = []
        self.set(hvac, setpoint)

    def set(self, hvac: str, setpoint: float) -> None:
        attrs = {"temperature": setpoint, "current_temperature": 19.5, "target_temp_step": 0.5}
        self.hass.states.async_set(ENTITY, hvac, attrs)

    @property
    def setpoint(self) -> float:
        state = self.hass.states.get(ENTITY)
        assert state is not None
        return float(state.attributes["temperature"])

    def register(self) -> None:
        async def set_temperature(call: ServiceCall) -> None:
            self.writes.append(call.data["temperature"])
            state = self.hass.states.get(ENTITY)
            assert state is not None
            self.hass.states.async_set(ENTITY, state.state, {**state.attributes, "temperature": call.data["temperature"]})

        self.hass.services.async_register("climate", "set_temperature", set_temperature)


async def _setup(hass: HomeAssistant, data: dict[str, Any] | None = None, entry: MockConfigEntry | None = None) -> ClimateRunner:
    if entry is None:
        entry = MockConfigEntry(
            domain=DOMAIN,
            title="ZEPHYR Control",
            subentries_data=[
                ConfigSubentryData(data=data or AIRCO, subentry_type=SUBENTRY_CLIMATE, title="Airco", unique_id=None, subentry_id=KID)
            ],
        )
        entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry.runtime_data.climates[KID]


async def _tick(hass: HomeAssistant, freezer: FrozenDateTimeFactory, seconds: float = 30) -> None:
    freezer.tick(timedelta(seconds=seconds))
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_a_boost_in_a_block_and_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)

    (request,) = zephyr.requests
    assert request["load"].startswith("control_climate_") and request["energy_kwh"] == 1.5
    assert (request["min_w"], request["max_w"], request["source"]) == (0, 1500, "any")
    deadline = dt_util.as_local(dt_util.parse_datetime(request["deadline"]))  # type: ignore[arg-type]
    assert (deadline.hour, deadline.minute) == (17, 0)
    assert runner.state == "boosting" and airco.writes == [21.5]
    assert runner.as_dict()["base_setpoint"] == 20.0

    # The block ends: the setpoint goes back.
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.writes == [21.5, 20.0] and runner.state == "idle" and airco.setpoint == 20.0


async def test_never_past_the_limit(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=22.0)
    await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [23.0]  # 22 + 1.5, capped at 23


async def test_nothing_to_gain_at_the_limit(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=23.0)
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert runner.state == "idle" and runner.reason == "at_limit" and airco.writes == []


async def test_cooling_goes_down(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, hvac="cool", setpoint=24.0)
    await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [22.5]


async def test_never_switched_on(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, hvac="off")
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [] and zephyr.requests == []
    assert runner.state == "idle" and runner.reason == "device_off"


async def test_someone_else_takes_over_until_tomorrow(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [21.5]

    # Later someone sets 19 °C: Control lets go and puts nothing back.
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.reason == "other_captain"
    assert airco.writes == [21.5] and airco.setpoint == 19.0
    assert runner.blocked_until is not None and dt_util.as_local(runner.blocked_until).hour == 0

    # The user picks a mode again: Control takes the helm back.
    await runner.async_set_mode("plan")
    assert runner.blocked_until is None and runner.state == "boosting" and airco.writes[-1] == 20.5


async def test_switched_off_during_a_boost(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    airco.set("off", 21.5)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and airco.writes == [21.5]


async def test_the_grid_comes_first(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "3000")
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert runner.state == "boosting"

    hass.states.async_set("sensor.zephyr_grid_headroom", "-500")
    await hass.async_block_till_done()
    assert airco.writes == [21.5, 20.0] and runner.reason == "grid_limit"


async def test_shadow_writes_nothing(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    await runner.async_set_mode("shadow")
    await _tick(hass, freezer)
    assert runner.state == "shadow" and airco.writes == []


async def test_off_clears_the_plan(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    await runner.async_set_mode("off")
    assert runner.state == "off" and airco.writes == [21.5, 20.0] and zephyr.cleared == [runner.load]


async def test_a_restart_keeps_the_setpoint_to_put_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert runner.boosting
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    await _tick(hass, freezer, 5)  # the store writes after 2 s

    runner = await _setup(hass, entry=entry)
    assert runner.boosting and runner.base == 20.0 and runner.written == 21.5
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0


async def test_the_flow_adds_an_airco(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    Airco(hass)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    device = {k: v for k, v in AIRCO.items() if k != "kind"}
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    assert result["type"] is FlowResultType.FORM
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    assert result["step_id"] == "climate"
    result = await flows.async_configure(result["flow_id"], device)
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"]["climate_entity"] == ENTITY
    assert result["data"]["control"] == "climate"

    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    result = await flows.async_configure(result["flow_id"], device)
    assert result["errors"] == {"climate_entity": "climate_taken"}


async def test_the_panel_gets_climates(hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    msg = await client.receive_json()
    assert msg["success"]
    msg = await client.receive_json()
    (climate,) = msg["event"]["climates"]
    assert climate["state"] == "boosting" and climate["base_setpoint"] == 20.0 and climate["boost_setpoint"] == 21.5


WATER: dict[str, Any] = {
    "kind": "heat_pump",
    "control": "water_heater",
    "climate_entity": "water_heater.test_tank",
    "energy_entity": "sensor.test_hp_energy",
    "offset": 5.0,
    "max_heat": 55.0,
    "boost_kwh": 2.0,
    "power_w": 1500,
    "ready_by": "18:00:00",
}


async def test_hot_water_goes_up_and_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    hass.states.async_set("sensor.test_hp_energy", "100", {"unit_of_measurement": "kWh"})
    hass.states.async_set("water_heater.test_tank", "heat_pump", {"temperature": 48, "current_temperature": 46})
    writes: list[float] = []
    runner = await _setup(hass, WATER)

    async def set_temperature(call: ServiceCall) -> None:
        writes.append(call.data["temperature"])
        state = hass.states.get("water_heater.test_tank")
        assert state is not None
        hass.states.async_set("water_heater.test_tank", state.state, {**state.attributes, "temperature": call.data["temperature"]})

    hass.services.async_register("water_heater", "set_temperature", set_temperature)
    await _tick(hass, freezer)
    assert writes == [53.0] and runner.state == "boosting" and runner.base == 48.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert writes == [53.0, 48.0]

    # Off: never switched on.
    hass.states.async_set("water_heater.test_tank", "off", {"temperature": 48})
    runner.blocks = [{"start": dt_util.utcnow().isoformat(), "end": (dt_util.utcnow() + timedelta(hours=1)).isoformat(), "power_w": 1500}]
    await _tick(hass, freezer)
    assert writes == [53.0, 48.0] and runner.reason == "device_off"


async def test_register_load_names_the_device(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL, power_w=1500, known_load="warmtepomp")
    hass.states.async_set("sensor.test_hp_energy", "100", {"unit_of_measurement": "kWh"})
    hass.states.async_set("water_heater.test_tank", "heat_pump", {"temperature": 48})
    runner = await _setup(hass, WATER)
    (registered,) = zephyr.registered
    assert registered["kind"] == "heat_pump" and registered["energy_entity"] == "sensor.test_hp_energy"
    assert runner.load == "warmtepomp"


class Relays:
    def __init__(self, hass: HomeAssistant, *entities: str) -> None:
        self.hass = hass
        self.writes: list[tuple[str, bool]] = []
        for entity in entities:
            hass.states.async_set(entity, "off")

    def register(self) -> None:
        async def switch(call: ServiceCall) -> None:
            entity_ids = call.data["entity_id"]
            entity = entity_ids[0] if isinstance(entity_ids, list) else entity_ids
            on = call.service == "turn_on"
            self.writes.append((entity, on))
            self.hass.states.async_set(entity, "on" if on else "off")

        self.hass.services.async_register("switch", "turn_on", switch)
        self.hass.services.async_register("switch", "turn_off", switch)


SG: dict[str, Any] = {
    "kind": "heat_pump",
    "control": "sg_ready",
    "climate_entity": "switch.test_sg1",
    "relay2_entity": "switch.test_sg2",
    "boost_kwh": 3.0,
    "power_w": 2000,
    "ready_by": "17:00:00",
}


async def test_sg_ready_state_3_in_a_block(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_sg1", "switch.test_sg2")
    runner = await _setup(hass, SG)
    relays.register()
    await _tick(hass, freezer)
    assert relays.writes == [("switch.test_sg2", True)] and runner.state == "boosting"
    assert runner.as_dict()["sg_state"] == 3
    runner.blocks = []
    await _tick(hass, freezer)
    assert relays.writes[-1] == ("switch.test_sg2", False) and runner.as_dict()["sg_state"] == 2


async def test_sg_ready_leaves_the_grid_operators_block_alone(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_sg1", "switch.test_sg2")
    hass.states.async_set("switch.test_sg1", "on")  # state 1: blocked by the grid operator
    runner = await _setup(hass, SG)
    relays.register()
    await _tick(hass, freezer)
    assert relays.writes == [] and runner.reason == "other_state" and runner.as_dict()["sg_state"] == 1


async def test_a_switch_on_in_a_block_and_someone_else_takes_over(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_boost")
    data = {
        "kind": "boiler",
        "control": "switch",
        "climate_entity": "switch.test_boost",
        "boost_kwh": 2.0,
        "power_w": 2000,
        "ready_by": "18:00:00",
    }
    runner = await _setup(hass, data)
    relays.register()
    await _tick(hass, freezer)
    assert relays.writes == [("switch.test_boost", True)] and runner.as_dict()["switch_on"] is True
    await _tick(hass, freezer, 180)
    hass.states.async_set("switch.test_boost", "off")  # someone switches it off
    await _tick(hass, freezer)
    assert runner.state == "blocked" and relays.writes == [("switch.test_boost", True)]


BOILER_SWITCH: dict[str, Any] = {
    "kind": "boiler",
    "control": "switch",
    "climate_entity": "switch.test_holiday",
    "switch_inverted": True,
    "boost_kwh": 2.0,
    "power_w": 2000,
    "ready_by": "18:00:00",
}


async def test_a_holiday_switch_goes_off_in_a_block_and_back_on(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """On = do not heat (a holiday mode): off in ZEPHYR's block, on again after; it shows as heating."""
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_holiday")
    hass.states.async_set("switch.test_holiday", "on")  # its normal state: not heating
    runner = await _setup(hass, BOILER_SWITCH)
    relays.register()
    await _tick(hass, freezer)
    assert relays.writes == [("switch.test_holiday", False)] and runner.state == "boosting"
    assert runner.as_dict()["switch_on"] is True  # heating
    runner.blocks = []
    await _tick(hass, freezer)
    assert relays.writes[-1] == ("switch.test_holiday", True) and runner.as_dict()["switch_on"] is False


async def test_a_holiday_switch_turned_off_by_someone_else_is_left_alone(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_holiday")  # off: someone lets it heat already
    runner = await _setup(hass, BOILER_SWITCH)
    relays.register()
    await _tick(hass, freezer)
    assert relays.writes == [] and runner.reason == "other_state"


async def test_cold_water_heats_outside_a_block(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Below the minimum the switch heats, also without a block, until 2 °C above it."""
    Zephyr(hass, ALL, power_w=2000)
    relays = Relays(hass, "switch.test_holiday")
    hass.states.async_set("switch.test_holiday", "on")
    hass.states.async_set("sensor.test_water", "45", {"unit_of_measurement": "°C"})
    runner = await _setup(hass, {**BOILER_SWITCH, "water_temp_entity": "sensor.test_water", "water_min_temp": 40.0})
    relays.register()
    await _tick(hass, freezer)
    runner.blocks = []
    await _tick(hass, freezer)
    assert relays.writes == [("switch.test_holiday", False), ("switch.test_holiday", True)]  # the block, and back
    hass.states.async_set("sensor.test_water", "39")
    await _tick(hass, freezer)
    assert relays.writes[-1] == ("switch.test_holiday", False) and runner.reason == "water_cold"
    assert runner.as_dict()["water_min"] == 40.0
    hass.states.async_set("sensor.test_water", "41")  # above the minimum, not yet the margin
    await _tick(hass, freezer)
    assert relays.writes[-1] == ("switch.test_holiday", False) and runner.state == "boosting"
    hass.states.async_set("sensor.test_water", "42")
    await _tick(hass, freezer)
    assert relays.writes[-1] == ("switch.test_holiday", True)


def test_a_minimum_needs_the_water_temperature() -> None:
    from custom_components.zephyr_control.appliances import ApplianceConfigError
    from custom_components.zephyr_control.climates import validate_climate

    with pytest.raises(ApplianceConfigError, match="water_temp_required"):
        validate_climate({**BOILER_SWITCH, "water_min_temp": 40.0})
    validate_climate({**BOILER_SWITCH, "climate_entity": "light.test_boiler"})


async def test_a_boost_stored_by_c6a_is_put_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    hass_storage["zephyr_control.climate"] = {
        "version": 1,
        "key": "zephyr_control.climate",
        "data": {KID: {"mode": "plan", "boosting": True, "base": 20.0, "written": 21.5, "hvac": "heat", "blocked_until": None}},
    }
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=21.5)
    runner = await _setup(hass)
    assert runner.boosting and runner.base == 20.0 and runner.written == 21.5
    airco.register()
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0


async def test_the_panel_picks_the_boost_mode(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/climate_mode", "climate_id": KID, "mode": "shadow"})
    assert (await client.receive_json())["success"] and runner.mode == "shadow"
    await client.send_json_auto_id({"type": "zephyr_control/climate_mode", "climate_id": KID, "mode": "loud"})
    assert (await client.receive_json())["error"]["code"] == "unknown_mode"
    await client.send_json_auto_id({"type": "zephyr_control/climate_mode", "climate_id": "nope", "mode": "off"})
    assert (await client.receive_json())["error"]["code"] == "unknown_climate"


# --- off at expensive moments (C6d) ---------------------------------------------------------------


class Prices:
    """ZEPHYR's view *Prices and plan*: two days of quarters at € 0.25, and from the quarter of now
    (or *start*) *hours* at € 0.40: red in the panel (≥ the day's mean + 10 %)."""

    def __init__(self, hass: HomeAssistant, dear: bool = True, start: datetime | None = None, hours: float = 1) -> None:
        self.cleared: list[str] = []
        now = dt_util.utcnow()
        begin = start or now.replace(minute=now.minute - now.minute % 15, second=0, microsecond=0)

        async def view(call: ServiceCall) -> ServiceResponse:
            day = dt_util.as_utc(dt_util.start_of_local_day())
            quarters = []
            for i in range(96 * 2):
                q = day + timedelta(minutes=15 * i)
                price = 0.40 if dear and begin <= q < begin + timedelta(hours=hours) else 0.25
                quarters.append({"start": q.isoformat(), "buy": price, "indicative": False})
            return {"quarters": quarters}

        async def clear_avoid(call: ServiceCall) -> None:
            self.cleared.append(call.data["load"])

        hass.services.async_register("zephyr", "get_plan_view", view, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "clear_avoid", clear_avoid)


def _hvac(hass: HomeAssistant, airco: Airco) -> list[str]:
    modes: list[str] = []

    async def set_hvac_mode(call: ServiceCall) -> None:
        modes.append(call.data["hvac_mode"])
        state = hass.states.get(ENTITY)
        assert state is not None
        hass.states.async_set(ENTITY, call.data["hvac_mode"], dict(state.attributes))

    hass.services.async_register("climate", "set_hvac_mode", set_hvac_mode)
    return modes


async def test_off_at_an_expensive_moment_and_not_on_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2026-12-14T20:00:00+00:00")  # midday in the test's time zone: no new day in the test
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    prices = Prices(hass)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    assert prices.cleared == [runner.load]  # what ZEPHYR's plan_avoid held is dropped, once
    assert modes == ["off"] and runner.state == "avoiding" and runner.reason == "expensive"
    data = runner.as_dict()
    assert data["before_off"] == {"hvac": "heat", "setpoint": 20.0} and data["avoid_until"] is not None
    assert data["avoid_limits"] == {"block_min": 60, "day_min": 120, "shortest_min": 30, "join_min": 45, "min_temp": 19.0, "max_temp": 27.0}
    assert data["season"] == "winter" and data["left_off_why"] == "expensive"
    assert len(data["dear_blocks"]) == 1 and data["avoid_blocks"] == data["dear_blocks"]
    assert airco.writes == []  # no boost in an off-block
    assert [(line["event"], line["by"]) for line in runner.log.as_list()] == [("switched_off", "expensive")]

    # The block ends: Control does not switch it on (H9); a notification.
    freezer.tick(timedelta(hours=1, minutes=1))
    await runner._loop()
    await hass.async_block_till_done()
    assert modes == ["off"] and runner.reason == "left_off" and runner.as_dict()["left_off_since"] is not None
    notes = persistent_notification._async_get_or_create_notifications(hass)
    assert f"zephyr_control_{KID}_left_off" in notes

    # The user: Turn on again, as before.
    await runner.async_turn_on()
    assert modes == ["off", "heat"] and airco.writes[0] == 20.0 and runner.as_dict()["before_off"] is None  # then the boost may follow
    with pytest.raises(HomeAssistantError):
        await runner.async_turn_on()


async def test_not_off_in_a_cold_room(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass)
    airco = Airco(hass)
    hass.states.async_set(ENTITY, "heat", {"temperature": 20.0, "current_temperature": 18.5, "target_temp_step": 0.5})
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    assert modes == [] and runner.reason in ("too_cold", None) and runner.state != "avoiding"


async def test_switched_on_during_a_block_no_more_off_today(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    assert modes == ["off"]
    airco.set("heat", 21.0)  # someone switches it on
    await runner._loop()
    await runner._loop()
    assert modes == ["off"] and runner.state != "avoiding" and runner.as_dict()["before_off"] is None


async def test_without_prices_nothing_happens(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    assert modes == [] and runner.as_dict()["avoid"] is True and runner.reason == "no_prices"


async def test_the_panel_switches_avoid(hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass, dear=False)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/climate_avoid", "climate_id": KID, "avoid": True})
    assert (await client.receive_json())["success"] and runner.avoider.on
    await client.send_json_auto_id({"type": "zephyr_control/climate_turn_on", "climate_id": KID})
    assert (await client.receive_json())["error"]["code"] == "not_left_off"


async def test_shadow_mode_for_all_writes_nothing(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    assert runner.shadow is not None
    runner.shadow.set(True)
    await _tick(hass, freezer)
    assert runner.mode == "plan" and runner.state == "shadow" and airco.writes == [] and runner.as_dict()["shadow"] is True


async def test_the_flow_refuses_a_counter_per_run(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    Airco(hass)
    hass.states.async_set("sensor.test_airco_energy_usage_cycle", "0.4", {"state_class": "total_increasing", "device_class": "energy"})
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    device = {k: v for k, v in AIRCO.items() if k != "kind"}
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    result = await flows.async_configure(result["flow_id"], {**device, "energy_entity": "sensor.test_airco_energy_usage_cycle"})
    assert result["errors"] == {"energy_entity": "energy_per_run"}


async def test_down_at_an_expensive_moment_and_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2026-12-14T20:00:00+00:00")  # midday in the test's time zone: no new day in the test
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass)
    airco = Airco(hass)
    runner = await _setup(hass, {**AIRCO, "avoid_action": "lower", "avoid_lower": 2.0})
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    assert modes == [] and airco.writes == [18.0] and runner.state == "avoiding"  # on, but 2 °C down
    data = runner.as_dict()
    assert data["avoid_action"] == "lower" and data["lowered"] == {"setpoint": 20.0, "written": 18.0} and data["avoid_until"]

    # The block ends: Control puts back its own setting; the airco was never off.
    freezer.tick(timedelta(hours=1, minutes=1))
    await runner._loop()
    await hass.async_block_till_done()
    assert airco.writes[:2] == [18.0, 20.0] and runner.as_dict()["lowered"] is None and modes == []


async def test_down_and_someone_changes_it(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2026-12-14T20:00:00+00:00")  # midday in the test's time zone: "today" lasts long enough
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass)
    airco = Airco(hass)
    runner = await _setup(hass, {**AIRCO, "avoid_action": "lower"})
    airco.register()
    await runner.async_set_avoid(True)
    assert airco.writes == [18.0]
    airco.set("heat", 21.0)  # the user
    freezer.tick(timedelta(minutes=5))
    await runner._loop()
    freezer.tick(timedelta(hours=1))
    await runner._loop()
    await hass.async_block_till_done()
    assert airco.writes[0] == 18.0 and 20.0 not in airco.writes  # theirs: the old setpoint is not put back
    assert runner.as_dict()["lowered"] is None


async def test_off_at_expensive_moments_is_only_for_the_airco(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, [*ALL, "plan_avoid"], power_w=1500)
    Prices(hass)
    Airco(hass)
    runner = await _setup(hass, {**AIRCO, "kind": "heat_pump"})
    assert runner.as_dict()["avoid"] is None  # H10


async def test_in_summer_not_off_while_expensive(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2026-07-14T20:00:00+00:00")
    Zephyr(hass, ALL, power_w=1500)
    Prices(hass)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_avoid(True)
    data = runner.as_dict()
    assert modes == [] and data["season"] == "summer" and data["avoid_blocks"] == [] and len(data["dear_blocks"]) == 1


async def test_off_at_a_set_time(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Every day once at its time, also with boosting off; no notification; once a day."""
    freezer.move_to("2026-12-14T20:00:00+00:00")
    Zephyr(hass, ALL, power_w=1500)
    Prices(hass, dear=False)
    airco = Airco(hass)
    runner = await _setup(hass)
    airco.register()
    modes = _hvac(hass, airco)
    await runner.async_set_mode("off")
    at = dt_util.as_local(dt_util.utcnow()) + timedelta(minutes=10)
    await runner.async_set_rules(off_at=at.strftime("%H:%M"))
    data = runner.as_dict()
    assert data["off_at"] == at.strftime("%H:%M") and data["next_off"]["why"] == "time" and modes == []

    freezer.tick(timedelta(minutes=11))
    await runner._loop()
    await hass.async_block_till_done()
    assert modes == ["off"] and runner.as_dict()["left_off_why"] == "time" and runner.as_dict()["next_off"] is None
    assert f"zephyr_control_{KID}_left_off" not in persistent_notification._async_get_or_create_notifications(hass)
    assert [(line["event"], line["by"]) for line in runner.log.as_list()] == [("switched_off", "time")]

    # The user switches it on again the same evening: not off again today.
    airco.set("heat", 21.0)
    freezer.tick(timedelta(minutes=5))
    await runner._loop()
    assert modes == ["off"] and runner.as_dict()["next_off"]["why"] == "time"  # tomorrow

    # Bad time, and clearing it.
    with pytest.raises(HomeAssistantError):
        await runner.async_set_rules(off_at="25:99")
    await runner.async_set_rules(off_at=None)
    assert runner.as_dict()["off_at"] is None


async def test_rules_only_on_solar_and_back(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, ALL, power_w=1500)
    Prices(hass, dear=False)
    Airco(hass)
    runner = await _setup(hass)
    assert runner.mode == "plan"
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/climate_rules", "climate_id": KID, "solar": True, "avoid": True})
    assert (await client.receive_json())["success"] and runner.mode == "solar" and runner.avoider.on
    await client.send_json_auto_id({"type": "zephyr_control/climate_rules", "climate_id": "nope", "solar": False})
    assert (await client.receive_json())["error"]["code"] == "unknown_climate"
    await client.send_json_auto_id({"type": "zephyr_control/climate_rules", "climate_id": KID, "off_at": "25:99"})
    assert (await client.receive_json())["error"]["code"] == "invalid_time"
    await client.send_json_auto_id({"type": "zephyr_control/climate_rules", "climate_id": KID, "solar": False})
    assert (await client.receive_json())["success"] and runner.mode == "plan"  # back to the mode from before


def test_red_blocks_as_the_panel_colours_them() -> None:
    day = datetime(2026, 12, 14, 8, 0, tzinfo=dt_util.UTC)
    q = timedelta(minutes=15)
    prices = [0.20] * 8
    prices[2:4] = [0.30, 0.30]
    prices[6] = 0.27  # mean 0.23375, red from 0.257: a block of its own
    quarters = [(day + i * q, day + (i + 1) * q, p, False) for i, p in enumerate(prices)]
    assert dear_blocks(quarters) == [(day + 2 * q, day + 4 * q), (day + 6 * q, day + 7 * q)]
    estimated = [(s, e, p, i == 6) for i, (s, e, p, _x) in enumerate(quarters)]
    assert dear_blocks(estimated) == [(day + 2 * q, day + 4 * q)]  # only known prices make a block
    assert dear_blocks([(s, e, -0.1, False) for s, e, _p, _x in quarters]) == []  # a mean ≤ 0: none red


async def test_boosts_per_day_for_a_cloud_quota(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    from homeassistant.helpers import entity_registry as er

    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, {**AIRCO, "max_boosts_per_day": 1})
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [21.5]
    blocks = runner.blocks
    runner.blocks = []
    await _tick(hass, freezer)
    runner.blocks = blocks  # a second block the same day
    await _tick(hass, freezer)
    assert airco.writes == [21.5, 20.0] and runner.reason == "boost_limit"
    assert runner.as_dict()["boosts_today"] == 1

    registry = er.async_get(hass)
    registry.async_get_or_create("climate", "vicare", "heating-1", suggested_object_id="test_vicare")
    other = await _setup_other(hass, {**AIRCO, "climate_entity": "climate.test_vicare"})
    assert other.max_boosts == 4  # Viessmann counts every call: four boosts a day by default


async def _setup_other(hass: HomeAssistant, data: dict[str, Any]) -> ClimateRunner:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Other",
        subentries_data=[
            ConfigSubentryData(data=data, subentry_type=SUBENTRY_CLIMATE, title="Pomp", unique_id=None, subentry_id="01OTHER")
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry.runtime_data.climates["01OTHER"]


async def test_an_infrared_airco_is_refused(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    from homeassistant.helpers import issue_registry as ir

    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    state = hass.states.get(ENTITY)
    assert state is not None
    hass.states.async_set(ENTITY, "heat", {**state.attributes, "assumed_state": True})
    runner = await _setup(hass)
    airco.register()
    await _tick(hass, freezer)
    assert airco.writes == [] and runner.reason == "assumed_state"
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"assumed_state_{KID}") is not None

    flows = hass.config_entries.subentries
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    device = {k: v for k, v in AIRCO.items() if k != "kind"}
    hass.states.async_set("climate.test_ir", "heat", {"temperature": 20, "assumed_state": True})
    result = await flows.async_configure(result["flow_id"], {**device, "climate_entity": "climate.test_ir"})
    assert result["errors"] == {"climate_entity": "assumed_state"}


def test_off_for_whole_blocks_not_for_every_red_quarter() -> None:
    """A red quarter alone is not worth it; red blocks close together are one block to be off for."""
    t0 = datetime(2026, 12, 21, 12, 0, tzinfo=dt_util.UTC)
    q = timedelta(minutes=15)
    dear = [
        (t0, t0 + q),  # 15 minutes alone: skipped
        (t0 + 8 * q, t0 + 9 * q),  # three short ones with gaps of 30 and 45 minutes: one block
        (t0 + 11 * q, t0 + 12 * q),
        (t0 + 15 * q, t0 + 17 * q),
        (t0 + 25 * q, t0 + 26 * q),  # an hour later and alone: skipped
    ]
    assert off_blocks(dear) == [(t0 + 8 * q, t0 + 17 * q)]


def test_whole_blocks_follow_the_airco_s_own_settings() -> None:
    t0 = datetime(2026, 12, 21, 12, 0, tzinfo=dt_util.UTC)
    q = timedelta(minutes=15)
    dear = [(t0, t0 + q), (t0 + 4 * q, t0 + 5 * q)]
    assert off_blocks(dear, join=timedelta(0), shortest=timedelta(0)) == dear  # every red quarter
    assert off_blocks(dear, join=timedelta(minutes=60), shortest=timedelta(minutes=30)) == [(t0, t0 + 5 * q)]
    assert off_blocks(dear, join=timedelta(minutes=30), shortest=timedelta(minutes=30)) == []


async def test_the_switch_form_offers_holiday_mode_and_water_temperature(hass: HomeAssistant) -> None:
    from custom_components.zephyr_control.config_flow import _climate_fields

    boiler = [str(k) for k in _climate_fields({"kind": "boiler", "control": "switch"})]
    assert boiler[:4] == ["climate_entity", "switch_inverted", "water_temp_entity", "water_min_temp"]
    heat_pump = [str(k) for k in _climate_fields({"kind": "heat_pump", "control": "switch"})]
    assert "switch_inverted" in heat_pump and "water_temp_entity" not in heat_pump

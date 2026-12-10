"""An airco or heat pump boosted in ZEPHYR's cheap or sunny hours (C6a): only up when heating, never on or off."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_charger import ALL, Zephyr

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
    result = await hass.config_entries.subentries.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], dict(AIRCO))
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"]["climate_entity"] == ENTITY

    result = await hass.config_entries.subentries.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], dict(AIRCO))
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

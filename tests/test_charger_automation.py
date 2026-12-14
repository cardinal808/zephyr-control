"""A charger driven by the user's own automation (#58): Control only sets its request sensors."""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from test_charger import ALL, CID, Zephyr, _setup, _tick

from custom_components.zephyr_control.const import DOMAIN

AUTO: dict[str, Any] = {
    "adapter": "automation",
    "power_entity": "sensor.test_zappi_power",
    "connected_entity": "binary_sensor.test_zappi_car",
    "phases": 3,
    "min_a": 6,
    "max_a": 16,
}


def _charger(hass: HomeAssistant, power: float = 0, car: bool = True) -> list[Any]:
    hass.states.async_set("sensor.test_zappi_power", str(power), {"unit_of_measurement": "W"})
    hass.states.async_set("binary_sensor.test_zappi_car", "on" if car else "off")
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    written: list[Any] = []

    async def record(call: ServiceCall) -> None:
        written.append((call.domain, call.service))

    for domain, service in (("switch", "turn_on"), ("switch", "turn_off"), ("number", "set_value"), ("select", "select_option")):
        hass.services.async_register(domain, service, record)
    return written


def _state(hass: HomeAssistant, key: str) -> str | None:
    entity_id = er.async_get(hass).async_get_entity_id("sensor", DOMAIN, f"{CID}_{key}")
    state = hass.states.get(entity_id) if entity_id else None
    return state.state if state else None


async def test_a_plan_block_asks_to_charge_and_nothing_is_written(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, AUTO)
    written = _charger(hass)
    await _tick(hass, freezer)
    assert runner.request() == "charge" and runner.target_w == 6900
    data = runner.as_dict()
    assert (data["control"], data["request"], data["target_current"], data["target_phases"]) == ("automation", "charge", 10, 3)
    assert (_state(hass, "charge_request"), _state(hass, "target_current"), _state(hass, "target_phases")) == ("charge", "10.0", "3")
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    assert runner.request() == "off" and _state(hass, "charge_request") == "off" and _state(hass, "target_current") == "0.0"
    assert written == []  # one captain: the automation writes, Control never


async def test_solar_itself(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, {**AUTO, "follows_solar_itself": True})
    _charger(hass)
    hass.states.async_set("sensor.zephyr_solar_surplus", "0")
    await runner.async_set_mode("solar")
    await _tick(hass, freezer)
    assert runner.request() == "solar"  # the charger follows the surplus itself


async def test_solar_by_control(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, AUTO)
    _charger(hass)
    hass.states.async_set("sensor.zephyr_solar_surplus", "0")
    await runner.async_set_mode("solar")
    await _tick(hass, freezer)
    assert runner.request() == "off"  # no surplus: Control decides


async def test_the_automation_does_not_follow(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, AUTO)
    _charger(hass)
    await _tick(hass, freezer)
    assert runner.request() == "charge"
    await _tick(hass, freezer, 330)  # five minutes asked, the car connected, nothing drawn
    assert runner.as_dict()["reason"] == "automation_not_following"
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"automation_{CID}") is not None
    hass.states.async_set("sensor.test_zappi_power", "6900", {"unit_of_measurement": "W"})
    await _tick(hass, freezer)
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"automation_{CID}") is None


async def test_still_charging_after_off(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, AUTO)
    _charger(hass, power=4000)
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    await _tick(hass, freezer, 130)
    assert runner.request() == "off" and runner.as_dict()["reason"] == "automation_not_following"


async def test_the_grid_lowers_the_current(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    runner = await _setup(hass, AUTO)
    _charger(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    await _tick(hass, freezer)
    assert runner.request() == "charge" and runner.as_dict()["target_current"] == 7  # 5000 W / 690 W per A
    hass.states.async_set("sensor.zephyr_grid_headroom", "1000")
    await _tick(hass, freezer)
    assert runner.request() == "off"  # below 6 A on three phases

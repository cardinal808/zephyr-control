"""A heat pump boosted by its heating curve offset too (issue #59)."""

from __future__ import annotations

from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from test_charger import ALL, Zephyr
from test_climate import AIRCO, ENTITY, Airco, _setup, _tick

OFFSET = "number.test_heat_pump_curve_offset"
PUMP: dict[str, Any] = {**AIRCO, "kind": "heat_pump", "curve_offset_entity": OFFSET, "curve_offset_boost": 3.0}


class Offset:
    def __init__(self, hass: HomeAssistant, value: float = 0.0, top: float = 5.0, step: float = 1.0) -> None:
        self.hass = hass
        self.writes: list[float] = []
        self.attrs = {"min": -5.0, "max": top, "step": step}
        hass.states.async_set(OFFSET, str(value), self.attrs)

    def set(self, value: float) -> None:
        self.hass.states.async_set(OFFSET, str(value), self.attrs)

    @property
    def value(self) -> float:
        state = self.hass.states.get(OFFSET)
        assert state is not None
        return float(state.state)

    def register(self) -> None:
        async def set_value(call: ServiceCall) -> None:
            self.writes.append(float(call.data["value"]))
            self.set(float(call.data["value"]))

        self.hass.services.async_register("number", "set_value", set_value)


async def _start(hass: HomeAssistant, freezer: FrozenDateTimeFactory, data: dict[str, Any], **offset: Any) -> tuple[Any, Airco, Offset]:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    curve = Offset(hass, **offset)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, data)
    airco.register()
    curve.register()
    await _tick(hass, freezer)
    return runner, airco, curve


async def test_setpoint_and_offset_up_and_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    assert runner.state == "boosting" and airco.writes == [21.5] and curve.writes == [3.0]
    assert runner.as_dict()["curve_offset"] == {"now": 3.0, "base": 0.0, "boost": 3.0, "max": 5.0}
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.writes == [21.5, 20.0] and curve.writes == [3.0, 0.0] and runner.state == "idle"


async def test_only_the_offset_rounded_and_capped(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    data = {**PUMP, "curve_with_setpoint": False, "curve_offset_boost": 2.6}
    runner, airco, curve = await _start(hass, freezer, data, value=1.0, top=3.0)
    assert airco.writes == [] and curve.writes == [3.0]  # 1 + 2.6 → 3.6 → at most 3
    assert runner.state == "boosting"


async def test_at_the_limit(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, _airco, curve = await _start(hass, freezer, {**PUMP, "curve_with_setpoint": False}, value=5.0)
    assert curve.writes == [] and runner.reason == "at_limit"


async def test_someone_changes_the_offset(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    assert curve.writes == [3.0]
    await _tick(hass, freezer, 180)
    curve.set(1.0)  # the user, well after Control's own write
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.reason == "other_captain"
    runner.blocks = []
    await _tick(hass, freezer)
    assert curve.writes == [3.0] and curve.value == 1.0  # theirs: not put back
    assert airco.writes == [21.5, 20.0] and not runner.boosting  # the setpoint was still Control's


async def test_someone_changes_the_setpoint(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.reason == "other_captain" and not runner.boosting
    assert airco.writes == [21.5] and airco.setpoint == 19.0
    assert curve.writes == [3.0, 0.0]  # nobody touched the offset: Control puts it back
    await _tick(hass, freezer)
    assert runner.state == "blocked" and curve.writes == [3.0, 0.0]


async def test_someone_changes_the_setpoint_with_only_the_offset_boosted(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, {**PUMP, "curve_with_setpoint": False})
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and airco.writes == [] and curve.writes == [3.0, 0.0]


async def test_someone_changes_both(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    curve.set(1.0)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and not runner.boosting
    assert airco.writes == [21.5] and curve.writes == [3.0]


@pytest.mark.parametrize("mode", ["off", "cool"])
async def test_someone_changes_the_mode(hass: HomeAssistant, freezer: FrozenDateTimeFactory, mode: str) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    airco.set(mode, 21.5)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and not runner.boosting
    assert airco.writes == [21.5] and curve.writes == [3.0, 0.0]  # the setpoint goes with the mode, the offset does not


async def test_the_setpoint_changed_just_before_the_block_ends(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    airco.set("heat", 19.0)  # too soon after Control's own write to call it someone else's
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.writes == [21.5] and curve.writes == [3.0, 0.0] and not runner.boosting


async def test_the_offset_is_away_when_someone_takes_over(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, PUMP)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    hass.states.async_set(OFFSET, "unavailable")
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.boosting and curve.writes == [3.0]
    curve.set(3.0)  # still blocked: the offset goes back as soon as it is there
    await _tick(hass, freezer)
    assert runner.state == "blocked" and not runner.boosting
    assert airco.writes == [21.5] and curve.writes == [3.0, 0.0]


async def test_grid_first_and_shadow(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, _airco, curve = await _start(hass, freezer, PUMP)
    hass.states.async_set("sensor.zephyr_grid_headroom", "-100")
    await _tick(hass, freezer)
    assert curve.writes == [3.0, 0.0] and runner.reason == "grid_limit"
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    assert runner.shadow is not None
    runner.shadow.set(True)
    await _tick(hass, freezer)
    assert curve.writes == [3.0, 0.0] and runner.state == "shadow"


async def test_put_back_after_a_restart(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    from test_climate import KID

    hass_storage["zephyr_control.climate"] = {
        "version": 1,
        "key": "zephyr_control.climate",
        "data": {KID: {"mode": "plan", "boosting": True, "base": ["heat", 20.0, 0.0], "written": ["heat", 21.5, 3.0]}},
    }
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=21.5)
    curve = Offset(hass, value=3.0)
    runner = await _setup(hass, PUMP)
    airco.register()
    curve.register()
    assert runner.boosting and runner.as_dict()["curve_offset"]["base"] == 0.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0 and curve.value == 0.0
    assert hass.states.get(ENTITY) is not None


async def test_the_offset_as_a_climate_entity(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    offset_writes: list[float] = []
    hass.states.async_set("climate.test_leaving_water_offset", "heat", {"temperature": 0, "max_temp": 10, "target_temp_step": 1})
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, {**PUMP, "curve_offset_entity": "climate.test_leaving_water_offset", "curve_with_setpoint": False})

    async def set_temperature(call: ServiceCall) -> None:
        entity = call.data["entity_id"]
        entity = entity[0] if isinstance(entity, list) else entity
        state = hass.states.get(entity)
        assert state is not None
        if entity == "climate.test_leaving_water_offset":
            offset_writes.append(call.data["temperature"])
        hass.states.async_set(entity, state.state, {**state.attributes, "temperature": call.data["temperature"]})

    hass.services.async_register("climate", "set_temperature", set_temperature)
    await _tick(hass, freezer)
    assert offset_writes == [3.0] and runner.state == "boosting" and airco.setpoint == 20.0
    assert runner.as_dict()["curve_offset"] == {"now": 3.0, "base": 0.0, "boost": 3.0, "max": 10.0}
    runner.blocks = []
    await _tick(hass, freezer)
    assert offset_writes == [3.0, 0.0]

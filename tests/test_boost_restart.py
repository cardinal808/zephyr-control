"""A boost over a restart: what Control found before it is put back, whatever comes late or fails."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from test_charger import ALL, Zephyr
from test_climate import AIRCO, ENTITY, KID, Airco, _hvac, _setup, _tick
from test_curve import OFFSET, PUMP, Offset

from custom_components.zephyr_control.const import DOMAIN

STORE = "zephyr_control.climate"


def _kept(storage: dict[str, Any], base: list[Any], written: list[Any], **more: Any) -> None:
    data = {"mode": "plan", "boosting": True, "base": base, "written": written, **more}
    storage[STORE] = {"version": 1, "key": STORE, "data": {KID: data}}


def _pump(hass: HomeAssistant, storage: dict[str, Any], **more: Any) -> tuple[Airco, Offset]:
    """A heat pump that was boosted when Home Assistant stopped: 20 → 21.5 °C, offset 0 → 3."""
    _kept(storage, ["heat", 20.0, 0.0], ["heat", 21.5, 3.0], **more)
    pump, curve = Airco(hass, setpoint=21.5), Offset(hass, value=3.0)
    pump.register()
    return pump, curve  # the offset registers after the setup: Control's own number platform brings ``number.set_value``


async def _ticks(hass: HomeAssistant, freezer: FrozenDateTimeFactory, minutes: float) -> None:
    for _ in range(int(minutes * 2)):
        await _tick(hass, freezer)


async def test_the_offset_comes_later_than_the_pump(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    pump, curve = _pump(hass, hass_storage)
    hass.states.async_set(OFFSET, "unavailable")
    runner = await _setup(hass, PUMP)
    curve.register()
    assert runner.boosting and runner.reason == "waiting_device"
    await _ticks(hass, freezer, 6)  # no ZEPHYR either: the boost ends, the pump gets its setpoint back
    assert pump.setpoint == 20.0 and runner.boosting and runner.restoring
    curve.set(3.0)
    await _ticks(hass, freezer, 6)
    assert (pump.setpoint, curve.value) == (20.0, 0.0) and not runner.boosting


async def test_no_boost_on_top_of_a_boost(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    pump, curve = _pump(hass, hass_storage)
    hass.states.async_set(OFFSET, "unavailable")
    runner = await _setup(hass, PUMP)
    curve.register()
    curve.set(3.0)
    Zephyr(hass, ALL, power_w=1500)
    await _tick(hass, freezer, 3)
    await _ticks(hass, freezer, 2)
    assert runner.state == "boosting" and pump.writes == [] and curve.writes == []  # the same boost goes on
    runner.blocks = []
    await _tick(hass, freezer)
    assert (pump.setpoint, curve.value) == (20.0, 0.0)


async def test_an_offset_that_is_away_is_not_someone_else(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    Zephyr(hass, ALL, power_w=1500)
    pump, curve = _pump(hass, hass_storage)
    hass.states.async_set(OFFSET, "unavailable")
    runner = await _setup(hass, PUMP)
    curve.register()
    await _ticks(hass, freezer, 7)
    state = hass.states.get(ENTITY)
    assert state is not None
    hass.states.async_set(ENTITY, "heat", {**state.attributes, "current_temperature": 19.6})
    await _tick(hass, freezer)
    assert runner.state == "boosting"
    curve.set(3.0)
    runner.blocks = []
    await _tick(hass, freezer)
    assert (pump.setpoint, curve.value) == (20.0, 0.0)


@pytest.mark.parametrize("first", ["unavailable", "off"])
@pytest.mark.parametrize("mode", ["plan", "off"])
async def test_the_device_comes_late(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any], first: str, mode: str
) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5], mode=mode)
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, hvac="off", setpoint=21.5)
    airco.register()
    if first == "unavailable":
        hass.states.async_set(ENTITY, "unavailable")
    runner = await _setup(hass)
    await _ticks(hass, freezer, 1)
    assert runner.boosting and airco.writes == []
    airco.set("heat", 21.5)
    await _tick(hass, freezer)
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0 and not runner.boosting


async def test_a_change_of_the_user_is_kept_after_the_start(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5])
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=18.0)  # changed while Home Assistant was down
    airco.register()
    runner = await _setup(hass)
    await _ticks(hass, freezer, 6)
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.writes == [] and airco.setpoint == 18.0 and not runner.boosting


async def test_already_back_after_the_start(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5])
    airco = Airco(hass, setpoint=20.0)  # the boost was saved but never arrived
    airco.register()
    runner = await _setup(hass)
    await _ticks(hass, freezer, 3)
    assert not runner.boosting and airco.writes == [] and runner.state == "idle"


async def test_a_failed_write_is_tried_again_and_not_every_round(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5])
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass, setpoint=21.5)
    tries = 0

    async def fail(call: ServiceCall) -> None:
        nonlocal tries
        tries += 1
        raise HomeAssistantError("the cloud is not ready")

    hass.services.async_register("climate", "set_temperature", fail)
    runner = await _setup(hass)
    runner.blocks = []
    await _ticks(hass, freezer, 1.5)
    assert tries == 1 and runner.boosting and runner.base == 20.0
    runner.blocks = [{"start": "2020-01-01T00:00:00Z", "end": "2100-01-01T00:00:00Z", "power_w": 1500}]
    await _tick(hass, freezer)  # a new block: no boost before the old setpoint is back
    airco.register()
    runner.blocks = []
    await _ticks(hass, freezer, 6)
    assert airco.writes == [20.0] and not runner.boosting


async def test_a_boost_that_half_arrived_is_put_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    pump, curve = Airco(hass), Offset(hass)
    pump.register()

    async def fail(call: ServiceCall) -> None:
        raise HomeAssistantError("busy")

    runner = await _setup(hass, PUMP)
    hass.services.async_register("number", "set_value", fail)
    await _tick(hass, freezer)
    assert pump.setpoint == 20.0 and pump.writes[:2] == [21.5, 20.0] and curve.value == 0.0 and runner.as_dict()["boosts_today"] == 0


async def test_a_reload_right_after_the_start_of_a_boost(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    airco.register()
    runner = await _setup(hass)
    await _tick(hass, freezer, 1)
    assert runner.boosting and airco.setpoint == 21.5
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    runner = entry.runtime_data.climates[KID]
    await _tick(hass, freezer)
    assert runner.boosting and runner.base == 20.0 and airco.writes == [21.5]


async def test_saved_before_it_is_written(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    Zephyr(hass, ALL, power_w=1500)
    Airco(hass)
    seen: list[Any] = []

    async def set_temperature(call: ServiceCall) -> None:
        seen.append(hass_storage[STORE]["data"][KID]["base"])

    hass.services.async_register("climate", "set_temperature", set_temperature)
    await _setup(hass)
    await _tick(hass, freezer)
    assert [list(base) for base in seen] == [["heat", 20.0]]


async def test_zephyr_starts_later(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5])
    airco = Airco(hass, setpoint=21.5)
    airco.register()
    runner = await _setup(hass)
    await _tick(hass, freezer)
    Zephyr(hass, ALL, power_w=1500)
    await _tick(hass, freezer, 3)
    await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == []  # not down and up again


async def test_zephyr_never_comes(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    _kept(hass_storage, ["heat", 20.0], ["heat", 21.5])
    airco = Airco(hass, setpoint=21.5)
    airco.register()
    await _setup(hass)
    await _ticks(hass, freezer, 6)
    assert airco.writes == [20.0]


async def test_no_boost_while_the_offset_is_unknown(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    pump, curve = Airco(hass), Offset(hass)
    pump.register()
    hass.states.async_set(OFFSET, "unavailable")
    runner = await _setup(hass, PUMP)
    curve.register()
    await _tick(hass, freezer)
    assert pump.writes == [] and runner.reason == "waiting_device"
    curve.set(0.0)
    await _tick(hass, freezer)
    assert pump.writes == [21.5] and curve.writes == [3.0]


async def test_a_slow_cloud_shows_the_old_value_first(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    airco = Airco(hass)
    sent: list[float] = []

    async def set_temperature(call: ServiceCall) -> None:
        sent.append(call.data["temperature"])

    hass.services.async_register("climate", "set_temperature", set_temperature)
    runner = await _setup(hass)
    await _tick(hass, freezer)
    runner.blocks = []
    await _tick(hass, freezer)  # the boost is over before the cloud carried it out
    airco.set("heat", 21.5)
    await _tick(hass, freezer)
    assert sent == [21.5, 20.0] and runner.boosting
    airco.set("heat", 20.0)
    await _tick(hass, freezer)
    assert not runner.boosting


async def test_an_sg_ready_contact_comes_late(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    _kept(hass_storage, [False, False], [False, True], mode="off")
    writes: list[str] = []

    async def turn_off(call: ServiceCall) -> None:
        for entity in [call.data["entity_id"]] if isinstance(call.data["entity_id"], str) else call.data["entity_id"]:
            writes.append(entity)
            hass.states.async_set(entity, "off")

    hass.states.async_set("switch.sg1", "off")
    hass.states.async_set("switch.sg2", "unavailable")
    data = {**AIRCO, "kind": "heat_pump", "control": "sg_ready", "climate_entity": "switch.sg1", "relay2_entity": "switch.sg2"}
    runner = await _setup(hass, data)
    hass.services.async_register("switch", "turn_off", turn_off)
    await _tick(hass, freezer)
    assert runner.boosting and writes == []
    hass.states.async_set("switch.sg2", "on")
    await _tick(hass, freezer)
    assert writes == ["switch.sg2"] and not runner.boosting


async def test_a_boiler_comes_late(hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]) -> None:
    _kept(hass_storage, ["eco", 50.0], ["eco", 55.0], mode="off")
    boiler = "water_heater.test"
    writes: list[float] = []

    async def set_temperature(call: ServiceCall) -> None:
        writes.append(call.data["temperature"])
        hass.states.async_set(boiler, "eco", {"temperature": call.data["temperature"]})

    hass.services.async_register("water_heater", "set_temperature", set_temperature)
    hass.states.async_set(boiler, "unavailable")
    runner = await _setup(hass, {**AIRCO, "kind": "boiler", "control": "water_heater", "climate_entity": boiler})
    await _tick(hass, freezer)
    hass.states.async_set(boiler, "eco", {"temperature": 55.0})
    await _tick(hass, freezer)
    assert writes == [50.0] and not runner.boosting


@pytest.mark.parametrize("trouble", ["unavailable", "write_fails"])
async def test_turned_down_at_an_expensive_moment(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any], trouble: str
) -> None:
    """The other way: turned down when Home Assistant stopped, and the expensive moment is over."""
    over = (dt_util.utcnow() - timedelta(minutes=5)).isoformat()
    lowered = {"setpoint": 20.0, "written": 18.0, "until": over}
    _kept(hass_storage, [], [], boosting=False, mode="off", avoid=True, avoid_lowered=lowered)
    airco = Airco(hass, setpoint=18.0)

    async def fail(call: ServiceCall) -> None:
        raise HomeAssistantError("not ready")

    hass.services.async_register("climate", "set_temperature", fail)
    if trouble == "unavailable":
        airco.register()
        hass.states.async_set(ENTITY, "unavailable")
    runner = await _setup(hass, {**AIRCO, "avoid_action": "lower"})
    await _tick(hass, freezer)
    assert runner.avoider.lowered is not None
    airco.register()
    if trouble == "unavailable":
        airco.set("heat", 18.0)
    await _ticks(hass, freezer, 3)
    assert airco.setpoint == 20.0 and runner.avoider.lowered is None


async def test_another_offset_chosen_during_a_boost(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    """The kept offset belongs to the old entity: never written to the new one, and no waiting for it."""
    pump, curve = _pump(hass, hass_storage, mode="off", entities=[ENTITY, "number.old_offset"])
    runner = await _setup(hass, PUMP)
    curve.register()
    await _tick(hass, freezer)
    assert pump.setpoint == 20.0 and curve.writes == [] and not runner.boosting


async def test_the_offset_removed_from_the_settings(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    pump, _curve = _pump(hass, hass_storage, mode="off", entities=[ENTITY, OFFSET])
    runner = await _setup(hass)
    await _tick(hass, freezer)
    assert pump.setpoint == 20.0 and not runner.boosting


async def test_off_at_a_set_time_while_turned_down(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> None:
    """*Turn on again* gets the user's own setpoint, not the one Control turned down to."""
    freezer.move_to("2026-12-14T20:00:00+00:00")
    now = dt_util.utcnow()
    lowered = {"setpoint": 20.0, "written": 18.0, "until": (now + timedelta(hours=1)).isoformat()}
    off_at = dt_util.as_local(now).strftime("%H:%M")
    _kept(hass_storage, [], [], boosting=False, mode="off", avoid=True, avoid_lowered=lowered, off_at=off_at)
    airco = Airco(hass, setpoint=18.0)
    airco.register()
    modes = _hvac(hass, airco)
    runner = await _setup(hass, {**AIRCO, "avoid_action": "lower"})
    await _tick(hass, freezer)
    assert modes == ["off"] and runner.avoider.before_off == {"hvac": "heat", "setpoint": 20.0}

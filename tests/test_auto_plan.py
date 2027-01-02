"""*Plan by itself when ready*: remote start on and the door closed, and Control asks ZEPHYR for a run."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from test_runner import Zephyr, _later, _setup

from custom_components.zephyr_control.appliances import ApplianceConfigError, validate

DISHWASHER: dict[str, Any] = {
    "kind": "dishwasher",
    "adapter": "homeconnect_ws",
    "zephyr_appliance": "Vaatwasser",
    "device_id": "test-device",
    "start_entity": "button.test_start_program",
    "ready_entity": "binary_sensor.test_remote_start",
    "door_entity": "binary_sensor.test_door",
    "done_by": "07:00:00",
    "auto_plan": True,
    "auto_not_before": "23:00:00",
    "auto_days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
}


async def _ready_dishwasher(hass: HomeAssistant, data: dict[str, Any]) -> tuple[Zephyr, Any]:
    await hass.config.async_set_time_zone("Europe/Amsterdam")
    zephyr = Zephyr(hass)
    hass.states.async_set("button.test_start_program", "unknown")
    hass.states.async_set("binary_sensor.test_remote_start", "off")
    hass.states.async_set("binary_sensor.test_door", "on")
    runner = await _setup(hass, data, "Vaatwasser")
    return zephyr, runner


async def test_ready_in_the_evening_plans_a_night_run(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-04 19:30:00+00:00")  # Monday 20:30
    zephyr, runner = await _ready_dishwasher(hass, DISHWASHER)
    hass.states.async_set("binary_sensor.test_door", "off")  # loaded and closed, not yet remote start
    await hass.async_block_till_done()
    assert zephyr.planned == []
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    await hass.async_block_till_done()
    (call,) = zephyr.planned
    assert dt_util.as_local(dt_util.parse_datetime(call["start_after"])).strftime("%a %H:%M") == "Mon 23:00"  # type: ignore[arg-type]
    assert dt_util.as_local(dt_util.parse_datetime(call["done_before"])).strftime("%a %H:%M") == "Tue 07:00"  # type: ignore[arg-type]
    assert runner.state == "planned"
    assert [line["event"] for line in runner.log.lines] == ["auto_planned"]
    # Still ready, something else changes: no second plan; only after being not ready again.
    hass.states.async_set("binary_sensor.test_door", "off", {"x": 1})
    await hass.async_block_till_done()
    assert len(zephyr.planned) == 1


async def test_ready_inside_the_window_may_start_at_once(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-05 01:00:00+00:00")  # Tuesday 02:00
    zephyr, _ = await _ready_dishwasher(hass, DISHWASHER)
    hass.states.async_set("binary_sensor.test_door", "off")
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    await hass.async_block_till_done()
    (call,) = zephyr.planned
    assert "start_after" not in call  # no *not before*: it may start now
    assert dt_util.as_local(dt_util.parse_datetime(call["done_before"])).strftime("%a %H:%M") == "Tue 07:00"  # type: ignore[arg-type]


async def test_not_on_a_day_left_out(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-08 19:30:00+00:00")  # Friday 20:30: the run would begin on Friday
    zephyr, runner = await _ready_dishwasher(hass, {**DISHWASHER, "auto_days": ["mon", "tue", "wed", "thu"]})
    hass.states.async_set("binary_sensor.test_door", "off")
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    await hass.async_block_till_done()
    assert zephyr.planned == [] and runner.state == "idle"


async def test_a_cleared_plan_is_not_planned_again_until_ready_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-04 19:30:00+00:00")
    zephyr, runner = await _ready_dishwasher(hass, DISHWASHER)
    hass.states.async_set("binary_sensor.test_door", "off")
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    await hass.async_block_till_done()
    await runner.async_cancel()
    await _later(hass, freezer, timedelta(minutes=5))
    hass.states.async_set("binary_sensor.test_door", "off", {"x": 2})
    await hass.async_block_till_done()
    assert len(zephyr.planned) == 1
    hass.states.async_set("binary_sensor.test_remote_start", "off")
    await hass.async_block_till_done()
    hass.states.async_set("binary_sensor.test_remote_start", "on")
    await hass.async_block_till_done()
    assert len(zephyr.planned) == 2


def test_planning_by_itself_needs_remote_start() -> None:
    data = {k: v for k, v in DISHWASHER.items() if k != "ready_entity"}
    with pytest.raises(ApplianceConfigError, match="auto_plan_needs_ready"):
        validate(data)


async def test_electrolux_remote_control_sensor_plans_by_itself(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Electrolux tells it with a sensor: only *enabled* allows a remote start."""
    freezer.move_to("2027-01-04 19:30:00+00:00")
    remote = "sensor.test_remote_control"
    hass.states.async_set(remote, "disabled")
    data = {**DISHWASHER, "adapter": "electrolux", "ready_entity": remote}
    validate(data)
    zephyr, runner = await _ready_dishwasher(hass, data)
    hass.states.async_set("binary_sensor.test_door", "off")
    for state in ("temporary_locked", "not_safety_relevant_enabled"):
        hass.states.async_set(remote, state)
        await hass.async_block_till_done()
        assert runner.adapter.readiness() == "remote_start_off" and zephyr.planned == []
    hass.states.async_set(remote, "enabled")
    await hass.async_block_till_done()
    assert len(zephyr.planned) == 1 and runner.state == "planned"

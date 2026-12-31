"""A start while the run is going, and when a run counts as done (and when the log says so)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_mock_service
from test_runner import PLUG, Zephyr, _fire, _later, _setup

HC_LOCAL: dict[str, Any] = {
    "kind": "dishwasher",
    "adapter": "homeconnect_ws",
    "zephyr_appliance": "Vaatwasser",
    "device_id": "test-device",
    "start_entity": "button.test_start_program",
    "status_entity": "sensor.test_operation_state",
}


def _log(runner: Any) -> list[tuple[str, str | None, Any]]:
    return [(line["event"], line["by"], line["at"]) for line in runner.log.lines]


async def test_a_start_while_the_run_goes_is_not_someone_elses(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """ZEPHYR re-planned the run Control started and fires again: the run goes on, logged once, by plan."""
    Zephyr(hass)
    hass.states.async_set("button.test_start_program", "unknown")
    hass.states.async_set("sensor.test_operation_state", "ready")
    runner = await _setup(hass, HC_LOCAL, "Vaatwasser")
    async_mock_service(hass, "button", "press")
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_operation_state", "run")
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running" and runner.by == "control"
    await _later(hass, freezer, timedelta(minutes=75))
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    await _later(hass, freezer, timedelta(seconds=30))
    assert runner.state == "running" and runner.by == "control"
    assert [(e, by) for e, by, _ in _log(runner)] == [("started", "plan")]


async def test_finished_on_its_own_status_at_once(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass)
    hass.states.async_set("button.test_start_program", "unknown")
    hass.states.async_set("sensor.test_operation_state", "ready")
    runner = await _setup(hass, HC_LOCAL, "Vaatwasser")
    async_mock_service(hass, "button", "press")
    _fire(hass, "Vaatwasser")
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_operation_state", "run")
    await _later(hass, freezer, timedelta(seconds=15))
    hass.states.async_set("sensor.test_operation_state", "finished")
    finished = dt_util.utcnow()
    await _later(hass, freezer, timedelta(minutes=1))
    assert runner.state == "done"
    _, _, at = _log(runner)[-1]
    assert abs(dt_util.parse_datetime(at) - finished) < timedelta(minutes=2)  # type: ignore[operator]


async def test_the_log_says_when_it_stopped(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """By power: done after 10 minutes standing still, but the log shows when it stopped."""
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    runner = await _setup(hass, PLUG)
    async_mock_service(hass, "switch", "turn_on")
    _fire(hass, "wasmachine")
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_plug_power", "1900", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))
    hass.states.async_set("sensor.test_plug_power", "1", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(minutes=1))
    stopped = dt_util.utcnow()
    await _later(hass, freezer, timedelta(minutes=10))
    assert runner.state == "done"
    event, _, at = _log(runner)[-1]
    assert event == "done" and abs(dt_util.parse_datetime(at) - stopped) < timedelta(minutes=2)  # type: ignore[operator]

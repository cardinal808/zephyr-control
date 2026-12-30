"""A charger's week (*ready by* per weekday) and *leave on when full*."""

from __future__ import annotations

from datetime import datetime, time, timedelta
from unittest.mock import patch

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from test_charger import ALL, PEBLAR, Peblar, Zephyr, _setup, _tick

from custom_components.zephyr_control.chargers import Charger
from custom_components.zephyr_control.config_flow import _week_errors

WEEK = {
    "ready_by_mon": "07:30:00",
    "ready_by_tue": "07:30:00",
    # Wednesday: no departure
    "ready_by_thu": "07:30:00",
    "ready_by_fri": "08:15:00",
    "ready_by_sun": "17:00:00",
}


def _local(*args: int) -> datetime:
    return datetime(*args, tzinfo=dt_util.get_default_time_zone())


async def test_the_next_departure_of_the_week(hass: HomeAssistant) -> None:
    await hass.config.async_set_time_zone("Europe/Amsterdam")
    c = Charger(
        id="c",
        name="C",
        adapter="generic",
        charge_switch="switch.x",
        connected_entity=None,
        ready_by_days=(time(7, 30), time(7, 30), None, time(7, 30), time(8, 15), None, time(17)),
    )
    # Tuesday 29-12-2026 20:00: Wednesday is free, so Thursday 07:30.
    assert c.departure_after(_local(2026, 12, 29, 20, 0)) == dt_util.as_utc(_local(2026, 12, 31, 7, 30))
    # Tuesday 06:00: that same morning.
    assert c.departure_after(_local(2026, 12, 29, 6, 0)) == dt_util.as_utc(_local(2026, 12, 29, 7, 30))
    # No week: the one time, every day.
    one = Charger(id="c", name="C", adapter="generic", charge_switch="switch.x", connected_entity=None, ready_by=time(7, 0))
    assert one.departure_after(_local(2026, 12, 29, 20, 0)) == dt_util.as_utc(_local(2026, 12, 30, 7, 0))
    # A week without any day: never.
    none = Charger(id="c", name="C", adapter="generic", charge_switch="switch.x", connected_entity=None, ready_by_days=(None,) * 7)
    assert none.departure_after(_local(2026, 12, 29, 20, 0)) is None


def test_a_week_needs_a_day() -> None:
    """The form with every day empty: never a departure, so refused. EVCC plans itself."""
    assert _week_errors({"adapter": "peblar"}) == {"base": "ready_by_day_required"}
    assert _week_errors({"adapter": "peblar", "ready_by_thu": "07:30:00"}) == {}
    assert _week_errors({"adapter": "evcc"}) == {}


async def test_plugged_in_on_tuesday_evening_plans_to_thursday(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Two days ahead: the plan reaches as far as ZEPHYR plans now, and moves along when it grows."""
    await hass.config.async_set_time_zone("Europe/Amsterdam")
    freezer.move_to("2026-12-29 19:00:00+00:00")  # Tuesday 20:00
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass, {**PEBLAR, **WEEK})
    peblar.register()
    horizon = dt_util.as_utc(_local(2026, 12, 31, 0, 0))  # ZEPHYR knows prices until Wednesday 24:00
    with patch.object(type(runner), "latest_ready_by", lambda self: horizon):
        peblar.plug_in()
        await _tick(hass, freezer)
        view = runner.as_dict()
        assert dt_util.parse_datetime(view["ready_by"]) == horizon
        assert dt_util.parse_datetime(view["wanted_by"]) == dt_util.as_utc(_local(2026, 12, 31, 7, 30))
    thursday = dt_util.as_utc(_local(2026, 12, 31, 7, 30))
    with patch.object(type(runner), "latest_ready_by", lambda self: thursday + timedelta(hours=16)):
        await _tick(hass, freezer)
        view = runner.as_dict()
        assert dt_util.parse_datetime(view["ready_by"]) == thursday and view["wanted_by"] is None


async def test_left_on_when_full(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Goal reached with *leave on when full*: charging stays on (at the least current), no warnings."""
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass, {**PEBLAR, "keep_on_when_full": True})
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    await runner.async_set_goal(target=1)
    hass.states.async_set("sensor.test_session_energy", "1.5", {"unit_of_measurement": "kWh"})
    for _ in range(40):  # past the 5 minutes of *not resuming*
        await _tick(hass, freezer)
    assert runner.state == "done"
    assert hass.states.get("switch.test_charge").state == "on"  # type: ignore[union-attr]
    assert ("switch", False) not in peblar.writes
    assert runner.as_dict()["reason"] in (None, "target_reached")


async def test_left_on_when_full_at_its_own_current(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """*Current when full*: after the goal the charger gets that current (within its range), not the least."""
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass, {**PEBLAR, "keep_on_when_full": True, "full_current": 16})
    assert runner.charger.full_a == 16
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    await runner.async_set_goal(target=1)
    hass.states.async_set("sensor.test_session_energy", "1.5", {"unit_of_measurement": "kWh"})
    for _ in range(3):
        await _tick(hass, freezer)
    assert runner.state == "done"
    assert hass.states.get("switch.test_charge").state == "on"  # type: ignore[union-attr]
    assert [v for k, v in peblar.writes if k == "current"][-1] == 16

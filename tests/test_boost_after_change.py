"""*Keep boosting after a change by hand*: boost on from what someone else set, and never a boost on top of a boost."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components import persistent_notification
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_charger import ALL, Zephyr
from test_climate import AIRCO, ENTITY, WATER, Airco, _setup, _tick
from test_curve import PUMP, _start

from custom_components.zephyr_control.config_flow import _climate_fields
from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CLIMATE

FOLLOW: dict[str, Any] = {**PUMP, "boost_after_change": True}
FOLLOW_AIRCO: dict[str, Any] = {**AIRCO, "boost_after_change": True}


def _block() -> list[dict[str, Any]]:
    now = dt_util.utcnow()
    return [{"start": now.isoformat(), "end": (now + timedelta(hours=2)).isoformat(), "power_w": 1500}]


async def _airco(hass: HomeAssistant, freezer: FrozenDateTimeFactory, data: dict[str, Any], **airco: Any) -> tuple[Any, Airco]:
    Zephyr(hass, ALL, power_w=1500)
    device = Airco(hass, **airco)
    runner = await _setup(hass, data)
    device.register()
    await _tick(hass, freezer)
    return runner, device


async def test_the_setpoint_changed_the_offset_not_boosted_twice(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    assert airco.writes == [21.5] and curve.writes == [3.0]
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "boosting" and runner.blocked_until is None
    assert airco.writes == [21.5, 20.5] and curve.writes == [3.0]  # 19 + 1.5; the offset stays at 0 + 3
    assert runner.base == 19.0 and runner.as_dict()["curve_offset"]["base"] == 0.0

    for _ in range(10):
        await _tick(hass, freezer)
    assert airco.writes == [21.5, 20.5] and curve.writes == [3.0]

    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 19.0 and curve.value == 0.0 and runner.state == "idle"


async def test_the_offset_changed_the_setpoint_not_boosted_twice(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    curve.set(1.0)
    await _tick(hass, freezer)
    assert airco.writes == [21.5] and curve.writes == [3.0, 4.0] and runner.state == "boosting"
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0 and curve.value == 1.0


async def test_both_changed(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 18.0)
    curve.set(-1.0)
    await _tick(hass, freezer)
    assert airco.setpoint == 19.5 and curve.value == 2.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 18.0 and curve.value == -1.0


async def test_changed_again_and_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    for setpoint in (19.0, 18.0, 20.0):
        await _tick(hass, freezer, 180)
        airco.set("heat", setpoint)
        await _tick(hass, freezer)
        assert airco.setpoint == setpoint + 1.5 and runner.base == setpoint
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0


async def test_the_value_from_before_ends_the_boost(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """The way to stop a boost without choosing *Off*: hands off until tomorrow, the offset goes back."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 20.0)
    curve.set(0.0)
    for _ in range(10):
        await _tick(hass, freezer)
    assert runner.state == "blocked" and not runner.boosting and runner.reason == "set_back"
    assert airco.writes == [21.5] and curve.writes == [3.0]
    assert runner.blocked_until is not None and dt_util.as_local(runner.blocked_until).hour == 0


@pytest.mark.parametrize("first", ["setpoint", "offset"])
async def test_both_have_to_be_set_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory, first: str) -> None:
    """One of the two set back: that one is left alone, the other keeps its boost; the second one ends it."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    steps = [lambda: airco.set("heat", 20.0), lambda: curve.set(0.0)]
    if first == "offset":
        steps.reverse()
    await _tick(hass, freezer, 180)
    steps[0]()
    for _ in range(10):
        await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == [21.5] and curve.writes == [3.0]
    assert (airco.setpoint, curve.value) == ((20.0, 3.0) if first == "setpoint" else (21.5, 0.0))
    steps[1]()
    await _tick(hass, freezer)
    assert runner.state == "blocked" and not runner.boosting
    assert airco.setpoint == 20.0 and curve.value == 0.0


async def test_one_set_back_stays_so_until_tomorrow(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2026-06-01 08:00:00+00:00")
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 20.0)
    await _tick(hass, freezer)
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0 and curve.value == 0.0

    # A later block of the same day, also after a restart: only the offset.
    entry: MockConfigEntry = hass.config_entries.async_entries(DOMAIN)[0]  # type: ignore[assignment]
    await hass.config_entries.async_unload(entry.entry_id)
    await _tick(hass, freezer, 5)
    runner = await _setup(hass, entry=entry)
    runner.blocks = _block()
    await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == [21.5] and curve.value == 3.0
    runner.blocks = []
    await _tick(hass, freezer)

    freezer.tick(timedelta(days=1))
    await _tick(hass, freezer)
    runner.blocks = _block()
    await _tick(hass, freezer)
    assert airco.setpoint == 21.5 and curve.value == 3.0


async def test_one_set_back_and_then_another_value(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _changes(hass, freezer, airco, 20.0)
    assert airco.setpoint == 20.0
    await _changes(hass, freezer, airco, 19.0)
    assert runner.state == "boosting" and airco.setpoint == 20.5 and curve.writes == [3.0]


async def test_one_set_back_and_the_other_changed(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 20.0)
    curve.set(1.0)
    await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == [21.5] and curve.value == 4.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 20.0 and curve.value == 1.0


async def test_the_offset_removed_after_it_was_set_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    runner._left = (dt_util.now().date().isoformat(), "heat", {2})
    await _changes(hass, freezer, airco, 19.0)
    assert runner.state == "boosting" and airco.setpoint == 20.5


async def test_a_boost_mode_takes_the_set_back_value_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _changes(hass, freezer, airco, 20.0)
    await runner.async_set_mode("off")
    assert airco.setpoint == 20.0 and curve.value == 0.0
    await runner.async_set_mode("plan")
    await _tick(hass, freezer)
    assert airco.setpoint == 21.5 and curve.value == 3.0


async def test_their_own_value_set_back_ends_it_too(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """After a first change the value from before is theirs, not the one of the first boost."""
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    for _ in range(2):
        await _tick(hass, freezer, 180)
        airco.set("heat", 19.0)
        await _tick(hass, freezer)
    assert runner.state == "blocked" and airco.writes == [21.5, 20.5] and airco.setpoint == 19.0


async def _changes(hass: HomeAssistant, freezer: FrozenDateTimeFactory, airco: Airco, *setpoints: float) -> None:
    for setpoint in setpoints:
        await _tick(hass, freezer, 180)
        airco.set("heat", setpoint)
        await _tick(hass, freezer)


async def test_at_most_three_times_in_a_block(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """A schedule that keeps writing: after three times Control lets go, and the offset goes back."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _changes(hass, freezer, airco, 19.0, 18.0, 17.0)
    assert runner.state == "boosting" and airco.writes == [21.5, 20.5, 19.5, 18.5] and curve.writes == [3.0]
    await _changes(hass, freezer, airco, 16.0)
    assert runner.state == "blocked" and runner.reason == "kept_changing" and not runner.boosting
    assert len(airco.writes) == 4 and airco.setpoint == 16.0 and curve.writes == [3.0, 0.0]
    notifications = persistent_notification._async_get_or_create_notifications(hass)
    assert any(key.endswith("_kept_changing") for key in notifications)


async def test_the_count_is_kept_over_a_restart(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Three times, a restart, and the fourth still lets go: a restart does not reset the tug of war."""
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    await _changes(hass, freezer, airco, 19.0, 18.0, 17.0)
    assert runner.state == "boosting"
    entry: MockConfigEntry = hass.config_entries.async_entries(DOMAIN)[0]  # type: ignore[assignment]
    await hass.config_entries.async_unload(entry.entry_id)
    await _tick(hass, freezer, 5)
    runner = await _setup(hass, entry=entry)
    await _tick(hass, freezer)
    await _changes(hass, freezer, airco, 16.0)
    assert runner.state == "blocked" and runner.reason == "kept_changing"


async def test_a_new_block_counts_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    await _changes(hass, freezer, airco, 19.0, 18.0, 17.0)
    runner.blocks = []
    await _tick(hass, freezer)
    runner.blocks = _block()
    await _tick(hass, freezer)
    await _changes(hass, freezer, airco, 16.0)
    assert runner.state == "boosting" and airco.setpoint == 17.5


async def test_a_daily_maximum_instead_of_three(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, {**FOLLOW_AIRCO, "max_boosts_per_day": 5})
    await _changes(hass, freezer, airco, 19.0, 18.0, 17.0, 16.0)
    assert runner.state == "boosting" and airco.setpoint == 17.5
    await _changes(hass, freezer, airco, 15.0)
    assert runner.state == "idle" and runner.reason == "boost_limit" and airco.setpoint == 15.0


async def test_the_mode_keeps_changing(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Off and on again and again counts too; the setpoint from before is back when Control lets go."""
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    for _ in range(4):
        assert runner.state == "boosting"
        airco.set("off", 21.5)
        await _tick(hass, freezer)
        airco.set("heat", 21.5)
        for _ in range(8):
            await _tick(hass, freezer)
    assert runner.state == "blocked" and airco.setpoint == 20.0


async def test_cooling_follows_down(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    _runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO, hvac="cool", setpoint=25.0)
    await _tick(hass, freezer, 180)
    airco.set("cool", 26.0)
    await _tick(hass, freezer)
    assert airco.writes == [23.5, 24.5]


async def test_only_the_offset_is_boosted(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, {**FOLLOW, "curve_with_setpoint": False})
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == [] and curve.writes == [3.0]
    assert runner.as_dict()["boosts_today"] == 1  # nothing was written
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 19.0 and curve.value == 0.0


async def test_theirs_past_the_limit(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """The setpoint cannot go further up; the offset keeps its boost and is put back."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 24.0)
    await _tick(hass, freezer)
    assert runner.state == "boosting" and airco.writes == [21.5] and curve.value == 3.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 24.0 and curve.value == 0.0


async def test_an_airco_past_the_limit(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, FOLLOW_AIRCO)
    await _tick(hass, freezer, 180)
    airco.set("heat", 24.0)
    await _tick(hass, freezer)
    assert runner.state == "idle" and runner.reason == "at_limit" and not runner.boosting
    assert airco.writes == [21.5]


async def test_the_daily_maximum_counts(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """No boost left today: theirs stays, and the offset Control raised goes back."""
    runner, airco, curve = await _start(hass, freezer, {**FOLLOW, "max_boosts_per_day": 1})
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "idle" and runner.reason == "boost_limit"
    assert airco.writes == [21.5] and curve.writes == [3.0, 0.0]


async def test_the_grid_still_comes_first(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    hass.states.async_set("sensor.zephyr_grid_headroom", "-100")
    await hass.async_block_till_done()
    assert runner.reason == "grid_limit" and airco.writes == [21.5] and curve.value == 0.0


async def test_changed_just_before_the_end(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """The block ends before Control took the change over: theirs stays, the offset still goes back."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    airco.set("heat", 19.0)
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 19.0 and curve.value == 0.0 and not runner.boosting


@pytest.mark.parametrize("mode", ["off", "dry"])
async def test_switched_off_and_on_again(hass: HomeAssistant, freezer: FrozenDateTimeFactory, mode: str) -> None:
    """Never switched on by Control; once it heats again, first the old values and then one boost."""
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set(mode, 21.5)
    for _ in range(3):
        await _tick(hass, freezer)
    # The offset can go back in any mode; the raised setpoint waits, and is not taken for the user's.
    assert airco.writes == [21.5] and curve.writes == [3.0, 0.0] and runner.state != "blocked"

    airco.set("heat", 21.5)
    for _ in range(6):
        await _tick(hass, freezer)
    assert runner.state == "boosting" and runner.base == 20.0
    assert airco.writes == [21.5, 20.0, 21.5] and curve.writes == [3.0, 0.0, 3.0]


async def test_from_heating_to_cooling(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    airco.set("cool", 25.0)
    for _ in range(6):
        await _tick(hass, freezer)
    assert airco.writes == [21.5, 23.5] and curve.value == 0.0  # the offset is only for heating
    assert runner.state == "boosting" and runner.base == 25.0


async def test_a_restart_after_the_change(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    entry: MockConfigEntry = hass.config_entries.async_entries(DOMAIN)[0]  # type: ignore[assignment]
    await hass.config_entries.async_unload(entry.entry_id)
    await _tick(hass, freezer, 5)
    runner = await _setup(hass, entry=entry)
    assert runner.boosting and runner.base == 19.0 and runner.written == 20.5
    await _tick(hass, freezer)
    assert airco.setpoint == 20.5 and curve.value == 3.0
    runner.blocks = []
    await _tick(hass, freezer)
    assert airco.setpoint == 19.0 and curve.value == 0.0


async def test_a_failed_second_boost_is_put_back(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)

    async def fails(call: ServiceCall) -> None:
        raise HomeAssistantError("cloud away")

    hass.services.async_register("climate", "set_temperature", fails)
    await _tick(hass, freezer)
    assert runner.restoring and runner.reason == "waiting_device"
    airco.register()
    runner.blocks = []
    for _ in range(6):
        await _tick(hass, freezer)
    assert airco.setpoint == 19.0 and curve.value == 0.0 and not runner.boosting


async def test_shadow_after_a_change(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await runner.async_set_mode("shadow")
    assert runner.state == "shadow" and airco.writes == [21.5] and curve.value == 0.0


async def test_hot_water_follows(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL, power_w=1500)
    tank = "water_heater.test_tank"
    hass.states.async_set("sensor.test_hp_energy", "100", {"unit_of_measurement": "kWh"})
    hass.states.async_set(tank, "heat_pump", {"temperature": 48})
    writes: list[float] = []
    runner = await _setup(hass, {**WATER, "boost_after_change": True})

    async def set_temperature(call: ServiceCall) -> None:
        writes.append(call.data["temperature"])
        hass.states.async_set(tank, "heat_pump", {"temperature": call.data["temperature"]})

    hass.services.async_register("water_heater", "set_temperature", set_temperature)
    await _tick(hass, freezer)
    await _tick(hass, freezer, 180)
    hass.states.async_set(tank, "heat_pump", {"temperature": 45})
    await _tick(hass, freezer)
    assert writes == [53.0, 50.0]
    runner.blocks = []
    await _tick(hass, freezer)
    assert writes == [53.0, 50.0, 45.0]


async def test_a_new_block_starts_from_theirs(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco, curve = await _start(hass, freezer, FOLLOW)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    runner.blocks = []
    await _tick(hass, freezer)
    runner.blocks = _block()
    await _tick(hass, freezer)
    assert airco.setpoint == 20.5 and curve.value == 3.0


async def test_off_by_default(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    runner, airco = await _airco(hass, freezer, AIRCO)
    await _tick(hass, freezer, 180)
    airco.set("heat", 19.0)
    await _tick(hass, freezer)
    assert runner.state == "blocked" and airco.writes == [21.5]


@pytest.mark.parametrize(("control", "offered"), [("climate", True), ("water_heater", True), ("sg_ready", False), ("switch", False)])
def test_the_form_offers_it_where_there_is_a_setpoint(control: str, offered: bool) -> None:
    fields = {str(k): k for k in _climate_fields({"kind": "heat_pump", "control": control})}
    assert ("boost_after_change" in fields) is offered
    if offered:
        assert fields["boost_after_change"].default() is False


async def test_the_flow_keeps_it(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    Airco(hass)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    result = await flows.async_configure(result["flow_id"], {k: v for k, v in FOLLOW_AIRCO.items() if k != "kind"})
    assert result["data"]["climate_entity"] == ENTITY and result["data"]["boost_after_change"] is True

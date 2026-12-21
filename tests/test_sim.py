"""The test simulator (sim/zephyr_sim): a charger and an EVCC that behave, without power.

Only the simulation itself is tested here; the simulator is not part of the integration.
"""

from __future__ import annotations

import shutil
from collections.abc import Iterator
from datetime import time, timedelta
from pathlib import Path

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant import loader
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from sim.zephyr_sim.sim import Charger, Evcc


def test_the_charger_draws_what_it_is_set_to() -> None:
    charger = Charger(current_a=10, phases=3)
    now = dt_util.utcnow()
    charger.tick(now, 10)
    assert charger.power_w == 0  # the switch is off
    charger.switch_on = True
    for i in range(36):  # six minutes
        charger.tick(now + timedelta(seconds=10 * i), 10)
    assert charger.power_w == 6900  # 10 A x 3 x 230 V
    assert 0.68 < charger.energy_kwh < 0.70 and charger.car.soc > 40
    charger.plugged = False
    charger.tick(now, 10)
    assert charger.power_w == 0


def test_a_full_car_takes_nothing() -> None:
    charger = Charger(switch_on=True)
    charger.car.soc = 100
    charger.tick(dt_util.utcnow(), 10)
    assert charger.power_w == 0


async def test_evcc_serves_its_state(hass: HomeAssistant) -> None:
    """EVCC's /api/state (field names from EVCC's public REST documentation)."""
    await hass.config.async_set_time_zone("Europe/Amsterdam")
    night = dt_util.parse_datetime("2026-12-11T00:30:00+01:00")
    assert night is not None
    evcc = Evcc(plan_on=True, plan_start=time(1, 0), plan_end=time(4, 0))
    evcc.tick(night, 10)
    (loadpoint,) = evcc.state(night)["result"]["loadpoints"]
    assert loadpoint["mode"] == "smart" and loadpoint["connected"] is True and loadpoint["charging"] is False
    (slot,) = loadpoint["plan"]
    assert dt_util.as_local(dt_util.parse_datetime(slot["start"])).hour == 1  # type: ignore[arg-type]

    inside = night + timedelta(minutes=40)  # in the window: EVCC charges by itself
    evcc.tick(inside, 10)
    (loadpoint,) = evcc.state(inside)["result"]["loadpoints"]
    assert loadpoint["charging"] is True and loadpoint["chargePower"] == 11040

    evcc.mode = "off"
    evcc.tick(inside, 10)
    (loadpoint,) = evcc.state(inside)["result"]["loadpoints"]
    assert loadpoint["charging"] is False and loadpoint["plan"] == []

    evcc.mode, evcc.target_soc = "now", 100
    evcc.tick(inside, 10)
    state = evcc.state(inside)["result"]
    assert state["loadpoints"][0]["chargeRemainingDuration"] > 0 and state["batteryDischargeControl"] is False


def test_evcc_stops_at_its_target() -> None:
    evcc = Evcc(mode="now", target_soc=50)
    evcc.car.soc = 50
    evcc.tick(dt_util.utcnow(), 10)
    assert evcc.power_w == 0


@pytest.fixture
def simulator(hass: HomeAssistant, enable_custom_integrations: None) -> Iterator[None]:
    """Put the simulator next to the custom integrations for one test (it is not part of the integration)."""
    import custom_components

    source = Path(__file__).parent.parent / "sim" / "zephyr_sim"
    target = Path(next(iter(custom_components.__path__))) / "zephyr_sim"
    shutil.copytree(source, target, ignore=shutil.ignore_patterns("__pycache__"))
    try:
        hass.data[loader.DATA_CUSTOM_COMPONENTS] = loader._get_custom_components(hass)
        yield
    finally:
        shutil.rmtree(target)


async def test_the_simulator_in_home_assistant(hass: HomeAssistant, simulator: None, hass_client_no_auth: ClientSessionGenerator) -> None:
    """Entities to point ZEPHYR Control at, and EVCC's address /api/zephyr_sim/evcc."""
    entry = MockConfigEntry(domain="zephyr_sim", title="ZEPHYR simulator")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    names = sorted(s.entity_id for s in hass.states.async_all() if s.entity_id.split(".")[1].startswith("sim_"))
    assert "switch.sim_laadpaal_charging" in names and "number.sim_laadpaal_charge_current" in names
    assert "binary_sensor.sim_laadpaal_car_connected" in names and "select.sim_evcc_mode" in names
    await hass.services.async_call("number", "set_value", {"entity_id": "number.sim_laadpaal_charge_current", "value": 8}, blocking=True)
    await hass.services.async_call("switch", "turn_on", {"entity_id": "switch.sim_laadpaal_charging"}, blocking=True)
    entry.runtime_data.charger.tick(dt_util.utcnow(), 10)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.sim_laadpaal_power").state == "5520"  # type: ignore[union-attr]
    client = await hass_client_no_auth()
    response = await client.get("/api/zephyr_sim/evcc/api/state")
    assert response.status == 200 and (await response.json())["result"]["loadpoints"][0]["title"] == "Simulator"
    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_control_can_set_the_mode_of_sim_evcc(
    hass: HomeAssistant, simulator: None, hass_client_no_auth: ClientSessionGenerator
) -> None:
    """EVCC's POST /api/loadpoints/1/mode/<mode>: Control as captain; pv reads back as smart."""
    entry = MockConfigEntry(domain="zephyr_sim", title="ZEPHYR simulator")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    client = await hass_client_no_auth()
    for mode, read in (("now", "now"), ("off", "off"), ("pv", "smart")):
        response = await client.post(f"/api/zephyr_sim/evcc/api/loadpoints/1/mode/{mode}", headers={"Authorization": "Bearer evcc_any"})
        assert response.status == 200
        state = await (await client.get("/api/zephyr_sim/evcc/api/state")).json()
        assert state["result"]["loadpoints"][0]["mode"] == read
    assert (await client.post("/api/zephyr_sim/evcc/api/loadpoints/1/mode/fast")).status == 400
    assert (await client.post("/api/zephyr_sim/evcc/api/loadpoints/2/mode/now")).status == 404


def test_sim_evcc_counts_the_session() -> None:
    evcc = Evcc(mode="now")
    now = dt_util.utcnow()
    evcc.tick(now, 3600)
    first = evcc.state(now)["result"]["loadpoints"][0]["chargedEnergy"]
    assert first > 0
    evcc.plugged = False
    evcc.tick(now, 10)
    evcc.plugged = True
    evcc.tick(now, 0)
    assert evcc.state(now)["result"]["loadpoints"][0]["chargedEnergy"] == 0  # plugged in again: a new session


async def test_the_simulator_ticks_in_the_event_loop(
    hass: HomeAssistant, simulator: None, freezer: FrozenDateTimeFactory, caplog: pytest.LogCaptureFixture
) -> None:
    """Every 10 s the devices change and their entities are written: from the event loop, not a worker thread."""
    entry = MockConfigEntry(domain="zephyr_sim", title="ZEPHYR simulator")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    sim = entry.runtime_data
    sim.evcc.mode = "now"
    before = sim.evcc.energy_kwh
    freezer.tick(timedelta(seconds=10))
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()
    assert sim.evcc.energy_kwh > before
    assert "from a thread" not in caplog.text and "thread other than the event loop" not in caplog.text

"""More shapes of a generic charger: a mode select, a pause switch, start and stop buttons, phases as number or select."""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_charger import ALL, Zephyr, _setup, _tick

from custom_components.zephyr_control.charger_adapters import ChargerAdapter
from custom_components.zephyr_control.chargers import Charger
from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CHARGER

BASE: dict[str, Any] = {
    "adapter": "generic",
    "connected_entity": "binary_sensor.test_car",
    "power_entity": "sensor.test_power",
    "phases": 1,
    "min_current": 6,
    "max_current": 16,
    "fixed_power_w": 3680,
}
MODES = ["Paused", "Smart charge", "Max charge", "Solar"]


def _record(hass: HomeAssistant) -> list[tuple[str, str, Any]]:
    calls: list[tuple[str, str, Any]] = []

    async def handle(call: ServiceCall) -> None:
        entity = call.data["entity_id"]
        entity = entity[0] if isinstance(entity, list) else entity
        calls.append((call.service, entity, call.data.get("option", call.data.get("value"))))
        if call.service == "select_option":
            hass.states.async_set(entity, call.data["option"], {"options": MODES})
        elif call.service in ("turn_on", "turn_off") and entity.startswith("switch."):
            hass.states.async_set(entity, "on" if call.service == "turn_on" else "off")

    for domain, service in (
        ("select", "select_option"),
        ("switch", "turn_on"),
        ("switch", "turn_off"),
        ("button", "press"),
        ("script", "turn_on"),
    ):
        hass.services.async_register(domain, service, handle)
    return calls


def _car(hass: HomeAssistant) -> None:
    hass.states.async_set("binary_sensor.test_car", "on")
    hass.states.async_set("sensor.test_power", "0", {"unit_of_measurement": "W"})
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")


async def test_a_mode_select(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("select.test_mode", "Smart charge", {"options": MODES})
    data = {**BASE, "charge_switch": "select.test_mode", "select_off": "Paused", "select_charge": "Max charge", "select_solar": "Solar"}
    runner = await _setup(hass, data)
    calls = _record(hass)
    await _tick(hass, freezer)
    assert calls == [("select_option", "select.test_mode", "Max charge")]  # a plan block: charge
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    assert calls[-1] == ("select_option", "select.test_mode", "Paused")
    hass.states.async_set("sensor.zephyr_solar_surplus", "0")
    await runner.async_set_mode("solar")
    await _tick(hass, freezer, 120)
    assert calls[-1] == ("select_option", "select.test_mode", "Solar")  # the charger follows the sun itself


async def test_a_pause_switch(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("switch.test_pause", "on")
    runner = await _setup(hass, {**BASE, "charge_switch": "switch.test_pause", "charge_inverted": True})
    calls = _record(hass)
    await _tick(hass, freezer)
    assert calls == [("turn_off", "switch.test_pause", None)]  # charge = the pause off
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    assert calls[-1] == ("turn_on", "switch.test_pause", None)


async def test_start_and_stop_buttons(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("button.test_start", "unknown")
    hass.states.async_set("button.test_stop", "unknown")
    runner = await _setup(hass, {**BASE, "charge_switch": "button.test_start", "stop_entity": "button.test_stop"})
    calls = _record(hass)
    await _tick(hass, freezer)
    assert calls == [("press", "button.test_start", None)]
    await _tick(hass, freezer, 180)
    assert runner.blocked is None  # buttons have no state: no *other captain*
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    assert calls[-1] == ("press", "button.test_stop", None)


async def test_phases_as_number_and_select(hass: HomeAssistant) -> None:
    set_values: list[tuple[str, Any]] = []

    async def handle(call: ServiceCall) -> None:
        set_values.append((call.service, call.data.get("value", call.data.get("option"))))

    hass.services.async_register("number", "set_value", handle)
    hass.services.async_register("select", "select_option", handle)
    number = Charger.from_data("c1", "A", {**BASE, "charge_switch": "switch.x", "phases": 3, "phase_switch_entity": "number.test_phases"})
    hass.states.async_set("number.test_phases", "3")
    adapter = ChargerAdapter(hass, number)
    assert number.can_switch_phases and adapter.single_phase() is False
    await adapter.async_single_phase(True)
    data = {
        **BASE,
        "charge_switch": "switch.x",
        "phases": 3,
        "phase_switch_entity": "select.test_phase_mode",
        "phase_one_option": "1p",
        "phase_three_option": "3p",
    }
    select = Charger.from_data("c2", "B", data)
    hass.states.async_set("select.test_phase_mode", "1p", {"options": ["1p", "3p", "auto"]})
    adapter = ChargerAdapter(hass, select)
    assert adapter.single_phase() is True
    await adapter.async_single_phase(False)
    assert set_values == [("set_value", 1), ("select_option", "3p")]


async def test_the_flow_asks_the_modes(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    hass.states.async_set("select.test_mode", "Paused", {"options": MODES})
    hass.states.async_set("binary_sensor.test_car", "off")
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Laadpaal", "adapter": "generic"})
    result = await flows.async_configure(
        result["flow_id"], {"charge_switch": "select.test_mode", "connected_entity": "binary_sensor.test_car"}
    )
    assert result["step_id"] == "options"
    field = result["data_schema"].schema
    options = next(v for k, v in field.items() if k == "select_off").config["options"]
    assert [o["value"] if isinstance(o, dict) else o for o in options] == MODES
    result = await flows.async_configure(result["flow_id"], {"select_off": "Paused", "select_charge": "Max charge"})
    assert result["step_id"] == "settings"


async def test_the_current_by_a_script(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("switch.test_enabled", "off")
    hass.states.async_set("script.test_set_limit", "off")
    data = {**BASE, "charge_switch": "switch.test_enabled", "current_entity": "script.test_set_limit"}
    data.pop("fixed_power_w")
    runner = await _setup(hass, data)
    calls = _record(hass)
    variables: list[Any] = []

    async def script_on(call: ServiceCall) -> None:
        variables.append(call.data.get("variables"))

    hass.services.async_register("script", "turn_on", script_on)
    await _tick(hass, freezer)
    assert variables == [{"amps": 16}] and calls == [("turn_on", "switch.test_enabled", None)]
    assert runner.target_w == 3680
    await _tick(hass, freezer, 180)
    assert runner.blocked is None  # a script has no value: no *other captain* from it


async def test_wants_solar_for_zephyrs_battery(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """The charger on its own solar mode with a car: *Wants solar* on, with the power it needs to start."""

    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("select.test_mode", "Paused", {"options": MODES})
    data = {**BASE, "charge_switch": "select.test_mode", "select_off": "Paused", "select_charge": "Max charge", "select_solar": "Solar"}
    data.pop("fixed_power_w")
    runner = await _setup(hass, data)
    _record(hass)
    await runner.async_set_mode("off")
    registry = er.async_get(hass)
    wants = registry.async_get_entity_id("binary_sensor", DOMAIN, f"{runner.charger.id}_wants_solar")
    start = registry.async_get_entity_id("sensor", DOMAIN, f"{runner.charger.id}_solar_start_power")
    assert wants and start
    assert hass.states.get(start).state == "1380"  # 6 A on one phase

    def state() -> tuple[str, str]:
        s = hass.states.get(wants)
        return s.state, s.attributes["reason"]

    assert state() == ("off", "not_solar")
    hass.states.async_set("select.test_mode", "Solar", {"options": MODES})  # the user puts the charger on the sun
    await hass.async_block_till_done()
    assert state() == ("on", "solar")
    assert hass.states.get(wants).attributes["start_power"] == 1380
    hass.states.async_set("binary_sensor.test_car", "off")
    await hass.async_block_till_done()
    assert state() == ("off", "no_car")
    hass.states.async_set("binary_sensor.test_car", "on")
    hass.states.async_set("select.test_mode", "Max charge", {"options": MODES})
    await hass.async_block_till_done()
    assert state() == ("off", "not_solar")


async def test_no_wants_solar_without_a_solar_mode(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    _car(hass)
    hass.states.async_set("switch.test_charge", "off")
    runner = await _setup(hass, {**BASE, "charge_switch": "switch.test_charge"})

    assert er.async_get(hass).async_get_entity_id("binary_sensor", DOMAIN, f"{runner.charger.id}_wants_solar") is None

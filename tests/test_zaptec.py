"""Zaptec (HACS ``zaptec``, cloud) and *change the current at most every*."""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_charger import ALL, PEBLAR, Peblar, Zephyr, _setup, _tick

from custom_components.zephyr_control.const import DOMAIN, READY_BY_DAYS, SUBENTRY_CHARGER

ZAPTEC: dict[str, Any] = {
    "adapter": "zaptec",
    "device_id": "test-device",
    "charge_switch": "button.test_resume_charging",
    "stop_entity": "button.test_stop_charging",
    "current_entity": "number.test_available_current",
    "connected_entity": "sensor.test_charger_operation_mode",
    "power_entity": "sensor.test_total_charge_power",
    "phase_switch_entity": "number.test_three_to_one_phase_switch_current",
    "phases": 3,
    "min_current": 6,
    "max_current": 16,
    "ready_by": "07:00:00",
    "target_kwh": 18,
    "efficiency": 90,
}


def _brand(hass: HomeAssistant, chargers: int) -> tuple[str, dict[str, str]]:
    """A Zaptec config entry: an installation device and ``chargers`` charger devices."""
    brand = MockConfigEntry(domain="zaptec")
    brand.add_to_hass(hass)
    devices = dr.async_get(hass)
    registry = er.async_get(hass)
    installation = devices.async_get_or_create(config_entry_id=brand.entry_id, identifiers={("zaptec", "installation")})
    for key in ("available_current", "three_to_one_phase_switch_current"):
        registry.async_get_or_create("number", "zaptec", f"inst-{key}", config_entry=brand, device_id=installation.id, translation_key=key)
    first = ""
    made: dict[str, str] = {}
    for n in range(chargers):
        device = devices.async_get_or_create(config_entry_id=brand.entry_id, identifiers={("zaptec", f"charger{n}")})
        first = first or device.id
        for field, domain, key in (
            ("charge_switch", "button", "resume_charging"),
            ("stop_entity", "button", "stop_charging"),
            (None, "button", "restart_charger"),
            ("connected_entity", "sensor", "charger_operation_mode"),
            ("power_entity", "sensor", "total_charge_power"),
            ("session_energy_entity", "sensor", "total_charge_power_session"),
            ("energy_entity", "sensor", "signed_meter_value"),
            (None, "number", "charger_max_current"),
        ):
            entity_id = registry.async_get_or_create(
                domain, "zaptec", f"c{n}-{key}", config_entry=brand, device_id=device.id, translation_key=key
            ).entity_id
            if n == 0 and field:
                made[field] = entity_id
            if n == 0 and key == "charger_max_current":
                made["_max"] = entity_id
    made["_installation_current"] = registry.async_get_entity_id("number", "zaptec", "inst-available_current") or ""
    made["phase_switch_entity"] = registry.async_get_entity_id("number", "zaptec", "inst-three_to_one_phase_switch_current") or ""
    return first, made


async def _flow_to_entities(hass: HomeAssistant, device_id: str) -> tuple[Any, dict[str, Any], MockConfigEntry]:
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Oprit", "adapter": "zaptec"})
    assert result["step_id"] == "device"
    result = await flows.async_configure(result["flow_id"], {"device_id": device_id})
    assert result["step_id"] == "entities"
    return result, {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}, entry


async def test_a_zaptec_gets_its_entities_and_the_installation_current(hass: HomeAssistant) -> None:
    device_id, made = _brand(hass, 1)
    result, suggested, entry = await _flow_to_entities(hass, device_id)
    expected = {k: v for k, v in made.items() if not k.startswith("_")}
    assert suggested == {**expected, "current_entity": made["_installation_current"]}
    flows = hass.config_entries.subentries
    result = await flows.async_configure(result["flow_id"], suggested)
    assert result["step_id"] == "settings"  # no step for the connected states: Zaptec's are known
    interval = next(k for k in result["data_schema"].schema if k == "current_interval_min")
    assert interval.default() == 15
    result = await flows.async_configure(
        result["flow_id"],
        {"phases": "3", "min_current": 6, "max_current": 16, **{d: "07:30:00" for d in READY_BY_DAYS}, "target_kwh": 15, "efficiency": 90},
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    (runner,) = entry.runtime_data.chargers.values()
    assert runner.charger.current_interval_min == 15


async def test_two_zaptecs_on_one_installation_get_their_own_maximum(hass: HomeAssistant) -> None:
    device_id, made = _brand(hass, 2)
    _, suggested, _ = await _flow_to_entities(hass, device_id)
    assert suggested["current_entity"] == made["_max"]  # the installation's current would steer both


class Zaptec:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.writes: list[tuple[str, Any]] = []
        hass.states.async_set("sensor.test_charger_operation_mode", "disconnected")
        hass.states.async_set("button.test_resume_charging", "unknown")
        hass.states.async_set("button.test_stop_charging", "unknown")
        hass.states.async_set("number.test_available_current", "16")
        hass.states.async_set("number.test_three_to_one_phase_switch_current", "0")
        hass.states.async_set("sensor.test_total_charge_power", "0", {"unit_of_measurement": "W"})

    def register(self) -> None:
        async def press(call: ServiceCall) -> None:
            entity_ids = call.data["entity_id"]
            entity_id = entity_ids[0] if isinstance(entity_ids, list) else entity_ids
            self.writes.append(("press", entity_id))

        async def value(call: ServiceCall) -> None:
            entity_ids = call.data["entity_id"]
            entity_id = entity_ids[0] if isinstance(entity_ids, list) else entity_ids
            self.writes.append((entity_id, call.data["value"]))
            self.hass.states.async_set(entity_id, str(call.data["value"]))

        self.hass.services.async_register("button", "press", press)
        self.hass.services.async_register("number", "set_value", value)


async def test_zaptec_reads_its_operation_mode_and_sets_the_phases(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    zaptec = Zaptec(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass, ZAPTEC)
    zaptec.register()
    adapter = runner.adapter
    assert adapter.connected() is False
    hass.states.async_set("sensor.test_charger_operation_mode", "Connected_Requesting")
    assert adapter.connected() is True and adapter.charging() is False
    hass.states.async_set("sensor.test_charger_operation_mode", "Connected_Charging")
    assert adapter.charging() is True
    assert adapter.single_phase() is False
    await adapter.async_single_phase(True)
    assert zaptec.writes[-1] == ("number.test_three_to_one_phase_switch_current", 32) and adapter.single_phase() is True
    await adapter.async_single_phase(False)
    assert zaptec.writes[-1] == ("number.test_three_to_one_phase_switch_current", 0)
    await _tick(hass, freezer)
    assert ("press", "button.test_resume_charging") in zaptec.writes


async def test_the_current_changes_at_most_every_interval_but_the_grid_comes_first(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, {**PEBLAR, "current_interval_min": 15})
    peblar.register()
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    currents = [v for k, v in peblar.writes if k == "current"]
    assert currents  # the first current is written at once
    first = currents[-1]
    # More room a minute later: not raised yet.
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    await _tick(hass, freezer, 60)
    assert [v for k, v in peblar.writes if k == "current"][-1] == first
    # The grid is over: lowered at once, interval or not.
    hass.states.async_set("sensor.zephyr_grid_headroom", "-1500")
    await hass.async_block_till_done()
    lowered = [v for k, v in peblar.writes if k == "current"][-1]
    assert lowered < first and runner.as_dict()["reason"] == "grid_limit"
    # Room again: raised only once the interval since the last change has passed.
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    await _tick(hass, freezer, 60)
    assert [v for k, v in peblar.writes if k == "current"][-1] == lowered
    await _tick(hass, freezer, 15 * 60)
    assert [v for k, v in peblar.writes if k == "current"][-1] > lowered

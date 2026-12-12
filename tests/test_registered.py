"""Loads Control made in ZEPHYR: kept, taken out when their device goes, never the user's own."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_charger import ALL, PEBLAR, Peblar, Zephyr

from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CHARGER
from custom_components.zephyr_control.counters import ENERGY_NOT_TOTAL, ENERGY_PER_RUN, counter_problem

CID = "01TESTCHARGER000000000001"
STORED = "zephyr_control.registered"


def _entry(hass: HomeAssistant, data: dict[str, Any] | None) -> MockConfigEntry:
    subs = (
        []
        if data is None
        else [ConfigSubentryData(data=data, subentry_type=SUBENTRY_CHARGER, title="Laadpaal", unique_id=None, subentry_id=CID)]
    )
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control", subentries_data=subs)
    entry.add_to_hass(hass)
    return entry


async def _start(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()


def _total(hass: HomeAssistant, entity_id: str = "sensor.test_lifetime") -> None:
    hass.states.async_set(entity_id, "100", {"state_class": "total_increasing", "unit_of_measurement": "kWh"})


async def test_own_load_is_kept_and_goes_with_the_device(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    zephyr = Zephyr(hass, ALL)
    Peblar(hass)
    _total(hass)
    entry = _entry(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    await _start(hass, entry)
    assert zephyr.registered[0]["load"] == "control_ev" and zephyr.unregistered == []
    await hass.async_block_till_done()
    assert entry.runtime_data.chargers[CID].registrations.loads == {CID: "control_ev"}  # type: ignore[union-attr]

    # The device removed in Control: a reload, and its load goes from ZEPHYR.
    hass.config_entries.async_remove_subentry(entry, CID)
    await hass.async_block_till_done()
    assert zephyr.unregistered == ["control_ev"]


async def test_users_own_consumer_stays_and_ours_goes(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    hass_storage[STORED] = {"version": 1, "minor_version": 1, "key": STORED, "data": {CID: "control_ev"}}
    zephyr = Zephyr(hass, ALL, known_load="airco_own")
    Peblar(hass)
    _total(hass)
    entry = _entry(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    await _start(hass, entry)
    # Made by Control earlier, now the user's own consumer: ours goes, the user's is never touched.
    assert zephyr.unregistered == ["control_ev"]
    assert entry.runtime_data.chargers[CID].load == "airco_own"


async def test_a_counter_per_run_is_not_registered(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass, ALL)
    Peblar(hass)
    hass.states.async_set("sensor.test_energy_usage_cycle", "1.2", {"state_class": "total_increasing"})
    entry = _entry(hass, {**PEBLAR, "energy_entity": "sensor.test_energy_usage_cycle"})
    await _start(hass, entry)
    assert zephyr.registered == []
    assert zephyr.unregistered == ["control_ev"]  # registered by an earlier version: out
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"energy_counter_{CID}") is not None


async def test_removing_control_takes_its_loads_out(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    zephyr = Zephyr(hass, ALL)
    Peblar(hass)
    _total(hass)
    entry = _entry(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    await _start(hass, entry)
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert zephyr.unregistered == ["control_ev"]


async def test_counter_problems(hass: HomeAssistant) -> None:
    hass.states.async_set("sensor.a_total", "1", {"state_class": "total_increasing"})
    hass.states.async_set("sensor.b_lifetime", "1", {"state_class": "total"})
    hass.states.async_set("sensor.c_power", "1", {"state_class": "measurement"})
    hass.states.async_set("sensor.d_today", "1", {"state_class": "total_increasing"})
    hass.states.async_set("sensor.e_plain", "1")
    er.async_get(hass).async_get_or_create(
        "sensor", "test", "cycle-1", suggested_object_id="f_counter", translation_key="energy_usage_cycle"
    )
    hass.states.async_set("sensor.f_counter", "1", {"state_class": "total_increasing"})
    assert [counter_problem(hass, e) for e in ("sensor.a_total", "sensor.b_lifetime", "sensor.e_plain", None)] == [None] * 4
    assert counter_problem(hass, "sensor.c_power") == ENERGY_NOT_TOTAL
    assert counter_problem(hass, "sensor.d_today") == ENERGY_PER_RUN
    assert counter_problem(hass, "sensor.f_counter") == ENERGY_PER_RUN


async def test_with_zephyrs_list_old_loads_of_control_go(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass, [*ALL, "list_consumers"])
    zephyr.consumers = [
        {"id": "control_climate_abc123", "registered": True},  # an older version, device long gone
        {"id": "control_ev", "registered": True},  # still in use
        {"id": "airco_own", "registered": False},  # the user's
        {"id": "control_other", "registered": False},  # the user's, whatever its name
    ]
    Peblar(hass)
    _total(hass)
    await _start(hass, _entry(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"}))
    await hass.async_block_till_done()
    assert zephyr.unregistered == ["control_climate_abc123"]


async def test_the_flow_offers_zephyrs_consumer(hass: HomeAssistant) -> None:
    from test_climate import AIRCO, ENTITY, Airco

    from custom_components.zephyr_control.const import SUBENTRY_CLIMATE

    zephyr = Zephyr(hass, [*ALL, "list_consumers"])
    Airco(hass)
    _total(hass, "sensor.test_airco_total")
    _total(hass, "sensor.test_airco_other_total")
    zephyr.consumers = [
        {"id": "airco_2", "name": "Woonkamer", "registered": False, "climate_entity": ENTITY, "energy_entity": "sensor.test_airco_total"}
    ]
    entry = _entry(hass, None)
    await _start(hass, entry)
    device = {k: v for k, v in AIRCO.items() if k != "kind"}
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    result = await flows.async_configure(result["flow_id"], {**device, "energy_entity": "sensor.test_airco_other_total"})
    assert result["errors"] == {"energy_entity": "consumer_in_zephyr"}
    assert result["description_placeholders"] == {"consumer": "Woonkamer", "counter": "sensor.test_airco_total"}
    result = await flows.async_configure(result["flow_id"], {**device, "energy_entity": "sensor.test_airco_total"})
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"]["energy_entity"] == "sensor.test_airco_total"

    # Told once: the user may keep their own counter.
    result = await flows.async_init((entry.entry_id, SUBENTRY_CLIMATE), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"kind": "airco", "control": "climate"})
    other = {**device, "climate_entity": "climate.test_other", "energy_entity": "sensor.test_airco_other_total"}
    zephyr.consumers[0]["climate_entity"] = "climate.test_other"
    hass.states.async_set("climate.test_other", "off")
    result = await flows.async_configure(result["flow_id"], other)
    assert result["errors"] == {"energy_entity": "consumer_in_zephyr"}
    result = await flows.async_configure(result["flow_id"], other)
    assert result["type"] is FlowResultType.CREATE_ENTRY and result["data"]["energy_entity"] == "sensor.test_airco_other_total"

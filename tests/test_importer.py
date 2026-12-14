"""ZEPHYR's own aircos, heat pumps and boilers are taken over into Control (feature list_consumers)."""

from __future__ import annotations

from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_charger import ALL, Zephyr

from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CLIMATE

FEATURES = [*ALL, "list_consumers"]


def _states(hass: HomeAssistant) -> None:
    hass.states.async_set("climate.test_living", "heat", {"temperature": 20, "current_temperature": 19})
    hass.states.async_set("water_heater.test_boiler", "eco", {"temperature": 55})
    hass.states.async_set("sensor.test_living_total", "100", {"state_class": "total_increasing"})
    hass.states.async_set("sensor.test_living_cycle", "1", {"state_class": "total_increasing"})


CONSUMERS: list[dict[str, Any]] = [
    {
        "id": "airco_2",
        "name": "Woonkamer",
        "kind": "airco",
        "climate_entity": "climate.test_living",
        "energy_entity": "sensor.test_living_total",
        "power_entity": "sensor.test_living_current",
        "registered": False,
    },
    {
        "id": "boiler_1",
        "name": "Boiler",
        "kind": "boiler_electric",
        "climate_entity": "water_heater.test_boiler",
        "energy_entity": "sensor.test_energy_usage_cycle",
        "power_entity": None,
        "registered": False,
    },
    {"id": "ev", "name": "Laadpaal", "kind": "ev", "climate_entity": None, "registered": False},  # not taken over
    {"id": "quooker", "name": "Quooker", "kind": "quooker", "climate_entity": None, "registered": False},
    {"id": "control_climate_abc123", "name": "Old", "kind": "airco", "climate_entity": "climate.test_living", "registered": True},
    {"id": "airco_3", "name": "Gone", "kind": "airco", "climate_entity": "climate.test_missing", "registered": False},
]


async def _start(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    await hass.async_block_till_done()


def _climates(entry: MockConfigEntry) -> dict[str, dict[str, Any]]:
    return {s.title: dict(s.data) for s in entry.subentries.values() if s.subentry_type == SUBENTRY_CLIMATE}


async def test_take_over_once(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass, FEATURES)
    zephyr.consumers = [dict(c) for c in CONSUMERS]
    _states(hass)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    await _start(hass, entry)

    climates = _climates(entry)
    assert set(climates) == {"Woonkamer", "Boiler"}
    assert climates["Woonkamer"] == {
        "kind": "airco",
        "control": "climate",
        "climate_entity": "climate.test_living",
        "zephyr_consumer": "airco_2",
        "energy_entity": "sensor.test_living_total",  # ZEPHYR's counter: register_load uses that consumer
        "power_entity": "sensor.test_living_current",
    }
    assert climates["Boiler"]["control"] == "water_heater" and "energy_entity" not in climates["Boiler"]  # a counter per run: left out
    assert zephyr.unregistered == ["control_climate_abc123"]
    notes = persistent_notification._async_get_or_create_notifications(hass)
    assert any(n.endswith("taken_over") for n in notes)

    # After the reload: in shadow first, nothing added twice.
    await hass.async_block_till_done(wait_background_tasks=True)
    runners = entry.runtime_data.climates
    assert {r.climate.name: r.mode for r in runners.values()} == {"Woonkamer": "shadow", "Boiler": "shadow"}

    # Removed by the user: not taken over again.
    sid = next(s.subentry_id for s in entry.subentries.values() if s.title == "Woonkamer")
    hass.config_entries.async_remove_subentry(entry, sid)
    await hass.async_block_till_done()
    await hass.async_block_till_done()
    assert set(_climates(entry)) == {"Boiler"}


async def test_not_without_the_feature_or_when_already_there(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass, ALL)
    zephyr.consumers = [dict(c) for c in CONSUMERS]
    _states(hass)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    await _start(hass, entry)
    assert _climates(entry) == {}


async def test_take_over_planned_appliances(hass: HomeAssistant) -> None:
    from homeassistant.helpers import device_registry as dr

    zephyr = Zephyr(hass, [*ALL, "list_appliances"])
    zephyr.consumers = []
    brand = MockConfigEntry(domain="home_connect", title="Home Connect")
    brand.add_to_hass(hass)
    plug_entry = MockConfigEntry(domain="shelly", title="Shelly")
    plug_entry.add_to_hass(hass)
    dishwasher = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("home_connect", "test-dw")})
    plug = dr.async_get(hass).async_get_or_create(config_entry_id=plug_entry.entry_id, identifiers={("shelly", "test-plug")})
    zephyr_appliances = [
        {
            "appliance_id": "01TESTDW",
            "name": "Vaatwasser",
            "kind": "dishwasher",
            "power_entity": None,
            "switch_entity": None,
            "device_id": dishwasher.id,
        },
        {
            "appliance_id": "01TESTWM",
            "name": "Wasmachine",
            "kind": "washer",
            "power_entity": "sensor.test_plug_power",
            "switch_entity": "switch.test_plug",
            "device_id": plug.id,
        },
        {
            "appliance_id": "01TESTDR",
            "name": "Droger",
            "kind": "dryer",
            "power_entity": "sensor.test_dryer_power",
            "switch_entity": None,
            "device_id": None,
        },
    ]

    async def get_appliances(call: Any) -> dict[str, Any]:
        return {"appliances": zephyr_appliances}

    from homeassistant.core import SupportsResponse

    hass.services.async_register("zephyr", "get_appliances", get_appliances, supports_response=SupportsResponse.ONLY)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    await _start(hass, entry)
    await hass.async_block_till_done(wait_background_tasks=True)

    taken = {s.title: dict(s.data) for s in entry.subentries.values() if s.subentry_type == "appliance"}
    assert set(taken) == {"Vaatwasser", "Wasmachine"}  # the dryer: no brand and no plug, nothing to start it with
    assert taken["Vaatwasser"] == {
        "kind": "dishwasher",
        "zephyr_appliance": "01TESTDW",
        "mode": "shadow",
        "adapter": "home_connect",
        "device_id": dishwasher.id,
    }
    assert taken["Wasmachine"] == {
        "kind": "washer",
        "zephyr_appliance": "01TESTWM",
        "mode": "shadow",
        "power_entity": "sensor.test_plug_power",
        "adapter": "plug",
        "switch_entity": "switch.test_plug",
    }


async def test_candidates_and_the_button(hass: HomeAssistant, hass_ws_client: Any) -> None:
    from homeassistant.core import SupportsResponse
    from homeassistant.helpers import device_registry as dr

    Zephyr(hass, [*ALL, "list_appliances"]).consumers = []
    brand = MockConfigEntry(domain="home_connect", title="Home Connect")
    brand.add_to_hass(hass)
    washer = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("home_connect", "test-wm")})
    listed = [
        {
            "appliance_id": "01TESTWM",
            "name": "Wasmachine",
            "kind": "washer",
            "power_entity": None,
            "switch_entity": None,
            "device_id": washer.id,
        },
        {
            "appliance_id": "01TESTDR",
            "name": "Droger",
            "kind": "dryer",
            "power_entity": "sensor.test_dryer_power",
            "switch_entity": None,
            "device_id": None,
        },
        {"appliance_id": "01TESTDW", "name": "Vaatwasser", "kind": "dishwasher"},  # an older ZEPHYR: no entities
    ]

    async def get_appliances(call: Any) -> dict[str, Any]:
        return {"appliances": listed}

    hass.services.async_register("zephyr", "get_appliances", get_appliances, supports_response=SupportsResponse.ONLY)
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    await _start(hass, entry)
    await hass.async_block_till_done(wait_background_tasks=True)
    for sid in [s.subentry_id for s in entry.subentries.values()]:  # taken over at start: remove, so they are candidates
        hass.config_entries.async_remove_subentry(entry, sid)
    await hass.async_block_till_done(wait_background_tasks=True)

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/candidates"})
    result = (await client.receive_json())["result"]["appliances"]
    reasons = {a["name"]: (a["adapter"], a["reason"]) for a in result}
    assert reasons == {
        "Wasmachine": ("home_connect", "removed_before"),  # the button may take it over again
        "Droger": (None, "no_brand_or_plug"),
        "Vaatwasser": (None, "no_entities"),
    }

    await client.send_json_auto_id({"type": "zephyr_control/take_over", "appliance_id": "01TESTWM"})
    sid = (await client.receive_json())["result"]["subentry_id"]
    await hass.async_block_till_done(wait_background_tasks=True)
    assert entry.subentries[sid].data["mode"] == "shadow"
    await client.send_json_auto_id({"type": "zephyr_control/take_over", "appliance_id": "01TESTWM"})
    assert (await client.receive_json())["error"]["code"] == "already_in_control"

    await client.send_json_auto_id({"type": "zephyr_control/take_over", "appliance_id": "01TESTDR"})
    assert (await client.receive_json())["error"]["code"] == "cannot_take_over"
    await client.send_json_auto_id({"type": "zephyr_control/take_over", "appliance_id": "01NOPE"})
    assert (await client.receive_json())["error"]["code"] == "unknown_appliance"

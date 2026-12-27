"""The diagnostics show the shape of a device (integration, make, model, what it offers), never whose it is."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_charger import ALL, Zephyr
from test_climate import ENTITY, KID, _setup

from custom_components.zephyr_control.diagnostics import async_get_config_entry_diagnostics


def _heat_pump(hass: HomeAssistant) -> None:
    """A heat pump of a brand integration, on a device with a name and a serial."""
    brand = MockConfigEntry(domain="myuplink")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=brand.entry_id,
        identifiers={("myuplink", "SERIAL-123456")},
        manufacturer="NIBE",
        model="S1255",
        sw_version="9000",
        name="Warmtepomp zolder",
        serial_number="SERIAL-123456",
    )
    er.async_get(hass).async_get_or_create(
        "climate", "myuplink", "SERIAL-123456-climate", suggested_object_id="test_airco", device_id=device.id, config_entry=brand
    )
    hass.states.async_set(
        ENTITY,
        "heat",
        {
            "temperature": 20.0,
            "current_temperature": 19.5,
            "hvac_modes": ["heat", "off"],
            "preset_modes": ["comfort", "eco"],
            "min_temp": 5,
            "max_temp": 35,
            "target_temp_step": 0.5,
            "supported_features": 401,
            "friendly_name": "Warmtepomp zolder",
        },
    )


async def test_the_shape_of_a_heat_pump_without_whose_it_is(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass, [*ALL, "list_consumers"])
    _heat_pump(hass)
    runner = await _setup(hass)
    del runner
    (entry,) = hass.config_entries.async_entries("zephyr_control")
    zephyr.consumers = [
        {"id": "laadpaal_oprit", "name": "Laadpaal oprit", "kind": "charger"},
        {"id": "airco_slaapkamer", "name": "Airco slaapkamer", "kind": "airco", "climate_entity": "climate.ir_airco"},
    ]
    hass.states.async_set("climate.ir_airco", "cool", {"assumed_state": True})

    diag = await async_get_config_entry_diagnostics(hass, entry)

    assert diag["version"] == 2 and diag["control_version"] and diag["home_assistant"]
    (climate,) = diag["climates"]
    shape = climate["shape"]["climate"]
    assert shape["domain"] == "climate" and shape["platform"] == "myuplink" and shape["state"] == "ok"
    assert (shape["manufacturer"], shape["model"], shape["sw_version"]) == ("NIBE", "S1255", "9000")
    assert shape["hvac_modes"] == ["heat", "off"] and shape["preset_modes"] == ["comfort", "eco"]
    assert (shape["min_temp"], shape["max_temp"], shape["target_temp_step"], shape["supported_features"]) == (5, 35, 0.5, 401)
    assert sorted(diag["not_taken_over"]["consumers"], key=lambda c: c["kind"]) == [
        {"kind": "airco", "reason": "assumed_state"},
        {"kind": "charger", "reason": "not_steerable"},
    ]
    text = repr(diag)
    for private in ("climate.", "Warmtepomp", "SERIAL", "slaapkamer", "oprit", "Airco", KID):
        assert private not in text, private


async def test_the_panel_gets_the_same_diagnostics(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, ALL)
    _heat_pump(hass)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/diagnostics"})
    msg = await client.receive_json()
    assert msg["success"]
    result = msg["result"]
    assert result["filename"].startswith("zephyr_control-diagnostics-") and result["filename"].endswith(".json")
    assert result["download_url"].startswith("/api/diagnostics/config_entry/")
    assert result["data"]["climates"][0]["shape"]["climate"]["platform"] == "myuplink"


async def test_a_charger_in_control_is_not_listed_as_not_taken_over(hass: HomeAssistant) -> None:
    """The user's own charger consumer in ZEPHYR that Control uses (by the load it gave) is in Control."""
    from test_charger import PEBLAR, Peblar
    from test_charger import _setup as setup_charger

    zephyr = Zephyr(hass, [*ALL, "list_consumers"], known_load="ev")
    peblar = Peblar(hass)
    runner = await setup_charger(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    peblar.register()
    assert runner.load == "ev"
    (entry,) = hass.config_entries.async_entries("zephyr_control")
    zephyr.consumers = [{"id": "ev", "name": "Laadpaal", "kind": "ev"}, {"id": "boiler", "name": "Boiler", "kind": "boiler"}]

    diag = await async_get_config_entry_diagnostics(hass, entry)

    assert [c["kind"] for c in diag["not_taken_over"]["consumers"]] == ["boiler"]

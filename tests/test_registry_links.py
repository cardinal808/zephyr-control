"""Every entity on a device of a subentry hangs under that subentry, and that device only under it.

Newer Home Assistant removes entities whose subentry no longer belongs to their device: one entity of
a device added without ``config_subentry_id`` links the device to the main entry too, and can cost all
its entities (and their history). The test environment runs an older Home Assistant, where the damage
may not show, so this checks the links themselves, for every platform and every kind of device.
"""

from __future__ import annotations

from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry
from test_appliances import PLUG_DATA
from test_charger import ALL, PEBLAR, Zephyr
from test_charger_automation import AUTO
from test_charger_shapes import BASE, MODES
from test_climate import AIRCO
from test_evcc import EVCC_DATA

from custom_components.zephyr_control.const import (
    DOMAIN,
    SUBENTRY_APPLIANCE,
    SUBENTRY_CAR,
    SUBENTRY_CHARGER,
    SUBENTRY_CLIMATE,
)

SELECT_SOLAR = {
    **{k: v for k, v in BASE.items() if k != "fixed_power_w"},
    "charge_switch": "select.test_mode",
    "select_off": "Paused",
    "select_charge": "Max charge",
    "select_solar": "Solar",
}
SUBENTRIES = [
    ("01APPLIANCE", SUBENTRY_APPLIANCE, PLUG_DATA),
    ("01CHARGER", SUBENTRY_CHARGER, PEBLAR),
    ("01SELECT", SUBENTRY_CHARGER, SELECT_SOLAR),
    ("01AUTOMATION", SUBENTRY_CHARGER, AUTO),
    ("01EVCC", SUBENTRY_CHARGER, EVCC_DATA),
    ("01CLIMATE", SUBENTRY_CLIMATE, AIRCO),
    ("01CAR", SUBENTRY_CAR, {"charge_power_w": 3000}),
]


async def test_every_entity_hangs_under_its_subentry(hass: HomeAssistant) -> None:
    Zephyr(hass, ALL)
    hass.states.async_set("select.test_mode", "Paused", {"options": MODES})
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(data=data, subentry_type=kind, title=sid, unique_id=None, subentry_id=sid) for sid, kind, data in SUBENTRIES
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    devices = dr.async_entries_for_config_entry(dr.async_get(hass), entry.entry_id)
    entities = er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
    platforms = {e.domain for e in entities}
    # Every platform with entities on a device of a subentry is covered.
    assert {"binary_sensor", "button", "number", "select", "sensor", "time"} <= platforms

    subentry_devices = 0
    for device in devices:
        links = device.config_entries_subentries[entry.entry_id]
        on_it = [e for e in entities if e.device_id == device.id]
        assert on_it, device.name
        if None in links:
            # The main device (ZEPHYR Control itself): only the main entry, and its entities too.
            assert links == {None}, (device.name, links)
            assert all(e.config_subentry_id is None for e in on_it), device.name
            continue
        subentry_devices += 1
        assert len(links) == 1, (device.name, links)
        (subentry_id,) = links
        assert subentry_id in entry.subentries, device.name
        wrong = [e.entity_id for e in on_it if e.config_subentry_id != subentry_id]
        assert not wrong, (device.name, wrong)
    # The car has no entities and so no device of its own; the others all do.
    assert subentry_devices == len(SUBENTRIES) - 1

    # After a reload, the same entities again (same ids: history stays attached).
    before = {e.entity_id for e in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)}
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    after = {e.entity_id for e in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)}
    assert after == before

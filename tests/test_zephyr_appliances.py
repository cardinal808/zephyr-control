"""Control adds its appliances that ZEPHYR does not know (``zephyr.add_appliance``) and keeps the id."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.zephyr_control.const import CONF_KIND, CONF_ZEPHYR_APPLIANCE, DOMAIN, SUBENTRY_APPLIANCE
from custom_components.zephyr_control.zephyr_appliances import async_add_missing


class Link:
    def __init__(self, *features: str) -> None:
        self.features = set(features)

    def has(self, feature: str) -> bool:
        return feature in self.features


def _entry(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Z",
        subentries_data=[
            ConfigSubentryData(
                data={CONF_KIND: "dishwasher", CONF_ZEPHYR_APPLIANCE: "Vaatwasser"},
                subentry_type=SUBENTRY_APPLIANCE,
                title="Vaatwasser",
                unique_id=None,
                subentry_id="01DISH",
            ),
            ConfigSubentryData(
                data={CONF_KIND: "washer", CONF_ZEPHYR_APPLIANCE: "wm_1"},
                subentry_type=SUBENTRY_APPLIANCE,
                title="Wasmachine",
                unique_id=None,
                subentry_id="01WASH",
            ),
        ],
    )
    entry.add_to_hass(hass)
    return entry


def _zephyr(hass: HomeAssistant) -> list[dict[str, Any]]:
    calls: list[dict[str, Any]] = []

    async def add(call: ServiceCall) -> dict[str, Any]:
        calls.append(dict(call.data))
        return {"appliance_id": "app_7", "created": True}

    hass.services.async_register("zephyr", "add_appliance", add, supports_response=SupportsResponse.ONLY)
    return calls


async def test_adds_what_zephyr_does_not_know_and_keeps_its_id(hass: HomeAssistant) -> None:
    entry = _entry(hass)
    calls = _zephyr(hass)
    listed = [{"appliance_id": "wm_1", "name": "Wasmachine"}]  # as get_appliances gives it
    added = await async_add_missing(hass, entry, Link("add_appliance"), listed)  # type: ignore[arg-type]
    assert added == ["Vaatwasser"]
    assert calls == [{"name": "Vaatwasser", "kind": "dishwasher"}]  # the washer is known by its id
    assert entry.subentries["01DISH"].data[CONF_ZEPHYR_APPLIANCE] == "app_7"

    # Known now, also by its id after a rename in ZEPHYR: not again.
    calls.clear()
    renamed = [{"appliance_id": "wm_1", "name": "Wasmachine"}, {"appliance_id": "app_7", "name": "Bosch"}]
    assert await async_add_missing(hass, entry, Link("add_appliance"), renamed) == []  # type: ignore[arg-type]
    assert calls == []


async def test_nothing_without_the_feature_or_the_list(hass: HomeAssistant) -> None:
    entry = _entry(hass)
    calls = _zephyr(hass)
    assert await async_add_missing(hass, entry, Link(), []) == []  # type: ignore[arg-type]
    assert await async_add_missing(hass, entry, Link("add_appliance"), None) == []  # type: ignore[arg-type]
    assert calls == []
    assert entry.subentries["01DISH"].data[CONF_ZEPHYR_APPLIANCE] == "Vaatwasser"

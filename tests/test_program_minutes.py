"""The chosen program's duration goes to ZEPHYR as ``minutes`` (feature ``appliance_minutes``)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.util import dt as dt_util
from test_runner import FEATURES, Zephyr, _setup

DISHWASHER: dict[str, Any] = {
    "kind": "dishwasher",
    "adapter": "homeconnect_ws",
    "zephyr_appliance": "Vaatwasser",
    "device_id": "test-device",
    "start_entity": "button.test_start_program",
    "status_entity": "sensor.test_operation_state",
    "duration_entity": "sensor.test_remaining_program_time",
}


def _with_minutes(hass: HomeAssistant) -> Zephyr:
    zephyr = Zephyr(hass)

    async def get_api(call: ServiceCall) -> ServiceResponse:
        return {"api_version": 1, "zephyr_version": "2027.1.0", "features": [*FEATURES, "appliance_minutes"]}

    hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)
    return zephyr


@pytest.mark.parametrize(
    ("state", "attributes", "minutes"),
    [
        ("2.25", {"device_class": "duration", "unit_of_measurement": "h"}, 135),
        ("8100", {"device_class": "duration", "unit_of_measurement": "s"}, 135),
        ("135", {"device_class": "duration", "unit_of_measurement": "min"}, 135),
        ("0", {"device_class": "duration", "unit_of_measurement": "h"}, None),  # no program chosen
        ("unavailable", {}, None),
    ],
)
async def test_the_program_duration_goes_along(hass: HomeAssistant, state: str, attributes: dict[str, Any], minutes: int | None) -> None:
    zephyr = _with_minutes(hass)
    hass.states.async_set("sensor.test_remaining_program_time", state, attributes)
    hass.states.async_set("sensor.test_operation_state", "ready")
    runner = await _setup(hass, DISHWASHER, "Vaatwasser")
    await runner.async_plan()
    (call,) = zephyr.planned
    assert call.get("minutes") == minutes


async def test_a_finish_time_counts_from_now(hass: HomeAssistant) -> None:
    zephyr = _with_minutes(hass)
    finish = dt_util.utcnow() + timedelta(minutes=95)
    hass.states.async_set("sensor.test_remaining_program_time", finish.isoformat(), {"device_class": "timestamp"})
    runner = await _setup(hass, DISHWASHER, "Vaatwasser")
    await runner.async_plan()
    assert zephyr.planned[0]["minutes"] in (94, 95)


async def test_no_minutes_without_the_feature(hass: HomeAssistant) -> None:
    zephyr = Zephyr(hass)  # an older ZEPHYR
    hass.states.async_set("sensor.test_remaining_program_time", "2.25", {"device_class": "duration", "unit_of_measurement": "h"})
    runner = await _setup(hass, DISHWASHER, "Vaatwasser")
    await runner.async_plan()
    assert "minutes" not in zephyr.planned[0]

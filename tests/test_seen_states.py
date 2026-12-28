"""*Car connected*: the states a sensor without options had lately are offered too (from the history)."""

from __future__ import annotations

from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.components.recorder.common import async_wait_recording_done

from custom_components.zephyr_control.seen_states import async_seen_states


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(recorder_mock: Any, enable_custom_integrations: None) -> None:
    """Here the recorder comes before Home Assistant (it must)."""


async def test_states_from_the_history(hass: HomeAssistant) -> None:
    for state in ("EV Connected", "Charging", "unavailable", "EV Disconnected"):
        hass.states.async_set("sensor.test_plug_status", state)
        await hass.async_block_till_done()
    await async_wait_recording_done(hass)

    assert await async_seen_states(hass, "sensor.test_plug_status") == ["EV Connected", "Charging", "EV Disconnected"]
    assert await async_seen_states(hass, None) == []


async def test_without_a_recorder(hass: HomeAssistant) -> None:
    hass.states.async_set("sensor.test_plug_status", "EV Disconnected")
    with patch.object(hass.config, "components", set()):
        assert await async_seen_states(hass, "sensor.test_plug_status") == []

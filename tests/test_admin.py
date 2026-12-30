"""What changes the configuration needs an admin; day-to-day steering does not (like HA's own entities)."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_charger import ALL, Peblar, Zephyr, _setup

ADMIN_ONLY = (
    {"type": "zephyr_control/take_over", "appliance_id": "01TESTWM"},  # adds a device to the configuration
    {"type": "zephyr_control/diagnostics"},
)


async def test_what_changes_the_configuration_needs_an_admin(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_read_only_access_token: str
) -> None:
    Zephyr(hass, ALL)
    Peblar(hass)
    await _setup(hass)
    client = await hass_ws_client(hass, hass_read_only_access_token)
    for message in ADMIN_ONLY:
        await client.send_json_auto_id(message)
        response = await client.receive_json()
        assert response["success"] is False and response["error"]["code"] == "unauthorized", message
    # Following the panel stays open to every user.
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    assert (await client.receive_json())["success"] is True

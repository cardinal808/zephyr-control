"""The panel in the sidebar (SPEC-zephyr-control C8): registered while Control is loaded."""

from __future__ import annotations

import re
from unittest.mock import ANY, AsyncMock, MagicMock, patch

from homeassistant.config_entries import ConfigEntryDisabler
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.zephyr_control.const import DOMAIN
from custom_components.zephyr_control.panel import FRONTEND_DIR, ICONS_JS, PANEL_URL, SIDEBAR_ICON, STATIC_URL, WEBCOMPONENT, panel_build

REGISTER = "homeassistant.components.panel_custom.async_register_panel"
REMOVE = "homeassistant.components.frontend.async_remove_panel"
EXTRA_JS = "homeassistant.components.frontend.add_extra_js_url"


def _with_frontend(hass: HomeAssistant) -> MagicMock:
    hass.config.components.add("frontend")
    http = MagicMock()
    http.async_register_static_paths = AsyncMock()
    hass.http = http
    return http


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_the_panel_registers_once(hass: HomeAssistant) -> None:
    http = _with_frontend(hass)
    with patch(REGISTER, AsyncMock()) as register, patch(EXTRA_JS) as extra_js:
        entry = await _setup(hass)
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
    register.assert_awaited_once()
    extra_js.assert_called_once()
    assert extra_js.call_args.args[1].startswith(f"{STATIC_URL}/{ICONS_JS}?v=")
    assert (FRONTEND_DIR / ICONS_JS).is_file()
    kwargs = register.await_args.kwargs
    assert kwargs["frontend_url_path"] == PANEL_URL
    assert kwargs["webcomponent_name"] == WEBCOMPONENT
    assert kwargs["sidebar_title"] == "Zephyr Control"
    assert kwargs["sidebar_icon"] == SIDEBAR_ICON == "zephyr_control:logo"
    assert kwargs["module_url"].startswith(f"{STATIC_URL}/{WEBCOMPONENT}.js?v=")
    http.async_register_static_paths.assert_awaited_once()
    assert (FRONTEND_DIR / f"{WEBCOMPONENT}.js").is_file(), "run 'npm run build' in frontend/"


async def test_no_panel_without_the_frontend(hass: HomeAssistant) -> None:
    with patch(REGISTER, AsyncMock()) as register:
        await _setup(hass)
    register.assert_not_awaited()


async def test_the_panel_goes_when_control_is_disabled_or_removed(hass: HomeAssistant) -> None:
    _with_frontend(hass)
    with patch(REGISTER, AsyncMock()), patch(EXTRA_JS), patch(REMOVE) as remove:
        entry = await _setup(hass)
        await hass.config_entries.async_set_disabled_by(entry.entry_id, ConfigEntryDisabler.USER)
        await hass.async_block_till_done()
        remove.assert_called_once_with(hass, PANEL_URL, warn_if_unknown=False)
        remove.reset_mock()
        await hass.config_entries.async_set_disabled_by(entry.entry_id, None)
        await hass.async_block_till_done()
        await hass.config_entries.async_remove(entry.entry_id)
        await hass.async_block_till_done()
        remove.assert_called_once_with(hass, PANEL_URL, warn_if_unknown=False)


async def test_the_panel_knows_the_build_on_disk(hass: HomeAssistant) -> None:
    """The stamp of the bundle on disk goes with the panel: a browser with another bundle shows a bar."""
    stamp = panel_build()
    assert stamp is not None and re.fullmatch(r"[0-9a-f]{12}", stamp), "run 'npm run build' in frontend/"
    _with_frontend(hass)
    with patch(REGISTER, AsyncMock()) as register, patch(EXTRA_JS):
        await _setup(hass)
    assert register.await_args.kwargs["config"] == {"version": ANY, "build": stamp}

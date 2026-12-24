"""Control's own panel in the sidebar (SPEC-zephyr-control C8).

The built panel (one ES module, from ``frontend/`` in the repository) and the sidebar icon are served under
``/zephyr_control_static``. The version is part of the module URL, so a browser loads the new
panel after an update. Same pattern as ZEPHYR's panel (its ``panel.py``).
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Final, TypedDict

from homeassistant.core import HomeAssistant
from homeassistant.loader import async_get_integration

from .const import DOMAIN

PANEL_URL: Final = "zephyr-control"
STATIC_URL: Final = "/zephyr_control_static"
WEBCOMPONENT: Final = "zephyr-control-panel"
SIDEBAR_TITLE: Final = "Zephyr Control"
SIDEBAR_ICON: Final = "zephyr_control:logo"
ICONS_JS: Final = "zephyr-control-icons.js"
"""Registers the own sidebar icon ``zephyr_control:logo`` (HA custom icon set); loads on every page."""
FRONTEND_DIR: Final = Path(__file__).parent / "frontend"
_DATA: Final = f"{DOMAIN}_panel"


class _PanelData(TypedDict):
    static: bool
    registered: bool


async def async_register_panel(hass: HomeAssistant) -> bool:
    """Show the panel. False without the HA frontend (then Control works without it)."""
    if "frontend" not in hass.config.components or hass.http is None:
        return False
    data: _PanelData = hass.data.setdefault(_DATA, {"static": False, "registered": False})
    version = str((await async_get_integration(hass, DOMAIN)).version)
    if not data["static"]:
        from homeassistant.components.http import StaticPathConfig

        await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(FRONTEND_DIR), cache_headers=False)])
        from homeassistant.components.frontend import add_extra_js_url

        add_extra_js_url(hass, f"{STATIC_URL}/{ICONS_JS}?v={version}")
        data["static"] = True
    if not data["registered"]:
        from homeassistant.components import panel_custom

        await panel_custom.async_register_panel(
            hass,
            frontend_url_path=PANEL_URL,
            webcomponent_name=WEBCOMPONENT,
            sidebar_title=SIDEBAR_TITLE,
            sidebar_icon=SIDEBAR_ICON,
            module_url=f"{STATIC_URL}/{WEBCOMPONENT}.js?v={version}",
            require_admin=False,
            config={"version": version, "build": await hass.async_add_executor_job(panel_build)},
        )
        data["registered"] = True
    return True


_BUILD = re.compile(rb"zephyr-control-build:([0-9a-f]{6,})")


def panel_build() -> str | None:
    """The stamp of the panel bundle on disk. A browser that runs another bundle (its cache, or HA not
    restarted after an update) compares it with its own and shows a bar to reload (as in ZEPHYR)."""
    try:
        match = _BUILD.search((FRONTEND_DIR / f"{WEBCOMPONENT}.js").read_bytes())
    except OSError:
        return None
    return match.group(1).decode() if match else None


def async_remove_panel(hass: HomeAssistant) -> None:
    """Remove the panel when Control is removed or disabled.

    A reload keeps it, so an open panel does not jump away. The static path stays: HA cannot
    remove it.
    """
    data: _PanelData | None = hass.data.get(_DATA)
    if not data or not data["registered"]:
        return
    from homeassistant.components import frontend

    frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    data["registered"] = False

"""ZEPHYR simulator (test only): a charger and an EVCC to try ZEPHYR Control without them."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import DOMAIN, EVCC_PATH, TICK_S
from .sim import Charger, Evcc

PLATFORMS = [Platform.BINARY_SENSOR, Platform.NUMBER, Platform.SELECT, Platform.SENSOR, Platform.SWITCH, Platform.TIME]


@dataclass
class Sim:
    charger: Charger
    evcc: Evcc


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    sim = Sim(Charger(), Evcc())
    entry.runtime_data = sim
    hass.data[DOMAIN] = sim

    @callback
    def tick(now: datetime) -> None:
        # In the event loop: without @callback Home Assistant runs a plain function in a worker
        # thread, and the entities' async_write_ha_state from there is refused (and not written).
        sim.charger.tick(now, TICK_S)
        sim.evcc.tick(now, TICK_S)

    entry.async_on_unload(async_track_time_interval(hass, tick, timedelta(seconds=TICK_S)))
    if not hass.data.get(f"{DOMAIN}_view"):
        hass.http.register_view(EvccView())
        hass.http.register_view(EvccModeView())
        hass.data[f"{DOMAIN}_view"] = True
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data.pop(DOMAIN, None)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


class EvccView(HomeAssistantView):
    """EVCC's ``GET /api/state`` for the simulated loadpoint (no login, as EVCC's own API)."""

    url = f"{EVCC_PATH}/api/state"
    name = "zephyr_sim:evcc"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        hass: HomeAssistant = request.app["hass"]
        sim: Sim | None = hass.data.get(DOMAIN)
        if sim is None:
            return web.json_response({"error": "simulator not loaded"}, status=503)
        return web.json_response(sim.evcc.state(dt_util.utcnow()))


class EvccModeView(HomeAssistantView):
    """EVCC's ``POST /api/loadpoints/<id>/mode/<mode>`` for the simulated loadpoint (1 only).

    Accepts any API key, as an EVCC without one; a wrong loadpoint or mode is refused as EVCC would.
    """

    url = f"{EVCC_PATH}/api/loadpoints/{{loadpoint}}/mode/{{mode}}"
    name = "zephyr_sim:evcc:mode"
    requires_auth = False

    async def post(self, request: web.Request, loadpoint: str, mode: str) -> web.Response:
        hass: HomeAssistant = request.app["hass"]
        sim: Sim | None = hass.data.get(DOMAIN)
        if sim is None:
            return web.json_response({"error": "simulator not loaded"}, status=503)
        if loadpoint != "1":
            return web.json_response({"error": f"loadpoint {loadpoint} not found"}, status=404)
        if not sim.evcc.set_mode(mode):
            return web.json_response({"error": f"invalid mode {mode}"}, status=400)
        return web.json_response({"result": sim.evcc.mode})

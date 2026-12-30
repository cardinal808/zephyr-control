"""The EV charger follows ZEPHYR's plan (C4): a Peblar stood in for by its entities, ZEPHYR by its contract."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import Event, HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.zephyr_control.charger_runner import ChargerRunner
from custom_components.zephyr_control.const import DOMAIN, READY_BY_DAYS, SUBENTRY_CHARGER

V1 = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "plan_flexible", "plan_changed_event"]
ALL = [*V1, "grid_headroom", "register_load"]
CID = "01TESTCHARGER"
PLAN_FLEXIBLE_FIELDS = {
    "load", "energy_kwh", "deadline", "max_w", "min_w", "earliest", "step_w", "interruptible", "min_block_min", "source",
    "fixed_blocks", "origin", "consumer",
}  # fmt: skip
PEBLAR: dict[str, Any] = {
    "adapter": "peblar",
    "device_id": "test-device",
    "charge_switch": "switch.test_charge",
    "current_entity": "number.test_charge_limit",
    "connected_entity": "sensor.test_state",
    "power_entity": "sensor.test_power",
    "session_energy_entity": "sensor.test_session_energy",
    "smart_mode_entity": "select.test_smart_charging",
    "phases": 3,
    "min_current": 6,
    "max_current": 16,
    "ready_by": "07:00:00",
    "target_kwh": 18,
    "efficiency": 90,
}


class Zephyr:
    """ZEPHYR by its contract: plan_flexible answers one block from now for two hours."""

    def __init__(self, hass: HomeAssistant, features: list[str], power_w: int = 6900, known_load: str | None = None) -> None:
        self.requests: list[dict[str, Any]] = []
        self.cleared: list[str] = []
        self.registered: list[dict[str, Any]] = []
        self.unregistered: list[str] = []
        self.consumers: list[dict[str, Any]] = []
        self.power_w = power_w
        self.timeline: list[dict[str, Any]] = []
        """get_plan's quarters: how far ZEPHYR plans ahead."""

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.400", "features": features}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            return {"state": None, "calculated_at": f"plan {len(self.timeline)}", "blocks": [], "timeline": self.timeline}

        async def plan_flexible(call: ServiceCall) -> ServiceResponse:
            # As ZEPHYR's schema (docs/API.md): no other fields.
            assert set(call.data) <= PLAN_FLEXIBLE_FIELDS, set(call.data) - PLAN_FLEXIBLE_FIELDS
            self.requests.append(dict(call.data))
            now = dt_util.utcnow()
            block = {
                "start": (now - timedelta(minutes=1)).isoformat(),
                "end": (now + timedelta(hours=2)).isoformat(),
                "power_w": self.power_w,
            }
            return {
                "load": call.data["load"],
                "blocks": [block],
                "kwh": call.data["energy_kwh"],
                "need_kwh": call.data["energy_kwh"],
                "cost": 2.1,
                "reachable": True,
            }

        async def clear_flexible(call: ServiceCall) -> None:
            self.cleared.append(call.data["load"])

        async def register_load(call: ServiceCall) -> ServiceResponse:
            self.registered.append(dict(call.data))
            return {"load": known_load or call.data["load"], "known": known_load is not None, "changed": True, "reload": True}

        async def unregister_load(call: ServiceCall) -> ServiceResponse:
            self.unregistered.append(call.data["load"])
            self.consumers = [c for c in self.consumers if c.get("id") != call.data["load"] or not c.get("registered")]
            return {"load": call.data["load"], "changed": True, "reload": True}

        async def get_consumers(call: ServiceCall) -> ServiceResponse:
            return {"consumers": self.consumers}

        for name, handler, response in (
            ("get_consumers", get_consumers, SupportsResponse.ONLY),
            ("unregister_load", unregister_load, SupportsResponse.OPTIONAL),
            ("get_api", get_api, SupportsResponse.ONLY),
            ("get_plan", get_plan, SupportsResponse.ONLY),
            ("plan_flexible", plan_flexible, SupportsResponse.ONLY),
            ("register_load", register_load, SupportsResponse.ONLY),
        ):
            hass.services.async_register("zephyr", name, handler, supports_response=response)
        hass.services.async_register("zephyr", "clear_flexible", clear_flexible)


class Peblar:
    """The charger's entities; the switch and the current follow what is written, like the real one."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.writes: list[tuple[str, Any]] = []
        hass.states.async_set("sensor.test_state", "no_ev_connected")
        hass.states.async_set("switch.test_charge", "off")
        hass.states.async_set("number.test_charge_limit", "16")
        hass.states.async_set("sensor.test_power", "0", {"unit_of_measurement": "W"})
        hass.states.async_set("sensor.test_session_energy", "0", {"unit_of_measurement": "kWh"})
        hass.states.async_set("select.test_smart_charging", "default")

    def register(self) -> None:
        """After Control's setup (its own platforms register these domains too)."""

        async def switch(call: ServiceCall) -> None:
            on = call.service == "turn_on"
            entity_ids = call.data["entity_id"]
            entity_id = entity_ids[0] if isinstance(entity_ids, list) else entity_ids
            self.writes.append(("phase" if "phase" in entity_id else "switch", on))
            self.hass.states.async_set(entity_id, "on" if on else "off")

        async def current(call: ServiceCall) -> None:
            self.writes.append(("current", call.data["value"]))
            self.hass.states.async_set("number.test_charge_limit", str(call.data["value"]))

        self.hass.services.async_register("switch", "turn_on", switch)
        self.hass.services.async_register("switch", "turn_off", switch)
        self.hass.services.async_register("number", "set_value", current)

    def plug_in(self, charging_w: float = 0) -> None:
        self.hass.states.async_set("sensor.test_state", "charging" if charging_w else "suspended")
        self.hass.states.async_set("sensor.test_power", str(charging_w), {"unit_of_measurement": "W"})


async def _setup(hass: HomeAssistant, data: dict[str, Any] | None = None) -> ChargerRunner:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(data=data or PEBLAR, subentry_type=SUBENTRY_CHARGER, title="Laadpaal", unique_id=None, subentry_id=CID)
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry.runtime_data.chargers[CID]


async def _tick(hass: HomeAssistant, freezer: FrozenDateTimeFactory, seconds: float = 10) -> None:
    freezer.tick(timedelta(seconds=seconds))
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_a_session_follows_zephyrs_plan(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    assert runner.state == "idle" and runner.mode == "plan"

    peblar.plug_in()
    await _tick(hass, freezer)
    (request,) = zephyr.requests
    assert request["load"] == "control_ev" and request["energy_kwh"] == 20.0  # 18 kWh at 90 %
    assert (request["min_w"], request["max_w"], request["step_w"]) == (4140, 11040, 690)
    assert request["interruptible"] is True and request["source"] == "any"
    deadline = dt_util.as_local(dt_util.parse_datetime(request["deadline"]))  # type: ignore[arg-type]
    assert (deadline.hour, deadline.minute) == (7, 0)
    assert peblar.writes == [("current", 10), ("switch", True)]  # 6900 W / 690 W per A
    assert runner.target_w == 6900

    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    assert runner.state == "charging"

    # The car got its kWh: the plan goes, the charger stops.
    hass.states.async_set("sensor.test_session_energy", "20.1", {"unit_of_measurement": "kWh"})
    await _tick(hass, freezer)
    assert zephyr.cleared == ["control_ev"] and ("switch", False) in peblar.writes and runner.state == "done"

    # Unplugged: the session ends.
    hass.states.async_set("sensor.test_state", "no_ev_connected")
    await _tick(hass, freezer)
    assert runner.state == "idle" and runner.session is None


async def test_the_grid_comes_first(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    assert runner.target_w == 6900

    # The house needs more: ZEPHYR reports less room; Control follows at once, without waiting for its loop.
    hass.states.async_set("sensor.zephyr_grid_headroom", "-1500")
    await hass.async_block_till_done()
    assert peblar.writes[-1] == ("current", 7) and runner.as_dict()["reason"] == "grid_limit"  # 5400 W

    hass.states.async_set("sensor.zephyr_grid_headroom", "-5000")
    await hass.async_block_till_done()
    assert peblar.writes[-1] == ("switch", False)  # below 6 A: off


async def test_a_self_balancing_charger_is_left_alone_by_the_grid(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, {**PEBLAR, "balances_load_itself": True})
    peblar.register()
    assert runner.charger.self_balancing and runner.charger.as_diagnostics()["self_balancing"] is True
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    assert peblar.writes == [("current", 10), ("switch", True)] and runner.target_w == 6900  # the plan's power
    writes = len(peblar.writes)

    # The grid is full: the charger balances itself, so Control neither lowers nor stops it.
    for room in ("-1500", "-5000"):
        hass.states.async_set("sensor.zephyr_grid_headroom", room)
        await hass.async_block_till_done()
        await _tick(hass, freezer)
        assert len(peblar.writes) == writes and runner.target_w == 6900 and runner.as_dict()["reason"] is None

    # Without ZEPHYR's room as well: not only the minimum.
    hass.states.async_set("sensor.zephyr_grid_headroom", "unavailable")
    await _tick(hass, freezer)
    assert len(peblar.writes) == writes and runner.as_dict()["reason"] is None

    # Off is still off: the setting only concerns the grid.
    await runner.async_set_mode("off")
    await _tick(hass, freezer)
    assert peblar.writes[-1] == ("switch", False)


async def test_the_safety_net_of_a_self_balancing_charger(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Its own balancing fails (the grid stays over by more than 300 W for a minute): Control guards again."""
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "5000")
    runner = await _setup(hass, {**PEBLAR, "balances_load_itself": True})
    peblar.register()
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    writes = len(peblar.writes)

    # A little over, for long: the charger's own business.
    hass.states.async_set("sensor.zephyr_grid_headroom", "-200")
    for _ in range(18):
        await _tick(hass, freezer)
    assert len(peblar.writes) == writes and runner.as_dict()["reason"] is None

    # Over (as 12 kW against 11 kW), but not yet for a minute: still left alone.
    hass.states.async_set("sensor.zephyr_grid_headroom", "-1000")
    for _ in range(4):
        await _tick(hass, freezer)
    assert len(peblar.writes) == writes

    # A minute over: Control lowers it to what the grid allows.
    for _ in range(3):
        await _tick(hass, freezer)
    assert peblar.writes[-1] == ("current", 8) and runner.as_dict()["reason"] == "grid_limit"  # 6900 - 1000 W on 3 phases

    # Still over but less: Control keeps guarding until there is room again.
    hass.states.async_set("sensor.zephyr_grid_headroom", "-100")
    await _tick(hass, freezer)
    assert runner.as_dict()["reason"] == "grid_limit"

    # Room again: the charger balances itself again, at the plan's power.
    hass.states.async_set("sensor.zephyr_grid_headroom", "200")
    await _tick(hass, freezer)
    assert runner.as_dict()["reason"] is None and runner.target_w == 6900


async def test_without_room_only_the_minimum(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, V1)  # an older ZEPHYR: no grid room
    peblar = Peblar(hass)
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    assert peblar.writes == [("current", 6), ("switch", True)] and runner.as_dict()["reason"] == "no_headroom"


async def test_one_captain(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    written = len(peblar.writes)

    # Someone sets the current in the app, well after Control's write: Control lets go.
    await _tick(hass, freezer, 30)
    hass.states.async_set("number.test_charge_limit", "16")
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.as_dict()["reason"] == "other_captain"
    await _tick(hass, freezer)
    assert len(peblar.writes) == written

    # The user picks a mode again: Control takes the helm.
    await hass.services.async_call(
        "select", "select_option", {"entity_id": _entity(hass, "select", "charge_mode"), "option": "plan"}, blocking=True
    )
    assert runner.state != "blocked" and peblar.writes[-1] == ("current", 10)

    # The charger's own smart charging: Control writes nothing.
    hass.states.async_set("select.test_smart_charging", "pure_solar")
    await _tick(hass, freezer)
    assert runner.state == "blocked" and runner.as_dict()["reason"] == "charger_smart_mode"


async def test_modes_now_and_off(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    await runner.async_set_mode("now")
    assert peblar.writes[-1] == ("current", 16) and zephyr.cleared == ["control_ev"]
    await runner.async_set_mode("off")
    assert peblar.writes[-1] == ("switch", False)
    await runner.async_set_mode("solar")
    await _tick(hass, freezer, 61)  # a minute after switching off
    assert zephyr.requests[-1]["source"] == "solar_only" and peblar.writes[-1] == ("switch", True)


async def test_a_car_that_does_not_resume(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in()  # suspended, no power
    for _ in range(32):  # 5 minutes: first one wake, off and on again
        await _tick(hass, freezer)
    assert ("switch", False) in peblar.writes and runner.session is not None and not runner.session.continuous
    for _ in range(32):  # 5 minutes more, still suspended: the plan is asked again, without pauses
        await _tick(hass, freezer)
    assert runner.session.continuous
    assert zephyr.requests[-1]["interruptible"] is False
    found = persistent_notification._async_get_or_create_notifications(hass)
    assert any("does not resume" in n["message"] for n in found.values())


async def test_registered_in_zephyr_and_state_reported(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL, known_load="ev")
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    states: list[tuple[str, str]] = []

    @callback
    def record(event: Event[Any]) -> None:
        states.append((event.data["load"], event.data["state"]))

    hass.bus.async_listen("zephyr_control_state", record)
    runner = await _setup(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    peblar.register()
    assert zephyr.registered == [
        {
            "load": "control_ev",
            "kind": "ev",
            "energy_entity": "sensor.test_lifetime",
            "name": "Laadpaal",
            "power_entity": "sensor.test_power",
        }
    ]
    assert runner.load == "ev"  # the user already had it as a consumer: that id
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    assert zephyr.requests[-1]["load"] == "ev"
    assert states[-1] == ("ev", "running")


async def test_evcc_found_means_off(hass: HomeAssistant) -> None:
    MockConfigEntry(domain="evcc_intg").add_to_hass(hass)
    Zephyr(hass, ALL)
    Peblar(hass)
    runner = await _setup(hass)
    assert runner.mode == "off" and runner.as_dict()["reason"] == "evcc_found"


async def test_soc_goal(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    hass.states.async_set("sensor.test_car_soc", "40", {"unit_of_measurement": "%"})
    runner = await _setup(hass, {**PEBLAR, "soc_entity": "sensor.test_car_soc", "battery_kwh": 60, "target_soc": 80})
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    assert round(zephyr.requests[-1]["energy_kwh"], 2) == 26.67  # (80 − 40) % of 60 kWh at 90 %
    # (The stand-in charger owns number.set_value here; the goal entity calls this.)
    assert _entity(hass, "number", "goal_soc")
    await runner.async_set_goal(target=70)
    assert runner.session is not None and runner.session.target == 70
    assert round(zephyr.requests[-1]["energy_kwh"], 2) == 20.0


async def test_session_kept_over_a_restart(hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory) -> None:
    connected = (dt_util.utcnow() - timedelta(hours=1)).isoformat()
    ready = (dt_util.utcnow() + timedelta(hours=5)).isoformat()
    hass_storage["zephyr_control.charger"] = {
        "version": 1,
        "minor_version": 1,
        "key": "zephyr_control.charger",
        "data": {CID: {"mode": "solar", "session": {"connected_at": connected, "ready_by": ready, "target": 10}}},
    }
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    peblar.plug_in()
    runner = await _setup(hass)
    assert runner.mode == "solar" and runner.session is not None and runner.session.target == 10


async def test_add_a_peblar_and_another(hass: HomeAssistant) -> None:
    brand = MockConfigEntry(domain="peblar")
    brand.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=brand.entry_id, identifiers={("peblar", "test")})
    registry = er.async_get(hass)
    made = {
        key: registry.async_get_or_create(
            domain, "peblar", f"test-{uid}", config_entry=brand, device_id=device.id, translation_key=uid
        ).entity_id
        for key, domain, uid in (
            ("charge_switch", "switch", "charge"),
            ("phase_switch_entity", "switch", "force_single_phase"),
            ("current_entity", "number", "charge_current_limit"),
            ("connected_entity", "sensor", "cp_state"),
            ("power_entity", "sensor", "power_total"),
            ("session_energy_entity", "sensor", "energy_session"),
            ("energy_entity", "sensor", "energy_total"),
            ("smart_mode_entity", "select", "smart_charging"),
        )
    }
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Laadpaal", "adapter": "peblar"})
    assert result["step_id"] == "device"
    result = await flows.async_configure(result["flow_id"], {"device_id": device.id})
    assert result["step_id"] == "entities"
    suggested = {str(k): k.description["suggested_value"] for k in result["data_schema"].schema if k.description}
    assert suggested == made
    result = await flows.async_configure(result["flow_id"], suggested)
    assert result["step_id"] == "settings"
    assert "balances_load_itself" in result["data_schema"].schema
    result = await flows.async_configure(
        result["flow_id"],
        {
            "phases": "1",
            "min_current": 6,
            "max_current": 32,
            **{day: "07:30:00" for day in READY_BY_DAYS},
            "target_kwh": 15,
            "target_soc": 80,
            "efficiency": 92,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    (runner,) = entry.runtime_data.chargers.values()
    assert runner.charger.phases == 1 and runner.charger.max_w == 32 * 230
    assert runner.charger.self_balancing is False  # off unless asked

    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    assert result["type"] is FlowResultType.FORM  # C9: a second charger may be added (a Peblar is there: generic first)
    adapter = next(k for k in result["data_schema"].schema if k == "adapter")
    assert result["data_schema"].schema[adapter].config["options"] == ["peblar", "zaptec", "generic", "external", "automation", "evcc"]
    assert adapter.default() == "generic"


async def test_the_panel_gets_the_charger(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    Zephyr(hass, ALL)
    Peblar(hass)
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    (charger,) = (await client.receive_json())["event"]["chargers"]
    assert charger["id"] == CID and charger["state"] == "idle" and charger["mode"] == "plan" and charger["goal_unit"] == "kWh"


def _entity(hass: HomeAssistant, domain: str, key: str) -> str:
    entity_id = er.async_get(hass).async_get_entity_id(domain, DOMAIN, f"{CID}_{key}")
    assert entity_id is not None
    return entity_id


async def test_panel_commands_and_last_session(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    hass.config.language = "nl"
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    client = await hass_ws_client(hass)

    # No car: the goal is for the next session (and can be forgotten), unknown charger, the default ready by.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "goal": 30})
    assert (await client.receive_json())["success"] and runner.as_dict()["next"]["goal"] == 30
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "clear_next": True})
    assert (await client.receive_json())["success"] and runner.as_dict()["next"] is None
    await client.send_json_auto_id({"type": "zephyr_control/charger_mode", "charger_id": "nope", "mode": "now"})
    assert (await client.receive_json())["error"]["code"] == "unknown_charger"
    await client.send_json_auto_id({"type": "zephyr_control/charger_mode", "charger_id": CID, "mode": "fast"})
    assert (await client.receive_json())["error"]["code"] == "unknown_mode"
    assert runner.as_dict()["default_ready_by"] == "07:00" and runner.as_dict()["last_session"] is None

    # A session: ready by and goal in one go, one new plan.
    peblar.plug_in()
    await _tick(hass, freezer)
    asked = len(zephyr.requests)
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": "06:30", "goal": 27})
    assert (await client.receive_json())["success"]
    assert len(zephyr.requests) == asked + 1 and zephyr.requests[-1]["energy_kwh"] == 30.0  # 27 kWh at 90 %
    ready = dt_util.as_local(dt_util.parse_datetime(zephyr.requests[-1]["deadline"]))  # type: ignore[arg-type]
    assert (ready.hour, ready.minute) == (6, 30)

    # A later date for this session only: that moment, up to the end of ZEPHYR's plan (at least a day
    # ahead); the past and beyond the plan are refused.
    ahead = runner.latest_ready_by() - dt_util.utcnow()
    assert (
        timedelta(days=1) < ahead <= timedelta(days=1, minutes=15) and runner.latest_ready_by().minute % 15 == 0
    )  # no plan known: a day, on the quarter
    first = dt_util.utcnow().replace(minute=0, second=0, microsecond=0)
    zephyr.timeline = [{"start": (first + timedelta(minutes=15 * i)).isoformat(), "buy": 0.25} for i in range(4 * 24 * 3)]
    assert runner.overview is not None
    await runner.overview.async_refresh()
    assert runner.latest_ready_by() == first + timedelta(days=3)
    assert runner.as_dict()["latest_ready_by"] == dt_util.as_local(first + timedelta(days=3)).isoformat()
    later = (dt_util.now() + timedelta(days=2)).replace(hour=8, minute=15, second=0, microsecond=0)
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": later.strftime("%Y-%m-%dT%H:%M")})
    assert (await client.receive_json())["success"]
    assert dt_util.parse_datetime(zephyr.requests[-1]["deadline"]) == later
    assert runner.as_dict()["ready_by"] == later.isoformat()
    past = (dt_util.now() - timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M")
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": past})
    error = (await client.receive_json())["error"]
    assert error["code"] == "ready_by_past" and error["message"].startswith("Klaar om ligt in het verleden")
    far = (first + timedelta(days=3, minutes=15)).isoformat()
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": far})
    error = (await client.receive_json())["error"]
    assert error["code"] == "ready_by_too_far" and "verder vooruit plant ZEPHYR niet" in error["message"]
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": "2026-13-40T07:00"})
    assert (await client.receive_json())["error"]["code"] == "invalid_format"
    assert runner.session is not None and runner.session.ready_by == dt_util.as_utc(later)
    # The entity with the date: the same moment, and it sets one too.
    date_entity = _entity(hass, "datetime", "ready_by_date")
    assert dt_util.parse_datetime(hass.states.get(date_entity).state) == dt_util.as_utc(later)  # type: ignore[union-attr]
    other = dt_util.as_utc(later + timedelta(hours=10))
    await hass.services.async_call("datetime", "set_value", {"entity_id": date_entity, "datetime": other}, blocking=True)
    assert runner.session.ready_by == other
    # A time alone: its next moment again.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": "06:30"})
    assert (await client.receive_json())["success"]
    assert runner.session.ready_by - dt_util.utcnow() <= timedelta(days=1)

    await client.send_json_auto_id({"type": "zephyr_control/charger_mode", "charger_id": CID, "mode": "now"})
    assert (await client.receive_json())["success"] and runner.mode == "now"

    # Charged, unplugged: the last session.
    hass.states.async_set("sensor.test_session_energy", "16.4", {"unit_of_measurement": "kWh"})
    await _tick(hass, freezer)
    hass.states.async_set("sensor.test_state", "no_ev_connected")
    await _tick(hass, freezer)
    last = runner.as_dict()["last_session"]
    assert last is not None and last["energy_kwh"] == 16.4 and last["finished_at"] is not None
    await _tick(hass, freezer, 10)
    assert hass_storage["zephyr_control.charger"]["data"][CID]["last_session"]["energy_kwh"] == 16.4


async def test_last_session_finishes_when_the_goal_is_reached(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in(charging_w=6900)
    await _tick(hass, freezer)
    hass.states.async_set("sensor.test_session_energy", "20.1", {"unit_of_measurement": "kWh"})
    await _tick(hass, freezer)
    reached = dt_util.utcnow()
    await _tick(hass, freezer, 3600)  # the car stays plugged in for an hour
    hass.states.async_set("sensor.test_state", "no_ev_connected")
    await _tick(hass, freezer)
    last = runner.as_dict()["last_session"]
    assert dt_util.parse_datetime(last["finished_at"]) == reached


async def test_generic_charger_with_a_status_sensor(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Like a Wallbox: a status sensor whose states the user picked, and a cloud integration."""
    from homeassistant.helpers import issue_registry as ir

    zephyr = Zephyr(hass, ALL)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    brand = MockConfigEntry(domain="wallbox")
    brand.add_to_hass(hass)
    switch = er.async_get(hass).async_get_or_create("switch", "wallbox", "test-pause", config_entry=brand).entity_id
    hass.states.async_set(switch, "off")
    hass.states.async_set("sensor.test_status", "Ready")
    hass.states.async_set("number.test_max_current", "16")
    hass.states.async_set("sensor.test_power", "0", {"unit_of_measurement": "kW"})
    data = {
        "adapter": "generic",
        "charge_switch": switch,
        "current_entity": "number.test_max_current",
        "connected_entity": "sensor.test_status",
        "connected_states": ["Charging", "Paused", "Connected: waiting for car demand"],
        "power_entity": "sensor.test_power",
        "phases": 1,
        "min_current": 6,
        "max_current": 32,
        "target_kwh": 9,
        "efficiency": 90,
    }
    runner = await _setup(hass, data)
    peblar = Peblar(hass)  # stands in for the switch and number services
    peblar.register()
    await hass.async_block_till_done()
    assert runner.cloud and ir.async_get(hass).async_get_issue(DOMAIN, f"charger_cloud_{CID}") is not None

    await _tick(hass, freezer)
    assert runner.state == "idle" and not zephyr.requests  # "Ready" is not one of the picked states
    hass.states.async_set("sensor.test_status", "connected: waiting for car demand")  # case does not matter
    await _tick(hass, freezer)
    assert runner.session is not None and zephyr.requests[-1]["max_w"] == 32 * 230
    hass.states.async_set("sensor.test_power", "1.6", {"unit_of_measurement": "kW"})
    await _tick(hass, freezer)
    assert runner.adapter.power_w() == 1600 and runner.state == "charging"


async def test_no_cloud_warning_for_peblar(hass: HomeAssistant) -> None:
    from homeassistant.helpers import issue_registry as ir

    Zephyr(hass, ALL)
    Peblar(hass)
    runner = await _setup(hass)
    await hass.async_block_till_done()
    assert not runner.cloud and ir.async_get(hass).async_get_issue(DOMAIN, f"charger_cloud_{CID}") is None


async def test_add_a_generic_charger_with_states(hass: HomeAssistant) -> None:
    hass.states.async_set("sensor.test_status", "Ready", {"options": ["Ready", "Charging", "Paused", "Error"]})
    hass.states.async_set("switch.test_pause", "off")
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Laadpaal", "adapter": "generic"})
    assert result["step_id"] == "entities"
    result = await flows.async_configure(
        result["flow_id"], {"charge_switch": "switch.test_pause", "connected_entity": "sensor.test_status"}
    )
    assert result["step_id"] == "connected_states" and result["description_placeholders"] == {"now": "Ready"}
    (field,) = result["data_schema"].schema.values()
    assert [o["value"] if isinstance(o, dict) else o for o in field.config["options"]] == ["Ready", "Charging", "Paused", "Error"]
    result = await flows.async_configure(result["flow_id"], {"connected_states": []})
    assert result["errors"] == {"base": "connected_states_required"}
    result = await flows.async_configure(result["flow_id"], {"connected_states": ["Charging", "Paused"]})
    assert result["step_id"] == "settings"
    result = await flows.async_configure(
        result["flow_id"],
        {
            "phases": "3",
            "min_current": 6,
            "max_current": 16,
            **{day: "07:00:00" for day in READY_BY_DAYS},
            "target_kwh": 20,
            "target_soc": 80,
            "efficiency": 90,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    (runner,) = entry.runtime_data.chargers.values()
    assert runner.charger.connected_states == ("charging", "paused")


async def test_solar_only_follows_the_surplus(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """C5: a 1-phase charger (6–16 A = 1380–3680 W) on the live surplus, with delays against clouds."""
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    hass.states.async_set("sensor.zephyr_solar_surplus", "1000")
    runner = await _setup(hass, {**PEBLAR, "phases": 1})
    peblar.register()
    await runner.async_set_mode("solar")
    peblar.plug_in()
    await _tick(hass, freezer)
    assert zephyr.requests[-1]["source"] == "solar_only"  # ZEPHYR plans the batteries around it
    assert not peblar.writes and runner.as_dict()["reason"] == "no_surplus"  # 1000 W < 6 A

    # The sun comes: enough for a minute, then it starts with all of it.
    hass.states.async_set("sensor.zephyr_solar_surplus", "2500")
    await _tick(hass, freezer)
    assert not peblar.writes
    await _tick(hass, freezer, 60)
    assert peblar.writes == [("current", 10), ("switch", True)]  # 2500 W / 230 V
    assert runner.as_dict()["solar_surplus_w"] == 2500

    # It charges 2300 W and 900 W more goes back: up to 13 A.
    peblar.plug_in(charging_w=2300)
    hass.states.async_set("sensor.zephyr_solar_surplus", "900")
    await _tick(hass, freezer)
    assert peblar.writes[-1] == ("current", 13)

    # A cloud: below the minimum, but it keeps the minimum for two minutes.
    hass.states.async_set("sensor.zephyr_solar_surplus", "-2000")
    await _tick(hass, freezer)
    assert peblar.writes[-1] == ("current", 6)
    await _tick(hass, freezer, 60)
    assert peblar.writes[-1] == ("current", 6)
    hass.states.async_set("sensor.zephyr_solar_surplus", "-1500")
    await _tick(hass, freezer, 61)
    assert peblar.writes[-1] == ("switch", False) and runner.as_dict()["reason"] == "no_surplus"


async def test_solar_surplus_still_gives_way_to_the_grid(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    hass.states.async_set("sensor.zephyr_solar_surplus", "8000")
    runner = await _setup(hass)
    peblar.register()
    await runner.async_set_mode("solar")
    peblar.plug_in()
    await _tick(hass, freezer)
    await _tick(hass, freezer, 60)
    assert peblar.writes[-1] == ("switch", True) and ("current", 11) in peblar.writes  # 8000 W / 690 W per A
    peblar.plug_in(charging_w=7590)
    hass.states.async_set("sensor.zephyr_grid_headroom", "-2000")
    await hass.async_block_till_done()
    assert peblar.writes[-1] == ("current", 8) and runner.as_dict()["reason"] == "grid_limit"  # 5590 W


async def test_one_phase_on_little_sun(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """3 × 6 A needs 4140 W; with *Force single phase* it starts from 1380 W, and goes back with plenty of sun."""
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("switch.test_force_single_phase", "off")
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    hass.states.async_set("sensor.zephyr_solar_surplus", "2500")
    runner = await _setup(hass, {**PEBLAR, "phase_switch_entity": "switch.test_force_single_phase"})
    peblar.register()
    await runner.async_set_mode("solar")
    peblar.plug_in()
    await _tick(hass, freezer)
    assert not peblar.writes  # 2500 W: too little for three phases
    for _ in range(31):  # five minutes below the three-phase minimum
        await _tick(hass, freezer)
    assert ("phase", True) in peblar.writes and runner.as_dict()["phases"] == 1
    await _tick(hass, freezer, 61)  # a minute paused after the switch, then on one phase
    assert peblar.writes[-2:] == [("current", 10), ("switch", True)]  # 2500 W / 230 V

    # Plenty of sun for five minutes, ten minutes after the last switch: paused, back to three phases.
    peblar.plug_in(charging_w=2300)
    hass.states.async_set("sensor.zephyr_solar_surplus", "5000")
    for _ in range(61):
        await _tick(hass, freezer)
    assert ("phase", False) in peblar.writes
    i = peblar.writes.index(("phase", False))
    assert peblar.writes[i - 1] == ("switch", False)  # never switched while charging
    assert runner.as_dict()["phases"] == 3

    # Another mode: three phases (it is already); a phase set by someone else is left alone.
    hass.states.async_set("switch.test_force_single_phase", "on")
    await runner.async_set_mode("now")
    await _tick(hass, freezer, 700)
    assert peblar.writes.count(("phase", False)) == 1


async def test_shadow_mode_plans_but_switches_nothing(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    switch = next(e.entity_id for e in er.async_get(hass).entities.values() if e.unique_id.endswith("_shadow"))
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch}, blocking=True)
    assert hass.states.get(switch).state == "on"  # type: ignore[union-attr]
    peblar.register()  # the fake takes over switch.turn_on, so after the shadow switch

    peblar.plug_in()
    await _tick(hass, freezer)
    assert len(zephyr.requests) == 1 and runner.target_w == 6900  # planned and shown
    assert peblar.writes == [] and runner.as_dict()["shadow"] is True  # nothing switched
    await _tick(hass, freezer, 60)
    assert peblar.writes == [] and runner.reason != "other_captain"

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    assert (await client.receive_json())["event"]["shadow"] is True
    await client.send_json_auto_id({"type": "zephyr_control/shadow", "shadow": False})
    while (msg := await client.receive_json()).get("type") != "result":
        pass
    assert msg["success"] and hass.states.get(switch).state == "off"  # type: ignore[union-attr]
    await _tick(hass, freezer)
    assert peblar.writes == [("current", 10), ("switch", True)]  # Control takes over again
    await _tick(hass, freezer, 5)
    assert hass_storage["zephyr_control.settings"]["data"] == {"shadow": False}


async def test_a_charger_with_unusable_settings_is_shown_not_dropped(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> None:
    """Settings Control cannot use (here: no current entity): a repair and an entry in the panel, not just a log line."""
    from homeassistant.helpers import issue_registry as ir

    Zephyr(hass, ALL)
    broken = {k: v for k, v in PEBLAR.items() if k not in ("current_entity", "charge_switch")}
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(data=broken, subentry_type=SUBENTRY_CHARGER, title="Laadpaal", unique_id=None, subentry_id="01BROKEN")
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.chargers == {}
    issue = ir.async_get(hass).async_get_issue(DOMAIN, "charger_unusable_01BROKEN")
    assert issue is not None and issue.translation_placeholders == {"name": "Laadpaal", "error": "charger_entities_required"}
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "zephyr_control/subscribe"})
    await client.receive_json()
    data = (await client.receive_json())["event"]
    assert data["unusable"] == [{"id": "01BROKEN", "name": "Laadpaal", "kind": "charger", "error": "charger_entities_required"}]


async def test_an_idle_charger_sends_the_panel_nothing_new(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Nothing changes, so no new snapshot: the latest *ready by* moved every step, and the panel redrew every 10 s."""
    from homeassistant.helpers.dispatcher import async_dispatcher_connect

    from custom_components.zephyr_control.const import SIGNAL_UPDATE

    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    await _setup(hass)
    peblar.register()
    await _tick(hass, freezer)
    sent: list[int] = []
    async_dispatcher_connect(hass, SIGNAL_UPDATE, lambda: sent.append(1))
    for _ in range(12):
        await _tick(hass, freezer)
    assert len(sent) <= 2  # at most a quarter boundary


async def test_not_before_for_this_session(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """*Not before*: ZEPHYR plans from that moment; for this session only, before *ready by*."""
    hass.config.language = "nl"
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    client = await hass_ws_client(hass)
    peblar.plug_in()
    await _tick(hass, freezer)
    assert "earliest" not in zephyr.requests[-1]

    # Relative to now: a fixed hour tomorrow can lie past the end of the plan (refused, too far).
    start = (dt_util.now() + timedelta(hours=1)).replace(minute=0, second=0, microsecond=0)
    ready = start + timedelta(hours=8)
    goal = {"type": "zephyr_control/charger_goal", "charger_id": CID, "ready_by": ready.strftime("%Y-%m-%dT%H:%M")}
    await client.send_json_auto_id({**goal, "not_before": start.strftime("%Y-%m-%dT%H:%M")})
    assert (await client.receive_json())["success"]
    assert dt_util.parse_datetime(zephyr.requests[-1]["earliest"]) == start
    assert runner.as_dict()["not_before"] == start.isoformat()
    assert runner.session is not None and runner.session.from_store(runner.session.as_store()).not_before == runner.session.not_before  # type: ignore[union-attr]

    # Left out: unchanged. After *ready by*: refused.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "goal": 12})
    assert (await client.receive_json())["success"] and dt_util.parse_datetime(zephyr.requests[-1]["earliest"]) == start
    after = (ready + timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M")
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "not_before": after})
    error = (await client.receive_json())["error"]
    assert error["code"] == "not_before_after_ready_by" and error["message"].startswith("Niet laden vóór")

    # Null clears it.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "not_before": None})
    assert (await client.receive_json())["success"]
    assert "earliest" not in zephyr.requests[-1] and runner.as_dict()["not_before"] is None


async def test_replans_only_at_the_start_of_a_quarter(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """A plan asked halfway a quarter gets that quarter at a lower power (and under the minimum, off).

    Charging itself is no reason to ask again: the plan already counts on it. Control asks again
    at the start of each next quarter, where the whole quarter is ahead.
    """
    freezer.move_to("2026-12-21 10:07:00+00:00")
    zephyr = Zephyr(hass, ALL, power_w=11040)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass)
    peblar.register()
    peblar.plug_in()
    await _tick(hass, freezer)
    assert len(zephyr.requests) == 1  # plugged in: a plan at once

    # Charging 1.5 kWh in the rest of the quarter: no new plan before 10:15.
    peblar.plug_in(charging_w=11040)
    for kwh in ("0.5", "1.0", "1.5"):
        hass.states.async_set("sensor.test_session_energy", kwh, {"unit_of_measurement": "kWh"})
        await _tick(hass, freezer, 120)
    assert dt_util.utcnow().minute == 13 and len(zephyr.requests) == 1

    # The next quarter: the plan for what is left.
    await _tick(hass, freezer, 125)
    assert len(zephyr.requests) == 2 and zephyr.requests[1]["energy_kwh"] == runner.remaining_kwh()
    await _tick(hass, freezer, 60)
    assert len(zephyr.requests) == 2  # once per quarter


async def test_goal_without_a_car_is_for_the_next_session(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Set without a car: the next session takes *ready by*, the goal, *not before* and the current, once."""
    await hass.config.async_set_time_zone("Europe/Amsterdam")
    freezer.move_to("2026-12-23 15:00:00+00:00")  # 16:00 local
    zephyr = Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass)
    peblar.register()
    local = dt_util.get_default_time_zone()
    ready = datetime(2026, 12, 24, 7, 0, tzinfo=local)
    await runner.async_set_goal(ready_by=ready, target=12, not_before=datetime(2026, 12, 23, 20, 0), fixed_a=10)
    nxt = runner.as_dict()["next"]
    assert nxt["goal"] == 12 and nxt["fixed_current"] == 10 and nxt["not_before"].startswith("2026-12-23T20:00")
    # *Not before* after *ready by*: refused, also without a car.
    with pytest.raises(HomeAssistantError) as refused:
        await runner.async_set_goal(not_before=datetime(2026, 12, 24, 8, 0))
    assert refused.value.translation_key == "not_before_after_ready_by"

    # Plugged in later than *not before*: charge now, until the known *ready by*; the goal is used once.
    freezer.move_to("2026-12-23 20:30:00+00:00")
    peblar.plug_in()
    await _tick(hass, freezer)
    view = runner.as_dict()
    assert view["goal"] == 12 and view["fixed_current"] == 10 and view["not_before"] is None and view["next"] is None
    assert dt_util.parse_datetime(view["ready_by"]) == ready
    request = zephyr.requests[-1]
    assert "earliest" not in request and request["max_w"] == request["min_w"] == 10 * 230 * 3


async def test_fixed_current_for_this_session(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory
) -> None:
    """A fixed current: ZEPHYR plans with exactly that, the charger gets it, and the grid can still take it lower."""
    zephyr = Zephyr(hass, ALL, power_w=6900)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass)
    peblar.register()
    client = await hass_ws_client(hass)
    peblar.plug_in()
    await _tick(hass, freezer)
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "fixed_current": 10})
    assert (await client.receive_json())["success"]
    await _tick(hass, freezer)
    assert zephyr.requests[-1]["max_w"] == zephyr.requests[-1]["min_w"] == 6900
    assert float(hass.states.get("number.test_charge_limit").state) == 10  # type: ignore[union-attr]

    # More than the settings allow: the settings stay the limit.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "fixed_current": 40})
    assert (await client.receive_json())["success"]
    assert runner.fixed_a() == runner.charger.max_a

    # Null: back to the range of the settings.
    await client.send_json_auto_id({"type": "zephyr_control/charger_goal", "charger_id": CID, "fixed_current": None})
    assert (await client.receive_json())["success"] and runner.fixed_a() is None
    assert zephyr.requests[-1]["min_w"] == runner.charger.min_a * 230 * 3


async def test_a_suspended_car_is_woken_once(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """*Now* with the switch on and the car *suspended* (a finished session): off and on again, once."""
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000")
    runner = await _setup(hass)
    peblar.register()
    hass.states.async_set("switch.test_charge", "on")  # allowed already, as after the last session
    peblar.plug_in()  # suspended: the car takes nothing
    await runner.async_set_mode("now")
    await _tick(hass, freezer)
    peblar.writes.clear()
    for _ in range(32):  # past the 5 minutes of waiting (each tick 10 s: also past the pause)
        await _tick(hass, freezer)
    assert [w for w in peblar.writes if w[0] == "switch"] == [("switch", False), ("switch", True)]
    assert runner.blocked is None  # Control's own hand, not another captain
    # Still suspended after the wake: not again this session.
    peblar.writes.clear()
    for _ in range(32):
        await _tick(hass, freezer)
    assert [w for w in peblar.writes if w[0] == "switch"] == []


async def test_a_plan_under_controls_own_id_is_cleared(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """ZEPHYR knows the charger as the user's consumer: a plan under Control's own id must not stay (planned twice)."""
    zephyr = Zephyr(hass, ALL, known_load="airco")  # ZEPHYR's id of the user's own consumer
    Peblar(hass).register()
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass, {**PEBLAR, "energy_entity": "sensor.test_lifetime"})
    assert runner.load == "airco" and zephyr.cleared == ["control_ev"]


async def test_a_cloud_charger_carries_out_a_command_late(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """A cloud charger shows the old value again while the command is on its way (myenergi: up to 5 min).

    That is not another captain; a command still not carried out after 6 minutes is sent again.
    """
    Zephyr(hass, ALL)
    peblar = Peblar(hass)
    hass.states.async_set("sensor.zephyr_grid_headroom", "9000")
    runner = await _setup(hass)
    peblar.register()
    runner.cloud = True
    peblar.plug_in(charging_w=6900)  # the car takes power (no wake in between)
    await _tick(hass, freezer)
    assert ("current", 10) in peblar.writes

    # ~25 s later the cloud puts the old value back, and keeps it a few minutes.
    await _tick(hass, freezer, 25)
    hass.states.async_set("number.test_charge_limit", "6")
    for _ in range(25):  # ~4 minutes
        await _tick(hass, freezer)
    assert runner.state != "blocked" and runner.as_dict()["reason"] != "other_captain"

    # Still not carried out after 6 minutes: Control sends it again, and does not let go.
    peblar.writes.clear()
    for _ in range(12):
        await _tick(hass, freezer)
    assert ("current", 10) in peblar.writes and runner.as_dict()["reason"] != "other_captain"

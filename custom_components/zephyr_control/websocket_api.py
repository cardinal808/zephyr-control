"""Control's websocket API for its panel (SPEC-zephyr-control C8, OPDRACHT-control-api-panel).

The panel talks only to Control, never to ZEPHYR:

- ``zephyr_control/subscribe``: everything the panel shows, at once and again after every change
  (a run, the plan, the link, the set of appliances, the EV charger). Small enough to resend whole.
- ``zephyr_control/plan_preview``: ZEPHYR's proposal for the dialog *Plan*, without fixing it.
- ``zephyr_control/plan``, ``start_now``, ``cancel``: the same as the buttons.

Costs, the chosen start, the profile and the preview come from ZEPHYR's contract; while ZEPHYR does
not offer them they are null and the preview answers ``preview_unsupported`` (Control never estimates).
Errors carry a translation key, and their message is already in the language of Home Assistant.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import datetime, time, timedelta
from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol
from homeassistant.components.websocket_api import async_register_command
from homeassistant.components.websocket_api.connection import ActiveConnection
from homeassistant.components.websocket_api.decorators import async_response, require_admin, websocket_command
from homeassistant.components.websocket_api.messages import event_message
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .charger_runner import UNCHANGED
from .const import DOMAIN, LOGGER, SIGNAL_UPDATE, ZEPHYR
from .consumers import async_get_appliances
from .importer import async_candidates, async_take_over_one

if TYPE_CHECKING:
    from . import ZephyrControlConfigEntry
    from .charger_runner import ChargerRunner
    from .runner import ApplianceRunner

HORIZON: Final = timedelta(hours=24)
_REGISTERED: Final = f"{DOMAIN}_websocket"


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Once per Home Assistant run (a reload of the entry keeps them)."""
    if hass.data.get(_REGISTERED):
        return
    hass.data[_REGISTERED] = True
    for command in (
        ws_subscribe,
        ws_plan_preview,
        ws_plan,
        ws_start_now,
        ws_cancel,
        ws_charger_mode,
        ws_charger_goal,
        ws_charger_car,
        ws_charger_accept_power,
        ws_plan_view,
        ws_climate_mode,
        ws_climate_avoid,
        ws_climate_rules,
        ws_climate_turn_on,
        ws_shadow,
        ws_candidates,
        ws_take_over,
        ws_diagnostics,
    ):
        async_register_command(hass, command)


def _entry(hass: HomeAssistant) -> ZephyrControlConfigEntry | None:
    """The loaded entry; also while it finishes its setup, so the update at the end of a reload is sent."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry
        if entry.state is ConfigEntryState.SETUP_IN_PROGRESS and getattr(entry, "runtime_data", None) is not None:
            return entry
    return None


def _iso(value: datetime | None) -> str | None:
    return dt_util.as_local(value).isoformat() if value else None


def _unavailable(hass: HomeAssistant, entity_id: str | None) -> bool:
    state = hass.states.get(entity_id) if entity_id else None
    return state is None or state.state == STATE_UNAVAILABLE


def _appliance(runner: ApplianceRunner) -> dict[str, Any]:
    a = runner.appliance
    plan = runner.plan
    has_profile = plan.get("kwh") is not None or plan.get("minutes") is not None
    return {
        "id": a.id,
        "name": a.name,
        "kind": a.kind,
        "mode": a.mode,
        "state": runner.state,
        "reason": runner.reason,
        "by": runner.by,
        "done_by": a.done_by.strftime("%H:%M") if a.done_by else None,
        "planned_start": _iso(runner.planned_start),
        "planned_finish": _iso(runner.planned_finish),
        "window_start": _iso(runner.window_start),
        "window_end": _iso(runner.window_end),
        "start_deadline": _iso(runner.deadline) if runner.state in ("waiting", "failed") else None,
        "started_at": _iso(runner.started_at),
        "last_finished": _iso(runner.last_finished),
        "power_w": runner.adapter.power_w(),
        # The start (a button of the brand) unavailable: often *remote start* is off on the appliance.
        "start_unavailable": bool(a.start_entity) and _unavailable(runner.hass, a.start_entity),
        "cost_eur": plan.get("cost"),
        "cost_now_eur": plan.get("cost_now"),
        "solar_share": plan.get("solar_share"),
        "runs": [runner._run_out(r) for r in runner.runs],
        "profile": (
            {
                "duration_min": round(plan["minutes"]) if plan.get("minutes") is not None else None,
                "energy_kwh": plan.get("kwh"),
            }
            if has_profile
            else None
        ),
    }


def snapshot(entry: ZephyrControlConfigEntry) -> dict[str, Any]:
    """Everything the panel shows."""
    runtime = entry.runtime_data
    now = dt_util.now()
    runners = sorted(runtime.runners.values(), key=lambda r: r.appliance.name.lower())
    return {
        "unusable": [
            {"id": sid, "name": entry.subentries[sid].title, "kind": "charger", "error": why}
            for sid, why in runtime.unusable_chargers.items()
            if sid in entry.subentries
        ],
        "link": {"state": runtime.link.state, "zephyr_version": runtime.link.zephyr_version},
        "shadow": runtime.shadow.on,
        "now": now.isoformat(),
        "horizon_end": (now + HORIZON).isoformat(),
        "timeline": runtime.overview.as_list(dt_util.utcnow(), dt_util.utcnow() + HORIZON),
        "battery_now": _battery_now(runtime.link.hass, runtime),
        "log": runtime.log.as_list(),
        "today": runtime.log.today(),
        "appliances": [_appliance(r) for r in runners],
        "chargers": [{"id": c.charger.id, "name": c.charger.name, **c.as_dict()} for c in runtime.chargers.values()],
        "cars": [car.as_dict() for car in runtime.cars.values()],
        "evcc": [{"id": e.source.id, "name": e.source.name, **e.as_dict()} for e in runtime.evcc.values()],
        "climates": [{"id": c.climate.id, "name": c.climate.name, **c.as_dict()} for c in runtime.climates.values()],
    }


async def _send_error(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg_id: int,
    key: str,
    fallback: str,
    placeholders: dict[str, str] | None = None,
) -> None:
    """An error with Control's translation key and the message in the language of Home Assistant."""
    texts = await async_get_translations(hass, hass.config.language, "exceptions", [DOMAIN])
    template = texts.get(f"component.{DOMAIN}.exceptions.{key}.message")
    try:
        message = template.format(**(placeholders or {})) if template else fallback
    except (KeyError, IndexError, ValueError):
        message = fallback
    connection.send_error(msg_id, key, message, translation_key=key, translation_domain=DOMAIN, translation_placeholders=placeholders)


def _not_loaded(hass: HomeAssistant, connection: ActiveConnection, msg_id: int) -> None:
    hass.async_create_task(_send_error(hass, connection, msg_id, "not_loaded", "ZEPHYR Control is not loaded"))


@websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    if _entry(hass) is None:
        _not_loaded(hass, connection, msg["id"])
        return

    @callback
    def send() -> None:
        entry = _entry(hass)
        if entry is not None:
            connection.send_message(event_message(msg["id"], snapshot(entry)))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATE, send)
    connection.send_result(msg["id"])
    send()


_TIME: Final = vol.All(str, vol.Match(r"^\d{1,2}:\d{2}(:\d{2})?$"))
_PLAN_FIELDS: Final[dict[str | vol.Marker, Any]] = {
    vol.Required("appliance_id"): str,
    vol.Optional("earliest"): vol.Any(None, _TIME),
    vol.Optional("done_by"): vol.Any(None, _TIME),
    vol.Optional("runs", default=1): vol.All(int, vol.Range(min=1, max=5)),
}


def _time(value: str | None) -> time | None:
    if not value:
        return None
    parts = [int(p) for p in value.split(":")]
    return time(parts[0], parts[1])


def _date_time(value: Any) -> str:
    """A date and time for *ready by* (``2026-12-19T07:00``, optionally with seconds and a zone)."""
    if not isinstance(value, str) or "T" not in value or dt_util.parse_datetime(value) is None:
        raise vol.Invalid("expected a date and time")
    return value


def _ready_by(value: str | None) -> time | datetime | None:
    """A time (its next moment) or a date and time (that moment, local when without a zone)."""
    if value and "T" in value:
        return dt_util.parse_datetime(value)
    return _time(value)


async def _run(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    action: Callable[[ApplianceRunner], Awaitable[Any]],
) -> None:
    """Find the appliance, do the action, and answer: its result, or an error the panel can translate."""
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    runner = entry.runtime_data.runners.get(msg["appliance_id"])
    if runner is None:
        await _send_error(hass, connection, msg["id"], "unknown_appliance", "Unknown appliance")
        return
    try:
        result = await action(runner)
    except HomeAssistantError as err:
        if err.translation_domain == DOMAIN and err.translation_key:
            await _send_error(hass, connection, msg["id"], err.translation_key, str(err), err.translation_placeholders)
        else:
            connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_command({vol.Required("type"): f"{DOMAIN}/plan_preview", **_PLAN_FIELDS})
@async_response
async def ws_plan_preview(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda r: r.async_preview(_time(msg.get("earliest")), _time(msg.get("done_by")), msg["runs"]))


@websocket_command({vol.Required("type"): f"{DOMAIN}/plan", **_PLAN_FIELDS})
@async_response
async def ws_plan(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda r: r.async_plan(_time(msg.get("earliest")), _time(msg.get("done_by")), msg["runs"]))


@websocket_command({vol.Required("type"): f"{DOMAIN}/start_now", vol.Required("appliance_id"): str})
@async_response
async def ws_start_now(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda r: r.async_start_now())


@websocket_command({vol.Required("type"): f"{DOMAIN}/cancel", vol.Required("appliance_id"): str})
@async_response
async def ws_cancel(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda r: r.async_cancel())


# --- the EV charger (C4, OPDRACHT-control-api-laadpaal) -------------------------------------------


async def _run_charger(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    action: Callable[[ChargerRunner], Awaitable[Any]],
) -> None:
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    runner = entry.runtime_data.chargers.get(msg["charger_id"])
    if runner is None:
        await _send_error(hass, connection, msg["id"], "unknown_charger", "Unknown charger")
        return
    try:
        await action(runner)
    except HomeAssistantError as err:
        if err.translation_domain == DOMAIN and err.translation_key:
            await _send_error(hass, connection, msg["id"], err.translation_key, str(err), err.translation_placeholders)
        else:
            connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"])


@websocket_command({vol.Required("type"): f"{DOMAIN}/charger_mode", vol.Required("charger_id"): str, vol.Required("mode"): str})
@async_response
async def ws_charger_mode(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _run_charger(hass, connection, msg, lambda r: r.async_set_mode(msg["mode"]))


@websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/charger_goal",
        vol.Required("charger_id"): str,
        vol.Optional("ready_by"): vol.Any(None, _TIME, _date_time),
        vol.Optional("goal"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=200))),
        vol.Optional("not_before"): vol.Any(None, _date_time),
        vol.Optional("fixed_current"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=80))),
        vol.Optional("clear_next"): bool,
    }
)
@async_response
async def ws_charger_goal(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """*Ready by* (a time, or a date and time for this session), the goal, *not before* and a fixed
    current together: one new plan for all. Without a car: for the next session (*clear_next* forgets it)."""
    # *not_before*: a date and time for this session only; null clears it; left out: unchanged.
    not_before = dt_util.parse_datetime(msg["not_before"]) if msg.get("not_before") else (None if "not_before" in msg else UNCHANGED)
    await _run_charger(
        hass,
        connection,
        msg,
        lambda r: r.async_set_goal(
            ready_by=_ready_by(msg.get("ready_by")),
            target=msg.get("goal"),
            not_before=not_before,
            fixed_a=msg.get("fixed_current", UNCHANGED),
            clear_next=bool(msg.get("clear_next")),
        ),
    )


@websocket_command(
    {vol.Required("type"): f"{DOMAIN}/charger_car", vol.Required("charger_id"): str, vol.Required("car_id"): vol.Any(None, str)}
)
@async_response
async def ws_charger_car(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The car at this charger for this session (C9)."""
    await _run_charger(hass, connection, msg, lambda r: r.async_set_car(msg["car_id"]))


@websocket_command({vol.Required("type"): f"{DOMAIN}/charger_accept_power", vol.Required("charger_id"): str})
@async_response
async def ws_charger_accept_power(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """A charger the car's app steers: take over the measured power (C9, B4)."""
    await _run_charger(hass, connection, msg, lambda r: r.async_accept_power())


def _battery_now(hass: HomeAssistant, runtime: Any) -> dict[str, Any] | None:
    """The home battery now, from ZEPHYR's grid room (feature grid_headroom): power (+ charging) and, if given, the SOC."""
    if not runtime.link.has("grid_headroom"):
        return None
    state = hass.states.get("sensor.zephyr_grid_headroom")
    if state is None:
        return None
    power, soc = state.attributes.get("battery_w"), state.attributes.get("battery_soc")
    number = (int, float)
    return {
        "power_kw": round(power / 1000, 2) if isinstance(power, number) and not isinstance(power, bool) else None,
        "soc": soc if isinstance(soc, number) and not isinstance(soc, bool) else None,
    }


# --- ZEPHYR's view "Prices and plan" (C8, OPDRACHT-control-api-plan-view) ------------------------

PLAN_VIEW_CACHE: Final = timedelta(seconds=30)
_PLAN_VIEW: Final = f"{DOMAIN}_plan_view"


@websocket_command({vol.Required("type"): f"{DOMAIN}/plan_view"})
@async_response
async def ws_plan_view(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """ZEPHYR's ``get_plan_view`` passed on unchanged, at most every 30 s; null when ZEPHYR has none."""
    if _entry(hass) is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    connection.send_result(msg["id"], await async_plan_view(hass))


async def async_plan_view(hass: HomeAssistant) -> Any:
    """Through the contract only (the action), never ZEPHYR's own websocket."""
    cached = hass.data.get(_PLAN_VIEW)
    now = dt_util.utcnow()
    if cached is not None and now - cached[0] < PLAN_VIEW_CACHE:
        return cached[1]
    view: Any = None
    if hass.services.has_service(ZEPHYR, "get_plan_view"):
        try:
            view = await hass.services.async_call(ZEPHYR, "get_plan_view", {}, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.debug("ZEPHYR's plan view is not there: %s", err)
            view = None
    hass.data[_PLAN_VIEW] = (now, view)
    return view


# --- heating and cooling (C6, OPDRACHT-control-api-klimaat) -------------------------------------


@websocket_command({vol.Required("type"): f"{DOMAIN}/climate_mode", vol.Required("climate_id"): str, vol.Required("mode"): str})
@async_response
async def ws_climate_mode(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The boost mode of an airco, heat pump or boiler: plan, solar, shadow, off (as the select *Boost mode*)."""
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    runner = entry.runtime_data.climates.get(msg["climate_id"])
    if runner is None:
        await _send_error(hass, connection, msg["id"], "unknown_climate", "Unknown heating or cooling device")
        return
    try:
        await runner.async_set_mode(msg["mode"])
    except HomeAssistantError as err:
        if err.translation_domain == DOMAIN and err.translation_key:
            await _send_error(hass, connection, msg["id"], err.translation_key, str(err), err.translation_placeholders)
        else:
            connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"])


async def _run_climate(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any], action: Any) -> None:
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    runner = entry.runtime_data.climates.get(msg["climate_id"])
    if runner is None:
        await _send_error(hass, connection, msg["id"], "unknown_climate", "Unknown heating or cooling device")
        return
    try:
        await action(runner)
    except HomeAssistantError as err:
        if err.translation_domain == DOMAIN and err.translation_key:
            await _send_error(hass, connection, msg["id"], err.translation_key, str(err), err.translation_placeholders)
        else:
            connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"])


@websocket_command({vol.Required("type"): f"{DOMAIN}/climate_avoid", vol.Required("climate_id"): str, vol.Required("avoid"): bool})
@async_response
async def ws_climate_avoid(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The setting *off at expensive moments* (C6d)."""
    await _run_climate(hass, connection, msg, lambda r: r.async_set_avoid(msg["avoid"]))


@websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/climate_rules",
        vol.Required("climate_id"): str,
        vol.Optional("off_at"): vol.Any(None, str),
        vol.Optional("avoid"): bool,
        vol.Optional("solar"): bool,
    }
)
@async_response
async def ws_climate_rules(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """An airco's rules: ``off_at`` (``HH:MM`` or null), ``avoid`` (off while expensive), ``solar`` (only on solar)."""
    await _run_climate(
        hass,
        connection,
        msg,
        lambda r: r.async_set_rules(msg.get("off_at", ...), msg.get("avoid"), msg.get("solar")),
    )


@websocket_command({vol.Required("type"): f"{DOMAIN}/climate_turn_on", vol.Required("climate_id"): str})
@async_response
async def ws_climate_turn_on(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The user switches the airco on again after Control left it off: the mode and setpoint from before."""
    await _run_climate(hass, connection, msg, lambda r: r.async_turn_on())


# --- shadow mode for all devices ----------------------------------------------------------------


@websocket_command({vol.Required("type"): f"{DOMAIN}/shadow", vol.Required("shadow"): bool})
@async_response
async def ws_shadow(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Shadow mode for all devices: plan everything, switch nothing (as the switch *Shadow mode*)."""
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    entry.runtime_data.shadow.set(msg["shadow"])
    connection.send_result(msg["id"])


# --- take over from ZEPHYR, one by one --------------------------------------------------------


@websocket_command({vol.Required("type"): f"{DOMAIN}/candidates"})
@async_response
async def ws_candidates(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """ZEPHYR's planned appliances not in Control yet, with what Control would use (or why not)."""
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    appliances = await async_get_appliances(hass, entry.runtime_data.link.has("list_appliances"))
    connection.send_result(msg["id"], {"appliances": await async_candidates(hass, entry, appliances or [])})


@require_admin  # adds a device to the configuration
@websocket_command({vol.Required("type"): f"{DOMAIN}/take_over", vol.Required("appliance_id"): str})
@async_response
async def ws_take_over(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Take one planned appliance of ZEPHYR over, in mode *shadow* (the button *Take over*)."""
    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    appliances = await async_get_appliances(hass, entry.runtime_data.link.has("list_appliances")) or []
    appliance = next((a for a in appliances if a.get("appliance_id") == msg["appliance_id"]), None)
    if appliance is None:
        await _send_error(hass, connection, msg["id"], "unknown_appliance", "Unknown appliance")
        return
    try:
        subentry_id = await async_take_over_one(hass, entry, appliance)
    except ValueError as err:
        key = str(err.args[0])
        await _send_error(hass, connection, msg["id"], key, key)
        return
    connection.send_result(msg["id"], {"subentry_id": subentry_id})


# --- diagnostics for the panel's button ------------------------------------------------------


@websocket_command({vol.Required("type"): f"{DOMAIN}/diagnostics"})
@require_admin
@async_response
async def ws_diagnostics(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The diagnostics, as *Download diagnostics* gives them (no names, entities or addresses), for the button."""
    from .diagnostics import async_get_config_entry_diagnostics

    entry = _entry(hass)
    if entry is None:
        await _send_error(hass, connection, msg["id"], "not_loaded", "ZEPHYR Control is not loaded")
        return
    stamp = dt_util.now().strftime("%Y-%m-%d_%H%M")
    connection.send_result(
        msg["id"],
        {
            "filename": f"{DOMAIN}-diagnostics-{stamp}.json",
            "download_url": f"/api/diagnostics/config_entry/{entry.entry_id}",
            "data": await async_get_config_entry_diagnostics(hass, entry),
        },
    )

"""The EV charger follows ZEPHYR's plan (SPEC-zephyr-control C4).

A **session** starts when a car is plugged in, with the default goal (ready by, kWh or %) that
the user can change for this session. Per mode:

- **plan**: Control asks ZEPHYR (``plan_flexible``, load ``control_ev``) for the kWh still needed
  before *ready by*; ZEPHYR places it in the cheapest quarters, within the grid room and together
  with the batteries (which do not feed the car, D7). Control charges in its blocks, at their power.
  It asks again every 15 minutes with what is still needed, and follows ``zephyr_plan_changed``.
- **solar** (C5): ZEPHYR is told the need with ``source: solar_only`` (so it plans the batteries
  around it), and Control follows the live ``sensor.zephyr_solar_surplus``: the power the car draws
  now plus the surplus, in whole amperes, at least the minimum. It starts once there is enough for a
  minute and stops after two minutes below the minimum (clouds should not switch it on and off).
  Without that sensor (an older ZEPHYR) it charges in ZEPHYR's solar blocks.
  With a phase switch (Peblar *Force single phase*) a three-phase charger goes to **one phase**
  when the surplus stays below the three-phase minimum for five minutes (so it can start at about
  1.4 kW instead of 4.1 kW), and back to three when there is clearly enough for five minutes; at
  most once per ten minutes, and always paused while switching. Other modes use three phases.
- **now**: charge at full power until the car stops, ignoring the plan.
- **off**: do not charge.

**The grid comes first:** every 10 s, and within a second of every change of
``sensor.zephyr_grid_headroom``, the power is capped at what the car draws now plus the room ZEPHYR
reports. Without that room (ZEPHYR gone, older, unavailable) Control charges at the minimum only.
A charger that balances its load against the grid connection itself (setting *balances load
itself*) is left alone by the grid: Control neither lowers nor stops it for the grid room, the
charger itself keeps the connection safe. Plan, sun and mode still decide what Control asks.

**One captain (D6):** while the charger follows its own smart charging (Peblar not *Default*), or
someone else changed the switch or the current Control set, Control writes nothing until the user
picks a mode again. Found EVCC: the first mode is *off*.

**A charger in the cloud** (its integration polls a cloud service): a warning in *Repairs*, because
the grid cannot be followed within seconds then.

**A car that does not resume** after a pause (some cars sleep): after 5 minutes with the charger
on but no power, a notification, and the plan is asked again without pauses. A charger with only a
switch, or one where a car is assumed to be there: the car is **full or absent** then, the session
is done (no fault).

**More chargers and cars (C9):** each charger has its own load in ZEPHYR; only one raises its power
on the shared grid room at a time (grid_share.py). The car of a session comes from the user's list
(cars.py): its battery, its state of charge, what it draws. A charger the car's **app** steers
(*external*) is only read: its planned window goes to ZEPHYR as fixed blocks, and Control shows the
cheapest window to set in the app instead (external.py).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import datetime, time, timedelta
from typing import Any, Final

from homeassistant.components import persistent_notification
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event, async_track_time_interval
from homeassistant.helpers.translation import async_get_translations
from homeassistant.loader import IntegrationNotFound, async_get_integration
from homeassistant.util import dt as dt_util

from .activity_log import ActivityLog
from .cars import Car
from .charger_adapters import CHARGING_W, ChargerAdapter, charger_adapter_for
from .chargers import Charger
from .const import (
    AUTOMATION_NOT_FOLLOWING,
    CHARGE_BY_BUTTONS,
    CHARGE_BY_SELECT,
    CHARGE_MODES,
    CHARGE_NOW,
    CHARGE_OFF,
    CHARGE_PLAN,
    CHARGE_SOLAR,
    DEFAULT_EXTERNAL_W,
    DOMAIN,
    EV_BLOCKED,
    EV_CHARGING,
    EV_CONNECTED,
    EV_DONE,
    EV_IDLE,
    EVENT_CONTROL_STATE,
    EVENT_PLAN_FEEDBACK,
    EXTERNAL_CAPTAIN,
    FULL_OR_ABSENT,
    LOAD_EV,
    LOGGER,
    PHASE_LINES,
    REQUEST_CHARGE,
    REQUEST_OFF,
    REQUEST_SOLAR,
    SIGNAL_UPDATE,
    VOLTAGE,
    ZEPHYR,
)
from .consumers import check_consumer
from .counters import check_counter
from .external import ExternalCharger
from .grid_share import GridShare
from .link import ZephyrLink
from .overview import Overview
from .registered import Registrations
from .shadow import Shadow
from .zephyr_fields import async_clear_old_plan, sets_breaker

LOOP: Final = timedelta(seconds=10)
READY_BY_ALWAYS: Final = timedelta(days=1)
"""*Ready by* within a day may always be set, also beyond ZEPHYR's plan (as a time alone lands)."""
RESUME_WAIT: Final = timedelta(minutes=5)
WAKE_PAUSE: Final = 5
"""Seconds off when Control wakes a suspended car: the switch off, then on again (once a session)."""
NOT_FOLLOWING_OFF: Final = timedelta(minutes=2)
"""Automation (#58): still charging this long after the request went off is not following."""
"""On, but no power for this long while charging is wanted: the car does not resume."""
OFF_BEFORE_ON: Final = timedelta(seconds=60)
"""After switching off, wait this long before switching on again (fewer starts and stops)."""
FOREIGN_AFTER: Final = timedelta(seconds=15)
"""A change of the switch or current this long after Control's own write is someone else's."""
CLOUD_FOREIGN_AFTER: Final = timedelta(minutes=6)
"""The same for a charger in the cloud. myenergi, for one, shows the new value at once, puts the old one
back ~25 s later and carries the command out only after up to 5 minutes (measured by a user): within
this time a change is Control's own command on its way, not another captain."""
HEADROOM: Final = "sensor.zephyr_grid_headroom"
SURPLUS: Final = "sensor.zephyr_solar_surplus"
SOLAR_START_AFTER: Final = timedelta(minutes=1)
"""Enough surplus for the minimum current this long: start."""
SOLAR_STOP_AFTER: Final = timedelta(minutes=2)
"""Below the minimum this long: stop."""
SOLAR_MARGIN_W: Final = 200
PHASE_AFTER: Final = timedelta(minutes=5)
"""The surplus stays on the other side of the three-phase minimum this long: switch phases."""
PHASE_MARGIN_W: Final = 500
"""Back to three phases only with this much more than the three-phase minimum."""
PHASE_EVERY: Final = timedelta(minutes=10)
"""At most one phase switch per this long (the car and the contactors do not like more)."""
"""Start only with this much more than the minimum, so a small dip does not stop it at once."""
PLAN_CHANGED: Final = "zephyr_plan_changed"

OTHER_CAPTAIN: Final = "other_captain"
EVCC_FOUND: Final = "evcc_found"
NO_HEADROOM: Final = "no_headroom"
GRID_LIMIT: Final = "grid_limit"
NOT_REACHABLE: Final = "not_reachable"
NO_SURPLUS: Final = "no_surplus"


def _utc(at: datetime) -> datetime:
    """A moment in UTC; naive means local time."""
    return dt_util.as_utc(at if at.tzinfo else at.replace(tzinfo=dt_util.get_default_time_zone()))


def _int(value: Any) -> int | None:
    try:
        return int(value) if value is not None else None
    except (TypeError, ValueError):
        return None


UNCHANGED: Final = object()
"""``async_set_goal``: leave *not before* as it is."""


def _parse(value: Any) -> datetime | None:
    if not value:
        return None
    parsed = dt_util.parse_datetime(str(value))
    return dt_util.as_utc(parsed) if parsed is not None else None


def _quarter(at: datetime) -> datetime:
    """The start of the quarter ``at`` is in."""
    return at.replace(minute=at.minute - at.minute % 15, second=0, microsecond=0)


def _next(at: time, after: datetime | None = None) -> datetime:
    base = dt_util.as_local(after) if after is not None else dt_util.now()
    target = base.replace(hour=at.hour, minute=at.minute, second=0, microsecond=0)
    if target <= base:
        target += timedelta(days=1)
    return target


@dataclass
class Session:
    """One plug-in: its goal, what is planned and what is charged."""

    connected_at: datetime
    ready_by: datetime
    target: float
    """kWh to add (without a SOC sensor) or the % to reach (with one)."""
    charged_kwh: float = 0.0
    session_start_kwh: float | None = None
    blocks: list[dict[str, Any]] = field(default_factory=list)
    planned_kwh: float | None = None
    cost: float | None = None
    reachable: bool | None = None
    planned_at: datetime | None = None
    asked_kwh: float | None = None
    continuous: bool = False
    """The car did not resume after a pause: ask for one run without pauses."""
    warned: list[str] = field(default_factory=list)
    finished_at: datetime | None = None
    """When the goal was reached (for *last session*)."""
    spent_eur: float | None = 0.0
    """What the charged kWh cost at ZEPHYR's quarter prices; None when a price was missing."""
    started_logged: bool = False
    car_id: str | None = None
    full: bool = False
    """The car stopped taking power (full, or no car on a charger without *car connected*)."""
    wanted_by: datetime | None = None
    """The departure from the week beyond what ZEPHYR can plan now: *ready by* moves along to it."""
    not_before: datetime | None = None
    """No charging before this moment (this session only); None: from plugging in."""
    fixed_a: int | None = None
    """A fixed current for this session (A); None: the range of the settings."""

    def as_store(self) -> dict[str, Any]:
        data = asdict(self)
        for key in ("connected_at", "ready_by", "planned_at", "finished_at", "not_before", "wanted_by"):
            data[key] = data[key].isoformat() if data[key] else None
        return data

    @classmethod
    def from_store(cls, data: dict[str, Any]) -> Session | None:
        connected_at, ready_by = _parse(data.get("connected_at")), _parse(data.get("ready_by"))
        if connected_at is None or ready_by is None:
            return None
        return cls(
            connected_at=connected_at,
            ready_by=ready_by,
            target=float(data.get("target", 0)),
            charged_kwh=float(data.get("charged_kwh", 0)),
            session_start_kwh=data.get("session_start_kwh"),
            continuous=bool(data.get("continuous")),
            warned=list(data.get("warned") or []),
            finished_at=_parse(data.get("finished_at")),
            spent_eur=data.get("spent_eur"),
            started_logged=bool(data.get("started_logged")),
            car_id=data.get("car_id"),
            full=bool(data.get("full")),
            not_before=_parse(data.get("not_before")),
            fixed_a=_int(data.get("fixed_a")),
            wanted_by=_parse(data.get("wanted_by")),
        )


@dataclass
class NextGoal:
    """What the user set without a car: used by the next session that starts, then gone."""

    ready_by: datetime | None = None
    target: float | None = None
    not_before: datetime | None = None
    fixed_a: int | None = None

    def as_store(self) -> dict[str, Any]:
        return {
            "ready_by": self.ready_by.isoformat() if self.ready_by else None,
            "target": self.target,
            "not_before": self.not_before.isoformat() if self.not_before else None,
            "fixed_a": self.fixed_a,
        }

    @classmethod
    def from_store(cls, data: dict[str, Any]) -> NextGoal:
        target = data.get("target")
        return cls(
            ready_by=_parse(data.get("ready_by")),
            target=float(target) if target is not None else None,
            not_before=_parse(data.get("not_before")),
            fixed_a=_int(data.get("fixed_a")),
        )


SELF_BALANCING_OVER_W: Final = 300
SELF_BALANCING_OVER_FOR: Final = timedelta(minutes=1)
"""A charger that balances its load itself, with the grid this far over for this long: Control guards
the grid again, until there is room again. Tight: users saw 12 kW against ZEPHYR's 11 kW go on."""


class ChargerRunner:
    def __init__(
        self,
        hass: HomeAssistant,
        link: ZephyrLink,
        charger: Charger,
        stored: dict[str, Any] | None = None,
        save: Callable[[dict[str, Any]], None] | None = None,
        *,
        cars: dict[str, Car] | None = None,
        share: GridShare | None = None,
        load: str = LOAD_EV,
    ) -> None:
        self.hass = hass
        self.link = link
        self.charger = charger
        self.cars: dict[str, Car] = cars or {}
        self.share = share or GridShare()
        self.shadow: Shadow | None = None
        self._started = dt_util.utcnow()
        self._following_issue = False
        self._wake_later: CALLBACK_TYPE | None = None
        """The switch on again after a wake (scheduled)."""
        self.registrations: Registrations | None = None
        """The loads Control made in ZEPHYR (registered.py)."""
        """Shadow mode for all devices (shadow.py): plan and show, but switch nothing."""
        self.share.join(charger.id)
        self.adapter: ChargerAdapter = charger_adapter_for(hass, charger)
        stored = stored or {}
        mode = stored.get("mode")
        self.reason: str | None = None
        if mode not in CHARGE_MODES:
            mode = CHARGE_PLAN
            if hass.config_entries.async_entries("evcc_intg"):
                mode, self.reason = CHARGE_OFF, EVCC_FOUND  # D6: found EVCC, do not steer by default
        self.mode: str = mode
        self.session: Session | None = Session.from_store(stored["session"]) if stored.get("session") else None
        last = stored.get("last_session") or {}
        self.last_session: dict[str, Any] | None = (
            {"energy_kwh": float(last["energy_kwh"]), "finished_at": _parse(last.get("finished_at"))} if "energy_kwh" in last else None
        )
        """The last session: kWh charged and when it finished (goal reached, otherwise unplugged)."""
        self.next: NextGoal | None = NextGoal.from_store(stored["next"]) if stored.get("next") else None
        """Set without a car: for the next session."""
        self.state = EV_IDLE
        self.blocked: str | None = None
        self.target_w = 0
        self._save = save
        self._written_on: bool | None = None
        self._written_solar = False
        self._written_amps: int | None = None
        self._amps_at: datetime | None = None
        """When Control last changed the current (for *change the current at most every*)."""
        self._written_at: datetime | None = None
        self._off_at: datetime | None = None
        self._on_since: datetime | None = None
        self._last_loop: datetime | None = None
        self._listeners: list[Callable[[], None]] = []
        self._busy = False
        self.power_estimate_w: int | None = stored.get("power_estimate_w")
        """External: what the car seems to draw, measured from its state of charge (B4); shown, not used."""
        self.accepted_power_w: int | None = stored.get("accepted_power_w")
        """External: the estimate the user took over."""
        self.external: ExternalCharger | None = ExternalCharger(self) if charger.external else None
        self.load = load
        """The load's id in ZEPHYR: ours, or the user's own consumer with the same counter (register_load)."""
        self.registered = False
        self._reported: tuple[str, str] | None = None
        self.cloud = False
        self.log: ActivityLog | None = None
        self.overview: Overview | None = None
        self.surplus_w: float | None = None
        self._solar_on = False
        self._solar_since: datetime | None = None
        self._solar_reason: str | None = None
        self._want_single = False
        self._phase_since: datetime | None = None
        self._phase_switched_at: datetime | None = None
        self._overload_since: datetime | None = None
        self._overloaded = False
        self._single_by_us = False
        """The charger's integration works through a cloud service: the grid is followed slowly."""
        self._shown: dict[str, Any] | None = None

    # --- lifecycle -------------------------------------------------------------------------

    @callback
    def async_start(self) -> Callable[[], None]:
        unsubs: list[CALLBACK_TYPE] = [
            async_track_time_interval(self.hass, self._tick, LOOP),
            async_track_state_change_event(self.hass, [HEADROOM], self._on_headroom),
            self.hass.bus.async_listen(PLAN_CHANGED, self._on_plan_changed),
            self.hass.bus.async_listen(EVENT_PLAN_FEEDBACK, self._on_feedback),
            self.link.async_add_listener(self._on_link),
        ]
        self._on_link()
        self.hass.async_create_task(self._loop(), f"{DOMAIN}: charger")
        self.hass.async_create_task(self._check_cloud(), f"{DOMAIN}: charger cloud check")

        def stop() -> None:
            for unsub in unsubs:
                unsub()
            if self._wake_later is not None:
                self._wake_later()
                self._wake_later = None

        return stop

    @callback
    def _on_link(self) -> None:
        if not self.registered and self.charger.energy_entity and self.link.has("register_load"):
            self.registered = True
            if check_counter(self.hass, self.charger.id, self.charger.name, self.charger.energy_entity):
                self.hass.async_create_task(self._register(), f"{DOMAIN}: register the charger")

    async def _check_cloud(self) -> None:
        """Warn in Repairs when the charger's integration polls or pushes through a cloud service."""
        watched = self.charger.charge_switch  # an app's charger (external) is not steered: no warning
        entry = er.async_get(self.hass).async_get(watched) if watched else None
        cloud = False
        if entry is not None:
            try:
                integration = await async_get_integration(self.hass, entry.platform)
            except IntegrationNotFound:
                integration = None
            cloud = bool(integration and (integration.iot_class or "").startswith("cloud"))
        self.cloud = cloud
        issue_id = f"charger_cloud_{self.charger.id}"
        if cloud:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                is_persistent=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key="charger_cloud",
                translation_placeholders={"name": self.charger.name},
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)
        self._update()

    async def _register(self) -> None:
        """Make the charger a large consumer of ZEPHYR (once per start; the same again changes nothing)."""
        data: dict[str, Any] = {
            "load": self.load,
            "kind": "ev",
            "energy_entity": self.charger.energy_entity,
            "name": self.charger.name,
        }
        if self.charger.power_entity:
            data["power_entity"] = self.charger.power_entity
        data.update(sets_breaker(self.charger.sets_breaker, bool(self.charger.power_entity), self.link))
        try:
            response = await self.hass.services.async_call(ZEPHYR, "register_load", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Registering the charger in ZEPHYR failed: %s", err)
            return
        if self.registrations is not None:
            await self.registrations.async_registered(self.charger.id, data["load"], response)
        load = response.get("load") if isinstance(response, dict) else None
        if isinstance(load, str) and load and load != self.load:
            # The user already had it as a consumer: use that id, and clear a plan under Control's own id
            # (made before, e.g. before the consumer was added in ZEPHYR), or ZEPHYR plans the car twice.
            old, self.load = self.load, load
            await async_clear_old_plan(self.hass, self.link, old)
        if self.charger.external:  # its window goes to ZEPHYR as fixed blocks: the consumer must be right
            check_consumer(self.hass, self.charger.id, self.charger.name, response)

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    # --- the user --------------------------------------------------------------------------

    async def async_set_mode(self, mode: str) -> None:
        """A mode chosen by the user: also takes the helm back from another captain (D6)."""
        if mode not in CHARGE_MODES:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="unknown_mode")
        self.mode = mode
        self.blocked = None
        self.reason = None
        self._written_on = self._written_amps = None
        if self.session is not None:
            self.session.planned_at = None  # ask again for the new mode
            if mode in (CHARGE_NOW, CHARGE_OFF):
                await self._clear_plan()
        self._persist()
        await self._loop()

    async def async_set_goal(
        self,
        ready_by: time | datetime | None = None,
        target: float | None = None,
        not_before: datetime | object | None = UNCHANGED,
        fixed_a: int | object | None = UNCHANGED,
        clear_next: bool = False,
    ) -> None:
        """Change the goal of this session; without a car, the goal of the next session.

        *ready_by* as a time: its next moment (the default of the session). As a date and time: that
        moment, for this session only, e.g. a later day; naive means local time. *fixed_a*: a fixed
        current (A), None for the range of the settings. *clear_next*: forget the goal set without a car.
        """
        if clear_next:
            self.next = None
        else:
            session = self.session
            goal = NextGoal() if self.next is None else self.next
            ready = self._new_ready_by(ready_by, session, goal)
            start = goal.not_before if session is None else session.not_before
            if isinstance(not_before, datetime):
                start = _utc(not_before)
                until = ready or self.charger.departure_after(start) or self.latest_ready_by()
                if start >= until:
                    raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_before_after_ready_by")
            elif not_before is None:
                start = None
            if session is not None:
                if ready is not None and ready != session.ready_by:
                    session.wanted_by = None  # the user's own *ready by*: the week no longer moves it
                session.ready_by = ready or session.ready_by
                session.target = float(target) if target is not None else session.target
                session.not_before = start
                session.fixed_a = session.fixed_a if fixed_a is UNCHANGED else _int(fixed_a)
                session.planned_at = None
            else:
                goal.ready_by = ready
                goal.target = float(target) if target is not None else goal.target
                goal.not_before = start
                goal.fixed_a = goal.fixed_a if fixed_a is UNCHANGED else _int(fixed_a)
                self.next = goal
        self._persist()
        await self._loop()

    def _new_ready_by(self, ready_by: time | datetime | None, session: Session | None, goal: NextGoal) -> datetime | None:
        """*Ready by* after a change: a date and time as given (in the future, within the plan), a time
        its next moment; None for no change (or, without a car, none set)."""
        if isinstance(ready_by, datetime):
            at = _utc(ready_by)
            if at <= dt_util.utcnow():
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="ready_by_past")
            latest = self.latest_ready_by()
            if at > latest:
                raise HomeAssistantError(
                    translation_domain=DOMAIN,
                    translation_key="ready_by_too_far",
                    translation_placeholders={"until": dt_util.as_local(latest).strftime("%d-%m %H:%M")},
                )
            return at
        if ready_by is None:
            return session.ready_by if session is not None else goal.ready_by
        if session is None:
            return dt_util.as_utc(_next(ready_by))
        at = dt_util.as_utc(_next(ready_by, after=session.connected_at))
        return at if at > dt_util.utcnow() else dt_util.as_utc(_next(ready_by))

    def _follow_week(self) -> bool:
        """A departure from the week beyond ZEPHYR's plan: move *ready by* along as the plan grows."""
        session = self.session
        if session is None or session.wanted_by is None:
            return False
        ready = min(session.wanted_by, self.latest_ready_by())
        if ready <= session.ready_by:
            return False
        session.ready_by = ready
        if ready >= session.wanted_by:
            session.wanted_by = None
        self._persist()
        return True

    def latest_ready_by(self) -> datetime:
        """The latest *ready by* a session may get: the end of ZEPHYR's plan (its known prices plus its
        forecast days), and at least a day ahead."""
        now = dt_util.utcnow()
        horizon = self.overview.horizon_end if self.overview is not None else None
        # A day ahead, on the next quarter: a moment that moves every step would send the panel a
        # new snapshot every 10 s (and make it draw everything again).
        ahead = now + READY_BY_ALWAYS
        ahead = ahead.replace(second=0, microsecond=0) + timedelta(minutes=(15 - ahead.minute % 15) % 15 or 15)
        return max(horizon or now, ahead)

    async def async_set_car(self, car_id: str | None) -> None:
        """The car at this charger for this session (and the default for the next, until unplugged)."""
        if car_id is not None and car_id not in self.cars:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="unknown_car")
        if self.session is None:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_session")
        self.session.car_id = car_id
        self.session.target = float(self._default_target())
        self.session.full = False
        self.session.planned_at = None
        self._persist()
        await self._loop()

    async def async_accept_power(self) -> None:
        """External: take over the measured power as what the car draws (never silently, B4)."""
        if self.power_estimate_w is None:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_power_estimate")
        self.accepted_power_w = self.power_estimate_w
        self._persist()
        await self._loop()

    # --- the car ----------------------------------------------------------------------------

    @property
    def car(self) -> Car | None:
        car_id = self.session.car_id if self.session is not None else self.charger.default_car
        return self.cars.get(car_id) if car_id else None

    def soc_entity(self) -> str | None:
        car = self.car
        return car.soc_entity if car is not None else self.charger.soc_entity

    def battery_kwh(self) -> float | None:
        car = self.car
        return car.battery_kwh if car is not None else self.charger.battery_kwh

    def uses_soc(self) -> bool:
        return self.soc_entity() is not None and bool(self.battery_kwh())

    def soc(self) -> float | None:
        return self.adapter._number(self.soc_entity())

    def _default_target(self) -> float:
        return float(self.charger.target_soc if self.uses_soc() else self.charger.target_kwh)

    def fixed_w(self) -> int | None:
        """A charger without a current setting draws what the car draws: the car's power, else the charger's."""
        if self.charger.sets_current and not self.charger.external:
            return None
        if (own := self.adapter.fixed_w()) is not None:
            return own  # EVCC: its loadpoint's maximum
        car = self.car
        if car is not None and car.charge_power_w:
            return car.charge_power_w
        if self.charger.external:
            return self.accepted_power_w or self.charger.fixed_power_w or DEFAULT_EXTERNAL_W
        return self.charger.fixed_power_w

    # --- the loop --------------------------------------------------------------------------

    async def _tick(self, _now: Any = None) -> None:
        await self._loop()

    @callback
    def _on_headroom(self, event: Event[EventStateChangedData]) -> None:
        # The grid comes first: react at once when the room shrinks below what is set.
        new = event.data["new_state"]
        try:
            room = float(new.state) if new is not None else None
        except ValueError:
            room = None
        if room is not None and room < 0:
            self.hass.async_create_task(self._loop(), f"{DOMAIN}: grid room")

    @callback
    def _on_feedback(self, event: Event[Any]) -> None:
        """Z9: ZEPHYR's feedback on the app's window (a charger the car's app steers)."""
        if self.external is None or event.data.get("load") != self.load:
            return
        self.external.on_feedback(dict(event.data))
        self._update()

    @callback
    def _on_plan_changed(self, event: Event[Any]) -> None:
        if event.data.get("load") != self.load or self.session is None:
            return
        self._read_plan(event.data)
        self._update()

    async def _loop(self) -> None:
        if self._busy:
            return
        self._busy = True
        try:
            await self._step()
        except Exception:  # a failing charger must never stop Home Assistant
            LOGGER.exception("Driving the charger failed")
        finally:
            self._busy = False

    async def _step(self) -> None:
        await self.adapter.async_refresh()
        now = dt_util.utcnow()
        dt = (now - self._last_loop).total_seconds() if self._last_loop else 0.0
        self._last_loop = now
        connected = self.adapter.connected()
        if connected is None:
            return
        if not connected:
            if self.session is not None:
                await self._end_session()
            self._set(EV_IDLE)
            return
        if self.session is not None and self.charger.assumed_connected and now >= self.session.ready_by:
            await self._end_session()  # no plug to pull: a new session (and goal) every day
        if self.session is None:
            self._start_session(now)
        session = self.session
        assert session is not None
        self._count(session, dt)
        if self.external is not None:
            await self.external.async_step(now)
            self._set(EV_CHARGING if self.adapter.charging() else EV_CONNECTED)
            return

        # One captain: the charger's own smart mode, or someone else's hand on the switch or current.
        foreign = self.adapter.foreign_steering() or self._foreign_hand()
        if foreign is not None or self.blocked is not None:
            if self.blocked is None and foreign == OTHER_CAPTAIN:
                self.hass.async_create_task(self._notify(OTHER_CAPTAIN), f"{DOMAIN}: notify")
            self.blocked = self.blocked or foreign
            self.share.done(self.charger.id)
            self._set(EV_BLOCKED)
            return

        remaining = self.remaining_kwh()
        if self.mode in (CHARGE_PLAN, CHARGE_SOLAR):
            if remaining <= 0.05:
                if session.blocks:
                    await self._clear_plan()
            elif self._follow_week() or self._replan_due(now, remaining):
                await self._plan(remaining)
        wanted = self._wanted_w(now, remaining)
        done = self.mode in (CHARGE_PLAN, CHARGE_SOLAR) and remaining <= 0.05
        if done and self.charger.keep_on_full:
            # Leave it on: the car tops itself up and can precondition (the grid still rules).
            wanted = self._full_w()
        self.adapter.solar = self.mode == CHARGE_SOLAR and self.charger.follows_solar
        if self.adapter.solar and remaining > 0.05:
            wanted = self._min_w()  # the charger follows the sun itself: Control only asks for *solar*
        await self._phases(now)
        allowed = self._allowed_w(wanted)
        if self._solar_reason is not None and self.reason is None:
            self.reason = self._solar_reason
        await self._apply(allowed, now)
        if done:
            if session.finished_at is None:
                session.finished_at = now
                self._persist()
            self._set(EV_DONE)
        else:
            self._set(EV_CHARGING if self.adapter.charging() else EV_CONNECTED)
        self._check_resume(now, 0 if done else wanted)  # full and left on: the car taking nothing is fine
        self._check_following(now)

    # --- session ----------------------------------------------------------------------------

    def _start_session(self, now: datetime) -> None:
        c = self.charger
        departure = c.departure_after(now) or self.latest_ready_by()
        self.session = Session(
            connected_at=now,
            ready_by=min(departure, self.latest_ready_by()),
            target=0.0,
            session_start_kwh=self.adapter.session_kwh(),
            car_id=c.default_car if c.default_car in self.cars else None,
        )
        self.session.target = self._default_target()
        if departure > self.session.ready_by:
            self.session.wanted_by = departure  # further than ZEPHYR plans now: moves along (``_follow_week``)
        if (n := self.next) is not None:
            # Set without a car: this session takes it; a moment that has passed is left out.
            if n.ready_by is not None and n.ready_by > now:
                self.session.ready_by, self.session.wanted_by = n.ready_by, None
            if n.target is not None:
                self.session.target = n.target
            if n.not_before is not None and now < n.not_before < self.session.ready_by:
                self.session.not_before = n.not_before
            self.session.fixed_a = n.fixed_a
            self.next = None
        self._written_on = self._written_amps = None
        if self.reason != EVCC_FOUND:
            self.reason = None
        self._persist()

    async def _end_session(self) -> None:
        # Always clear: after a restart the blocks are not known here, but ZEPHYR still has the request.
        if self.session is not None and self.mode in (CHARGE_PLAN, CHARGE_SOLAR):
            await self._clear_plan()
        if self.session is not None and self.log is not None and self.session.charged_kwh > 0.01:
            spent = self.session.spent_eur
            self.log.add(self.charger.id, "charged", energy_kwh=self.session.charged_kwh, cost_eur=spent)
        if self.session is not None:
            self.last_session = {
                "energy_kwh": round(self.session.charged_kwh, 2),
                "finished_at": self.session.finished_at or dt_util.utcnow(),
            }
        self.session = None
        self.blocked = None
        self.share.done(self.charger.id)
        if self.external is not None:
            await self.external.async_clear()
        self.target_w = 0
        self._written_on = self._written_amps = None
        self._on_since = None
        self._persist()

    def _count(self, session: Session, dt: float) -> None:
        """What the car got this session (and its cost at ZEPHYR's quarter price)."""
        before = session.charged_kwh
        self._count_kwh(session, dt)
        added = session.charged_kwh - before
        if added > 0 and session.spent_eur is not None:
            price = self.overview.price_at(dt_util.utcnow()) if self.overview is not None else None
            session.spent_eur = None if price is None else session.spent_eur + added * price

    def _count_kwh(self, session: Session, dt: float) -> None:
        """The charger's session energy, otherwise power × time."""
        kwh = self.adapter.session_kwh()
        if kwh is not None:
            start = session.session_start_kwh
            # Peblar resets per session; a counter that does not: subtract where it stood at plug-in.
            session.charged_kwh = max(0.0, kwh - start) if start is not None and kwh >= start and start > 0.05 else kwh
            return
        power = self.adapter.power_w()
        if power is not None and 0 < dt < 120:
            session.charged_kwh += power * dt / 3_600_000

    def remaining_kwh(self) -> float:
        """kWh still to take from the grid for the goal (with the charging efficiency)."""
        session = self.session
        if session is None:
            return 0.0
        if session.full:
            return 0.0
        c = self.charger
        battery = self.battery_kwh()
        if self.uses_soc() and battery:
            soc = self.soc()
            if soc is not None:
                return max(0.0, (session.target - soc) / 100 * battery / c.efficiency)
        return max(0.0, session.target / c.efficiency - session.charged_kwh)

    # --- plan ---------------------------------------------------------------------------------

    def _replan_due(self, now: datetime, remaining: float) -> bool:
        session = self.session
        assert session is not None
        if not self.link.has("plan_flexible"):
            return False
        if session.planned_at is None:
            return True
        # Again at the start of each next quarter, never halfway one: a plan asked halfway gives
        # that quarter a lower power, under the minimum even off. Charging is no reason: the plan
        # counts on it; how much is left goes along at the next quarter.
        return _quarter(now) > session.planned_at

    async def _plan(self, remaining: float) -> None:
        session = self.session
        assert session is not None
        data: dict[str, Any] = {
            "load": self.load,
            "energy_kwh": round(remaining, 3),
            "deadline": session.ready_by.isoformat(),
            "max_w": self._max_w(),
            "min_w": self._min_w(),
            "step_w": 0 if self.fixed_w() else self._wpa(),
            "interruptible": not (session.continuous or (self.car is not None and self.car.continuous)),
            "min_block_min": 30,
            "source": "solar_only" if self.mode == CHARGE_SOLAR else "any",
        }
        if session.not_before is not None and session.not_before > dt_util.utcnow():
            data["earliest"] = session.not_before.isoformat()
        session.planned_at = dt_util.utcnow()
        session.asked_kwh = remaining
        try:
            response = await self.hass.services.async_call(ZEPHYR, "plan_flexible", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("ZEPHYR could not plan the charger: %s", err)
            self.reason = "plan_failed"
            return
        self._read_plan(response)
        if session.reachable is False and NOT_REACHABLE not in session.warned:
            session.warned.append(NOT_REACHABLE)
            self.hass.async_create_task(self._notify(NOT_REACHABLE), f"{DOMAIN}: notify")
        self._persist()

    def _read_plan(self, data: Any) -> None:
        session = self.session
        if session is None or not isinstance(data, dict):
            return
        blocks = data.get("blocks") or []
        session.blocks = [b for b in blocks if isinstance(b, dict)]
        session.planned_kwh = data.get("kwh")
        session.cost = data.get("cost")
        session.reachable = data.get("reachable")

    async def _clear_plan(self) -> None:
        if self.session is not None:
            self.session.blocks = []
            self.session.planned_kwh = self.session.cost = self.session.reachable = None
        if not self.link.has("plan_flexible"):
            return
        try:
            await self.hass.services.async_call(ZEPHYR, "clear_flexible", {"load": self.load}, blocking=True)
        except HomeAssistantError as err:
            LOGGER.warning("Clearing the charger's plan in ZEPHYR failed: %s", err)

    # --- power ------------------------------------------------------------------------------

    def _wanted_w(self, now: datetime, remaining: float) -> int:
        self._solar_reason = None
        if self.mode == CHARGE_OFF:
            return 0
        if self.mode == CHARGE_NOW:
            return self._max_w()
        if remaining <= 0.05 or self.session is None:
            return 0
        if self.mode == CHARGE_SOLAR:
            live = self._solar_w(now)
            if live is not None:
                return live
        for block in self.session.blocks:
            start, end = _parse(block.get("start")), _parse(block.get("end"))
            if start is not None and end is not None and start <= now < end:
                return int(block.get("power_w") or self._max_w())
        return 0

    def _solar_w(self, now: datetime) -> int | None:
        """Follow the live surplus: what the car draws plus what is left over; None without the sensor."""
        surplus = self._sensor(SURPLUS) if self.link.has("grid_headroom") else None
        self.surplus_w = surplus
        if surplus is None:
            self._solar_on, self._solar_since = False, None
            return None
        available = (self.adapter.power_w() or 0.0) + surplus
        self._decide_phases(now, available)
        enough = available >= self._min_w() + (0 if self._solar_on else SOLAR_MARGIN_W)
        if enough == self._solar_on:
            self._solar_since = None  # nothing to change
        elif self._solar_since is None:
            self._solar_since = now
        elif now - self._solar_since >= (SOLAR_STOP_AFTER if self._solar_on else SOLAR_START_AFTER):
            self._solar_on, self._solar_since = enough, None
        if not self._solar_on:
            self._solar_reason = NO_SURPLUS
            return 0
        # On: never below the minimum while it lasts (the stop waits two minutes).
        return int(max(self._min_w(), min(self._max_w(), available)))

    # --- solar charging by the charger itself, for ZEPHYR's battery ------------------------------

    def wants_solar(self) -> tuple[bool, str]:
        """Does the car want the sun now, by the charger's own solar mode? With why (for the sensor).

        ZEPHYR can then leave the surplus to the charger instead of charging the battery with it.
        Only when the charger follows the sun itself: when Control steers the current, it already
        takes the battery's share of the sun (``sensor.zephyr_solar_surplus``).
        """
        c = self.charger
        if c.external:
            return False, "external"
        connected = self.adapter.connected()
        if connected is None:
            return False, "unknown"
        if not connected:
            return False, "no_car"
        if c.charge_by == CHARGE_BY_SELECT and c.select_solar:
            solar = self.adapter._state(c.charge_switch) == c.select_solar
        else:
            solar = c.automation and c.self_solar and self.adapter.solar
        if not solar:
            return False, "not_solar"
        session = self.session
        if session is not None and (session.full or (self.uses_soc() and (soc := self.soc()) is not None and soc >= session.target)):
            return False, "target_reached"
        return True, "solar"

    def solar_start_w(self) -> int:
        """The surplus the charger needs to start on the sun: its minimum current, on the phases it would use."""
        c = self.charger
        phases = 1 if c.can_switch_phases else c.phases
        return c.min_a * VOLTAGE * phases

    # --- phases (one phase on little sun) ---------------------------------------------------

    def _single(self) -> bool:
        return bool(self.charger.can_switch_phases and self.adapter.single_phase())

    def _wpa(self) -> int:
        return VOLTAGE * (1 if self._single() else self.charger.phases)

    def fixed_a(self) -> int | None:
        """The fixed current of this session, within the range of the settings (those stay the limit)."""
        c, session = self.charger, self.session
        if session is None or session.fixed_a is None or not c.sets_current:
            return None
        return min(c.max_a, max(c.min_a, session.fixed_a))

    def _min_w(self) -> int:
        """The least power to plan with: a fixed current plans with exactly that."""
        fixed = self.fixed_w()
        return fixed if fixed else (self.fixed_a() or self.charger.min_a) * self._wpa()

    def _full_w(self) -> int:
        """After the goal with *leave on when full*: its own current, else the least; a fixed current comes first."""
        full_a = self.charger.full_a
        if full_a is None or self.fixed_w() or self.fixed_a():
            return self._min_w()
        return min(max(full_a, self.charger.min_a), self.charger.max_a) * self._wpa()

    def _max_w(self) -> int:
        fixed = self.fixed_w()
        return fixed if fixed else (self.fixed_a() or self.charger.max_a) * self._wpa()

    def _decide_phases(self, now: datetime, available: float) -> None:
        """Solar mode: one phase when the surplus stays below the three-phase minimum, three when well above."""
        c = self.charger
        if not c.can_switch_phases:
            return
        three_min = c.min_a * c.phases * VOLTAGE
        want = available < three_min if not self._want_single else available < three_min + PHASE_MARGIN_W
        if want == self._want_single:
            self._phase_since = None
        elif self._phase_since is None:
            self._phase_since = now
        elif now - self._phase_since >= PHASE_AFTER:
            self._want_single, self._phase_since = want, None

    @property
    def in_shadow(self) -> bool:
        return self.shadow is not None and self.shadow.on

    async def _phases(self, now: datetime) -> None:
        """Switch phases when wanted: paused, at most once per ten minutes; outside solar back to three."""
        c = self.charger
        if self.in_shadow:
            return
        current = self.adapter.single_phase()
        if not c.can_switch_phases or current is None:
            return
        desired = self._want_single if self.mode == CHARGE_SOLAR else False
        if not desired and current and not self._single_by_us:
            return  # set to one phase by someone else: not ours to undo
        if desired == current:
            return
        if self._phase_switched_at is not None and now - self._phase_switched_at < PHASE_EVERY:
            return
        if self.adapter.switch_on():
            await self.adapter.async_switch(False)  # never switch phases while charging
            self._written_on, self._written_at, self._off_at, self._on_since = False, now, now, None
        await self.adapter.async_single_phase(desired)
        self._phase_switched_at, self._single_by_us = now, desired
        LOGGER.info("The charger goes to %s phase(s)", 1 if desired else c.phases)

    def _sensor(self, entity_id: str) -> float | None:
        state = self.hass.states.get(entity_id)
        if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return None
        try:
            return float(state.state)
        except ValueError:
            return None

    def _allowed_w(self, wanted: int) -> int:
        """The grid first: what the car draws now plus ZEPHYR's room; without the room, the minimum."""
        self.reason = self.reason if self.reason == EVCC_FOUND else None
        if wanted <= 0:
            return 0
        room = self._headroom()
        if self.charger.self_balancing and not self._self_balancing_fails(room):
            # The charger balances its load against the grid itself: Control leaves the current to it.
            self.share.done(self.charger.id)  # and takes no turn in the shared room of other chargers
            return wanted
        if room is None:
            if wanted > self._min_w():
                self.reason = NO_HEADROOM
            return min(wanted, self._min_w())
        drawing = self.adapter.power_w() or 0.0
        if wanted > drawing + 100:
            self.share.want(self.charger.id, self.session.ready_by if self.session else None)
        else:
            self.share.done(self.charger.id)
        if room > 0 and not self.share.may_raise(self.charger.id):
            room = 0.0  # another charger takes the room first; keep what it draws
        allowed = int(drawing + room)
        if allowed < wanted:
            self.reason = GRID_LIMIT
        return max(0, min(wanted, allowed))

    def _self_balancing_fails(self, room: float | None) -> bool:
        """Safety net for a charger that balances its load itself: the grid stays far over for long.

        Then its own balancing does not work (a clamp off, a lost link) and Control guards the grid
        again, until the room is back above zero.
        """
        now = dt_util.utcnow()
        if room is None or room >= 0:
            if self._overload_since is not None:
                LOGGER.info("The grid has room again: the charger balances its load itself again")
            self._overload_since = None
            self._overloaded = False
            return False
        if room > -SELF_BALANCING_OVER_W:
            return self._overloaded
        if self._overload_since is None:
            self._overload_since = now
        if not self._overloaded and now - self._overload_since >= SELF_BALANCING_OVER_FOR:
            self._overloaded = True
            LOGGER.warning(
                "The grid stays over by more than %d W while the charger should balance its load itself: Control guards the grid again",
                SELF_BALANCING_OVER_W,
            )
        return self._overloaded

    def _hold_current(self, amps: int, now: datetime) -> bool:
        """Keep the current Control wrote, when it changed less than *at most every* ago.

        Never when the grid is over and the new current is lower: the grid comes first.
        """
        interval = self.charger.current_interval_min
        written = self._written_amps
        if not interval or written is None or amps == written or self._amps_at is None:
            return False
        if amps < written:
            room = self._headroom()
            if room is not None and room < 0:
                return False
        return now - self._amps_at < timedelta(minutes=interval)

    def _headroom(self) -> float | None:
        if not self.link.has("grid_headroom"):
            return None
        state = self.hass.states.get(HEADROOM)
        if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return None
        try:
            room = float(state.state)
        except ValueError:
            return None
        line = self.charger.phase_line
        per_phase = state.attributes.get("phases_w")
        if line in PHASE_LINES and isinstance(per_phase, list) and (self._single() or self.charger.phases == 1):
            index = PHASE_LINES.index(line)
            if index < len(per_phase) and isinstance(per_phase[index], int | float):
                room = min(room, float(per_phase[index]))  # one phase: the room on its own phase
        return room

    async def _apply(self, watts: int, now: datetime) -> None:
        c = self.charger
        wpa = self._wpa()
        # On from the charger's own minimum, also with a fixed current: the grid may need it lower.
        on = watts >= (self.fixed_w() or c.min_a * wpa)
        if on and self._written_on is False and self._off_at is not None and now - self._off_at < OFF_BEFORE_ON:
            on = False  # just switched off: wait a minute before starting again
        amps = min(self.fixed_a() or c.max_a, max(c.min_a, math.floor(watts / wpa))) if on else None
        if amps is not None and self._hold_current(amps, now):
            amps = self._written_amps  # changed too recently (cars dislike frequent changes): keep it
        self.target_w = (self.fixed_w() or amps * wpa) if amps is not None else 0
        if self.in_shadow:
            # Shadow: what it would do is in target_w; nothing is written, and nothing is ours to watch.
            self._written_on = self._written_amps = self._written_at = None
            self._on_since = None
            return
        if amps is not None and c.sets_current and amps != self._written_amps:
            if self.adapter.current_a() != amps:
                await self.adapter.async_set_current(amps)
            self._written_amps, self._written_at, self._amps_at = amps, now, now
        solar = on and self.adapter.solar
        if on != self._written_on or solar != self._written_solar:
            if self.adapter.needs_write(on):
                await self.adapter.async_switch(on)
            self._written_on, self._written_solar, self._written_at = on, solar, now
            if on:
                self._on_since = now
            else:
                self._off_at, self._on_since = now, None

    def _foreign_hand(self) -> str | None:
        """The switch or the current differs from what Control set, changed well after its write.

        A charger in the cloud gets more time (``CLOUD_FOREIGN_AFTER``). Still the old value after that
        time, unchanged since: the command got lost, so Control sends it again (no other captain).
        """
        if self._written_at is None:
            return None
        window = CLOUD_FOREIGN_AFTER if self.cloud else FOREIGN_AFTER
        switch = self.charger.charge_switch if self.charger.charge_by != CHARGE_BY_BUTTONS else None  # buttons have no state
        current = (
            self.charger.current_entity if not (self.charger.current_entity or "").startswith("script.") else None
        )  # a script has no value
        for entity_id, mine in ((switch, self._written_on), (current, self._written_amps)):
            if entity_id is None or mine is None:
                continue
            state = self.hass.states.get(entity_id)
            if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
                continue
            value: Any = self.adapter.switch_on() if isinstance(mine, bool) else _float(state.state)
            if value == mine:
                continue
            if state.last_changed > self._written_at + window:
                return OTHER_CAPTAIN
            if self.cloud and dt_util.utcnow() > self._written_at + window:
                LOGGER.info("%s: the charger did not carry out Control's command; sending it again", self.charger.name)
                self._written_on = self._written_amps = None  # written again in this step
                return None
        return None

    def request(self) -> str | None:
        """What Control asks of the user's automation (#58): off, charge or solar; None for other chargers."""
        if not self.charger.automation:
            return None
        if self.session is None or self.blocked is not None or not self.adapter.switch_on():
            return REQUEST_OFF
        return REQUEST_SOLAR if self.mode == CHARGE_SOLAR and self.charger.self_solar else REQUEST_CHARGE

    def _check_following(self, now: datetime) -> None:
        """An automation that does not follow the request: a notice in *Repairs* (Control cannot step in)."""
        c = self.charger
        if not c.automation or self.in_shadow:
            return
        request, power = self.request(), self.adapter.power_w()
        late = False
        if request == REQUEST_OFF and power is not None and power > CHARGING_W:
            since = self._off_at or self._started
            late = since is not None and now - since >= NOT_FOLLOWING_OFF
        elif request == REQUEST_CHARGE and power is not None and power <= CHARGING_W and c.connected_entity is not None:
            late = self._on_since is not None and now - self._on_since >= RESUME_WAIT and bool(self.adapter.connected())
        issue_id = f"automation_{c.id}"
        if late:
            self.reason = AUTOMATION_NOT_FOLLOWING
            if not self._following_issue:
                self._following_issue = True
                ir.async_create_issue(
                    self.hass,
                    DOMAIN,
                    issue_id,
                    is_fixable=False,
                    is_persistent=False,
                    severity=ir.IssueSeverity.WARNING,
                    translation_key=AUTOMATION_NOT_FOLLOWING,
                    translation_placeholders={"name": c.name},
                )
        elif self._following_issue and (request == REQUEST_OFF) == (power is None or power <= CHARGING_W):
            self._following_issue = False
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)

    async def _wake(self) -> None:
        """The charge switch off and, after a moment, on again; Control's own write (no other captain).

        The pause goes through HA's scheduler (not a sleep), so it follows HA's clock and ends with Control.
        """
        await self.adapter.async_switch(False)
        self._written_at = dt_util.utcnow()

        async def on_again(_now: datetime) -> None:
            if self.session is not None and self._written_on:
                await self.adapter.async_switch(True)
                self._written_at = dt_util.utcnow()
            LOGGER.debug("%s: switched off and on to wake the car", self.charger.name)

        async def on_again_now(now: datetime) -> None:
            self._wake_later = None
            await on_again(now)

        self._wake_later = async_call_later(self.hass, WAKE_PAUSE, on_again_now)

    def _check_resume(self, now: datetime, wanted: int) -> None:
        session = self.session
        if session is None or self._on_since is None or wanted <= 0:
            return
        if self.adapter.charging():
            return
        if self.charger.automation and (self.charger.connected_entity is not None or self._following_issue):
            return  # the automation's job: _check_following tells (no *not resuming* here)
        if (
            now - self._on_since >= RESUME_WAIT
            and "woken" not in session.warned
            and self.adapter.suspended()
            and self.adapter.switch_on()
            and not self.in_shadow
        ):
            # After a finished session many cars stay *suspended* and ignore a switch that is on already:
            # off and on again wakes them, as users do by hand. Once a session; then *not resuming* as before.
            session.warned.append("woken")
            self._on_since = now
            self._persist()
            self.hass.async_create_task(self._wake(), f"{DOMAIN}: wake the car")
            return
        if now - self._on_since >= RESUME_WAIT and (self.charger.current_entity is None or self.charger.assumed_connected):
            # Only a switch: the car stopped taking power, it is full (or there is no car). Done, no fault.
            session.full, session.finished_at = True, session.finished_at or now
            self.reason = FULL_OR_ABSENT
            session.planned_at = None
            self._persist()
            return
        if now - self._on_since >= RESUME_WAIT and "not_resuming" not in session.warned:
            session.warned.append("not_resuming")
            session.continuous = True
            session.planned_at = None  # ask again, without pauses
            self.hass.async_create_task(self._notify("not_resuming"), f"{DOMAIN}: notify")
            self._persist()

    # --- output ------------------------------------------------------------------------------

    @callback
    def _set(self, state: str) -> None:
        session = self.session
        if state == EV_CHARGING and session is not None and not session.started_logged and self.log is not None:
            session.started_logged = True
            by = "user" if self.mode == CHARGE_NOW else ("plan" if self.target_w > 0 else "other")
            self.log.add(self.charger.id, "started", by)
            self._persist()
        self.state = state
        self._report()
        shown = self.as_dict()
        if shown != self._shown:  # the panel and the sensor only when something changed
            self._shown = shown
            self._update()

    @callback
    def _update(self) -> None:
        for listener in list(self._listeners):
            listener()
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    @callback
    def _report(self) -> None:
        """Tell ZEPHYR what the charger does (feature register_load): a start by hand is no fault there."""
        if not self.link.has("register_load"):
            return
        if self.state == EV_BLOCKED:
            state, by = "blocked", "other" if self.blocked else "control"
        elif self.state == EV_CHARGING:
            state, by = "running", "control" if self.target_w > 0 or self.mode == CHARGE_NOW else "user"
        elif self.state == EV_IDLE:
            state, by = "off", "control"
        else:
            state, by = "paused", "control"
        if (state, by) == self._reported:
            return
        self._reported = (state, by)
        self.hass.bus.async_fire(EVENT_CONTROL_STATE, {"load": self.load, "state": state, "power_w": self.adapter.power_w(), "by": by})

    def _persist(self) -> None:
        if self._save is not None:
            last = self.last_session
            self._save(
                {
                    "mode": self.mode,
                    "session": self.session.as_store() if self.session else None,
                    "next": self.next.as_store() if self.next else None,
                    "power_estimate_w": self.power_estimate_w,
                    "accepted_power_w": self.accepted_power_w,
                    "last_session": (
                        {"energy_kwh": last["energy_kwh"], "finished_at": last["finished_at"].isoformat() if last["finished_at"] else None}
                        if last
                        else None
                    ),
                }
            )

    async def _notify(self, key: str) -> None:
        texts = await async_get_translations(self.hass, self.hass.config.language, "exceptions", [DOMAIN])
        template = texts.get(f"component.{DOMAIN}.exceptions.charger_{key}.message", key)
        session = self.session
        message = template.format(
            name=self.charger.name,
            ready_by=_ready_text(session.ready_by) if session else "-",
            kwh=f"{session.planned_kwh:.1f}" if session and session.planned_kwh is not None else "-",
        )
        title = texts.get(f"component.{DOMAIN}.exceptions.notification_title.message", "ZEPHYR Control")
        persistent_notification.async_create(self.hass, message, title=title, notification_id=f"{DOMAIN}_{self.charger.id}_{key}")

    def as_dict(self) -> dict[str, Any]:
        """For the sensor, the panel and the diagnostics (no names or entities)."""
        session = self.session

        def iso(value: datetime | None) -> str | None:
            return dt_util.as_local(value).isoformat() if value else None

        return {
            "state": self.state,
            "mode": self.mode,
            "load": self.load,
            "cloud": self.cloud,
            "phases": 1 if self._single() else self.charger.phases,
            "current_range": [self.charger.min_a, self.charger.max_a] if self.charger.sets_current and not self.charger.external else None,
            "solar_surplus_w": self.surplus_w if self.mode == CHARGE_SOLAR else None,
            "soc": self.soc(),
            "soc_target": (session.target if session else float(self.charger.target_soc)) if self.uses_soc() else None,
            "reason": self.blocked
            or (EXTERNAL_CAPTAIN if self.external is not None else None)
            or (FULL_OR_ABSENT if session is not None and session.full else None)
            or self.reason,
            "shadow": self.in_shadow,
            "control": "external"
            if self.charger.external
            else (
                "evcc"
                if self.charger.evcc
                else ("automation" if self.charger.automation else ("current" if self.charger.current_entity else "switch"))
            ),
            "follows_solar": self.charger.follows_solar,
            "request": self.request(),
            "target_current": (self.adapter.current_a() if self.request() == REQUEST_CHARGE else 0) if self.charger.automation else None,
            "target_phases": (1 if self._single() else self.charger.phases) if self.charger.automation else None,
            "car": {"id": self.car.id, "name": self.car.name, "soc": self.soc()} if self.car is not None else None,
            "assumed_connected": self.charger.assumed_connected,
            "power_estimate_w": self.power_estimate_w if self.charger.external and self.power_estimate_w != self.accepted_power_w else None,
            "phase_line": self.charger.phase_line,
            "target_w": self.target_w,
            "power_w": self.adapter.power_w(),
            "connected_at": iso(session.connected_at) if session else None,
            "ready_by": iso(session.ready_by) if session else None,
            "not_before": iso(session.not_before) if session and session.not_before else None,
            "wanted_by": iso(session.wanted_by) if session and session.wanted_by else None,
            "week": [t.strftime("%H:%M") if t else None for t in self.charger.ready_by_days] or None,
            "keep_on_full": self.charger.keep_on_full,
            "fixed_current": session.fixed_a if session else None,
            "next": (
                {
                    "ready_by": iso(self.next.ready_by) if self.next.ready_by else None,
                    "goal": self.next.target,
                    "not_before": iso(self.next.not_before) if self.next.not_before else None,
                    "fixed_current": self.next.fixed_a,
                }
                if self.next
                else None
            ),
            "goal": session.target if session else None,
            "goal_unit": "%" if self.uses_soc() else "kWh",
            "charged_kwh": round(session.charged_kwh, 2) if session else None,
            "remaining_kwh": round(self.remaining_kwh(), 2) if session else None,
            "planned_kwh": session.planned_kwh if session else None,
            "cost_eur": session.cost if session else None,
            "reachable": session.reachable if session else None,
            "blocks": session.blocks if session else [],
            "continuous": session.continuous if session else False,
            "default_ready_by": self.charger.ready_by.strftime("%H:%M"),
            "latest_ready_by": iso(self.latest_ready_by()),
            **(
                self.external.as_dict()
                if self.external is not None
                else {"external_window": None, "advice": None, "conflicts": None, "feedback": None}
            ),
            "last_session": (
                {"energy_kwh": self.last_session["energy_kwh"], "finished_at": iso(self.last_session["finished_at"])}
                if self.last_session
                else None
            ),
        }


def _ready_text(ready_by: datetime) -> str:
    """HH:MM, with the date when it lies more than a day ahead (a date picked for one session)."""
    local = dt_util.as_local(ready_by)
    return local.strftime("%d-%m %H:%M" if ready_by - dt_util.utcnow() > timedelta(days=1) else "%H:%M")


def _float(value: str) -> float | None:
    try:
        return float(value)
    except ValueError:
        return None

"""Running one appliance at the moment ZEPHYR plans (SPEC-zephyr-control C3).

The run of an appliance:

1. **Plan** (button): ``zephyr.plan_appliance`` with the goal (*finished by*); state *planned*.
2. ZEPHYR fires ``zephyr_appliance_start`` at the planned start. Control checks every 30 s whether
   the appliance is ready (remote start on, door closed), until *start at most later* has passed;
   state *waiting*.
3. Ready: Control starts it (state *starting*) and waits for the power sensor or status to confirm
   (state *running*), within *confirm within*. Then it watches until it has stopped for 10 minutes
   (state *done*).
4. Not ready in time, the start refused, or no confirmation: state *failed* and a notification.

One captain: when the appliance already runs at the planned start (started by hand or by the
brand's app), Control does nothing. *Start now* clears ZEPHYR's plan first, so the planned event
does not start it a second time. In shadow mode Control checks and logs, but writes nothing.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, time, timedelta
from typing import Any, Final

from homeassistant.components import persistent_notification
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .activity_log import ActivityLog
from .adapters import Adapter, adapter_for
from .appliances import Appliance
from .const import (
    BY_CONTROL,
    BY_OTHER,
    DOMAIN,
    EVENT_APPLIANCE_PLAN_CHANGED,
    EVENT_APPLIANCE_START,
    EVENT_CONTROL_APPLIANCE,
    LOGGER,
    SIGNAL_UPDATE,
    STATE_DONE,
    STATE_FAILED,
    STATE_IDLE,
    STATE_PLANNED,
    STATE_RUNNING,
    STATE_SHADOW,
    STATE_STARTING,
    STATE_WAITING,
    ZEPHYR,
)
from .link import ZephyrLink
from .overview import Overview
from .previews import Previews
from .shadow import Shadow

RETRY: Final = timedelta(seconds=30)
"""How often Control checks again whether the appliance is ready."""
CONFIRM_POLL: Final = timedelta(seconds=15)
WATCH_POLL: Final = timedelta(seconds=60)
DONE_AFTER: Final = timedelta(minutes=10)
"""Not running for this long after a confirmed start = the run is done (washers pause while soaking)."""

FAIL_NOT_READY: Final = "not_ready"
FAIL_TOO_LATE: Final = "too_late"
FAIL_NOT_RUNNING: Final = "not_running"
FAIL_START_REFUSED: Final = "start_refused"


def _number(value: Any) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _planned(response: Any) -> list[dict[str, Any]]:
    """The runs in ZEPHYR's answer or event (both about this one appliance), in order of start."""
    planned = response.get("planned") if isinstance(response, dict) else None
    runs = [r for r in planned if isinstance(r, dict)] if isinstance(planned, list) else []
    return sorted(
        runs,
        key=lambda r: (
            _parse(r.get("best_start") or r.get("fixed_start")) or _parse(r.get("window_start")) or datetime.max.replace(tzinfo=dt_util.UTC)
        ),
    )


def _run(raw: dict[str, Any]) -> dict[str, Any]:
    """One planned run: its start, finish, window and ZEPHYR's figures (None where not given)."""
    start = _parse(raw.get("best_start") or raw.get("fixed_start"))
    finish = _parse(raw.get("finish"))
    if finish is None and start is not None and _number(raw.get("minutes")):
        finish = start + timedelta(minutes=float(raw["minutes"]))
    return {
        "start": start,
        "finish": finish,
        "window_start": _parse(raw.get("window_start")),
        "window_end": _parse(raw.get("window_end")),
        **{k: _number(raw.get(k)) for k in ("cost", "cost_now", "saving", "solar_share", "kwh", "minutes")},
        "_given": {k for k in ("cost", "cost_now", "saving", "solar_share", "kwh", "minutes") if k in raw},
        "reachable": raw.get("reachable", start is not None),
    }


def _sum(values: list[float | None]) -> float | None:
    return round(sum(v for v in values if v is not None), 4) if values and all(v is not None for v in values) else None


def _iso_local(value: datetime | None) -> str | None:
    return dt_util.as_local(value).isoformat() if value else None


def _next(at: time | None, after: datetime | None = None) -> datetime | None:
    """The next moment it is *at* o'clock (local), after *after* (default now)."""
    if at is None:
        return None
    base = dt_util.as_local(after) if after is not None else dt_util.now()
    target = base.replace(hour=at.hour, minute=at.minute, second=0, microsecond=0)
    if target <= base:
        target += timedelta(days=1)
    return target


def _parse(value: Any) -> datetime | None:
    if not value:
        return None
    parsed = dt_util.parse_datetime(str(value))
    return dt_util.as_utc(parsed) if parsed is not None else None


class ApplianceRunner:
    """The state of one appliance and the timer that moves it on."""

    def __init__(
        self,
        hass: HomeAssistant,
        link: ZephyrLink,
        appliance: Appliance,
        last_finished: datetime | None = None,
        on_finished: Callable[[ApplianceRunner], None] | None = None,
    ) -> None:
        self.shadow: Shadow | None = None
        """Shadow mode for all devices (shadow.py): plan, but start nothing."""
        self.hass = hass
        self.link = link
        self.appliance = appliance
        self.adapter: Adapter = adapter_for(hass, appliance)
        self.state = STATE_IDLE
        self.reason: str | None = None
        self.by: str | None = None
        self.planned_start: datetime | None = None
        """The start ZEPHYR chose (``best_start``, or the fixed start); None while ZEPHYR does not tell it."""
        self.planned_finish: datetime | None = None
        self.window_start: datetime | None = None
        """The window ZEPHYR may place the run in (``plan_appliance``'s answer)."""
        self.window_end: datetime | None = None
        self.plan: dict[str, Any] = {}
        """ZEPHYR's figures for the planned run when its contract has them: cost, cost_now, saving, solar_share, kwh, minutes."""
        self.runs: list[dict[str, Any]] = []
        """All planned runs (washing twice: two), in order; ``planned_start`` and the rest are the next one."""
        self.previews: Previews | None = None
        self.last_finished = last_finished
        self._on_finished = on_finished
        self.log: ActivityLog | None = None
        self.overview: Overview | None = None
        self._origin = "plan"
        """Who asked for this start: ``plan`` (ZEPHYR's event) or ``user`` (Start now)."""
        self._run_kwh = 0.0
        self._run_cost: float | None = 0.0
        self._sampled_at: datetime | None = None
        self.deadline: datetime | None = None
        self.started_at: datetime | None = None
        self._confirm_by: datetime | None = None
        self._stopped_since: datetime | None = None
        self._timer: CALLBACK_TYPE | None = None
        self._listeners: list[Callable[[], None]] = []
        self._auto_armed = False

    # --- lifecycle -------------------------------------------------------------------------

    @callback
    def async_start(self) -> Callable[[], None]:
        unsubs = [
            self.hass.bus.async_listen(EVENT_APPLIANCE_START, self._on_zephyr_start),
            self.hass.bus.async_listen(EVENT_APPLIANCE_PLAN_CHANGED, self._on_plan_changed),
        ]
        a = self.appliance
        if a.auto_plan and a.ready_entity is not None:
            # Armed only while it is not ready: at start-up a ready appliance is not planned again (the user may have
            # cleared that plan), the next time it becomes ready is.
            self._auto_armed = self.adapter.readiness() is not None
            watched = [e for e in (a.ready_entity, a.door_entity) if e]
            unsubs.append(async_track_state_change_event(self.hass, watched, self._on_ready_change))

        def stop() -> None:
            for unsub in unsubs:
                unsub()
            self._cancel_timer()

        return stop

    @callback
    def _on_ready_change(self, _event: Event[Any]) -> None:
        """Remote start on and the door closed: plan the run by itself (once per time it becomes ready)."""
        if self.adapter.readiness() is not None:
            self._auto_armed = True
            return
        if not self._auto_armed or self.state != STATE_IDLE:
            return
        self._auto_armed = False
        today, earliest = self._auto_earliest(dt_util.now())
        if not today:
            LOGGER.debug("%s is ready, but not on a day to plan by itself", self.appliance.name)
            return
        self.hass.async_create_task(self._auto_plan(earliest), eager_start=True)

    def _auto_earliest(self, now: datetime) -> tuple[bool, time | None]:
        """Whether to plan (the run begins on a chosen day), and *not before* (None = now, inside the window)."""
        a = self.appliance
        begin, end = a.auto_not_before, a.done_by
        t = now.time()
        inside = False
        if begin is not None and end is not None:
            inside = (begin <= t < end) if begin <= end else (t >= begin or t < end)
        elif begin is not None:
            inside = t >= begin
        if begin is None or inside:
            return now.weekday() in a.auto_days, None
        starts = now.replace(hour=begin.hour, minute=begin.minute, second=0, microsecond=0)
        if starts <= now:
            starts += timedelta(days=1)
        return starts.weekday() in a.auto_days, begin

    async def _auto_plan(self, earliest: time | None) -> None:
        try:
            await self.async_plan(earliest=earliest)
        except HomeAssistantError as err:
            LOGGER.warning("Planning %s by itself failed: %s", self.appliance.name, err)
            return
        if self.log is not None:
            self.log.add(self.appliance.id, "auto_planned")

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    # --- actions (buttons) -----------------------------------------------------------------

    async def async_plan(self, earliest: time | None = None, done_by: time | None = None, runs: int = 1) -> None:
        """Ask ZEPHYR for the best start: not before *earliest*, finished by *done_by* (default: the appliance's goal)."""
        response = await self._call_plan(earliest, done_by, runs, preview=False)
        self._cancel_timer()
        self._read_plan(response)
        self._set(STATE_PLANNED, reason=None, by=None)

    async def async_preview(self, earliest: time | None = None, done_by: time | None = None, runs: int = 1) -> dict[str, Any]:
        """ZEPHYR's proposal without fixing it (feature appliance_preview)."""
        if not self.link.has("appliance_preview"):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="preview_unsupported")

        async def ask() -> dict[str, Any]:
            return self._proposal(await self._call_plan(earliest, done_by, runs, preview=True))

        if self.previews is None:
            return await ask()
        key = (self.appliance.id, earliest, done_by, runs)
        return await self.previews.get(key, ask)

    def _proposal(self, response: Any) -> dict[str, Any]:
        """ZEPHYR's proposal: every run, and in sum the first start, the last finish and the costs together."""
        found = [_run(r) for r in _planned(response)]
        kwh = [r["kwh"] for r in found]
        shares = [r["solar_share"] for r in found]
        share = (
            round(sum(s * k for s, k in zip(shares, kwh, strict=True)) / sum(kwh), 3)
            if found and all(v is not None for v in (*shares, *kwh)) and sum(kwh) > 0
            else (shares[0] if len(found) == 1 else None)
        )
        return {
            "start": _iso_local(found[0]["start"]) if found else None,
            "finish": _iso_local(found[-1]["finish"]) if found else None,
            "cost_eur": _sum([r["cost"] for r in found]),
            "cost_now_eur": _sum([r["cost_now"] for r in found]),
            "solar_share": share,
            "reachable": bool(found) and all(r["reachable"] for r in found),
            "runs": [self._run_out(r) for r in found],
        }

    @staticmethod
    def _run_out(run: dict[str, Any]) -> dict[str, Any]:
        """One run for the panel and the diagnostics (local times)."""
        return {
            "start": _iso_local(run["start"]),
            "finish": _iso_local(run["finish"]),
            "window_start": _iso_local(run["window_start"]),
            "window_end": _iso_local(run["window_end"]),
            "cost_eur": run["cost"],
            "cost_now_eur": run["cost_now"],
            "saving_eur": run["saving"],
            "solar_share": run["solar_share"],
        }

    async def _call_plan(self, earliest: time | None, done_by: time | None, runs: int, *, preview: bool) -> Any:
        if not self.link.has("plan_appliance"):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="zephyr_not_ready")
        data: dict[str, Any] = {"appliance": self.appliance.zephyr_appliance}
        if runs != 1:
            data["runs"] = runs
        start_after = _next(earliest) if earliest is not None else None
        if start_after is not None:
            data["start_after"] = start_after.isoformat()
        done_before = _next(done_by or self.appliance.done_by, after=start_after)
        if done_before is not None:
            data["done_before"] = done_before.isoformat()
        minutes = self.program_minutes()
        if minutes is not None and self.link.has("appliance_minutes"):
            data["minutes"] = minutes  # the chosen program's duration: ZEPHYR stretches the profile to it
        if preview:
            data["preview"] = True
        try:
            return await self.hass.services.async_call(ZEPHYR, "plan_appliance", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="plan_failed", translation_placeholders={"error": str(err)}
            ) from err

    def program_minutes(self) -> int | None:
        """The chosen program's duration in minutes: a duration sensor (s, min, h, d), or a finish time from now."""
        entity = self.appliance.duration_entity
        state = self.hass.states.get(entity) if entity else None
        if state is None or state.state in ("unknown", "unavailable", ""):
            return None
        if state.attributes.get("device_class") == "timestamp":
            finish = dt_util.parse_datetime(state.state)
            minutes = (finish - dt_util.utcnow()).total_seconds() / 60 if finish else None
        else:
            try:
                value = float(state.state)
            except ValueError:
                return None
            per = {"s": 1 / 60, "min": 1, "h": 60, "d": 1440}.get(str(state.attributes.get("unit_of_measurement") or "min"))
            minutes = value * per if per is not None else None
        # A sensible program only: at least 5 minutes and at most a day (0 = no program chosen).
        return round(minutes) if minutes is not None and 5 <= minutes <= 1440 else None

    def _read_plan(self, response: Any) -> None:
        """All runs from ZEPHYR's answer or event (the list replaces the one before); the next one up front."""
        self.runs = [_run(r) for r in _planned(response)]
        self._show(self.runs[0] if self.runs else None)

    def _show(self, run: dict[str, Any] | None) -> None:
        """The next run in the fields that always showed one: the window, the chosen start and the figures when given."""
        run = run or {}
        self.window_start, self.window_end = run.get("window_start"), run.get("window_end")
        self.planned_start, self.planned_finish = run.get("start"), run.get("finish")
        self.plan = {k: run.get(k) for k in run.get("_given", ())}

    def _next_run(self, after: datetime | None) -> dict[str, Any] | None:
        """The first planned run that starts after *after* (the run that just ran), or None."""
        later = [r for r in self.runs if after is None or (r["start"] or r["window_start"] or after) > after + timedelta(minutes=1)]
        self.runs = later
        return later[0] if later else None

    @callback
    def _on_plan_changed(self, event: Event[Any]) -> None:
        if not self.appliance.matches(event.data.get("appliance"), event.data.get("appliance_id")):
            return
        if self.state not in (STATE_IDLE, STATE_PLANNED):
            # Busy with a run: keep the new list for after it, but leave the run alone.
            busy = self.planned_start
            self.runs = [_run(r) for r in _planned(event.data)]
            self._next_run(busy)
            return
        if not event.data.get("planned"):
            self.runs = []
            self._show(None)
            self._set(STATE_IDLE, reason=None, by=None)
            return
        self._read_plan(event.data)
        self._set(STATE_PLANNED, reason=None, by=None)

    async def async_start_now(self) -> None:
        """Start now, outside the plan: clear ZEPHYR's plan first so it does not start twice."""
        await self._clear_zephyr()
        self.runs = []  # ZEPHYR's plan is cleared: no runs after this one
        self._origin = "user"
        self._begin(dt_util.utcnow())

    async def async_cancel(self) -> None:
        """Clear the plan in ZEPHYR and stop waiting; a running appliance is left alone."""
        await self._clear_zephyr()
        self._cancel_timer()
        self.planned_start = self.planned_finish = self.window_start = self.window_end = self.deadline = None
        self.plan = {}
        self.runs = []
        self._set(STATE_IDLE, reason=None, by=None)

    async def _clear_zephyr(self) -> None:
        if not self.link.has("clear_appliance"):
            return
        try:
            await self.hass.services.async_call(ZEPHYR, "clear_appliance", {"appliance": self.appliance.zephyr_appliance}, blocking=True)
        except HomeAssistantError as err:
            LOGGER.warning("Clearing the plan in ZEPHYR failed: %s", err)

    # --- ZEPHYR's start ----------------------------------------------------------------------

    @callback
    def _on_zephyr_start(self, event: Event[Any]) -> None:
        if not self.appliance.matches(event.data.get("appliance"), event.data.get("appliance_id")):
            return
        if self.state in (STATE_STARTING, STATE_RUNNING):
            # A start while the run Control started is still going: the same run (ZEPHYR re-planned it), not a new one.
            LOGGER.debug("ZEPHYR's start for %s ignored: its run is still going", self.appliance.name)
            return
        planned = _parse(event.data.get("start")) or dt_util.utcnow()
        if self.runs:
            self.runs.pop(0)  # ZEPHYR starts the runs in order: this is the first; the rest come after it
        self.planned_finish = _parse(event.data.get("finish")) or self.planned_finish
        self._origin = "plan"
        self._begin(planned)

    @callback
    def _begin(self, planned: datetime) -> None:
        self._cancel_timer()
        now = dt_util.utcnow()
        self.planned_start = planned
        self.deadline = planned + timedelta(minutes=self.appliance.limits.start_grace_min)
        self.started_at = None
        self._stopped_since = None
        if now > self.deadline:
            self._fail(FAIL_TOO_LATE)
            return
        self._set(STATE_WAITING, reason=None, by=None)
        self.hass.async_create_task(self._tick(), f"{DOMAIN}: start appliance")

    # --- the timer ---------------------------------------------------------------------------

    async def _tick(self, _now: Any = None) -> None:
        self._timer = None
        try:
            if self.state == STATE_WAITING:
                await self._try_start()
            elif self.state == STATE_STARTING:
                self._confirm()
            elif self.state == STATE_RUNNING:
                self._watch()
        except Exception:  # a failing appliance must never stop Home Assistant
            LOGGER.exception("Running an appliance failed")

    async def _try_start(self) -> None:
        now = dt_util.utcnow()
        assert self.deadline is not None
        if self.adapter.running():
            # Started by hand or by the brand's app: one captain, Control does nothing.
            self.started_at = now
            self._set(STATE_RUNNING, reason=None, by=BY_OTHER)
            self._schedule(WATCH_POLL)
            return
        reason = self.adapter.readiness()
        if reason is not None:
            if now >= self.deadline:
                self._fail(FAIL_NOT_READY, reason)
                return
            if reason != self.reason:
                self._set(STATE_WAITING, reason=reason, by=None)
            self._schedule(RETRY)
            return
        if not self.appliance.acts or (self.shadow is not None and self.shadow.on):
            LOGGER.info("Plan only: an appliance (%s) would be started now", self.appliance.kind)
            self._set(STATE_SHADOW, reason=None, by=None)
            return
        try:
            await self.adapter.async_start()
        except HomeAssistantError as err:
            LOGGER.warning("Starting an appliance (%s) was refused: %s", self.appliance.adapter, err)
            if now >= self.deadline:
                self._fail(FAIL_START_REFUSED, str(err)[:200])
                return
            self._set(STATE_WAITING, reason=FAIL_START_REFUSED, by=None)
            self._schedule(RETRY)
            return
        self.started_at = now
        self._confirm_by = now + timedelta(minutes=self.appliance.limits.confirm_within_min)
        self._set(STATE_STARTING, reason=None, by=BY_CONTROL)
        self._schedule(CONFIRM_POLL)

    def _meter(self) -> None:
        """What the run used since the last look: power × time, priced at ZEPHYR's quarter."""
        now = dt_util.utcnow()
        watts = self.adapter.power_w()
        if self._sampled_at is not None and watts is not None:
            kwh = watts * (now - self._sampled_at).total_seconds() / 3_600_000
            self._run_kwh += kwh
            price = self.overview.price_at(now) if self.overview is not None else None
            self._run_cost = None if price is None or self._run_cost is None else self._run_cost + kwh * price
        self._sampled_at = now

    def _confirm(self) -> None:
        self._meter()
        running = self.adapter.running()
        if running or running is None:
            # Confirmed, or nothing to confirm with: count it as running.
            self._set(STATE_RUNNING, reason=None if running else "unconfirmed", by=BY_CONTROL)
            self._dismiss()
            if running:
                self._schedule(WATCH_POLL)
            return
        assert self._confirm_by is not None
        if dt_util.utcnow() >= self._confirm_by:
            self._fail(FAIL_NOT_RUNNING)
            return
        self._schedule(CONFIRM_POLL)

    def _watch(self) -> None:
        self._meter()
        running = self.adapter.running()
        if running is None:
            return
        now = dt_util.utcnow()
        if running:
            self._stopped_since = None
        elif self._stopped_since is None:
            self._stopped_since = now
        if not running and (self.adapter.finished() or now - (self._stopped_since or now) >= DONE_AFTER):
            # Done: the appliance says so, or it stood still long enough (a dishwasher pauses while drying).
            self.last_finished = self._stopped_since
            if self._on_finished is not None:
                self._on_finished(self)
            self._set(STATE_DONE, reason=None, by=self.by)
            following = self._next_run(self.planned_start)
            if following is not None:
                # More runs planned (washing twice): on to the next one, waiting for ZEPHYR's start.
                self._show(following)
                self.deadline = self.started_at = None
                self._set(STATE_PLANNED, reason=None, by=None)
            return
        self._schedule(WATCH_POLL)

    # --- helpers -----------------------------------------------------------------------------

    @callback
    def _schedule(self, delay: timedelta) -> None:
        self._cancel_timer()
        self._timer = async_call_later(self.hass, delay, self._tick)

    @callback
    def _cancel_timer(self) -> None:
        if self._timer is not None:
            self._timer()
            self._timer = None

    @callback
    def _set(self, state: str, *, reason: str | None, by: str | None) -> None:
        previous = self.state
        self.state, self.reason, self.by = state, reason, by
        if state != previous:
            self._log(state, by, previous)
        self.hass.bus.async_fire(
            EVENT_CONTROL_APPLIANCE,
            {"appliance": self.appliance.name, "appliance_id": self.appliance.id, "state": state, "reason": reason, "by": by},
        )
        for listener in list(self._listeners):
            listener()
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    @callback
    def _log(self, state: str, by: str | None, previous: str) -> None:
        if state in (STATE_STARTING, STATE_RUNNING) and previous not in (STATE_STARTING, STATE_RUNNING):
            # The start: by plan or by hand in Control, or someone else's (already running).
            self._run_kwh, self._run_cost, self._sampled_at = 0.0, 0.0, dt_util.utcnow()
            if self.log is not None:
                self.log.add(self.appliance.id, "started", "other" if by == BY_OTHER else self._origin)
            return
        if self.log is None:
            return
        if state == STATE_DONE:
            measured = self.adapter.power_w() is not None and self._run_kwh > 0
            cost, cost_now = self.plan.get("cost"), self.plan.get("cost_now")
            saved = cost_now - cost if cost is not None and cost_now is not None and self._origin == "plan" else None
            self.log.add(
                self.appliance.id,
                "done",
                at=self.last_finished,  # when it stopped, not when Control was sure
                energy_kwh=self._run_kwh if measured else None,
                cost_eur=self._run_cost if measured else None,
                saved_eur=saved,
            )
        elif state == STATE_FAILED:
            self.log.add(self.appliance.id, "failed")
        elif state == STATE_SHADOW:
            self.log.add(self.appliance.id, "skipped")

    @callback
    def _fail(self, failure: str, detail: str | None = None) -> None:
        self._cancel_timer()
        self._set(STATE_FAILED, reason=failure if detail is None else f"{failure}: {detail}", by=None)
        self.hass.async_create_task(self._notify(failure, detail), f"{DOMAIN}: notify")

    async def _notify(self, failure: str, detail: str | None) -> None:
        texts = await async_get_translations(self.hass, self.hass.config.language, "exceptions", [DOMAIN])

        def text(key: str) -> str:
            return texts.get(f"component.{DOMAIN}.exceptions.{key}.message", key)

        reason = text(f"reason_{detail}") if detail and f"component.{DOMAIN}.exceptions.reason_{detail}.message" in texts else detail
        message = text(failure).format(
            name=self.appliance.name,
            reason=reason or "-",
            minutes=self.appliance.limits.confirm_within_min,
            deadline=dt_util.as_local(self.deadline).strftime("%H:%M") if self.deadline else "-",
        )
        persistent_notification.async_create(self.hass, message, title=text("notification_title"), notification_id=self._notification_id)

    @callback
    def _dismiss(self) -> None:
        persistent_notification.async_dismiss(self.hass, self._notification_id)

    @property
    def _notification_id(self) -> str:
        return f"{DOMAIN}_{self.appliance.id}"

    def as_dict(self) -> dict[str, Any]:
        """For the sensor and the diagnostics (no names or entities)."""

        def iso(value: datetime | None) -> str | None:
            return value.isoformat() if value else None

        return {
            "state": self.state,
            "reason": self.reason,
            "by": self.by,
            "planned_start": iso(self.planned_start),
            "planned_finish": iso(self.planned_finish),
            "window_start": iso(self.window_start),
            "window_end": iso(self.window_end),
            "deadline": iso(self.deadline),
            "started_at": iso(self.started_at),
            "last_finished": iso(self.last_finished),
            "runs": [self._run_out(r) for r in self.runs],
        }

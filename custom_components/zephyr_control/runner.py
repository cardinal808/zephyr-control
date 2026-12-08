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
from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.components import persistent_notification
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import dt as dt_util

from .adapters import Adapter, adapter_for
from .appliances import Appliance
from .const import (
    BY_CONTROL,
    BY_OTHER,
    DOMAIN,
    EVENT_APPLIANCE_START,
    EVENT_CONTROL_APPLIANCE,
    LOGGER,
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


def _parse(value: Any) -> datetime | None:
    if not value:
        return None
    parsed = dt_util.parse_datetime(str(value))
    return dt_util.as_utc(parsed) if parsed is not None else None


class ApplianceRunner:
    """The state of one appliance and the timer that moves it on."""

    def __init__(self, hass: HomeAssistant, link: ZephyrLink, appliance: Appliance) -> None:
        self.hass = hass
        self.link = link
        self.appliance = appliance
        self.adapter: Adapter = adapter_for(hass, appliance)
        self.state = STATE_IDLE
        self.reason: str | None = None
        self.by: str | None = None
        self.planned_start: datetime | None = None
        self.planned_finish: datetime | None = None
        self.deadline: datetime | None = None
        self.started_at: datetime | None = None
        self._confirm_by: datetime | None = None
        self._stopped_since: datetime | None = None
        self._timer: CALLBACK_TYPE | None = None
        self._listeners: list[Callable[[], None]] = []

    # --- lifecycle -------------------------------------------------------------------------

    @callback
    def async_start(self) -> Callable[[], None]:
        unsub = self.hass.bus.async_listen(EVENT_APPLIANCE_START, self._on_zephyr_start)

        def stop() -> None:
            unsub()
            self._cancel_timer()

        return stop

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    # --- actions (buttons) -----------------------------------------------------------------

    async def async_plan(self) -> None:
        """Ask ZEPHYR for the best start, with the goal *finished by* when set."""
        if not self.link.has("plan_appliance"):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="zephyr_not_ready")
        data: dict[str, Any] = {"appliance": self.appliance.zephyr_appliance}
        done_before = self._next_done_by()
        if done_before is not None:
            data["done_before"] = done_before.isoformat()
        try:
            response = await self.hass.services.async_call(ZEPHYR, "plan_appliance", data, blocking=True, return_response=True)
        except HomeAssistantError as err:
            raise HomeAssistantError(
                translation_domain=DOMAIN, translation_key="plan_failed", translation_placeholders={"error": str(err)}
            ) from err
        planned = (response or {}).get("planned") if isinstance(response, dict) else None
        first = planned[0] if isinstance(planned, list) and planned and isinstance(planned[0], dict) else {}
        self._cancel_timer()
        self.planned_start = _parse(first.get("fixed_start") or first.get("window_start"))
        self.planned_finish = _parse(first.get("window_end"))
        self._set(STATE_PLANNED, reason=None, by=None)

    async def async_start_now(self) -> None:
        """Start now, outside the plan: clear ZEPHYR's plan first so it does not start twice."""
        await self._clear_zephyr()
        self._begin(dt_util.utcnow())

    async def async_cancel(self) -> None:
        """Clear the plan in ZEPHYR and stop waiting; a running appliance is left alone."""
        await self._clear_zephyr()
        self._cancel_timer()
        self.planned_start = self.planned_finish = self.deadline = None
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
        planned = _parse(event.data.get("start")) or dt_util.utcnow()
        self.planned_finish = _parse(event.data.get("finish")) or self.planned_finish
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
        if not self.appliance.acts:
            LOGGER.info("Shadow mode: an appliance (%s) would be started now", self.appliance.kind)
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

    def _confirm(self) -> None:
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
        running = self.adapter.running()
        if running is None:
            return
        now = dt_util.utcnow()
        if running:
            self._stopped_since = None
        elif self._stopped_since is None:
            self._stopped_since = now
        elif now - self._stopped_since >= DONE_AFTER:
            self._set(STATE_DONE, reason=None, by=self.by)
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
        self.state, self.reason, self.by = state, reason, by
        self.hass.bus.async_fire(
            EVENT_CONTROL_APPLIANCE,
            {"appliance": self.appliance.name, "appliance_id": self.appliance.id, "state": state, "reason": reason, "by": by},
        )
        for listener in list(self._listeners):
            listener()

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

    def _next_done_by(self) -> datetime | None:
        done_by = self.appliance.done_by
        if done_by is None:
            return None
        now = dt_util.now()
        target = now.replace(hour=done_by.hour, minute=done_by.minute, second=0, microsecond=0)
        if target <= now:
            target += timedelta(days=1)
        return target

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
            "deadline": iso(self.deadline),
            "started_at": iso(self.started_at),
        }

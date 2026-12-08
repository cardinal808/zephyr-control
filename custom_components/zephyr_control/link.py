"""The link with ZEPHYR: is it there, and does its contract fit (SPEC-zephyr-control §4.1, C1)?

ZEPHYR Control only uses ZEPHYR's contract: actions, events and entities (ZEPHYR's docs/API.md).
``zephyr.get_api`` tells the contract's version and features. The check runs at the start, when
ZEPHYR (re)registers its actions (a reload, an update) and every 10 minutes. When it does not
fit, a repair issue says what to do, and the parts of Control that need ZEPHYR wait.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.const import EVENT_SERVICE_REGISTERED
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import DOMAIN, ISSUE_MISSING, ISSUE_TOO_OLD, ISSUE_UNSUPPORTED, LOGGER, REQUIRED_FEATURES, SUPPORTED_API, ZEPHYR

CHECK_EVERY: Final = timedelta(minutes=10)

OK: Final = "ok"
MISSING: Final = "missing"
"""ZEPHYR is not installed or not loaded."""
TOO_OLD: Final = "too_old"
"""ZEPHYR is there but older than the contract (no ``get_api``), or lacks a needed feature."""
UNSUPPORTED: Final = "unsupported"
"""ZEPHYR's contract has a version this release does not know (update ZEPHYR Control)."""
ERROR: Final = "error"
STATES: Final = (OK, MISSING, TOO_OLD, UNSUPPORTED, ERROR)


@dataclass
class ZephyrLink:
    """What is known about ZEPHYR's contract."""

    hass: HomeAssistant
    state: str = MISSING
    api_version: int | None = None
    zephyr_version: str | None = None
    features: tuple[str, ...] = ()
    missing_features: tuple[str, ...] = ()
    checked_at: datetime | None = None
    error: str | None = None
    _listeners: list[Callable[[], None]] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return self.state == OK

    def has(self, feature: str) -> bool:
        return self.ok and feature in self.features

    async def async_check(self) -> str:
        """Ask ZEPHYR for its contract and keep the repair issues in step."""
        self.checked_at = dt_util.utcnow()
        self.error = None
        if not self.hass.services.has_service(ZEPHYR, "get_api"):
            # ZEPHYR loaded (it has its other actions) but older than the contract, or not there.
            self.state = TOO_OLD if self.hass.services.has_service(ZEPHYR, "get_plan") else MISSING
            self.api_version, self.zephyr_version, self.features, self.missing_features = None, None, (), REQUIRED_FEATURES
        else:
            try:
                response = await self.hass.services.async_call(ZEPHYR, "get_api", {}, blocking=True, return_response=True)
            except HomeAssistantError as err:
                self.state, self.error = ERROR, f"{type(err).__name__}: {err}"[:200]
            else:
                self._read(response)
        self._issues()
        for listener in list(self._listeners):
            listener()
        return self.state

    def _read(self, response: Any) -> None:
        data = response if isinstance(response, dict) else {}
        version = data.get("api_version")
        self.api_version = version if isinstance(version, int) else None
        self.zephyr_version = str(data["zephyr_version"]) if data.get("zephyr_version") else None
        raw = data.get("features")
        self.features = tuple(str(f) for f in raw) if isinstance(raw, list) else ()
        self.missing_features = tuple(f for f in REQUIRED_FEATURES if f not in self.features)
        if self.api_version not in SUPPORTED_API:
            self.state = UNSUPPORTED
        elif self.missing_features:
            self.state = TOO_OLD
        else:
            self.state = OK

    def _issues(self) -> None:
        wanted = {MISSING: ISSUE_MISSING, TOO_OLD: ISSUE_TOO_OLD, UNSUPPORTED: ISSUE_UNSUPPORTED}.get(self.state)
        for issue in (ISSUE_MISSING, ISSUE_TOO_OLD, ISSUE_UNSUPPORTED):
            if issue != wanted:
                ir.async_delete_issue(self.hass, DOMAIN, issue)
        if wanted is None:
            return
        LOGGER.warning("ZEPHYR's contract does not fit: %s (api %s, features %s)", self.state, self.api_version, self.features)
        ir.async_create_issue(
            self.hass,
            DOMAIN,
            wanted,
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING if wanted == ISSUE_MISSING else ir.IssueSeverity.ERROR,
            translation_key=wanted,
            translation_placeholders={
                "api_version": str(self.api_version) if self.api_version is not None else "-",
                "zephyr_version": self.zephyr_version or "-",
                "missing": ", ".join(self.missing_features) or "-",
                "supported": ", ".join(str(v) for v in sorted(SUPPORTED_API)),
            },
        )

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @callback
    def async_start(self) -> Callable[[], None]:
        """Check now, when ZEPHYR registers an action, and every 10 minutes."""

        async def check(_now: Any = None) -> None:
            try:
                await self.async_check()
            except Exception:  # the check must never stop Home Assistant
                LOGGER.exception("Checking ZEPHYR's contract failed")

        pending: Callable[[], None] | None = None

        @callback
        def registered(event: Event[Any]) -> None:
            if event.data.get("domain") == ZEPHYR:
                # ZEPHYR registers its actions one by one at its start: check once they are there.
                nonlocal pending
                if pending is None:

                    @callback
                    def later(_now: Any) -> None:
                        nonlocal pending
                        pending = None
                        self.hass.async_create_task(check(), "zephyr_control: check ZEPHYR")

                    pending = async_call_later(self.hass, 2, later)

        self.hass.async_create_task(check(), "zephyr_control: check ZEPHYR")
        undo = [
            self.hass.bus.async_listen(EVENT_SERVICE_REGISTERED, registered),
            async_track_time_interval(self.hass, check, CHECK_EVERY),
        ]

        def stop() -> None:
            for u in undo:
                u()
            if pending is not None:
                pending()

        return stop

    def as_dict(self) -> dict[str, Any]:
        return {
            "state": self.state,
            "api_version": self.api_version,
            "zephyr_version": self.zephyr_version,
            "features": list(self.features),
            "missing_features": list(self.missing_features),
            "checked_at": self.checked_at.isoformat() if self.checked_at else None,
            "error": self.error,
        }

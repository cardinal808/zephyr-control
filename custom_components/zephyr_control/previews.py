"""ZEPHYR's proposals for the panel, shared: one at a time, and an answer kept for 5 minutes.

A proposal makes ZEPHYR place the runs again, which costs it seconds of CPU. Every open browser
asks one per appliance and again on every change in the dialog. So: one key per appliance and
question (*not before*, *done by*, runs); the answer holds 5 minutes, or until ZEPHYR's plan
changes (``zephyr_plan_changed``, ``zephyr_appliance_plan_changed``). Only one question goes to
ZEPHYR at a time; a second waits, and gets the same answer when it asks the same.
"""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable, Hashable
from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import EVENT_APPLIANCE_PLAN_CHANGED

KEEP: Final = timedelta(minutes=5)
PLAN_CHANGED: Final = "zephyr_plan_changed"


class Previews:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._answers: dict[Hashable, tuple[datetime, dict[str, Any]]] = {}
        self._lock = asyncio.Lock()
        self.asked = 0
        """How often ZEPHYR was really asked (for the tests and the diagnostics)."""

    @callback
    def async_start(self) -> Callable[[], None]:
        unsubs = [self.hass.bus.async_listen(name, self._changed) for name in (PLAN_CHANGED, EVENT_APPLIANCE_PLAN_CHANGED)]

        def stop() -> None:
            for unsub in unsubs:
                unsub()

        return stop

    @callback
    def _changed(self, _event: Event[Any]) -> None:
        self._answers.clear()

    async def get(self, key: Hashable, ask: Callable[[], Awaitable[dict[str, Any]]]) -> dict[str, Any]:
        if (kept := self._fresh(key)) is not None:
            return kept
        async with self._lock:
            if (kept := self._fresh(key)) is not None:
                return kept  # asked meanwhile by another browser
            self.asked += 1
            answer = await ask()
            self._answers[key] = (dt_util.utcnow(), answer)
            return answer

    def _fresh(self, key: Hashable) -> dict[str, Any] | None:
        kept = self._answers.get(key)
        if kept is None or dt_util.utcnow() - kept[0] >= KEEP:
            return None
        return kept[1]

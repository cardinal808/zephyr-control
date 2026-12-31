"""What Control did in the last day, for the panel's overview (C8, OPDRACHT-control-api-overview).

One line per event: ``started``, ``done``, ``failed``, ``skipped`` (an appliance) and ``charged``
(the EV charger: goal reached or unplugged) and ``switched_off`` (an airco by its rules, ``by``
``time`` or ``expensive``), with who started it (``plan``, ``user``, ``other``) and,
for a finished run, the energy and its cost when Control measured them (power × time × ZEPHYR's
price of that quarter). Kept over a restart; lines older than a day go.

``today`` sums the costs since midnight and, only when ZEPHYR gave both figures for the runs,
what planning saved (cost when started at once − cost at the chosen start). No estimates.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN, SIGNAL_UPDATE, STORAGE_VERSION

LOG_STORAGE_KEY: Final = f"{DOMAIN}.log"
KEEP: Final = timedelta(hours=24)
SHOWN: Final = 20
EVENTS: Final = ("started", "done", "failed", "skipped", "charged", "switched_off")


class ActivityLog:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store[list[dict[str, Any]]] = Store(hass, STORAGE_VERSION, LOG_STORAGE_KEY)
        self.lines: list[dict[str, Any]] = []

    async def async_load(self) -> None:
        stored = await self._store.async_load() or []
        self.lines = [line for line in stored if isinstance(line, dict) and _at(line) is not None]
        self._trim()

    @callback
    def add(
        self,
        appliance_id: str,
        event: str,
        by: str | None = None,
        energy_kwh: float | None = None,
        cost_eur: float | None = None,
        saved_eur: float | None = None,
        at: datetime | None = None,
    ) -> None:
        self.lines.append(
            {
                "at": (at or dt_util.utcnow()).isoformat(),
                "id": appliance_id,
                "event": event,
                "by": by,
                "energy_kwh": round(energy_kwh, 3) if energy_kwh is not None else None,
                "cost_eur": round(cost_eur, 3) if cost_eur is not None else None,
                "saved_eur": round(saved_eur, 3) if saved_eur is not None else None,
            }
        )
        self._trim()
        self._store.async_delay_save(lambda: list(self.lines), 5)
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    def _trim(self) -> None:
        since = dt_util.utcnow() - KEEP
        self.lines = [line for line in self.lines if (_at(line) or since) > since][-100:]

    def as_list(self) -> list[dict[str, Any]]:
        """The last day, newest first, at most 20 lines (without the internal saving)."""
        self._trim()
        return [
            {**{k: v for k, v in line.items() if k != "saved_eur"}, "at": dt_util.as_local(_at(line) or dt_util.utcnow()).isoformat()}
            for line in reversed(self.lines[-SHOWN:])
        ]

    def today(self) -> dict[str, float | None]:
        midnight = dt_util.start_of_local_day()
        finished = [line for line in self.lines if line["event"] in ("done", "charged") and (_at(line) or midnight) >= midnight]
        costs = [line["cost_eur"] for line in finished if line.get("cost_eur") is not None]
        saved = [line["saved_eur"] for line in finished if line.get("saved_eur") is not None]
        return {
            "cost_eur": round(sum(costs), 2) if costs else None,
            "saved_eur": round(sum(saved), 2) if saved else None,
        }


def _at(line: dict[str, Any]) -> datetime | None:
    parsed = dt_util.parse_datetime(str(line.get("at") or ""))
    return dt_util.as_utc(parsed) if parsed is not None else None

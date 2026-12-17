"""ZEPHYR's prices and solar per quarter, for the panel's overview (C8, OPDRACHT-control-api-overview).

Read from ``zephyr.get_plan`` → ``timeline``: ``buy`` (€/kWh all-in import), ``solar`` (kWh in the
slot) and ``indicative``. Fetched when the link is ok and every five minutes; the panel is told only
when ZEPHYR calculated a new plan. Control also uses the price of the current quarter to put a cost
on what a run or a charging session actually used.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import DOMAIN, LOGGER, SIGNAL_UPDATE, ZEPHYR
from .link import ZephyrLink

REFRESH: Final = timedelta(minutes=5)
SLOT: Final = timedelta(minutes=15)


class Overview:
    def __init__(self, hass: HomeAssistant, link: ZephyrLink) -> None:
        self.hass = hass
        self.link = link
        self.calculated_at: str | None = None
        self.slots: list[dict[str, Any]] = []
        """{start (datetime, UTC), end, price, solar_kw, indicative}, in time order."""
        self.conflicts: dict[str, list[dict[str, Any]]] = {}
        self.feedback: dict[str, dict[str, Any]] = {}
        """Z9 as get_plan gives it per load (conflicts, cost, saving, best), for after a restart."""
        """Z9 (feature plan_feedback): per load with fixed blocks, where it and the house go over the grid limit."""

    @callback
    def async_start(self) -> Callable[[], None]:
        @callback
        def link_changed() -> None:
            self.hass.async_create_task(self.async_refresh(), f"{DOMAIN}: overview")

        unsubs: list[CALLBACK_TYPE] = [
            async_track_time_interval(self.hass, self._refresh, REFRESH),
            self.link.async_add_listener(link_changed),
        ]

        def stop() -> None:
            for unsub in unsubs:
                unsub()

        return stop

    async def _refresh(self, _now: Any = None) -> None:
        await self.async_refresh()

    async def async_refresh(self) -> None:
        if not self.link.has("get_plan"):
            if self.slots:
                self.slots, self.calculated_at = [], None
                async_dispatcher_send(self.hass, SIGNAL_UPDATE)
            return
        try:
            plan = await self.hass.services.async_call(ZEPHYR, "get_plan", {}, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.debug("Reading ZEPHYR's plan failed: %s", err)
            return
        if not isinstance(plan, dict):
            return
        calculated_at = plan.get("calculated_at")
        if calculated_at == self.calculated_at and self.slots:
            return
        self.calculated_at = calculated_at if isinstance(calculated_at, str) else None
        self.slots = _slots(plan.get("timeline"))
        flexible = plan.get("flexible")
        loads = flexible.get("loads") if isinstance(flexible, dict) else None
        self.feedback = {
            str(load): dict(data) for load, data in (loads.items() if isinstance(loads, dict) else []) if isinstance(data, dict)
        }
        self.conflicts = {
            str(load): read_conflicts(data.get("conflicts"))
            for load, data in (loads.items() if isinstance(loads, dict) else [])
            if isinstance(data, dict) and "conflicts" in data
        }
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    @property
    def horizon_end(self) -> datetime | None:
        """The end of ZEPHYR's last planned quarter: how far it plans ahead (known prices plus its
        forecast days), or None without a plan."""
        return self.slots[-1]["end"] if self.slots else None

    def price_at(self, when: datetime) -> float | None:
        """The all-in import price of the quarter that holds *when*, or None."""
        for slot in self.slots:
            if slot["start"] <= when < slot["end"]:
                price = slot["price"]
                return float(price) if price is not None else None
        return None

    def as_list(self, now: datetime, end: datetime) -> list[dict[str, Any]]:
        """The quarters from the one holding *now* up to *end*, for the panel."""
        return [
            {
                "start": dt_util.as_local(s["start"]).isoformat(),
                "price": s["price"],
                "solar_kw": s["solar_kw"],
                "indicative": s["indicative"],
                "action": s["action"],
                "battery_kw": s["battery_kw"],
                "soc": s["soc"],
            }
            for s in self.slots
            if s["end"] > now and s["start"] < end
        ]


def _number(value: Any) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _slots(timeline: Any) -> list[dict[str, Any]]:
    rows = []
    for row in timeline if isinstance(timeline, list) else []:
        if not isinstance(row, dict):
            continue
        start = dt_util.parse_datetime(str(row.get("start") or ""))
        if start is not None:
            rows.append((dt_util.as_utc(start), row))
    rows.sort(key=lambda r: r[0])
    slots = []
    for i, (start, row) in enumerate(rows):
        end = rows[i + 1][0] if i + 1 < len(rows) else start + SLOT
        if end <= start or end - start > timedelta(hours=1):
            end = start + SLOT
        hours = (end - start).total_seconds() / 3600
        solar = _number(row.get("solar"))
        slots.append(
            {
                "start": start,
                "end": end,
                "price": _number(row.get("buy")),
                "solar_kw": round(solar / hours, 3) if solar is not None else None,
                "indicative": bool(row.get("indicative")),
                # ZEPHYR's battery plan, as it gives it (C8, OPDRACHT-control-api-accu); None without a battery.
                "action": row.get("action") if isinstance(row.get("action"), str) else None,
                "battery_kw": _number(row.get("battery_kw")),
                "soc": _number(row.get("soc")),
            }
        )
    return slots


def read_conflicts(raw: Any) -> list[dict[str, Any]]:
    """ZEPHYR's plan feedback (Z9) for the panel: the kinds Control knows, times local."""
    out = []
    for item in raw if isinstance(raw, list) else []:
        if not isinstance(item, dict) or item.get("kind") != "grid_limit":
            continue  # ignore kinds this Control does not know (docs/API.md)
        start, end = dt_util.parse_datetime(str(item.get("start") or "")), dt_util.parse_datetime(str(item.get("end") or ""))
        if start is None or end is None:
            continue
        out.append(
            {
                "start": dt_util.as_local(start).isoformat(),
                "end": dt_util.as_local(end).isoformat(),
                "kind": "grid_limit",
                "over_w": _number(item.get("over_w")),
            }
        )
    return out

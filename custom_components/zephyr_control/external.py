"""A charger the car's app steers (C9, B2): Control reads it, counts it and advises; it never writes.

- **Read**: the planned start and stop the user picked from the car's integration (any entity with
  a time or a date and time), the car's state of charge, the power if there is a sensor.
- **Count**: the app's window × the car's power goes to ZEPHYR as fixed blocks (``origin: app``),
  so the batteries do not charge from the grid next to it above the limit, and do not feed the car.
- **Advise**: the kWh still needed for the goal at the car's power, in the cheapest unbroken run of
  quarters before *ready by* (ZEPHYR's quarter prices); shown with what it saves against the app's
  window. Control does not set it: the user does, in the app.
- **Power unknown (B4)**: 2.3 kW until measured; Control measures it from the rise of the state of
  charge in the app's window and shows it; it is used only when the user takes it over.
- **The grid**: Control cannot switch it off; when the room is gone while it charges, a notification.
"""

from __future__ import annotations

from datetime import datetime, time, timedelta
from typing import TYPE_CHECKING, Any, Final

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from .const import DOMAIN, LOGGER, ZEPHYR
from .feedback import PlanFeedback
from .zephyr_fields import block_battery

if TYPE_CHECKING:
    from .charger_runner import ChargerRunner

QUARTER: Final = timedelta(minutes=15)
MEASURE_AFTER: Final = timedelta(minutes=30)
MEASURE_MIN_SOC: Final = 2.0
GRID_WARN_AFTER: Final = timedelta(minutes=1)
EXTERNAL_GRID: Final = "external_grid"


def _moment(value: str | None, now: datetime) -> datetime | time | None:
    if value in (None, "", STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    text = str(value).strip()
    parsed = dt_util.parse_datetime(text)
    if parsed is not None:
        return dt_util.as_utc(parsed if parsed.tzinfo else parsed.replace(tzinfo=dt_util.get_default_time_zone()))
    try:
        return time.fromisoformat(text)
    except ValueError:
        return None


def window(start_value: str | None, end_value: str | None, now: datetime) -> tuple[datetime, datetime] | None:
    """The app's planned window: two dates and times, or two times (the next window that has not ended)."""
    start, end = _moment(start_value, now), _moment(end_value, now)
    if start is None or end is None:
        return None
    if isinstance(start, time) or isinstance(end, time):
        local = dt_util.as_local(now)
        day = local.date()
        s = start if isinstance(start, time) else dt_util.as_local(start).time()
        e = end if isinstance(end, time) else dt_util.as_local(end).time()
        begin = datetime.combine(day, s, tzinfo=local.tzinfo)
        finish = datetime.combine(day, e, tzinfo=local.tzinfo)
        if finish <= begin:
            finish += timedelta(days=1)
        if finish <= local:
            begin, finish = begin + timedelta(days=1), finish + timedelta(days=1)
        if begin - timedelta(days=1) <= local < finish - timedelta(days=1):
            begin, finish = begin - timedelta(days=1), finish - timedelta(days=1)  # over midnight, still running
        return dt_util.as_utc(begin), dt_util.as_utc(finish)
    if end <= start:
        return None
    return start, end


class ExternalCharger:
    def __init__(self, runner: ChargerRunner) -> None:
        self.runner = runner
        self.hass = runner.hass
        self.window: tuple[datetime, datetime] | None = None
        self.advice: dict[str, Any] | None = None
        self.reported: list[dict[str, Any]] = []
        self._soc_from: tuple[datetime, float] | None = None
        self._short_since: datetime | None = None
        self._warned_grid = False
        self.plan_feedback = PlanFeedback()

    def _state(self, entity_id: str | None) -> str | None:
        state = self.hass.states.get(entity_id) if entity_id else None
        return state.state if state is not None else None

    async def async_step(self, now: datetime) -> None:
        r, c = self.runner, self.runner.charger
        self.window = window(self._state(c.planned_start_entity), self._state(c.planned_end_entity), now)
        power = r.fixed_w() or 0
        remaining = r.remaining_kwh()
        await self._report(now, power, remaining)
        self.advice = self._advise(now, power, remaining)
        self._measure(now)
        await self._watch_grid(now)

    # --- count ------------------------------------------------------------------------------

    async def _report(self, now: datetime, power: int, remaining: float) -> None:
        r = self.runner
        wanted: list[dict[str, Any]] = []
        if self.window is not None and self.window[1] > now and remaining > 0.05 and power > 0:
            start, end = self.window
            hours = remaining / (power / 1000)
            end = min(end, max(start, now) + timedelta(hours=hours))  # the app stops when the car is at its goal
            wanted = [{"start": start.isoformat(), "end": end.isoformat(), "power_w": power}]
        if not r.link.has("fixed_blocks"):
            self.reported = []
            return
        if wanted == self.reported:
            return
        if wanted:
            c = r.charger
            data = {
                "load": r.load,
                "fixed_blocks": wanted,
                "origin": "app",
                "consumer": r.load,
                **block_battery(c.block_battery, c.block_battery_w, r.link),
            }
            ok = await self._call("plan_flexible", data, response=True)
        else:
            ok = await self._call("clear_flexible", {"load": r.load})
        if ok:
            self.reported = wanted

    async def async_clear(self) -> None:
        if self.reported and self.runner.link.has("fixed_blocks"):
            await self._call("clear_flexible", {"load": self.runner.load})
        self.reported, self.advice, self._soc_from, self._warned_grid = [], None, None, False

    async def _call(self, service: str, data: dict[str, Any], response: bool = False) -> bool:
        try:
            await self.hass.services.async_call(ZEPHYR, service, data, blocking=True, return_response=response)
        except HomeAssistantError as err:
            LOGGER.warning("Reporting the app's charging window to ZEPHYR failed (%s): %s", service, err)
            return False
        return True

    # --- advise -----------------------------------------------------------------------------

    def _advise(self, now: datetime, power: int, remaining: float) -> dict[str, Any] | None:
        r = self.runner
        session = r.session
        overview = r.overview
        if session is None or overview is None or remaining <= 0.05 or power <= 0:
            return None
        quarters = max(1, -(-int(remaining / (power / 1000) * 4 * 1000) // 1000))  # whole quarters, up
        kwh_q = power / 1000 / 4
        slots = [s for s in overview.slots if s["start"] >= now - QUARTER and s["end"] <= session.ready_by and s["end"] > now]
        best: tuple[float, int] | None = None
        for i in range(len(slots) - quarters + 1):
            run = slots[i : i + quarters]
            if any(run[k + 1]["start"] != run[k]["end"] for k in range(len(run) - 1)) or any(s["price"] is None for s in run):
                continue
            cost = sum(float(s["price"]) * kwh_q for s in run)
            if best is None or cost < best[0] - 1e-9:
                best = (cost, i)
        if best is None:
            return None
        start, end = slots[best[1]]["start"], slots[best[1] + quarters - 1]["end"]
        app_price = self._window_price(overview.slots, quarters)
        advice_price = best[0] / (quarters * kwh_q)
        return {
            "start": dt_util.as_local(start).isoformat(),
            "end": dt_util.as_local(end).isoformat(),
            "kwh": round(remaining, 1),
            "cost_eur": round(best[0], 2),
            "saving_eur": round((app_price - advice_price) * remaining, 2) if app_price is not None else None,
        }

    def _window_price(self, slots: list[dict[str, Any]], quarters: int) -> float | None:
        """The average price of the app's window (its first quarters, as many as needed)."""
        if self.window is None:
            return None
        run = [s for s in slots if s["end"] > self.window[0] and s["start"] < self.window[1]][:quarters]
        if not run or any(s["price"] is None for s in run):
            return None
        return sum(float(s["price"]) for s in run) / len(run)

    # --- measure the power (B4) -------------------------------------------------------------

    def _measure(self, now: datetime) -> None:
        r = self.runner
        soc, battery = r.soc(), r.battery_kwh()
        inside = self.window is not None and self.window[0] <= now < self.window[1]
        charging = r.adapter.charging()
        if soc is None or not battery or not inside or charging is False:
            self._soc_from = None
            return
        if self._soc_from is None:
            self._soc_from = (now, soc)
            return
        since, first = self._soc_from
        rise = soc - first
        if now - since >= MEASURE_AFTER and rise >= MEASURE_MIN_SOC:
            hours = (now - since).total_seconds() / 3600
            grid_kw = rise / 100 * battery / hours / r.charger.efficiency
            estimate = int(round(grid_kw * 10) * 100)
            if estimate != r.power_estimate_w:
                r.power_estimate_w = estimate
                r._persist()

    # --- the grid ---------------------------------------------------------------------------

    async def _watch_grid(self, now: datetime) -> None:
        r = self.runner
        room = r._headroom()
        charging = r.adapter.charging() or (self.window is not None and self.window[0] <= now < self.window[1])
        if room is None or room >= 0 or not charging:
            self._short_since = None
            return
        self._short_since = self._short_since or now
        if now - self._short_since >= GRID_WARN_AFTER and not self._warned_grid:
            self._warned_grid = True
            self.hass.async_create_task(r._notify(EXTERNAL_GRID), f"{DOMAIN}: notify")

    def as_dict(self) -> dict[str, Any]:
        w = self.window
        return {
            "external_window": {"start": dt_util.as_local(w[0]).isoformat(), "end": dt_util.as_local(w[1]).isoformat()} if w else None,
            "advice": self.advice,
            "conflicts": self.conflicts(),
            "feedback": feedback.as_dict() if (feedback := self._feedback()) is not None else None,
        }

    def on_feedback(self, data: dict[str, Any]) -> None:
        self.plan_feedback.update(data)

    def _feedback(self) -> PlanFeedback | None:
        """Z9: where the app's window goes over the grid limit, and what it costs; None without feature plan_feedback."""
        r = self.runner
        if not r.link.has("plan_feedback"):
            return None
        if self.plan_feedback.data is None and r.overview is not None and r.load in r.overview.feedback:
            self.plan_feedback.update(r.overview.feedback[r.load])
        return self.plan_feedback

    def conflicts(self) -> list[dict[str, Any]] | None:
        feedback = self._feedback()
        return feedback.conflicts() if feedback is not None else None

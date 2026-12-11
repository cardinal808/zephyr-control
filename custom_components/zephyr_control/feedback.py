"""ZEPHYR's feedback on a plan another planner made (Z9: EVCC, the car's app).

ZEPHYR gives, per load with fixed blocks (``zephyr_plan_feedback`` and ``get_plan`` →
``flexible.loads.<load>``): ``conflicts`` with the grid limit, what the plan costs (``cost``,
``solar_kwh``), and ``best`` — its own choice for the same kWh — with ``saving`` when that is at
least € 0.10 cheaper.

Control shows the conflicts as they come. A saving only from € 0.25, and only when it stays about
the same (within € 0.05) two plans in a row, so a passing price blip does not nag (EVCC-opdracht §4).
Control changes nothing about the plan: EVCC (or the user) decides.
"""

from __future__ import annotations

from typing import Any, Final

from homeassistant.util import dt as dt_util

from .overview import read_conflicts

SHOW_SAVING_EUR: Final = 0.25
STABLE_EUR: Final = 0.05
STABLE_PLANS: Final = 2


def _number(value: Any) -> float | None:
    return float(value) if isinstance(value, int | float) and not isinstance(value, bool) else None


def _blocks(raw: Any) -> list[dict[str, Any]]:
    out = []
    for block in raw if isinstance(raw, list) else []:
        if not isinstance(block, dict):
            continue
        start, end = dt_util.parse_datetime(str(block.get("start") or "")), dt_util.parse_datetime(str(block.get("end") or ""))
        if start is None or end is None:
            continue
        out.append(
            {
                "start": dt_util.as_local(start).isoformat(),
                "end": dt_util.as_local(end).isoformat(),
                "power_w": _number(block.get("power_w")),
            }
        )
    return out


class PlanFeedback:
    """The last feedback of one load, and whether its saving is steady enough to show."""

    def __init__(self) -> None:
        self.data: dict[str, Any] | None = None
        self._savings: list[float] = []

    def update(self, data: dict[str, Any]) -> None:
        """A new feedback (the event, or get_plan the first time)."""
        self.data = data
        saving = _number(data.get("saving")) or 0.0
        self._savings = [*self._savings[-(STABLE_PLANS - 1) :], saving] if STABLE_PLANS > 1 else [saving]

    def steady_saving(self) -> float | None:
        if len(self._savings) < STABLE_PLANS:
            return None
        last = self._savings[-STABLE_PLANS:]
        if min(last) < SHOW_SAVING_EUR or max(last) - min(last) > STABLE_EUR:
            return None
        return round(last[-1], 2)

    def conflicts(self) -> list[dict[str, Any]]:
        return read_conflicts((self.data or {}).get("conflicts"))

    def as_dict(self) -> dict[str, Any] | None:
        """For the panel: what the plan costs, and ZEPHYR's cheaper plan once the saving is steady."""
        if self.data is None:
            return None
        saving = self.steady_saving()
        best = self.data.get("best") if saving is not None else None
        return {
            "cost_eur": _number(self.data.get("cost")),
            "solar_kwh": _number(self.data.get("solar_kwh")),
            "saving_eur": saving,
            "best": {
                "blocks": _blocks(best.get("blocks")),
                "cost_eur": _number(best.get("cost")),
                "solar_kwh": _number(best.get("solar_kwh")),
            }
            if isinstance(best, dict)
            else None,
        }

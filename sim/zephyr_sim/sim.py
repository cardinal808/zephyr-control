"""The simulated devices. Nothing here switches real power: the numbers only behave as if.

- **Charger** (for ZEPHYR Control's *generic* charger adapter): a car plugged in or not, a charge
  switch, a current (6–16 A) and the phases (1 or 3). While the switch is on and the car is not
  full, the power is current × phases × 230 V; the energy counter and the car's state of charge
  rise with it. A full car takes nothing (as a real one).
- **EVCC** (for the adapter *EVCC*): one loadpoint with its own car, a mode (off, now, smart), a
  plan (a goal time and one planned window) and a target SOC. EVCC "charges" by itself: in *now*
  at the maximum, in *smart* in the planned window (there is no sun in the simulator). Its state
  is served as EVCC's ``/api/state``, and its mode can be set with
  ``POST /api/loadpoints/1/mode/<mode>`` (the paths and field names of EVCC's public REST
  documentation), so Control can steer it when it is the captain.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, time, timedelta
from typing import Any, Final

from homeassistant.util import dt as dt_util

from .const import VOLTAGE

EVCC_MODES: Final = {"off": "off", "now": "now", "pv": "smart", "minpv": "smart", "smart": "smart"}
"""What EVCC's mode endpoint takes, and what it reads back (pv and minpv are aliases of smart)."""


@dataclass
class Car:
    battery_kwh: float = 60.0
    soc: float = 40.0

    def take(self, kwh: float) -> None:
        self.soc = min(100.0, self.soc + kwh / self.battery_kwh * 100)


@dataclass
class Device:
    plugged: bool = True
    car: Car = field(default_factory=Car)
    phases: int = 3
    current_a: float = 16.0
    energy_kwh: float = 0.0
    power_w: float = 0.0
    listeners: list[Callable[[], None]] = field(default_factory=list)

    def wants(self, now: datetime) -> bool:
        raise NotImplementedError

    def tick(self, now: datetime, seconds: float) -> None:
        on = self.plugged and self.car.soc < self.limit() and self.wants(now)
        self.power_w = round(max(6.0, min(32.0, self.current_a)) * self.phases * VOLTAGE) if on else 0.0
        kwh = self.power_w * seconds / 3_600_000
        self.energy_kwh += kwh
        self.car.take(kwh)
        self.changed()

    def limit(self) -> float:
        return 100.0

    def changed(self) -> None:
        for listener in list(self.listeners):
            listener()


@dataclass
class Charger(Device):
    """Driven by ZEPHYR Control (or by hand): the switch decides."""

    switch_on: bool = False

    def wants(self, now: datetime) -> bool:
        return self.switch_on


@dataclass
class Evcc(Device):
    """EVCC's own loadpoint: it decides itself; Control reads it, or sets its mode (captain Control)."""

    mode: str = "smart"
    session_kwh: float = 0.0
    """Charged since the car was plugged in (EVCC's ``chargedEnergy``)."""
    was_plugged: bool = True
    plan_on: bool = False
    plan_start: time = time(1, 0)
    plan_end: time = time(4, 0)
    target_soc: float = 80.0
    battery_control: bool = False
    min_a: float = 6.0
    max_a: float = 16.0

    def __post_init__(self) -> None:
        self.current_a = self.max_a

    def limit(self) -> float:
        return self.target_soc

    def window(self, now: datetime) -> tuple[datetime, datetime] | None:
        """The planned window: the next one that has not ended (it may run over midnight)."""
        if not self.plan_on:
            return None
        local = dt_util.as_local(now)
        start = datetime.combine(local.date(), self.plan_start, tzinfo=local.tzinfo)
        end = datetime.combine(local.date(), self.plan_end, tzinfo=local.tzinfo)
        if end <= start:
            end += timedelta(days=1)
        if end <= local:
            start, end = start + timedelta(days=1), end + timedelta(days=1)
        return dt_util.as_utc(start), dt_util.as_utc(end)

    def wants(self, now: datetime) -> bool:
        if self.mode == "now":
            return True
        if self.mode == "smart":
            window = self.window(now)
            return window is not None and window[0] <= now < window[1]
        return False

    def set_mode(self, mode: str) -> bool:
        """``POST /api/loadpoints/1/mode/<mode>``: off, now, pv (= smart), minpv, smart. False for anything else."""
        if mode not in EVCC_MODES:
            return False
        self.mode = EVCC_MODES[mode]
        self.changed()
        return True

    def tick(self, now: datetime, seconds: float) -> None:
        if self.plugged and not self.was_plugged:
            self.session_kwh = 0.0  # a new session
        self.was_plugged = self.plugged
        before = self.energy_kwh
        super().tick(now, seconds)
        self.session_kwh += self.energy_kwh - before

    def state(self, now: datetime) -> dict[str, Any]:
        window = self.window(now)
        remaining_kwh = max(0.0, (self.target_soc - self.car.soc) / 100 * self.car.battery_kwh)
        power = self.power_w or self.max_a * self.phases * VOLTAGE
        loadpoint: dict[str, Any] = {
            "title": "Simulator",
            "mode": self.mode,
            "connected": self.plugged,
            "charging": self.power_w > 0,
            "chargePower": self.power_w,
            "chargedEnergy": round(self.session_kwh * 1000),
            "phasesActive": self.phases,
            "phasesConfigured": self.phases,
            "minCurrent": self.min_a,
            "maxCurrent": self.max_a,
            "effectiveMinCurrent": self.min_a,
            "effectiveMaxCurrent": self.max_a,
            "vehicleSoc": round(self.car.soc, 1),
            "effectiveLimitSoc": self.target_soc,
            "chargeRemainingEnergy": round(remaining_kwh * 1000),
            "chargeRemainingDuration": round(remaining_kwh / (power / 1000) * 3600) if self.mode == "now" and self.plugged else 0,
            "effectivePlanTime": window[1].isoformat() if window and self.mode == "smart" else "0001-01-01T00:00:00Z",
            "plan": [{"start": window[0].isoformat(), "end": window[1].isoformat(), "value": 0.2}]
            if window and self.mode == "smart"
            else [],
        }
        return {
            "result": {
                "batteryMode": "hold" if self.battery_control else "normal",
                "batteryDischargeControl": self.battery_control,
                "loadpoints": [loadpoint],
            }
        }

"""The EV charger Control drives (SPEC-zephyr-control C4): one subentry in version 1 (D4).

What it is (adapter and entities), what the installation allows (phases, minimum and maximum
current), the car (an optional state-of-charge sensor, its battery and the charging efficiency)
and the default goal of a session (ready by, kWh or %).
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime, time, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.util import dt as dt_util

from .appliances import ApplianceConfigError
from .const import (
    AUTOMATION,
    BUTTON_DOMAINS,
    CAPTAIN_CONTROL,
    CHARGE_BY_BUTTONS,
    CHARGE_BY_SELECT,
    CHARGE_BY_SWITCH,
    CHARGER_ADAPTERS,
    CONF_ADAPTER,
    CONF_ASSUMED,
    CONF_BATTERY_KWH,
    CONF_BLOCK_BATTERY,
    CONF_BLOCK_BATTERY_W,
    CONF_CHARGE_INVERTED,
    CONF_CHARGE_SWITCH,
    CONF_CONNECTED,
    CONF_CONNECTED_STATES,
    CONF_CURRENT,
    CONF_CURRENT_INTERVAL,
    CONF_DEFAULT_CAR,
    CONF_DEVICE,
    CONF_EFFICIENCY,
    CONF_ENERGY,
    CONF_EVCC_API_KEY,
    CONF_EVCC_CAPTAIN,
    CONF_EVCC_URL,
    CONF_FIXED_W,
    CONF_FULL_A,
    CONF_KEEP_ON_FULL,
    CONF_LOADPOINT,
    CONF_MAX_A,
    CONF_MIN_A,
    CONF_PHASE_LINE,
    CONF_PHASE_ONE,
    CONF_PHASE_SWITCH,
    CONF_PHASE_THREE,
    CONF_PHASES,
    CONF_PLAN_END,
    CONF_PLAN_START,
    CONF_POWER,
    CONF_READY_BY,
    CONF_SELECT_CHARGE,
    CONF_SELECT_OFF,
    CONF_SELECT_SOLAR,
    CONF_SELF_BALANCING,
    CONF_SELF_SOLAR,
    CONF_SESSION_ENERGY,
    CONF_SETS_BREAKER,
    CONF_SMART_MODE,
    CONF_SOC,
    CONF_STOP,
    CONF_TARGET_KWH,
    CONF_TARGET_SOC,
    DEFAULT_EFFICIENCY,
    DEFAULT_MAX_A,
    DEFAULT_MIN_A,
    DEFAULT_PHASES,
    DEFAULT_READY_BY,
    DEFAULT_TARGET_KWH,
    DEFAULT_TARGET_SOC,
    DEFAULT_ZAPTEC_INTERVAL,
    DOMAIN,
    EVCC,
    EXTERNAL,
    LOGGER,
    PEBLAR,
    PHASE_LINES,
    READY_BY_DAYS,
    SELECT_DOMAINS,
    SUBENTRY_CHARGER,
    VOLTAGE,
    ZAPTEC,
)


def _days(data: Mapping[str, Any]) -> tuple[time | None, ...]:
    """The week from the settings; () when no day is set (then ``ready_by`` every day)."""
    if not any(data.get(key) for key in READY_BY_DAYS):
        return ()
    return tuple(time.fromisoformat(data[key]) if data.get(key) else None for key in READY_BY_DAYS)


@dataclass(frozen=True)
class Charger:
    id: str
    name: str
    adapter: str
    charge_switch: str | None
    """None for a charger the car's app steers (external)."""
    connected_entity: str | None
    """None: a car is assumed to be there (``assumed_connected``)."""
    current_entity: str | None = None
    current_interval_min: int = 0
    """Change the current at most every this many minutes; lowering it for the grid is never held."""
    connected_states: tuple[str, ...] = ()
    """With a sensor as *car connected*: its states that mean connected (lower case)."""
    power_entity: str | None = None
    session_energy_entity: str | None = None
    energy_entity: str | None = None
    smart_mode_entity: str | None = None
    phase_switch_entity: str | None = None
    device_id: str | None = None
    phases: int = DEFAULT_PHASES
    min_a: int = DEFAULT_MIN_A
    max_a: int = DEFAULT_MAX_A
    soc_entity: str | None = None
    battery_kwh: float | None = None
    efficiency: float = DEFAULT_EFFICIENCY / 100
    ready_by: time = time(7, 0)
    ready_by_days: tuple[time | None, ...] = ()
    """*Ready by* per weekday (Monday first); empty: ``ready_by`` every day. None: no departure that day."""
    keep_on_full: bool = False
    """Leave charging on once the goal is reached (the car tops itself up, preconditions)."""
    full_a: int | None = None
    """With *leave on when full*: the current after the goal; None = the least current."""
    target_kwh: float = DEFAULT_TARGET_KWH
    target_soc: int = DEFAULT_TARGET_SOC
    assumed_connected: bool = False
    default_car: str | None = None
    fixed_power_w: int | None = None
    """What the car draws on a charger without a current setting (W); a car's own power comes first."""
    phase_line: str | None = None
    planned_start_entity: str | None = None
    planned_end_entity: str | None = None
    block_battery: str | None = None
    """What the home batteries do in the app's blocks (zephyr_fields.py); None: hold."""
    block_battery_w: int | None = None
    sets_breaker: str | None = None
    self_solar: bool = False
    """Automation: the charger follows the solar surplus itself (e.g. a Zappi on Eco+)."""
    self_balancing: bool = False
    """The charger balances its load against the grid connection itself: Control does not cap or stop
    it for the grid room (plan, sun and mode still decide what Control asks)."""
    charge_inverted: bool = False
    stop_entity: str | None = None
    select_off: str | None = None
    select_charge: str | None = None
    select_solar: str | None = None
    phase_one: str | None = None
    phase_three: str | None = None
    evcc_url: str | None = None
    """Set for an EVCC loadpoint that Control steers (``evcc_captain: control``): EVCC's address ..."""
    evcc_loadpoint: int | None = None
    """... its loadpoint (1 = the first) ..."""
    evcc_api_key: str | None = None
    """... and the user's EVCC API key, when EVCC asks for one (never in the diagnostics)."""

    @property
    def charge_by(self) -> str:
        """How *charge* is set: a switch (also a pause switch), a mode select, or start and stop buttons."""
        domain = (self.charge_switch or "").split(".")[0]
        if domain in SELECT_DOMAINS:
            return CHARGE_BY_SELECT
        if domain in BUTTON_DOMAINS:
            return CHARGE_BY_BUTTONS
        return CHARGE_BY_SWITCH

    @property
    def follows_solar(self) -> bool:
        """The charger follows the sun itself: Control only asks for its solar mode in *Solar only*."""
        return (self.automation and self.self_solar) or (self.charge_by == CHARGE_BY_SELECT and bool(self.select_solar))

    @property
    def automation(self) -> bool:
        """Driven by the user's automation: Control only sets its request sensors (#58)."""
        return self.adapter == AUTOMATION

    @property
    def sets_current(self) -> bool:
        """Control decides a current: with a current number, or as the wanted current of an automation."""
        return self.current_entity is not None or self.automation

    @property
    def external(self) -> bool:
        """Steered by the car's app: Control reads, counts and advises, never writes."""
        return self.adapter == EXTERNAL

    @property
    def watts_per_amp(self) -> int:
        return self.phases * VOLTAGE

    @property
    def min_w(self) -> int:
        return self.min_a * self.watts_per_amp

    @property
    def max_w(self) -> int:
        return self.max_a * self.watts_per_amp

    @property
    def can_switch_phases(self) -> bool:
        """Three phases and a switch to force one: Control may charge on one phase on little sun."""
        return self.phases == 3 and (self.phase_switch_entity is not None or self.automation)

    @property
    def uses_soc(self) -> bool:
        return self.soc_entity is not None and bool(self.battery_kwh)

    def departure_after(self, at: datetime) -> datetime | None:
        """The next *ready by* of the week after ``at`` (local time); None with no departure in a week."""
        local = dt_util.as_local(at)
        for days in range(8):
            day = local.date() + timedelta(days=days)
            when = self.ready_by_days[day.weekday()] if self.ready_by_days else self.ready_by
            if when is None:
                continue
            moment = datetime.combine(day, when, tzinfo=local.tzinfo)
            if moment > local:
                return dt_util.as_utc(moment)
        return None

    @classmethod
    def from_subentry(cls, subentry: ConfigSubentry) -> Charger:
        return cls.from_data(subentry.subentry_id, subentry.title, dict(subentry.data))

    @classmethod
    def from_data(cls, charger_id: str, name: str, data: dict[str, Any]) -> Charger:
        validate_charger(data)
        battery = data.get(CONF_BATTERY_KWH)
        return cls(
            id=charger_id,
            name=name,
            adapter=data[CONF_ADAPTER],
            charge_switch=data.get(CONF_CHARGE_SWITCH) or None,
            connected_entity=data.get(CONF_CONNECTED) or None,
            current_entity=data.get(CONF_CURRENT) or None,
            current_interval_min=int(data.get(CONF_CURRENT_INTERVAL, DEFAULT_ZAPTEC_INTERVAL if data[CONF_ADAPTER] == ZAPTEC else 0)),
            connected_states=tuple(str(v).strip().lower() for v in data.get(CONF_CONNECTED_STATES) or () if str(v).strip()),
            power_entity=data.get(CONF_POWER) or None,
            session_energy_entity=data.get(CONF_SESSION_ENERGY) or None,
            energy_entity=data.get(CONF_ENERGY) or None,
            smart_mode_entity=data.get(CONF_SMART_MODE) or None,
            phase_switch_entity=data.get(CONF_PHASE_SWITCH) or None,
            device_id=data.get(CONF_DEVICE) or None,
            phases=int(data.get(CONF_PHASES, DEFAULT_PHASES)),
            min_a=int(data.get(CONF_MIN_A, DEFAULT_MIN_A)),
            max_a=int(data.get(CONF_MAX_A, DEFAULT_MAX_A)),
            soc_entity=data.get(CONF_SOC) or None,
            battery_kwh=float(battery) if battery else None,
            efficiency=float(data.get(CONF_EFFICIENCY, DEFAULT_EFFICIENCY)) / 100,
            ready_by=time.fromisoformat(data.get(CONF_READY_BY) or DEFAULT_READY_BY),
            ready_by_days=_days(data),
            keep_on_full=bool(data.get(CONF_KEEP_ON_FULL, False)),
            full_a=int(data[CONF_FULL_A]) if data.get(CONF_FULL_A) else None,
            target_kwh=float(data.get(CONF_TARGET_KWH, DEFAULT_TARGET_KWH)),
            target_soc=int(data.get(CONF_TARGET_SOC, DEFAULT_TARGET_SOC)),
            assumed_connected=bool(data.get(CONF_ASSUMED, False)),
            default_car=data.get(CONF_DEFAULT_CAR) or None,
            fixed_power_w=int(data[CONF_FIXED_W]) if data.get(CONF_FIXED_W) else None,
            phase_line=data.get(CONF_PHASE_LINE) or None,
            planned_start_entity=data.get(CONF_PLAN_START) or None,
            planned_end_entity=data.get(CONF_PLAN_END) or None,
            block_battery=data.get(CONF_BLOCK_BATTERY) or None,
            block_battery_w=int(data[CONF_BLOCK_BATTERY_W]) if data.get(CONF_BLOCK_BATTERY_W) else None,
            sets_breaker=data.get(CONF_SETS_BREAKER) or None,
            self_solar=bool(data.get(CONF_SELF_SOLAR, False)),
            self_balancing=bool(data.get(CONF_SELF_BALANCING, False)),
            charge_inverted=bool(data.get(CONF_CHARGE_INVERTED, False)),
            stop_entity=data.get(CONF_STOP) or None,
            select_off=data.get(CONF_SELECT_OFF) or None,
            select_charge=data.get(CONF_SELECT_CHARGE) or None,
            select_solar=data.get(CONF_SELECT_SOLAR) or None,
            phase_one=data.get(CONF_PHASE_ONE) or None,
            phase_three=data.get(CONF_PHASE_THREE) or None,
        )

    @property
    def evcc(self) -> bool:
        """An EVCC loadpoint that Control steers by ZEPHYR's plan (it sets EVCC's mode)."""
        return self.evcc_url is not None and self.evcc_loadpoint is not None

    @classmethod
    def from_evcc(cls, charger_id: str, name: str, data: dict[str, Any]) -> Charger:
        """An EVCC loadpoint as one of Control's chargers: EVCC's mode is its *charge* select
        (off / now / solar), EVCC sets current and phases itself; the car and goal as any charger."""
        from .evcc import MODE_NOW, MODE_OFF, MODE_SOLAR, normalize_url, validate_evcc

        validate_evcc(data)
        battery = data.get(CONF_BATTERY_KWH)
        return cls(
            id=charger_id,
            name=name,
            adapter=EVCC,
            charge_switch=f"select.{DOMAIN}_evcc_{charger_id.lower()}",  # a name only: the adapter reads and writes EVCC's mode
            connected_entity=None,
            power_entity=data.get(CONF_POWER) or None,
            energy_entity=data.get(CONF_ENERGY) or None,
            soc_entity=data.get(CONF_SOC) or None,
            battery_kwh=float(battery) if battery else None,
            ready_by=time.fromisoformat(data.get(CONF_READY_BY) or DEFAULT_READY_BY),
            ready_by_days=_days(data),
            target_kwh=float(data.get(CONF_TARGET_KWH, DEFAULT_TARGET_KWH)),
            target_soc=int(data.get(CONF_TARGET_SOC, DEFAULT_TARGET_SOC)),
            default_car=data.get(CONF_DEFAULT_CAR) or None,
            block_battery=data.get(CONF_BLOCK_BATTERY) or None,
            block_battery_w=int(data[CONF_BLOCK_BATTERY_W]) if data.get(CONF_BLOCK_BATTERY_W) else None,
            sets_breaker=data.get(CONF_SETS_BREAKER) or None,
            select_off=MODE_OFF,
            select_charge=MODE_NOW,
            select_solar=MODE_SOLAR,
            evcc_url=normalize_url(str(data[CONF_EVCC_URL])),
            evcc_loadpoint=int(data[CONF_LOADPOINT]),
            evcc_api_key=data.get(CONF_EVCC_API_KEY) or None,
        )

    def as_diagnostics(self) -> dict[str, Any]:
        """What is set, never which entity or device (B18)."""
        return {
            "adapter": self.adapter,
            "evcc_steered": self.evcc,
            "phases": self.phases,
            "min_a": self.min_a,
            "max_a": self.max_a,
            "has_current": self.current_entity is not None,
            "connected_by": "states" if self.connected_states else "on_off",
            "connected_states": len(self.connected_states),
            "has_power": self.power_entity is not None,
            "has_session_energy": self.session_energy_entity is not None,
            "has_energy": self.energy_entity is not None,
            "has_smart_mode": self.smart_mode_entity is not None,
            "has_phase_switch": self.phase_switch_entity is not None,
            "assumed_connected": self.assumed_connected,
            "has_default_car": self.default_car is not None,
            "fixed_power_w": self.fixed_power_w,
            "phase_line": self.phase_line,
            "self_balancing": self.self_balancing,
            "uses_soc": self.uses_soc,
            "battery_kwh": self.battery_kwh,
            "efficiency": self.efficiency,
            "ready_by": self.ready_by.isoformat(),
            "target_kwh": self.target_kwh,
            "target_soc": self.target_soc,
        }


def validate_charger(data: dict[str, Any]) -> None:
    """Raise ApplianceConfigError (translation key) when the settings cannot drive the charger."""
    adapter = data.get(CONF_ADAPTER)
    if adapter not in CHARGER_ADAPTERS:
        raise ApplianceConfigError("unknown_adapter")
    if adapter in (PEBLAR, ZAPTEC) and not data.get(CONF_DEVICE):
        raise ApplianceConfigError("device_required")
    assumed = bool(data.get(CONF_ASSUMED))
    if adapter == EXTERNAL:
        if not data.get(CONF_PLAN_START) or not data.get(CONF_PLAN_END):
            raise ApplianceConfigError("planned_window_required")
    elif adapter == AUTOMATION:
        if not data.get(CONF_POWER):
            raise ApplianceConfigError("power_entity_required")  # Control must see whether the automation follows
    elif not data.get(CONF_CHARGE_SWITCH):
        raise ApplianceConfigError("charger_entities_required")
    else:
        domain = str(data[CONF_CHARGE_SWITCH]).split(".")[0]
        if domain in SELECT_DOMAINS and not (data.get(CONF_SELECT_OFF) and data.get(CONF_SELECT_CHARGE)):
            raise ApplianceConfigError("select_options_required")
        if domain in BUTTON_DOMAINS and not data.get(CONF_STOP):
            raise ApplianceConfigError("stop_required")
    if str(data.get(CONF_PHASE_SWITCH) or "").split(".")[0] in SELECT_DOMAINS and not (
        data.get(CONF_PHASE_ONE) and data.get(CONF_PHASE_THREE)
    ):
        raise ApplianceConfigError("phase_options_required")
    if not data.get(CONF_CONNECTED) and not assumed:
        raise ApplianceConfigError("charger_entities_required")
    if data.get(CONF_PHASE_LINE) and data.get(CONF_PHASE_LINE) not in PHASE_LINES:
        raise ApplianceConfigError("phase_line_unknown")
    connected = str(data.get(CONF_CONNECTED) or "")
    if adapter not in (PEBLAR, ZAPTEC) and connected.startswith("sensor.") and not data.get(CONF_CONNECTED_STATES) and not assumed:
        raise ApplianceConfigError("connected_states_required")
    if int(data.get(CONF_PHASES, DEFAULT_PHASES)) not in (1, 3):
        raise ApplianceConfigError("phases_1_or_3")
    min_a, max_a = int(data.get(CONF_MIN_A, DEFAULT_MIN_A)), int(data.get(CONF_MAX_A, DEFAULT_MAX_A))
    if not 6 <= min_a <= max_a <= 63:
        raise ApplianceConfigError("current_range")
    if data.get(CONF_SOC) and not data.get(CONF_BATTERY_KWH):
        raise ApplianceConfigError("battery_required")


def chargers_of(entry: ConfigEntry[Any], unusable: dict[str, str] | None = None) -> dict[str, Charger]:
    """The chargers Control steers; one whose settings are not usable goes in *unusable* (id → why)."""
    found: dict[str, Charger] = {}
    for subentry in entry.subentries.values():
        if subentry.subentry_type != SUBENTRY_CHARGER:
            continue
        evcc = subentry.data.get(CONF_ADAPTER) == EVCC
        if evcc and subentry.data.get(CONF_EVCC_CAPTAIN) != CAPTAIN_CONTROL:
            continue  # EVCC drives that charger; Control only reads it (evcc.py)
        try:
            found[subentry.subentry_id] = (
                Charger.from_evcc(subentry.subentry_id, subentry.title, dict(subentry.data)) if evcc else Charger.from_subentry(subentry)
            )
        except (ApplianceConfigError, KeyError, TypeError, ValueError) as err:
            why = str(err) if isinstance(err, ApplianceConfigError) else f"{type(err).__name__}: {err}"
            LOGGER.warning("The settings of EV charger %s are not usable (%s); reconfigure it", subentry.title, why)
            if unusable is not None:
                unusable[subentry.subentry_id] = why
    return found

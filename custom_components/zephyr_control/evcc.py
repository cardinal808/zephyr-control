"""EVCC: where to find it, what its REST API says about one loadpoint, and its mode.

Clean room: built from EVCC's public REST API documentation only (``GET /api/state``,
``POST /api/loadpoints/<id>/mode/<mode>``). Control writes only the mode, and only for a loadpoint
whose user made Control its captain (``evcc_captain: control``); otherwise it only reads.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

import aiohttp
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

from .appliances import ApplianceConfigError
from .const import (
    CAPTAIN_CONTROL,
    CONF_ADAPTER,
    CONF_BLOCK_BATTERY,
    CONF_BLOCK_BATTERY_W,
    CONF_ENERGY,
    CONF_EVCC_CAPTAIN,
    CONF_EVCC_URL,
    CONF_LOADPOINT,
    CONF_POWER,
    CONF_SETS_BREAKER,
    EVCC,
    LOGGER,
    SUBENTRY_CHARGER,
    VOLTAGE,
)

TIMEOUT = aiohttp.ClientTimeout(total=10)


class EvccError(Exception):
    """EVCC could not be read (not reachable, or not an EVCC)."""


@dataclass(frozen=True)
class EvccSource:
    """A charger subentry with the adapter *EVCC*: one EVCC loadpoint."""

    id: str
    name: str
    url: str
    loadpoint: int
    """1 for the first loadpoint (as in EVCC's API)."""
    energy_entity: str | None = None
    power_entity: str | None = None
    block_battery: str | None = None
    """What the home batteries do in EVCC's blocks (zephyr_fields.py); None: hold."""
    block_battery_w: int | None = None
    sets_breaker: str | None = None

    @classmethod
    def from_subentry(cls, subentry: ConfigSubentry) -> EvccSource:
        data = dict(subentry.data)
        validate_evcc(data)
        return cls(
            id=subentry.subentry_id,
            name=subentry.title,
            url=normalize_url(str(data[CONF_EVCC_URL])),
            loadpoint=int(data[CONF_LOADPOINT]),
            energy_entity=data.get(CONF_ENERGY) or None,
            power_entity=data.get(CONF_POWER) or None,
            block_battery=data.get(CONF_BLOCK_BATTERY) or None,
            block_battery_w=int(data[CONF_BLOCK_BATTERY_W]) if data.get(CONF_BLOCK_BATTERY_W) else None,
            sets_breaker=data.get(CONF_SETS_BREAKER) or None,
        )

    def as_diagnostics(self) -> dict[str, Any]:
        """No address, no entity (B18)."""
        return {
            "adapter": EVCC,
            "loadpoint": self.loadpoint,
            "has_energy": self.energy_entity is not None,
            "has_power": self.power_entity is not None,
        }


def normalize_url(url: str) -> str:
    url = url.strip().rstrip("/")
    if url.endswith("/api"):
        url = url[: -len("/api")]
    if "://" not in url:
        url = f"http://{url}"
    return url


def validate_evcc(data: dict[str, Any]) -> None:
    if data.get(CONF_ADAPTER) != EVCC:
        raise ApplianceConfigError("unknown_adapter")
    if not str(data.get(CONF_EVCC_URL) or "").strip():
        raise ApplianceConfigError("evcc_url_required")
    try:
        loadpoint = int(data.get(CONF_LOADPOINT, 0))
    except (TypeError, ValueError):
        loadpoint = 0
    if loadpoint < 1:
        raise ApplianceConfigError("loadpoint_not_found")


def control_steers(data: dict[str, Any]) -> bool:
    """An EVCC loadpoint whose captain is Control (it then runs as one of Control's chargers)."""
    return data.get(CONF_ADAPTER) == EVCC and data.get(CONF_EVCC_CAPTAIN) == CAPTAIN_CONTROL


def evcc_sources_of(entry: ConfigEntry[Any]) -> dict[str, EvccSource]:
    found: dict[str, EvccSource] = {}
    for subentry in entry.subentries.values():
        if subentry.subentry_type != SUBENTRY_CHARGER or subentry.data.get(CONF_ADAPTER) != EVCC:
            continue
        if control_steers(dict(subentry.data)):
            continue  # Control steers it (chargers.py): not also read and reported as EVCC's plan
        try:
            found[subentry.subentry_id] = EvccSource.from_subentry(subentry)
        except (ApplianceConfigError, KeyError, TypeError, ValueError) as err:
            LOGGER.warning("The EVCC settings are not usable (%s); reconfigure them", err)
    return found


MODE_OFF, MODE_NOW, MODE_SOLAR = "off", "now", "pv"
"""What Control writes. EVCC reads ``pv`` back as ``smart`` (its documented alias)."""


async def async_set_mode(hass: HomeAssistant, url: str, loadpoint: int, mode: str, api_key: str | None = None) -> None:
    """``POST <url>/api/loadpoints/<id>/mode/<mode>``, with the user's API key (``evcc_…``) when set."""
    session = async_get_clientsession(hass)
    headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
    try:
        async with session.post(
            f"{normalize_url(url)}/api/loadpoints/{loadpoint}/mode/{mode}", headers=headers, timeout=TIMEOUT
        ) as response:
            response.raise_for_status()
    except (aiohttp.ClientError, TimeoutError) as err:
        raise EvccError(str(err)) from err


async def async_read_state(hass: HomeAssistant, url: str) -> dict[str, Any]:
    """``GET <url>/api/state``; the newer EVCC wraps it in ``result``."""
    session = async_get_clientsession(hass)
    try:
        async with session.get(f"{normalize_url(url)}/api/state", timeout=TIMEOUT) as response:
            response.raise_for_status()
            data = await response.json(content_type=None)
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        raise EvccError(str(err)) from err
    if isinstance(data, dict) and isinstance(data.get("result"), dict):
        data = data["result"]
    if not isinstance(data, dict) or not isinstance(data.get("loadpoints"), list):
        raise EvccError("no loadpoints in the answer")
    return data


def _float(value: Any) -> float | None:
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _time(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value or value.startswith("0001-"):
        return None
    parsed = dt_util.parse_datetime(value)
    return dt_util.as_utc(parsed) if parsed is not None else None


@dataclass(frozen=True)
class Slot:
    start: datetime
    end: datetime


@dataclass(frozen=True)
class Loadpoint:
    """What Control uses of one loadpoint in ``/api/state``."""

    title: str | None
    mode: str
    """off, now or smart (the old pv and minpv are smart)."""
    connected: bool
    charging: bool
    charge_power_w: float
    phases: int
    min_a: float
    max_a: float
    remaining_s: float | None
    remaining_wh: float | None
    plan_time: datetime | None
    plan: tuple[Slot, ...] = field(default_factory=tuple)
    charged_kwh: float | None = None
    """Charged in this session (EVCC's ``chargedEnergy``, Wh → kWh)."""

    @property
    def min_w(self) -> int:
        return round(self.min_a * VOLTAGE * self.phases)

    @property
    def max_w(self) -> int:
        return round(self.max_a * VOLTAGE * self.phases)


def site_battery_control(state: dict[str, Any]) -> bool:
    """EVCC steers the home battery (holds or charges it): two controllers."""
    if state.get("batteryDischargeControl") is True:
        return True
    return str(state.get("batteryMode") or "unknown") not in ("unknown", "normal")


def read_loadpoint(state: dict[str, Any], number: int) -> Loadpoint | None:
    points = state.get("loadpoints") or []
    if not 1 <= number <= len(points) or not isinstance(points[number - 1], dict):
        return None
    lp: dict[str, Any] = points[number - 1]
    mode = str(lp.get("mode") or "off").lower()
    if mode in ("pv", "minpv"):
        mode = "smart"  # deprecated aliases in EVCC
    phases = int(_float(lp.get("phasesActive")) or 0) or int(_float(lp.get("phasesConfigured")) or 0) or 3
    min_a = _float(lp.get("effectiveMinCurrent")) or _float(lp.get("minCurrent")) or 6.0
    max_a = _float(lp.get("effectiveMaxCurrent")) or _float(lp.get("maxCurrent")) or 16.0
    slots: list[Slot] = []
    for raw in lp.get("plan") or []:
        if not isinstance(raw, dict):
            continue
        start, end = _time(raw.get("start")), _time(raw.get("end"))
        if start is not None and end is not None and end > start:
            slots.append(Slot(start, end))
    return Loadpoint(
        title=lp.get("title") if isinstance(lp.get("title"), str) else None,
        mode=mode,
        connected=bool(lp.get("connected")),
        charging=bool(lp.get("charging")),
        charge_power_w=_float(lp.get("chargePower")) or 0.0,
        phases=phases,
        min_a=min_a,
        max_a=max_a,
        remaining_s=_float(lp.get("chargeRemainingDuration")),
        remaining_wh=_float(lp.get("chargeRemainingEnergy")),
        plan_time=_time(lp.get("effectivePlanTime")) or _time(lp.get("planTime")),
        plan=tuple(sorted(slots, key=lambda s: s.start)),
        charged_kwh=charged / 1000 if (charged := _float(lp.get("chargedEnergy"))) is not None else None,
    )

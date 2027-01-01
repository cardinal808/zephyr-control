"""The appliances ZEPHYR Control drives (SPEC-zephyr-control C2).

Each appliance is a subentry of the one ZEPHYR Control entry (E6: the user sets it up here). It
says what it is (kind), how Control talks to it (adapter and its entities), which appliance in
ZEPHYR plans it, the goal (finished by), the safety limits, and whether Control may act at all
(mode: control or shadow). The adapters themselves follow in C3; this is the model they read.

One captain (D6/C7): Control only drives the appliances that are set up here, and only in mode
*control*. A start by the user or the brand's app is never overruled.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import time
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry

from .const import (
    ADAPTERS,
    BRAND_ADAPTERS,
    CONF_ADAPTER,
    CONF_AUTO_DAYS,
    CONF_AUTO_NOT_BEFORE,
    CONF_AUTO_PLAN,
    CONF_CONFIRM_MIN,
    CONF_DEVICE,
    CONF_DONE_BY,
    CONF_DOOR,
    CONF_DURATION,
    CONF_GRACE_MIN,
    CONF_KIND,
    CONF_MODE,
    CONF_POWER,
    CONF_READY,
    CONF_RUNNING_W,
    CONF_START,
    CONF_STATUS,
    CONF_SWITCH,
    CONF_ZEPHYR_APPLIANCE,
    DEFAULT_CONFIRM_MIN,
    DEFAULT_GRACE_MIN,
    DEFAULT_RUNNING_W,
    ELECTROLUX,
    GENERIC,
    KINDS,
    LG_THINQ,
    LOGGER,
    MIELE,
    MIELE_LAN,
    MODE_CONTROL,
    MODES,
    PLUG,
    SUBENTRY_APPLIANCE,
    WEEKDAYS,
)


class ApplianceConfigError(ValueError):
    """The settings do not make a usable appliance; ``args[0]`` is the translation key of the error."""


@dataclass(frozen=True)
class Limits:
    """When a start counts as confirmed, and how late Control may still start."""

    running_w: float = DEFAULT_RUNNING_W
    """Above this power (W) the appliance runs (confirmation via the power sensor)."""
    confirm_within_min: int = DEFAULT_CONFIRM_MIN
    """Minutes after the start command within which it must run; otherwise a notification."""
    start_grace_min: int = DEFAULT_GRACE_MIN
    """Minutes after the planned start within which Control may still start (e.g. door closed late)."""


@dataclass(frozen=True)
class Appliance:
    """One appliance Control drives."""

    id: str
    name: str
    kind: str
    adapter: str
    zephyr_appliance: str
    device_id: str | None = None
    switch_entity: str | None = None
    power_entity: str | None = None
    start_entity: str | None = None
    ready_entity: str | None = None
    door_entity: str | None = None
    status_entity: str | None = None
    duration_entity: str | None = None
    """The chosen program's duration (or its finish time), for ZEPHYR's plan."""
    done_by: time | None = None
    """The goal: finished by this time (``done_before`` for ZEPHYR); none = ZEPHYR's own window."""
    mode: str = MODE_CONTROL
    limits: Limits = Limits()
    auto_plan: bool = False
    """Plan a run by itself once the appliance is ready: not before ``auto_not_before``, finished by ``done_by``."""
    auto_not_before: time | None = None
    auto_days: frozenset[int] = frozenset(range(7))
    """The weekdays (Monday 0) a run planned by itself may begin."""

    @property
    def acts(self) -> bool:
        """Control may write to this appliance (mode control), not only show what it would do."""
        return self.mode == MODE_CONTROL

    @property
    def can_confirm(self) -> bool:
        """A power sensor or a status tells whether the appliance really runs after a start."""
        return self.power_entity is not None or self.status_entity is not None

    def matches(self, zephyr_name: str | None, zephyr_id: str | None = None) -> bool:
        """Is this the appliance an event of ZEPHYR is about (name as ZEPHYR matches it, or its id)?"""
        own = self.zephyr_appliance.strip().lower()
        return bool((zephyr_name and zephyr_name.strip().lower() == own) or (zephyr_id and zephyr_id == self.zephyr_appliance))

    @classmethod
    def from_subentry(cls, subentry: ConfigSubentry) -> Appliance:
        return cls.from_data(subentry.subentry_id, subentry.title, dict(subentry.data))

    @classmethod
    def from_data(cls, appliance_id: str, name: str, data: dict[str, Any]) -> Appliance:
        validate(data)
        done_by = data.get(CONF_DONE_BY)
        return cls(
            id=appliance_id,
            name=name,
            kind=data[CONF_KIND],
            adapter=data[CONF_ADAPTER],
            zephyr_appliance=str(data[CONF_ZEPHYR_APPLIANCE]).strip(),
            device_id=data.get(CONF_DEVICE) or None,
            switch_entity=data.get(CONF_SWITCH) or None,
            power_entity=data.get(CONF_POWER) or None,
            start_entity=data.get(CONF_START) or None,
            ready_entity=data.get(CONF_READY) or None,
            door_entity=data.get(CONF_DOOR) or None,
            status_entity=data.get(CONF_STATUS) or None,
            duration_entity=data.get(CONF_DURATION) or None,
            done_by=time.fromisoformat(done_by) if done_by else None,
            mode=data.get(CONF_MODE, MODE_CONTROL),
            auto_plan=bool(data.get(CONF_AUTO_PLAN, False)),
            auto_not_before=time.fromisoformat(data[CONF_AUTO_NOT_BEFORE]) if data.get(CONF_AUTO_NOT_BEFORE) else None,
            auto_days=frozenset(WEEKDAYS.index(d) for d in data.get(CONF_AUTO_DAYS, WEEKDAYS) if d in WEEKDAYS),
            limits=Limits(
                running_w=float(data.get(CONF_RUNNING_W, DEFAULT_RUNNING_W)),
                confirm_within_min=int(data.get(CONF_CONFIRM_MIN, DEFAULT_CONFIRM_MIN)),
                start_grace_min=int(data.get(CONF_GRACE_MIN, DEFAULT_GRACE_MIN)),
            ),
        )

    def as_diagnostics(self) -> dict[str, Any]:
        """For the diagnostics: what is set, never which entity, device or name (B18)."""
        return {
            "kind": self.kind,
            "adapter": self.adapter,
            "mode": self.mode,
            "has_device": self.device_id is not None,
            "has_switch": self.switch_entity is not None,
            "has_power": self.power_entity is not None,
            "has_start": self.start_entity is not None,
            "has_ready": self.ready_entity is not None,
            "has_door": self.door_entity is not None,
            "has_status": self.status_entity is not None,
            "done_by": self.done_by.isoformat() if self.done_by else None,
            "auto_plan": self.auto_plan,
            "limits": {
                "running_w": self.limits.running_w,
                "confirm_within_min": self.limits.confirm_within_min,
                "start_grace_min": self.limits.start_grace_min,
            },
        }


def validate(data: dict[str, Any]) -> None:
    """Raise ApplianceConfigError when the settings cannot drive the appliance."""
    if data.get(CONF_KIND) not in KINDS:
        raise ApplianceConfigError("unknown_kind")
    adapter = data.get(CONF_ADAPTER)
    if adapter not in ADAPTERS:
        raise ApplianceConfigError("unknown_adapter")
    if not str(data.get(CONF_ZEPHYR_APPLIANCE) or "").strip():
        raise ApplianceConfigError("zephyr_appliance_required")
    if adapter in BRAND_ADAPTERS and not data.get(CONF_DEVICE):
        raise ApplianceConfigError("device_required")
    if adapter == PLUG and not (data.get(CONF_SWITCH) and data.get(CONF_POWER)):
        raise ApplianceConfigError("plug_entities_required")
    if data.get(CONF_AUTO_PLAN) and not data.get(CONF_READY):
        raise ApplianceConfigError("auto_plan_needs_ready")  # only *remote start on* tells that it is loaded
    if adapter in (MIELE, MIELE_LAN, ELECTROLUX, LG_THINQ, GENERIC) and not data.get(CONF_START):
        raise ApplianceConfigError("start_entity_required")
    if adapter == LG_THINQ and not data.get(CONF_POWER):
        # Its one button starts and pauses: Control must see that the appliance stands still.
        raise ApplianceConfigError("power_entity_required")
    if data.get(CONF_MODE, MODE_CONTROL) not in MODES:
        raise ApplianceConfigError("unknown_mode")
    if float(data.get(CONF_RUNNING_W, DEFAULT_RUNNING_W)) <= 0:
        raise ApplianceConfigError("running_w_positive")


def appliances_of(entry: ConfigEntry[Any]) -> dict[str, Appliance]:
    """The appliances of the entry, by subentry id. One that does not validate is skipped and logged."""
    found: dict[str, Appliance] = {}
    for subentry in entry.subentries.values():
        if subentry.subentry_type != SUBENTRY_APPLIANCE:
            continue
        try:
            found[subentry.subentry_id] = Appliance.from_subentry(subentry)
        except (ApplianceConfigError, KeyError, TypeError, ValueError) as err:
            LOGGER.warning("An appliance's settings are not usable (%s); reconfigure it", err)
    return found


def zephyr_name_taken(entry: ConfigEntry[Any], zephyr_appliance: str, except_id: str | None = None) -> bool:
    """One Control appliance per ZEPHYR appliance: two would both start on the same event."""
    wanted = zephyr_appliance.strip().lower()
    return any(
        s.subentry_type == SUBENTRY_APPLIANCE
        and s.subentry_id != except_id
        and str(s.data.get(CONF_ZEPHYR_APPLIANCE, "")).strip().lower() == wanted
        for s in entry.subentries.values()
    )

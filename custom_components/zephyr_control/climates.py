"""A climate entity Control boosts (C6a): an airco or the room side of a heat pump."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import time
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry

from .appliances import ApplianceConfigError
from .const import (
    CLIMATE_KINDS,
    CONF_BOOST_KWH,
    CONF_CLIMATE,
    CONF_EARLIEST,
    CONF_ENERGY,
    CONF_KIND,
    CONF_MAX_HEAT,
    CONF_MIN_COOL,
    CONF_OFFSET,
    CONF_POWER,
    CONF_POWER_W,
    CONF_READY_BY,
    DEFAULT_BOOST_KWH,
    DEFAULT_CLIMATE_READY_BY,
    DEFAULT_MAX_HEAT,
    DEFAULT_MIN_COOL,
    DEFAULT_OFFSET,
    DEFAULT_POWER_W,
    LOGGER,
    SUBENTRY_CLIMATE,
)


@dataclass(frozen=True)
class Climate:
    id: str
    name: str
    kind: str
    climate_entity: str
    power_entity: str | None = None
    energy_entity: str | None = None
    offset: float = DEFAULT_OFFSET
    """°C added (heat) or taken off (cool) during a boost."""
    max_heat: float = DEFAULT_MAX_HEAT
    """Never boost heating above this."""
    min_cool: float = DEFAULT_MIN_COOL
    """Never boost cooling below this."""
    boost_kwh: float = DEFAULT_BOOST_KWH
    """What ZEPHYR may shift per day."""
    power_w: int = DEFAULT_POWER_W
    """What the device draws while boosting (``max_w`` for ZEPHYR)."""
    earliest: time | None = None
    ready_by: time = time(17, 0)
    """The boost of a day must be done by then (the evening, before the expensive hours)."""

    @classmethod
    def from_subentry(cls, subentry: ConfigSubentry) -> Climate:
        data = dict(subentry.data)
        validate_climate(data)
        earliest = data.get(CONF_EARLIEST)
        return cls(
            id=subentry.subentry_id,
            name=subentry.title,
            kind=data[CONF_KIND],
            climate_entity=data[CONF_CLIMATE],
            power_entity=data.get(CONF_POWER) or None,
            energy_entity=data.get(CONF_ENERGY) or None,
            offset=float(data.get(CONF_OFFSET, DEFAULT_OFFSET)),
            max_heat=float(data.get(CONF_MAX_HEAT, DEFAULT_MAX_HEAT)),
            min_cool=float(data.get(CONF_MIN_COOL, DEFAULT_MIN_COOL)),
            boost_kwh=float(data.get(CONF_BOOST_KWH, DEFAULT_BOOST_KWH)),
            power_w=int(data.get(CONF_POWER_W, DEFAULT_POWER_W)),
            earliest=time.fromisoformat(earliest) if earliest else None,
            ready_by=time.fromisoformat(data.get(CONF_READY_BY) or DEFAULT_CLIMATE_READY_BY),
        )

    def as_diagnostics(self) -> dict[str, Any]:
        return {
            "kind": self.kind,
            "offset": self.offset,
            "max_heat": self.max_heat,
            "min_cool": self.min_cool,
            "boost_kwh": self.boost_kwh,
            "power_w": self.power_w,
            "earliest": self.earliest.isoformat() if self.earliest else None,
            "ready_by": self.ready_by.isoformat(),
            "has_power": self.power_entity is not None,
            "has_energy": self.energy_entity is not None,
        }


def validate_climate(data: dict[str, Any]) -> None:
    if data.get(CONF_KIND) not in CLIMATE_KINDS:
        raise ApplianceConfigError("unknown_kind")
    if not str(data.get(CONF_CLIMATE, "")).startswith("climate."):
        raise ApplianceConfigError("climate_required")
    if not 0 < float(data.get(CONF_OFFSET, DEFAULT_OFFSET)) <= 5:
        raise ApplianceConfigError("offset_range")
    if float(data.get(CONF_BOOST_KWH, DEFAULT_BOOST_KWH)) <= 0 or int(data.get(CONF_POWER_W, DEFAULT_POWER_W)) <= 0:
        raise ApplianceConfigError("boost_positive")


def climates_of(entry: ConfigEntry[Any]) -> dict[str, Climate]:
    found: dict[str, Climate] = {}
    for subentry in entry.subentries.values():
        if subentry.subentry_type != SUBENTRY_CLIMATE:
            continue
        try:
            found[subentry.subentry_id] = Climate.from_subentry(subentry)
        except (ApplianceConfigError, KeyError, TypeError, ValueError) as err:
            LOGGER.warning("A heating/cooling device's settings are not usable (%s); reconfigure it", err)
    return found

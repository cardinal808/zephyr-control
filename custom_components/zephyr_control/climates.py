"""A heating or cooling device Control boosts: an airco or heat pump via its climate entity (C6a),
hot water via a water_heater entity (C6b), a heat pump's SG-ready relays or a switch (C6c)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import time
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry

from .appliances import ApplianceConfigError
from .const import (
    AVOID_ACTIONS,
    AVOID_OFF,
    CLIMATE_KINDS,
    CONF_AVOID_ACTION,
    CONF_AVOID_BLOCK,
    CONF_AVOID_DAY,
    CONF_AVOID_JOIN,
    CONF_AVOID_LOWER,
    CONF_AVOID_MAX_TEMP,
    CONF_AVOID_MIN_TEMP,
    CONF_AVOID_SHORTEST,
    CONF_BOOST_AFTER_CHANGE,
    CONF_BOOST_KWH,
    CONF_CLIMATE,
    CONF_CONTROL,
    CONF_CURVE,
    CONF_CURVE_BOOST,
    CONF_CURVE_MAX,
    CONF_CURVE_SETPOINT,
    CONF_EARLIEST,
    CONF_ENERGY,
    CONF_KIND,
    CONF_MAX_BOOSTS,
    CONF_MAX_HEAT,
    CONF_MIN_COOL,
    CONF_OFFSET,
    CONF_POWER,
    CONF_POWER_W,
    CONF_READY_BY,
    CONF_RELAY_2,
    CONF_SETS_BREAKER,
    CONF_SWITCH_INVERTED,
    CONF_WATER_MIN,
    CONF_WATER_TEMP,
    CONF_ZEPHYR_CONSUMER,
    CONTROL_CLIMATE,
    CONTROL_SG_READY,
    CONTROL_SWITCH,
    CONTROL_WATER,
    CONTROLS,
    DEFAULT_AVOID_BLOCK,
    DEFAULT_AVOID_DAY,
    DEFAULT_AVOID_JOIN,
    DEFAULT_AVOID_LOWER,
    DEFAULT_AVOID_MAX_TEMP,
    DEFAULT_AVOID_MIN_TEMP,
    DEFAULT_AVOID_SHORTEST,
    DEFAULT_BOOST_KWH,
    DEFAULT_CLIMATE_READY_BY,
    DEFAULT_CURVE_BOOST,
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
    """The main entity: the climate or water_heater entity, the switch, or SG-ready contact 1."""
    control: str = CONTROL_CLIMATE
    relay2_entity: str | None = None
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
    avoid_block_min: int = DEFAULT_AVOID_BLOCK
    avoid_day_min: int = DEFAULT_AVOID_DAY
    avoid_min_temp: float = DEFAULT_AVOID_MIN_TEMP
    avoid_max_temp: float = DEFAULT_AVOID_MAX_TEMP
    avoid_action: str = AVOID_OFF
    """At an expensive moment: switch off, or turn the setpoint down by ``avoid_lower`` and back after."""
    avoid_lower: float = DEFAULT_AVOID_LOWER
    avoid_shortest_min: int = DEFAULT_AVOID_SHORTEST
    """Off while expensive: skip a red moment shorter than this (minutes)."""
    avoid_join_min: int = DEFAULT_AVOID_JOIN
    """Off while expensive: join red blocks at most this many minutes apart."""
    """The boost of a day must be done by then (the evening, before the expensive hours)."""
    zephyr_consumer: str | None = None
    curve_entity: str | None = None
    """A heat pump's heating curve offset (``number``/``input_number``): boosted too (boosters.CurveBooster)."""
    curve_boost: float = DEFAULT_CURVE_BOOST
    curve_max: float | None = None
    """None: the entity's own ``max``."""
    curve_setpoint: bool = True
    max_boosts: int | None = None
    """At most this many boosts a day (each one writes twice); None: the default for the integration (W2), 0: no limit."""
    """Also raise the setpoint; off: boost only by the offset."""
    boost_after_change: bool = False
    """Changed by someone else during a boost: boost from their value, instead of hands off until tomorrow."""
    sets_breaker: str | None = None
    switch_inverted: bool = False
    """The switch heats when off: Control turns it off in a block and on after."""
    water_temp_entity: str | None = None
    water_min: float | None = None
    """Comfort: below this the switch heats, also outside a block."""
    """Taken over from this ZEPHYR consumer (importer.py): starts in boost mode *shadow*."""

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
            control=data.get(CONF_CONTROL, CONTROL_CLIMATE),
            relay2_entity=data.get(CONF_RELAY_2) or None,
            power_entity=data.get(CONF_POWER) or None,
            energy_entity=data.get(CONF_ENERGY) or None,
            offset=float(data.get(CONF_OFFSET, DEFAULT_OFFSET)),
            max_heat=float(data.get(CONF_MAX_HEAT, DEFAULT_MAX_HEAT)),
            min_cool=float(data.get(CONF_MIN_COOL, DEFAULT_MIN_COOL)),
            boost_kwh=float(data.get(CONF_BOOST_KWH, DEFAULT_BOOST_KWH)),
            power_w=int(data.get(CONF_POWER_W, DEFAULT_POWER_W)),
            earliest=time.fromisoformat(earliest) if earliest else None,
            zephyr_consumer=data.get(CONF_ZEPHYR_CONSUMER) or None,
            curve_entity=data.get(CONF_CURVE) or None,
            curve_boost=float(data.get(CONF_CURVE_BOOST, DEFAULT_CURVE_BOOST)),
            curve_max=float(data[CONF_CURVE_MAX]) if data.get(CONF_CURVE_MAX) is not None else None,
            curve_setpoint=bool(data.get(CONF_CURVE_SETPOINT, True)),
            max_boosts=int(data[CONF_MAX_BOOSTS]) if data.get(CONF_MAX_BOOSTS) is not None else None,
            boost_after_change=bool(data.get(CONF_BOOST_AFTER_CHANGE, False)),
            sets_breaker=data.get(CONF_SETS_BREAKER) or None,
            switch_inverted=bool(data.get(CONF_SWITCH_INVERTED, False)),
            water_temp_entity=data.get(CONF_WATER_TEMP) or None,
            water_min=float(data[CONF_WATER_MIN]) if data.get(CONF_WATER_MIN) is not None else None,
            ready_by=time.fromisoformat(data.get(CONF_READY_BY) or DEFAULT_CLIMATE_READY_BY),
            avoid_block_min=int(data.get(CONF_AVOID_BLOCK, DEFAULT_AVOID_BLOCK)),
            avoid_day_min=int(data.get(CONF_AVOID_DAY, DEFAULT_AVOID_DAY)),
            avoid_min_temp=float(data.get(CONF_AVOID_MIN_TEMP, DEFAULT_AVOID_MIN_TEMP)),
            avoid_max_temp=float(data.get(CONF_AVOID_MAX_TEMP, DEFAULT_AVOID_MAX_TEMP)),
            avoid_action=str(data[CONF_AVOID_ACTION]) if data.get(CONF_AVOID_ACTION) in AVOID_ACTIONS else AVOID_OFF,
            avoid_lower=float(data.get(CONF_AVOID_LOWER, DEFAULT_AVOID_LOWER)),
            avoid_shortest_min=int(data.get(CONF_AVOID_SHORTEST, DEFAULT_AVOID_SHORTEST)),
            avoid_join_min=int(data.get(CONF_AVOID_JOIN, DEFAULT_AVOID_JOIN)),
        )

    def as_diagnostics(self) -> dict[str, Any]:
        return {
            "kind": self.kind,
            "control": self.control,
            "offset": self.offset,
            "max_heat": self.max_heat,
            "min_cool": self.min_cool,
            "boost_kwh": self.boost_kwh,
            "power_w": self.power_w,
            "earliest": self.earliest.isoformat() if self.earliest else None,
            "ready_by": self.ready_by.isoformat(),
            "has_power": self.power_entity is not None,
            "has_energy": self.energy_entity is not None,
            "boost_after_change": self.boost_after_change,
            "switch_inverted": self.switch_inverted,
            "has_water_temp": self.water_temp_entity is not None,
            "water_min": self.water_min,
        }


_SWITCHES = ("switch.", "input_boolean.")


def validate_climate(data: dict[str, Any]) -> None:
    if data.get(CONF_KIND) not in CLIMATE_KINDS:
        raise ApplianceConfigError("unknown_kind")
    control = data.get(CONF_CONTROL, CONTROL_CLIMATE)
    if control not in CONTROLS:
        raise ApplianceConfigError("unknown_control")
    entity = str(data.get(CONF_CLIMATE, ""))
    if control == CONTROL_CLIMATE and not entity.startswith("climate."):
        raise ApplianceConfigError("climate_required")
    if control == CONTROL_WATER and not entity.startswith("water_heater."):
        raise ApplianceConfigError("water_heater_required")
    if control == CONTROL_SWITCH and not entity.startswith((*_SWITCHES, "light.")):
        raise ApplianceConfigError("switch_required")
    if control == CONTROL_SG_READY:
        relay2 = str(data.get(CONF_RELAY_2, ""))
        if not entity.startswith(_SWITCHES) or not relay2.startswith(_SWITCHES) or entity == relay2:
            raise ApplianceConfigError("relays_required")
    maximum = 5 if control == CONTROL_CLIMATE else 20
    if control in (CONTROL_CLIMATE, CONTROL_WATER) and not 0 < float(data.get(CONF_OFFSET, DEFAULT_OFFSET)) <= maximum:
        raise ApplianceConfigError("offset_range")
    if data.get(CONF_WATER_MIN) is not None and not data.get(CONF_WATER_TEMP):
        raise ApplianceConfigError("water_temp_required")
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

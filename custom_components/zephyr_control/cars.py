"""The cars (C9): a charger and a car are separate; per session the user picks which car is there.

A car: its battery (kWh, optional), a state-of-charge sensor (%, optional), what it draws while
charging (W, optional: the fixed power of a charger with only a switch, or of a socket) and whether
it wants one run without pauses.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry

from .appliances import ApplianceConfigError
from .const import CONF_BATTERY_KWH, CONF_CHARGE_POWER, CONF_CONTINUOUS, CONF_SOC, LOGGER, SUBENTRY_CAR


@dataclass(frozen=True)
class Car:
    id: str
    name: str
    battery_kwh: float | None = None
    soc_entity: str | None = None
    charge_power_w: int | None = None
    continuous: bool = False

    @property
    def uses_soc(self) -> bool:
        return self.soc_entity is not None and bool(self.battery_kwh)

    @classmethod
    def from_subentry(cls, subentry: ConfigSubentry) -> Car:
        data = dict(subentry.data)
        validate_car(data)
        battery, power = data.get(CONF_BATTERY_KWH), data.get(CONF_CHARGE_POWER)
        return cls(
            id=subentry.subentry_id,
            name=subentry.title,
            battery_kwh=float(battery) if battery else None,
            soc_entity=data.get(CONF_SOC) or None,
            charge_power_w=int(power) if power else None,
            continuous=bool(data.get(CONF_CONTINUOUS, False)),
        )

    def as_dict(self) -> dict[str, Any]:
        return {"id": self.id, "name": self.name, "battery_kwh": self.battery_kwh, "charge_power_w": self.charge_power_w}


def validate_car(data: dict[str, Any]) -> None:
    if data.get(CONF_SOC) and not data.get(CONF_BATTERY_KWH):
        raise ApplianceConfigError("battery_required")
    power = data.get(CONF_CHARGE_POWER)
    if power is not None and not 500 <= float(power) <= 50000:
        raise ApplianceConfigError("charge_power_range")


def cars_of(entry: ConfigEntry[Any]) -> dict[str, Car]:
    found: dict[str, Car] = {}
    for subentry in entry.subentries.values():
        if subentry.subentry_type != SUBENTRY_CAR:
            continue
        try:
            found[subentry.subentry_id] = Car.from_subentry(subentry)
        except (ApplianceConfigError, KeyError, TypeError, ValueError) as err:
            LOGGER.warning("A car's settings are not usable (%s); reconfigure it", err)
    return found

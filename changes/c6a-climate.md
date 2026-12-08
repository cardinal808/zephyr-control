### Airco and heat pump boost
ONTWERP-C6-warmtepomp-airco (C6a).
- New: *Add airco or heat pump*. Control raises the setpoint a little (default +1.5 °C, at most 23 °C; down when cooling) in the blocks ZEPHYR plans for a daily boost energy, and puts the old setpoint back afterwards.
- Only while the device already heats or cools; never switched on or off, never another mode. Someone else changing it during a boost: hands off until tomorrow. The grid comes first.
- Entities *Boost* (sensor) and *Boost mode* (select: by plan, solar only, shadow, off); `climates` in the panel snapshot and in the diagnostics.

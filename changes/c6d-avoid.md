### Airco off at expensive moments
ONTWERP-C6 §8 (C6d), OPDRACHT-control-api-klimaat-uit (UI-chat).
- New setting *off at expensive moments* for an airco or heat pump room: ZEPHYR picks the moments (`plan_avoid`), Control switches the airco off and never on again; after the block a notification and *Turn on again* in the panel (`climate_turn_on`). Limits: off at most 60 min in one go, 2 hours a day, not in a room below 19 °C (heating) or above 27 °C (cooling).
- In `climates`: `avoid`, `avoid_blocks`, `avoid_until`, `avoid_saving_eur`, `left_off_since`, `before_off`, `avoid_limits`; state `avoiding`; reasons `expensive`, `left_off`, `too_cold`, `too_warm`, `no_zephyr_avoid`. Needs ZEPHYR's feature `plan_avoid`; without it nothing happens.

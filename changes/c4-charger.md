### EV charger follows ZEPHYR's plan
SPEC-zephyr-control C4.
- *Add EV charger*: Peblar (local; its entities are suggested) or any other integration (switch, optional current, car connected, power, session energy). One charger in this version.
- A session starts when the car is plugged in, with the default goal *ready by* + kWh (or % with the car's battery sensor), per session to change.
- Charging *by plan*: ZEPHYR places the kWh still needed in the cheapest quarters (`plan_flexible`), the batteries do not feed the car; Control charges in its blocks and asks again every 15 minutes. Also *solar only*, *charge now* and *don't charge*.
- The grid comes first: capped at what ZEPHYR's grid room allows, at once when it drops; without it only the minimum current.
- One captain: Peblar's own smart charging, or someone else's change of the switch or current, makes Control stop until you pick a mode again; with EVCC the first mode is *don't charge*.
- A car that does not resume after a pause: a notification, and the plan without pauses.
- With an energy counter Control registers the charger in ZEPHYR and reports its state (ZEPHYR with `register_load`).
- The panel API sends the charger too (`chargers`).

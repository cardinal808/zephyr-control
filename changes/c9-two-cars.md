### Two chargers, cars, a switch and the car's app
OPDRACHT-control-api-twee-autos (C9, B1–B4).
- More chargers at once: each its own load in ZEPHYR; one raises its power at a time on the shared grid room (the car that must be ready first). A one-phase charger can be set to its phase: the room on that phase counts.
- Cars (*Add car*): battery, state of charge, charging power, rather in one run; a charger has a usual car, per session another can be picked (select *Car*, `charger_car`).
- A charger with only a switch: *a car is always there* (a session per day), the car's fixed power, kWh from the power sensor; no power for five minutes: *full or absent*, done, no fault.
- A charger the car's app steers (*The car's app*): read only. Its window goes to ZEPHYR as fixed blocks; Control shows the cheapest window to set in the app and what it saves; the car's power is measured and used only when taken over (`charger_accept_power`); a notification when the grid is full while it charges.
- Someone else switching a charger (an own automation) gets a notification. README: turn your own charging planner off.

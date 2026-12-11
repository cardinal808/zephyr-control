### A simulator to test without a charger or EVCC
For testing only; not part of the integration.
- The folder `sim/` holds the *ZEPHYR simulator*: a simulated charger (switch, current, car connected, power, energy, the car's state of charge) and a simulated EVCC (mode, plan, target, EVCC's `/api/state`) to try ZEPHYR Control's charger and EVCC adapters without them. It switches no real power. See `sim/README.md`.

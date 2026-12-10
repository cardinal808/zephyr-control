### EVCC: read its plan and report it to ZEPHYR
OPDRACHT-control-evcc-adapter (builder-chat).
- New charger choice *EVCC (read only)*: Control reads EVCC's REST API (`/api/state`, one loadpoint) and never sends EVCC anything.
- EVCC's plan goes to ZEPHYR as fixed blocks (*smart* with a goal time: the planned slots; *now*: one block to the estimated end); *smart* without a plan is only shown; off, no car or goal reached clears them. A block EVCC does not charge in is cleared.
- The charger is registered in ZEPHYR as a large consumer, not from the battery. *Repairs* warns about a missing power sensor and about EVCC steering the home battery.
- Sensor *EVCC*; `evcc` in the panel snapshot and in the diagnostics (without the address). Needs ZEPHYR's feature `fixed_blocks`.

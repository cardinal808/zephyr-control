# ZEPHYR simulator (test only)

A **simulated charger** and a **simulated EVCC** to try ZEPHYR Control without either. They behave like the real thing (power, energy, the car's state of charge, EVCC's plan and API), but **switch no real power**: only the numbers act as if. Not part of ZEPHYR Control and not installed by HACS.

## Install
1. Copy the folder `sim/zephyr_sim` to `/config/custom_components/zephyr_sim` in Home Assistant.
2. Restart Home Assistant.
3. *Settings → Devices & services → Add integration → ZEPHYR simulator*.

Two devices appear: **Sim laadpaal** and **Sim EVCC**. Every 10 s the simulation takes a step.

## Sim laadpaal → ZEPHYR Control's *generic* charger
| ZEPHYR Control asks for | Pick |
|---|---|
| Charge switch | *Sim laadpaal · Charging* |
| Charge current | *Sim laadpaal · Charge current* (6–16 A) |
| Car connected | *Sim laadpaal · Car connected* |
| Power / energy | *Sim laadpaal · Power* / *Energy* |
| State of charge (car) | *Sim laadpaal · Car state of charge* |

Phases: 3 (change with *Phases*). Unplug the car with the switch *Car plugged in*; set the car's battery and state of charge with the numbers. While *Charging* is on and the car is not full, the power is current × phases × 230 V. A full car (100 %) takes nothing — Control then sees a car that stopped taking power.

## Sim EVCC → ZEPHYR Control's *EVCC (read only)*
- **EVCC address:** `http://<your Home Assistant>:8123/api/zephyr_sim/evcc` (from Control in the same Home Assistant: `http://localhost:8123/api/zephyr_sim/evcc`); **loadpoint** 1.
- Energy counter and power: *Sim EVCC · Energy* / *Power*.
- Play EVCC with: *Mode* (off / now / smart), *Plan* with *Plan start* / *Plan end* (smart charges in that window), *Target state of charge*, *Car plugged in*, and *Battery control (EVCC)* to try Control's warning about two controllers.
- Sim EVCC "charges" by itself (in *now* at the maximum, in *smart* in the planned window); Control only reads it and reports the plan to ZEPHYR.

The address answers without logging in (like EVCC's own API); it only gives the simulated loadpoint.

## Remove
Delete the integration and the folder `custom_components/zephyr_sim`, then restart.

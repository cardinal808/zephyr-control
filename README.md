<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardinal808/zephyr-control/main/custom_components/zephyr_control/brand/dark_logo@2x.png">
    <img src="https://raw.githubusercontent.com/cardinal808/zephyr-control/main/custom_components/zephyr_control/brand/logo@2x.png" alt="ZEPHYR Control" width="240">
  </picture>&emsp;
  <a href="https://ko-fi.com/cardinal808"><img src="https://raw.githubusercontent.com/cardinal808/zephyr/main/docs/kofi-qr.png" alt="Support ZEPHYR on Ko-fi" width="120"></a>
</p>

# ZEPHYR Control

*The hands of [ZEPHYR](https://github.com/cardinal808/ZEPHYR)*  
**ZEPHYR plans. ZEPHYR Control carries out.**

[![Support ZEPHYR on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20ZEPHYR-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/cardinal808)

**ZEPHYR Control** is a Home Assistant integration (HACS) that carries out what [ZEPHYR](https://github.com/cardinal808/ZEPHYR) plans. ZEPHYR knows the prices, the solar forecast, your home battery and your grid limits, and plans the battery and your devices in one calculation. ZEPHYR Control talks to the devices — washers, dryers, dishwashers, EV chargers, heat pumps, air conditioners — through the integrations you already have in Home Assistant, and starts or steers them at the planned moments.

> **Status: in development.** ZEPHYR Control works and is being tested on real installations, but is not finished. Expect changes. See the [CHANGELOG](CHANGELOG.md) for what changed.

<p align="center">
  <img src="https://raw.githubusercontent.com/cardinal808/zephyr-control/main/docs/screenshot.png" alt="The ZEPHYR Control panel: prices and plan for today and tomorrow, the devices in the plan, charging, appliances and climate" width="800">
  <br><sub>The ZEPHYR Control panel (example data).</sub>
</p>

## What it does

**Starts your appliances**
- Washers, dryers and dishwashers start at the moment ZEPHYR plans: through their brand integration (Home Connect, Miele, hOn and others) or a smart plug.
- Per run you see the planned start, when it is done, the cost and how much comes from the sun.
- Appliances, heat pumps and air conditioners you already have in ZEPHYR are taken over, so you set them up once.

**Charges your car**
- Drives the EV charger by ZEPHYR's plan: the cheapest and sunniest quarters before your *Ready by*, with the goal in kWh or in % of the car's battery.
- Modes *Plan*, *Now*, *Solar* and *Off*; on little sun it can switch to one phase.
- Works with chargers that are steered by current, by a switch, by a mode select, by buttons, by your own automation, or by the car's app — and with EVCC, whose plans it reports to ZEPHYR.
- **The grid comes first:** the charging power never goes over the room ZEPHYR reports on your grid connection, also with several chargers.

**Heats and cools at the right moments**
- Boosts a heat pump, boiler or air conditioner when energy is cheap or the sun shines, by its setpoint, its heating curve or SG-Ready.
- Rules per air conditioner: off at a set time, and off (or lower) while energy is expensive — the quarters the panel shows red.

**Stays out of the way**
- **One captain:** Control only steers what you assign to it, only puts back its own settings, and does nothing while EVCC, the app or you steer. The one exception is opt-in: with *Keep boosting after a change by hand* a heating or cooling device allows three changes in a boost block, and Control still watches and lets go on a fourth, when you set it back, at the daily maximum or when the grid is full.
- **Plan only:** every device can first run in *Plan only*: ZEPHYR plans and you see what it brings, but Control switches nothing. *Plan only for everything* is one switch.
- Its own panel in the Home Assistant sidebar, in Dutch and English, light and dark.

## Requirements
- Home Assistant 2026.1 or newer.
- [ZEPHYR](https://github.com/cardinal808/ZEPHYR), with its contract for other integrations (`zephyr.get_api`, see ZEPHYR's `docs/API.md`).
- The integration of each device you want Control to steer, already set up in Home Assistant (core, HACS or GitHub). Control does not talk to devices itself.

## Installation
1. In HACS: *Custom repositories* → add `https://github.com/cardinal808/zephyr-control` as type *Integration*, then install **ZEPHYR Control**.
2. Restart Home Assistant.
3. *Settings → Devices & services → Add integration → ZEPHYR Control*.
4. Add your appliances, chargers and heating or cooling devices on the **ZEPHYR Control** entry (*Add appliance*, *Add EV charger*, *Add heating or cooling*, *Add car*), or let Control take them over from ZEPHYR. New devices start in *Plan only*. The **ZEPHYR Control** panel in the sidebar shows what happens and when.

The diagnostic sensor *ZEPHYR link* shows whether ZEPHYR is found and fits. If not, a repair says what to do.

## Appliances
*Settings → Devices & services → ZEPHYR Control → Add appliance*, one per appliance. Plan the same appliance in ZEPHYR as well (ZEPHYR → *Add appliance*).

| Via | Starts with | Ready when | Confirms with |
|---|---|---|---|
| **Home Connect** (Bosch, Siemens, Neff, Gaggenau) | `home_connect.start_selected_program`: the program chosen on the appliance | *Remote start* on, door closed | *Operation state* `run`, or a power sensor |
| **Home Connect Local / Direct** (HACS, local; Bosch, Siemens, Neff) | the appliance's *Start program* button, or `homeconnect_ws.start_program` when there is none: the program chosen on the appliance | *Remote start allowed* on, door closed | *Operation state* `run`, or a power sensor |
| **Miele** | the appliance's *Start* button | *Mobile start* on, door closed, Start button available | a power sensor |
| **Miele@LAN** (HACS, local) | the appliance's *Start* button | *Mobile start* on, door closed, Start button available | a power sensor |
| **LG ThinQ** | the appliance's *Operation* button (it starts **and pauses**, so Control presses only while the power sensor shows it stands still, and never twice) | *Remote start* on, door closed (dishwasher), button available; **a power sensor is required** | a power sensor |
| **Electrolux** (Electrolux, AEG) | the appliance's *Appliance start* button (switch on remote control on the appliance) | *Remote control* on `enabled` (when chosen), door closed, start button available; a refused start is tried again | a power sensor |
| **Smart plug** | switching the plug on (the appliance must start by itself when it gets power) | the plug is reachable | the plug's power sensor |
| **Other integration** (generic, HACS included) | a button, switch or script you pick | optional: a ready binary_sensor and a door | a running binary_sensor or a power sensor |

For a brand, Control suggests the entities of the appliance's device; check them.
Home Connect Local / Direct disables *Remote start allowed* by default: enable it on the appliance's device page, or Control cannot check that the appliance is ready (it then just tries the start).
**Program duration** (optional, every brand): a sensor with the duration of the chosen program, or its finish time, such as *Remaining program time* of Home Connect Local / Direct before the start. Control passes it to ZEPHYR when planning (`minutes`, ZEPHYR with feature `appliance_minutes`), so the plan uses this program's real length instead of the learned one. The official Home Connect integration shows its finish time only while a program runs, so it cannot help there.

### Haier, Candy, Hoover (hOn) and other integrations
There is no hOn adapter: the hOn integrations for Home Assistant are community forks that differ (and change) in their entities and actions. Use **Other integration (generic)**:
- **Start**: the start button or switch of your hOn integration, or a script that starts the program (for example with that integration's own start action);
- **Ready** (optional): a binary sensor that is on when remote start is allowed, and the door;
- **Status**: a binary sensor that is on while it runs, or a **power sensor** (a smart plug under the appliance works well).

The same works for any other brand without its own adapter.

**Settings per appliance:** the appliance in ZEPHYR it follows — picked from ZEPHYR's list and kept by its id, so renaming it in ZEPHYR does not break the link (an older ZEPHYR: type its name); one Control appliance per ZEPHYR appliance — *finished by* (the goal; empty = ZEPHYR's own window), the mode (*Control*, or *Plan only*: ZEPHYR plans and you see what it brings, Control switches nothing), *runs above* (W), *confirm within* (min) and *start at most later* (min).

### How a run goes
1. Load the appliance, choose the program on it and switch on remote start (Home Connect: *Remote start*; Miele and Miele@LAN: *Mobile start*; Electrolux: *Remote control*).
2. Press **Plan**: ZEPHYR picks the cheapest start, together with the batteries. Or plan from ZEPHYR itself.
3. At the planned start ZEPHYR fires `zephyr_appliance_start`. Control checks every 30 s whether the appliance is ready, until *start at most later* has passed, then starts it and waits for the confirmation.
4. If it is not ready in time, the start is refused, or it does not run: a notification.

**Start now** starts it right away (and clears ZEPHYR's plan, so it does not start twice). **Cancel** clears the plan. Control never overrules a start by you or the brand's app: when the appliance already runs at the planned start, Control does nothing.

Each appliance gets a sensor *State* (idle, planned, waiting, starting, running, done, failed, plan only) with the reason and times, and Control fires the event `zephyr_control_appliance` (`appliance`, `appliance_id`, `state`, `reason`, `by`) for your own automations.

## EV charger
*Add EV charger* (one in this version): **Peblar** (local; Control suggests its entities) or **another integration** (a switch, optionally a current number in A, *car connected*, power and session energy).

**Other integrations** (Wallbox, Easee, Zaptec, Alfen, go-e, OCPP, …): *car connected* can be a binary sensor that is on while a car is plugged in, or any **status sensor**: the next step lists its states and you pick the ones that mean connected (charging, paused, waiting, …); all others count as no car. A charger whose integration works through the **cloud** (Wallbox, for example, updates every 90 s) gets a warning in *Repairs*: Control cannot follow the grid within seconds then.


**What *charge* is** — not every charger has a switch:
- a **switch** (also a switch that *pauses*: turn on *The switch pauses*, as with a *pause session* switch);
- a **mode select** (Ohme, Silla Prism, a Zappi, OpenEVSE's override, …): the next step asks which mode means *off*, *charge* and, optionally, the charger's own **solar** mode. With a solar mode, *Solar only* asks for that mode and the charger follows the surplus itself;
- a **start button** or script, with a **stop button** (Lektrico, …): buttons have no state, so Control cannot see someone else's hand there;
- the charger's mode or action set by **your own automation** (*Via my own automation*, see below), for chargers that only have actions.

**One phase** can be a switch (on = one phase), a number (1 or 3, e.g. NRGkick) or a select (you pick its options for one and three phases, e.g. V2C).

| Setting | |
|---|---|
| Phases, minimum and maximum current | what the installation allows; the power is current × 230 V × phases |
| Ready by, kWh to add | the default goal of a session; per session to change (entities *Ready by*, *Ready by (date)*, *Goal*, or *Adjust* in the panel); a later date holds for that session only, up to the end of ZEPHYR's plan (its known prices plus its *forecast days*) |
| Car battery (%), battery size, charge to | optional: with the car's state of charge the goal is a % |
| Charging efficiency | grid kWh = kWh in the car / efficiency (default 90 %) |
| Energy counter (total) | optional: with it Control registers the charger in ZEPHYR as a large consumer |

**Charging** (select): *By plan* — ZEPHYR places the kWh still needed before *ready by* in the cheapest quarters, together with the batteries (which do not feed the car), and Control charges in those blocks at their power; it asks again every 15 minutes with what is still needed. *Solar only* — follows the live solar surplus (`sensor.zephyr_solar_surplus`): the power the car draws plus what is left over, in whole amperes, at least the minimum current; it starts after a minute with enough surplus and stops after two minutes below the minimum, so a cloud does not switch it on and off. ZEPHYR is told the need as *solar only*, so it plans the batteries around it. (An older ZEPHYR without that sensor: charging in ZEPHYR's solar blocks.) **One phase on little sun:** with a phase switch set up (Peblar: *Force single phase*), a three-phase charger goes to one phase when the surplus stays below the three-phase minimum for five minutes — so it starts from about 1.4 kW instead of 4.1 kW — and back to three phases with clearly enough sun; at most once per ten minutes, always paused while switching. Other modes charge on three phases; a single phase set by someone else is left alone. *Charge now* — full power, plan ignored. *Don't charge*.

**The grid comes first:** the power is capped at what the car draws plus ZEPHYR's `sensor.zephyr_grid_headroom`, every 10 s and at once when the room drops below zero. Without that room (an older ZEPHYR, or it is unavailable) Control charges at the minimum only.

**One captain:** while Peblar's *Smart charging* is not *Default*, or someone else changes the switch or the current, Control writes nothing (state *Steered by another*) until you pick a charging mode again. With EVCC installed the first mode is *Don't charge*. A car that does not resume after a pause gets a notification, and the plan is asked again without pauses.

The sensor *Charger* shows no car / connected / charging / done / steered by another, with the goal, what is charged and still needed, the planned blocks, the costs and why.

### Charger without a switch (e.g. Zappi)
Some chargers have no switch to charge, only a charging mode (a Zappi: *Off*, *Eco+*, *Eco*, *Fast*). Choose *Via my own automation*: Control then writes **nothing** to the charger. It gives the charger's device three sensors, and your own automation sets the charger to follow them:
- *Charge request*: `off`, `charge` (charge now: in a plan block or with *Charge now*) or `solar` (*Solar only* with *Follows the sun itself*: the charger follows the surplus on its own);
- *Wanted current* (A per phase, 0 when off), for chargers that can set it;
- *Wanted phases* (1 or 3).

Choose the charger's power sensor: Control uses it to see whether the automation follows. Asked to charge but drawing nothing for five minutes with a car connected, or still charging two minutes after *off*: a notice in *Repairs* (*does not follow your automation*). The grid is only guarded as fast as your automation acts. Without *Follows the sun itself*, *Solar only* is decided by Control: it switches *charge* on and off with the wanted current.

An example (fill in your own entities; the mode names are those of your charger's integration):
```yaml
automation:
  - alias: Charger follows ZEPHYR Control
    triggers:
      - trigger: state
        entity_id: sensor.CHARGER_charge_request
    actions:
      - action: select.select_option
        target:
          entity_id: select.CHARGER_charge_mode
        data:
          option: >-
            {{ {'charge': 'Fast', 'solar': 'Eco+', 'off': 'Off'}[trigger.to_state.state] }}
```

### Which chargers work, and how
From each integration's own documentation; *?* = not yet seen with a real user. Local chargers follow the grid within seconds; cloud ones (30–90 s) cannot.

| Integration | Set up as | Local / cloud |
|---|---|---|
| Peblar | **Peblar** | local |
| Zaptec (HACS `zaptec`) | **Zaptec**: its resume and stop buttons, *charger operation mode* as car connected, the installation's *available current* (the charger's own maximum when the installation has more chargers), *3 to 1-phase switch current* for the phases; the current changes at most every 15 minutes | cloud |
| OpenEVSE, NRGkick, Besen, TechnoVE, Greencell | generic: a switch (+ current number) | local |
| Wallbox, NexBlue | generic: a switch + current number | cloud |
| V2C Trydan | generic: *pause session* with *The switch pauses*; phases as a select | local |
| Ohme, Silla Prism, myenergi Zappi | generic: the charging-mode **select** | cloud / local / cloud |
| Lektrico | generic: **start and stop buttons**; *force single phase* switch | local |
| KEBA, Easee | generic: the current as a **script** with the brand's action (`amps`); KEBA's start and stop as scripts | local / cloud |
| OCPP, go-e, Alfen, Wattpilot | ? generic (switch or select + current) | varies |
| Tesla Wall Connector | read-only: steer **the car** instead (below) | local |
| EVCC | **EVCC** (read-only, EVCC steers) | local |

**Change the current at most every** (charger setting, minutes; 0 = as often as needed, Zaptec 15): many cars dislike frequent changes of the charging current. Control then keeps the current it set until the time has passed; lowering it because the grid is over always happens at once, and starting and stopping are not held.

**Through the car:** when the car's integration has a charge switch and a charging-current number, set up a generic charger with those and *car connected* from the car (or *a car is always there*). Control then steers the car instead of the charger; usually through the car's cloud, so the grid is followed more slowly.

**Balances its load itself:** for a charger with its own load balancing on the grid connection (a P1 or current-clamp link). Control then leaves the grid to the charger: it does not lower or stop it for ZEPHYR's grid room, also not when that room is unknown, and the charger takes no turn in the room shared with other chargers. Plan, sun and mode still decide what Control asks. Safety net: when the grid stays over by more than 300 W for a minute, the charger's own balancing evidently does not work, and Control guards the grid again until there is room.

**Wants solar (for ZEPHYR's battery):** a charger with its own solar mode (a mode select with a *solar* option, or an automation that follows the sun itself) gets a binary sensor *Wants solar*: on while a car is plugged in and the charger is in its solar mode, whoever put it there, and off once the car reached its goal. The attribute `reason` says why (`solar`, `not_solar`, `no_car`, `target_reached`, `unknown`, `external`). The sensor *Solar start power* (and the attribute `start_power`) is the surplus it needs to start: the minimum current on the phases it would use (6 A on one phase = 1380 W). Pick *Wants solar* as the condition in ZEPHYR where it lets the car go before the home battery, so the battery leaves the surplus to the charger. When Control steers the current itself (*Solar* without the charger's own solar mode), it already takes the battery's share of the sun, so the sensor stays off.

## EVCC

**Who steers** (setting *Who steers* on the EVCC charger):
- **EVCC** (default): EVCC plans and steers; Control only reads it and reports EVCC's plan to ZEPHYR, as below.
- **Control (by ZEPHYR's plan):** the EVCC loadpoint becomes one of Control's chargers, with the modes *Plan*, *Now*, *Solar* and *Off*, your goal and *Ready by*. Control writes only EVCC's **mode** (`POST /api/loadpoints/<id>/mode/<mode>`): *now* in ZEPHYR's charging blocks, *off* outside them, *pv* (EVCC's smart mode) for *Solar*. EVCC sets current and phases itself. Control reads EVCC's state every 10 s (car, power, charged energy) and plans with EVCC's maximum power. Change EVCC's mode in EVCC yourself, and Control steps back for that session (one captain). If your EVCC protects changes, enter an **API key** (`evcc_…`); it is sent as a bearer token and never shown in the diagnostics.

Does **EVCC** plan and drive your charger? Then add the charger with *EVCC (read only)*: the address of EVCC (for example `http://evcc.local:7070`), the loadpoint (1 for the first), and the charger's energy counter and power sensor. Control **never sends EVCC anything**: it reads EVCC's `/api/state` every 30 s and tells ZEPHYR when the car will charge, so ZEPHYR plans the batteries around it. Needs a ZEPHYR with *fixed blocks*; an older one hears nothing.

| EVCC | What ZEPHYR hears |
|---|---|
| *smart* with a plan (a goal time) | EVCC's planned slots as fixed blocks, at the loadpoint's maximum power; again when EVCC plans again |
| *now* | one block from now to the estimated end, brought up to date while it charges |
| *smart* without a plan (also the old *pv* and *minpv*, also with a price limit) | nothing: EVCC follows the sun live and ZEPHYR sees the charging live, not in advance |
| *off*, no car, goal reached | the blocks are cleared |

A block EVCC does not charge in (stopped early, car full, EVCC unreachable) is cleared, so the battery does not keep room for it. Control registers the charger in ZEPHYR as a large consumer, *not from the battery*. *Repairs* warns when ZEPHYR's consumer for the charger (also one you set up there yourself) is not *not from the battery* or has no power meter, when the power sensor is missing (the battery may then feed the car live) and when EVCC steers the home battery itself (two controllers: turn it off in EVCC). The sensor *EVCC* shows not reachable / no car / off / charging now / on solar / planned, with what was reported.
## Heating and cooling
*Add heating or cooling*: the type (airco, heat pump, electric water heater) and how Control boosts it. Control pre-heats or pre-cools a little in ZEPHYR's cheapest or sunniest hours, so the expensive evening needs less.

| How | Boost in a block | After |
|---|---|---|
| **Setpoint** (a climate entity: airco, heat pump room) | setpoint + boost while heating (default 1.5 °C, at most 23 °C), − boost while cooling | the old setpoint |
| **Water temperature** (a water heater) | target + boost (default 5 °C, at most 55 °C), only while it is on | the old target |
| **SG-ready** (two relays of a heat pump) | state 3, *recommended on* (contact 1 off, contact 2 on), only from state 2 | state 2, *normal* (both off) |
| **Switch** (a boost input, a heating element) | on, only when it was off | off |

SG-ready state 1 (the grid operator's block) or 4, and a switch someone else switched on, are left alone. **A boiler on a switch** (for example a heat pump boiler whose own `water_heater` entity is hard to steer): pick *Switch*; the switch may also be a `light`. For a switch that stops heating, like a holiday mode, tick *On = do not heat*: Control turns it off in ZEPHYR's blocks and on again after. With a *water temperature* sensor and a *minimum water temperature*, Control also heats outside a block while the water is below the minimum, until it is 2 °C above it (not when someone else changed the switch, and never past the grid). In ZEPHYR, leave *ZEPHYR switches the plug* off for that switch: otherwise both switch it. With an energy counter Control registers the device in ZEPHYR as a large consumer (an airco not from the battery).

**Heat pump with a heating curve** (optional, *Heating curve offset*): many heat pumps work by their heating curve, the water temperature at an outdoor temperature. There the setpoint mostly decides on or off, and raising it only makes the pump run longer. Choose the offset of the curve if your heat pump's integration has one: a `number` or `input_number` (often *heating curve offset*), a number with the **target flow temperature**, or a **climate entity whose setpoint is the offset** (some integrations show the *leaving water offset* that way): in a boost block Control raises it by *Offset boost* (default +3 K, rounded to the entity's step, never above *Highest offset* or the entity's own maximum) and puts the old offset back after the block. The water gets warmer, so the house warms faster, at some cost of efficiency. With *Raise the setpoint too* off, Control boosts only by the offset (for pumps where the setpoint steers the room compensation). The same rules as for the setpoint: only up and only while heating, someone else changing it ends the boost for that day (what they changed stays, the other one of setpoint and offset goes back; or Control boosts on with *Keep boosting after a change by hand*), the grid comes first, *Plan only* only shows it.

**Which heat pumps and aircos work:** any integration with a **climate entity that shows the real state** works for the boost and for *off or down at expensive moments* (for example Daikin AC, Midea, Gree, MELCloud, LG ThinQ, SmartThings, Panasonic, Mitsubishi WF-RAC, Airzone). Heat pumps with a heating curve offset: Viessmann (*heating curve shift*), Luxtronik (*heating temperature correction*), myUplink (if the model has an offset), Daikin (*leaving water offset*, a climate entity), MELCloud (target flow temperature, in *Flow* mode). Without a setpoint (e.g. STIEBEL ELTRON) or without control (e.g. Weheat) only SG-ready relays or a switch remain.

**Infrared aircos are not supported for now:** an infrared integration (the *… Infrared* integrations, SmartIR, …) only assumes the airco's state from the last command it sent. Control cannot see whether the airco is on or whether someone used the remote, and *off at expensive moments* could leave it off unseen. The flow refuses such an entity, the take-over from ZEPHYR skips it, and one set up earlier does nothing (a notice in *Repairs*). Bridges that track the state (Sensibo, tado, Cielo) are allowed; the remote may not always be seen there.

**Boosts per day:** some integrations talk to a cloud that counts every call in a daily quota (Viessmann, tado); when it is used up, the device is unavailable until the next day. For those Control boosts at most four times a day by default (each boost writes twice: up and back). Set *Boosts per day at most* to change it, for any device.

**Rules per airco** (an airco via its climate entity; in the panel *Rules…*, or `climate_rules`):
- **Off at** a set time (e.g. 23:00), every day: an airco that heats or cools then goes off, once a day (within half an hour after the time, also after a restart). Already off: nothing. No notification: it is your own time.
- **Off while energy is expensive** (winter only, October – March): *expensive* is what the panel shows **red** — per day the mean all-in import price, and every quarter at or above that mean + 10 %; red quarters in a row make one block. Only known prices count, no forecast. Control switches off for whole blocks: red blocks at most 45 minutes apart count as one, and a red moment shorter than 30 minutes is skipped. Both are set per airco (*Closer together: one block*, *Shorter than this: not off*); 0 turns them off. Control decides this itself from ZEPHYR's view *Prices and plan*; ZEPHYR's `plan_avoid` is no longer used (what it held is cleared once). The room limits stay: not off below 19 °C (heating) or above 27 °C (cooling).
- **Only on solar:** boost only with solar surplus (the boost mode *Solar*); off again puts back the mode from before.

After *off*, Control **never switches it on again**: it stays off (after an expensive block with a notification); switch it on yourself, or in the panel with *Turn on again* (the mode and setpoint from before). Switched on by someone else during a block, or after *off at*: no more off that day. The rules work whatever the boost mode, also with boosting *Off*. Each *off* is in the panel's log (`switched_off`, by `time` or `expensive`). Instead of off while expensive you can choose **Turn the setpoint down** (*At expensive moments*, with *Turn down by*, default 2 °C): the setpoint goes down (heating) or up (cooling) in the block and back after it; the airco stays on. Control puts back only its own setting: changed by someone in between, it leaves it and stops for that day. Past the room limits the setpoint goes back early. *Off at most in one go* and *per day* no longer apply (no longer in the form): the red block decides.

- **Never less comfort:** only up while heating, only down while cooling — by the *boost* (default 1.5 °C), never above *heat at most to* (default 23 °C) or below *cool at most to*.
- **Never on or off:** Control only boosts while the device already heats or cools, and never changes its mode.
- **ZEPHYR places it:** the *boost energy per day* (kWh) at the *power while boosting* goes to ZEPHYR as a flexible need before *done by* (default 17:00); Control raises the setpoint in those blocks and puts the old one back after them.
- **Kept over a restart:** what Control found before a boost is saved before the boost is sent, and forgotten only once the device shows it again. After a restart Control waits up to 5 minutes for the device and ZEPHYR; when putting back fails, it tries again after 2, 5, 15, 30 and then every 60 minutes. Until then the reason is `waiting_device` and no new boost starts.
- **One captain:** when someone else changes the setpoint, the heating curve offset or the mode during a boost, Control lets go until tomorrow (or until you pick a boost mode again). What they changed stays. What they left alone goes back: change the setpoint and Control still puts the raised offset back, and the other way round.
- **Keep boosting after a change by hand** (optional, off by default; for a setpoint or water temperature): Control does not let go, but boosts on from the new value. Set 19 °C during a boost and it becomes 19 + 1.5 °C; after the block it goes back to 19 °C. Each value on its own: a heating curve offset you did not touch keeps the boost it has, never a second one on top. **To stop the boost, set back the value from before it:** Control then lets go until tomorrow, as without this setting. With a heating curve offset, set back both: a value you set back on its own is not boosted again until tomorrow, while the other one keeps its boost. Each new boost counts for *Boosts per day at most*; at that maximum your value stays and Control puts back what it still had raised. Without a daily maximum Control boosts again at most three times in a block (also over a restart) and then lets go until tomorrow, so it does not fight a schedule or automation that keeps writing. The card says why it waits (*changed 3 times by something else* or *set back by you*), and a fourth change also gives one notification per device per day. Switched off or to another mode: Control never switches it back; once it heats or cools again, it first puts back what was still raised, and only then boosts again.
- **The grid comes first:** with less than zero grid room the boost stops at once.

**Boost mode** (select): *By plan*, *Solar only* (ZEPHYR's solar blocks only), *Plan only* (shows when it would boost, writes nothing), *Off*. The sensor *Boost* shows idle / planned / boosting / paused until tomorrow / plan only / off, with the setpoints, the planned blocks, the costs and why.

## More chargers and cars
Control drives **more than one charger** at a time. Each has its own load in ZEPHYR; together they stay within ZEPHYR's room on the grid: only one raises its power at a time, the one whose car must be ready first. With a P1 meter per phase, a one-phase charger can be set to its **phase** (L1–L3): the room on that phase counts.

**Cars** (*Add car*): battery (kWh), state of charge (%), charging power (W) and *rather in one run*. A charger has a car it usually holds; per session you pick the car in the panel or with the select *Car*. With a state of charge the goal is a %, otherwise kWh.

**A charger with only a switch** (a smart switch in the meter cupboard): pick *A car is always there* when there is no *car connected* entity. Control then starts a session with the default goal every day, plans the car's power (e.g. 3 kW) and counts the kWh from the power sensor. When the car stops taking power for five minutes it is **full or absent**: the session is done and the switch goes off, no fault.

**A charger the car's app steers** (*The car's app*): Control writes nothing. It reads the planned start and stop from the car's integration and the state of charge, sends that window to ZEPHYR as fixed blocks (so the batteries do not charge from the grid next to it, and do not feed the car), and shows the cheapest window for the kWh still needed before *ready by*, with what it saves: set that in the app yourself. The car's power is 2.3 kW until Control has measured it from the state of charge; the measurement is shown and used only when you take it over. When the grid connection is full while it charges, a notification (Control cannot switch it off).

**Your own charging planner: turn it off.** An automation that switches the charger itself (every minute, on a schedule) is a second captain. Control sees a switch it did not set, stops (*steered by another*) and says so in a notification. Turn that automation off and remove its helpers; *ready by* and the goal in Control replace them.

## Large consumers in ZEPHYR
With a kWh counter, a charger, an EVCC charger or a heating device becomes a large consumer of ZEPHYR (`zephyr.register_load`).
- **The counter must keep rising** (a total, for example *lifetime* or `…_total`). A counter that starts again per run, session or day (`…_cycle`, `…_session…`, `…_today`) is refused when you add the device; one set up earlier gets a notice in *Repairs* and is not registered.
- **Already in ZEPHYR:** when you set the device up in ZEPHYR yourself with the same counter, Control uses that consumer and never removes it. With a ZEPHYR that lists its consumers (feature `list_consumers`), adding or changing a device that ZEPHYR already has (same power meter, climate entity or device) says so and fills in ZEPHYR's counter; saving again with your own choice keeps that.
- **Removed in Control:** the consumer Control made in ZEPHYR goes too (`zephyr.unregister_load`), also when you remove ZEPHYR Control. With `list_consumers`, Control also takes out at start any consumer it made that no device uses any more, also from older versions. With an older ZEPHYR you remove such a one by hand: *Developer tools → Actions → `zephyr.unregister_load`* with its id from ZEPHYR's diagnostics.

## Home batteries and breakers
- **Home batteries in the blocks of EVCC or the car's app** (*Home batteries in its blocks*, ZEPHYR feature `fixed_block_battery`): *Hold* (default: no charging from the grid and no delivering, so they never feed the car), *No charging from the grid*, *Free* (ZEPHYR chooses) or *Limit* (charging from the grid at most a number of W). Sent with each reported block; an older ZEPHYR gets the blocks as before.
- **On the breaker of the home batteries** (chargers, EVCC chargers, heating devices; ZEPHYR 0.8.498 or later, with a power sensor): L1, L2, L3 or all three phases; ZEPHYR then gives the device priority on that breaker. *No* clears it.

## Taken over from ZEPHYR
With a ZEPHYR that lists its large consumers (feature `list_consumers`), Control takes over at start what it can steer: your own aircos and heat pumps with a `climate` entity, and electric or heat-pump boilers with a `water_heater` entity. They come with ZEPHYR's counter and power meter (so ZEPHYR keeps one consumer), and start in boost mode *Plan only*: Control shows what it would do and switches nothing until you pick *Plan*. A notification lists what was taken over. One you remove in Control is not taken over again. Not taken over: chargers (Control needs the charger's own integration: add it under *Add device*), a Quooker or *other*, a consumer without a climate entity in ZEPHYR, and a planned appliance without a brand device or a plug. **Planned appliances** (washer, dryer, dishwasher) are taken over too: with their brand adapter when their device belongs to Home Connect, Miele, Electrolux or LG ThinQ, else as a plug (switch and power sensor), in mode *Plan only*.

## Plan only for everything
The switch *Plan only for everything* (on the device *ZEPHYR Control*; formerly *Shadow mode*) lets ZEPHYR Control plan everything and switch nothing. Every appliance, charger and heater still asks ZEPHYR for its plan and shows what it would do (state *plan only*, the charger's target), but no appliance is started, no charger switched, no current or phase set, no setpoint raised and no airco switched off. A boost Control already made is put back; a charger Control already switched on is left as it is. Turn it off and Control takes over again at its next step. It is kept over a restart. Beside it, an appliance's own mode *Plan only* and the boost mode *Plan only* still work per device. In the API and the stored settings the value stays `shadow`. EVCC keeps steering its own charger.

## Testing without a charger or EVCC
The folder [`sim/`](sim/README.md) holds a test-only *ZEPHYR simulator*: a simulated charger and a simulated EVCC that ZEPHYR Control can drive and read, without drawing any power. It is not installed with ZEPHYR Control.

## Panel API (websocket)
For ZEPHYR Control's own panel; your own cards can use it too.

| Command | |
|---|---|
| `zephyr_control/subscribe` | everything the panel shows, at once and again after every change: `link`, `now`, `horizon_end` (24 h), `timeline` (ZEPHYR's price and solar per quarter, and its battery plan: `action`, `battery_kw` + charging, `soc` expected at the end of the quarter), `battery_now` (the home battery now from ZEPHYR's grid room: `power_kw` + charging, `soc` when ZEPHYR gives it), `log` (the last day: started, done, failed, skipped, charged — with energy and cost when measured), `today` (cost, and what planning saved when ZEPHYR gives both figures), `chargers` (per charger: state, mode, goal, charged, blocks, costs, reason, `default_ready_by`, `last_session`, `soc`, `soc_target`, `cloud`, `solar_surplus_w`, `control` (`current`, `switch` or `external`), `car` (`id`, `name`, `soc`), `assumed_connected`, `phase_line`, and for the car's app `external_window`, `advice` (`start`, `end`, `kwh`, `cost_eur`, `saving_eur`) `power_estimate_w` and `conflicts` (as for EVCC); reasons include `full_or_absent` and `external_captain`), `cars` (`id`, `name`, `battery_kwh`, `charge_power_w`), `evcc` (per charger EVCC drives: `id`, `name`, `state`, `reason`, `evcc_mode`, `connected`, `charging`, `power_w`, `plan_time`, `blocks` reported to ZEPHYR, `planned_kwh`, `reported`, `battery_control`, `known_consumer`, `conflicts` — ZEPHYR's feedback: where the plan and the house go over the grid limit, `start`, `end`, `kind` `grid_limit`, `over_w`; null without ZEPHYR's feature `plan_feedback`; `feedback`: `cost_eur` and `solar_kwh` of the plan, and ZEPHYR's cheaper plan `best` (`blocks`, `cost_eur`, `solar_kwh`) with `saving_eur` only from € 0.25 and when it holds two plans in a row), `climates` (per heating or cooling device: `id`, `name`, `kind`, `control`, `state`, `mode`, `reason`, `hvac`, `setpoint`, `current_temperature`, `sg_state`, `switch_on`, `avoid`, `avoid_blocks`, `avoid_until`, `avoid_saving_eur`, `left_off_since`, `before_off`, `avoid_limits`, `base_setpoint`, `boost_setpoint`, `ready_by`, `boost_kwh`, `planned_kwh`, `cost_eur`, `blocks`, `blocked_until`), and per appliance `id`, `name`, `kind`, `mode`, `state`, `reason`, `by`, `done_by`, `planned_start`, `planned_finish`, `window_start`, `window_end` (the next run), `runs` (all planned runs, as in `plan_preview`), `start_deadline`, `started_at`, `last_finished`, `power_w`, `cost_eur`, `cost_now_eur`, `solar_share`, `profile` |
| `zephyr_control/plan_preview` | ZEPHYR's proposal without fixing it (`appliance_id`, `earliest`, `done_by`, `runs`) → `runs` (per run `start`, `finish`, `window_start`, `window_end`, `cost_eur`, `cost_now_eur`, `saving_eur`, `solar_share`), and together `start` (the first), `finish` (the last), `cost_eur`, `cost_now_eur` (sums), `solar_share` (by energy), `reachable`. Shared by all browsers: one question to ZEPHYR at a time, an answer kept 5 minutes or until ZEPHYR's plan changes |
| `zephyr_control/plan` | plan (`appliance_id`, `earliest`, `done_by` as `HH:MM`, `runs`) |
| `zephyr_control/start_now`, `zephyr_control/cancel` | `appliance_id` |
| `zephyr_control/charger_mode` | `charger_id`, `mode` (`plan`, `now`, `solar`, `off`) |
| `zephyr_control/charger_goal` | `charger_id`, `ready_by` (`HH:MM`) and/or `goal` (kWh or %): this session's goal, one new plan |
| `zephyr_control/charger_car` | `charger_id`, `car_id` (or null): the car of this session |
| `zephyr_control/charger_accept_power` | `charger_id`: a charger the car's app steers takes over the measured power |
| `zephyr_control/plan_view` | ZEPHYR's view *Prices and plan* (its action `get_plan_view`) unchanged, at most every 30 s; `null` when ZEPHYR does not have it |
| `zephyr_control/climate_mode` | `climate_id`, `mode` (`plan`, `solar`, `shadow`, `off`): the boost mode of a heating or cooling device |
| `zephyr_control/climate_avoid` | `climate_id`, `avoid` (bool): off while expensive |
| `zephyr_control/climate_rules` | `climate_id`, and any of `off_at` (`HH:MM` or null), `avoid` (bool), `solar` (bool: boost mode *Solar*, or back to the mode before). Errors `unknown_climate`, `invalid_time`. In `climates[]`: `off_at`, `season` (`winter`/`summer`), `dear_blocks` (the red blocks from now), `next_off` (`at`, `why` `time`/`expensive`, only while it heats or cools), `left_off_why`; `avoid_blocks` equals `dear_blocks` in winter |
| `zephyr_control/candidates` | ZEPHYR's planned appliances not in Control yet: `appliance_id`, `name`, `kind`, `adapter` Control would use (or null) and `reason` (`no_entities`, `no_brand_or_plug`, `removed_before`) |
| `zephyr_control/take_over` | `appliance_id`: take that appliance over now, in mode *Plan only* (also one removed before); answers `subentry_id`. Errors `unknown_appliance`, `cannot_take_over`, `already_in_control` |
| `zephyr_control/diagnostics` | Admins only. The diagnostics as *Download diagnostics* gives them: `filename`, `download_url` (Home Assistant's own download) and `data` |
| `zephyr_control/shadow` | `shadow`: true/false, *Plan only for everything* (as the switch); the snapshot has `shadow` |
| `zephyr_control/climate_turn_on` | `climate_id`: the user switches the airco on again after Control left it off (error `not_left_off`) |

The chosen start, the costs, the profile and the preview come from ZEPHYR (features `appliance_plan` and `appliance_preview`); a ZEPHYR without them gives `null` and the error `preview_unsupported`. Errors carry a `translation_key`.

## Removing

1. Turn on *Plan only* in the panel and wait until no device shows a boost or a lowered setpoint: Control then puts back what it changed. Removing does not put anything back.
2. *Settings → Devices & services → ZEPHYR Control → ⋮ → Delete*. Control removes the consumers it made in ZEPHYR (`zephyr.unregister_load`). Consumers you made in ZEPHYR yourself stay.
3. In HACS: *ZEPHYR Control → ⋮ → Remove*, then restart Home Assistant.

The panel goes with the integration. Automations or dashboards that use Control's entities show them as unavailable; remove those yourself.

## Versions
Every merge to `main` becomes a release `v<version>` with its notes (see `CHANGELOG.md`); HACS shows the version. How a pull request adds its note: `changes/README.md`.

## How it talks to ZEPHYR
Only through ZEPHYR's contract: actions, events and entities, with a version number. Both can be updated on their own; when they do not fit, ZEPHYR Control says which one to update.

## Support
ZEPHYR Control is free and open source, and built in spare time. If it is useful to you, you can support its development with a small donation on Ko-fi. It is optional: ZEPHYR Control stays free.

[![Support ZEPHYR on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20ZEPHYR-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/cardinal808)

## Origin
ZEPHYR Control is a new implementation. It contains no code or text from other integrations. It works only with what other integrations expose in Home Assistant (their entities, actions and events) and with their official documentation.

## License
MIT, see [LICENSE](LICENSE).

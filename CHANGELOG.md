# Changelog

## Unreleased

### 0.1.128 — Appliances: the chosen program's duration goes to ZEPHYR
- New optional appliance entity *Program duration*: a sensor with the duration of the chosen program, or its finish time. Control passes it to ZEPHYR when planning (needs a ZEPHYR with `appliance_minutes`), so the plan uses the real length of this program, for example a long eco program, instead of the learned one. Home Connect Local / Direct suggests its *Remaining program time*.

### 0.1.127 — Appliances: plan by itself when ready
- New appliance setting *Plan by itself when ready*, with *Not before* and the days. As soon as you turn on remote start on the appliance (and the door is closed), Control asks ZEPHYR for a run: not before that time and finished by *Ready by*. Ready later than *Not before*, it may start at once. So a dishwasher loaded in the evening runs at the cheapest moment of the night without choosing anything in the panel.
- It plans once each time the appliance becomes ready: cancel the plan and Control waits until it is ready again. It needs a remote start entity (Home Connect, Miele, LG, Electrolux).
- In forms, short multiple choices such as weekdays show as one row to tap.

### 0.1.126 — Appliances: no "started by someone else" during Control's own run, and the right end time
- When ZEPHYR fires a start again for an appliance that Control already started and that is still running (ZEPHYR re-planned the run), Control leaves the run alone. The log no longer shows a second start "by someone else".
- Home Connect and Home Connect Local / Direct: a run counts as done as soon as the appliance reports *Finished*, instead of 10 minutes later.
- The log shows a run as done at the moment it stopped, not when Control was sure.

### 0.1.125 — Keep boosting after a change: the card says why Control lets go
- With *Keep boosting after a change by hand*, the card now says why Control waits until tomorrow: changed three times by something else (likely a schedule or automation), or set back by you. The reason stays for as long as it waits, also over a restart.
- When something keeps changing a device during a boost, Control also sends one notification per device per day.
- The count of three changes in a block is kept over a restart.

### 0.1.124 — Keep boosting after a change by hand
- New setting *Keep boosting after a change by hand* for heating and cooling with a setpoint, and for hot water (off by default). When someone changes the setpoint or the heating curve offset during a boost, Control no longer leaves the device alone until tomorrow, but boosts on from the new value. After the boost, the new value comes back.
- Never a boost on top of a boost: change only the setpoint, and the offset keeps the boost it already has, and the other way round.
- To stop a boost, set back the value from before it: Control then leaves the device alone until tomorrow. No need to choose *Off*. With a heating curve offset, set back both; set back only one, and that one is not boosted again until tomorrow while the other keeps its boost.
- The limits, the grid protection and *Boosts per day at most* keep working; each new boost counts. Without a daily maximum, Control boosts again at most three times in a block and then lets go until tomorrow, so it does not fight a schedule or automation.
- A device that is switched off stays off.

### 0.1.123 — Admin rights for taking over, quieter logs, and how to remove Control
- *Take over* (adding a device from ZEPHYR to Control) now needs an admin, like the diagnostics. Following the panel and steering devices stay open to every user, like Home Assistant's own entities.
- When EVCC cannot be reached, Control logs it once as a warning and once when it is back, instead of only in the debug log; a repeating read error is logged once.
- The README says how to remove Control.

### 0.1.122 — Heat pump: a raised heating curve offset no longer stays behind after you take over
- When you changed the setpoint of a heat pump during a boost, Control let go of everything and the raised heating curve offset stayed, although nobody had changed it. Control now puts the offset back and leaves your setpoint alone. The other way round too: change the offset, and the raised setpoint goes back.
- The offset also goes back when you switch the heat pump off or to another mode during a boost. The setpoint then stays as it is.
- As before, Control does not boost again until tomorrow, or until you pick a boost mode.
- An offset that is already stuck on a raised value from an earlier version is not repaired: set it back once by hand.

### 0.1.121 — Current when full
- New charger setting *Current when full* (A), under *Leave on when full*: the current the charger gets once the goal is reached, for example 16 A so the car can precondition. Empty keeps the least current, as before. A fixed current chosen in the card comes first, and grid protection keeps working. If the car's own charge limit is above the goal, it keeps charging at this current, unplanned.

### 0.1.120 — Zaptec chargers, and changing the current at most every so many minutes
- New charger brand **Zaptec** (HACS integration `zaptec`, cloud). Pick the charger's device and Control suggests its entities: the resume and stop buttons, *charger operation mode* as car connected (no states to choose), power and energy, the installation's *available current*, and *3 to 1-phase switch current* for one or three phases. With more chargers on one installation, Control suggests each charger's own maximum current instead, because the installation's current would steer them all.
- New charger setting **Change the current at most every** (minutes; 0 = as often as needed, 15 for Zaptec): many cars dislike frequent changes of the charging current. Control keeps the current it set until the time has passed. Lowering it because the grid is over always happens at once, and starting and stopping are not held.

### 0.1.119 — A boiler on a switch: holiday mode and a minimum water temperature
- A boiler (or heat pump) steered by a *Switch* can now use a switch that stops heating, like a holiday mode: tick *On = do not heat*, and Control turns it off in ZEPHYR's blocks and on again after. The card shows whether it heats.
- The switch may also be a light entity.
- A boiler on a switch can have a water temperature sensor and a minimum: below it, Control heats outside a block too, until it is 2 °C above it. The card says so. Grid protection still comes first, and a switch changed by someone else is left alone.
- Leave *ZEPHYR switches the plug* off in ZEPHYR for the same switch.

### 0.1.118 — Local integrations for Bosch, Siemens, Neff and Miele appliances
- **Home Connect Local / Direct** (HACS, `homeconnect_ws`): Control starts Bosch, Siemens and Neff appliances over the local network. It presses the appliance's *Start program* button, or calls `homeconnect_ws.start_program` when there is none, and confirms through *Operation state*. Enable the *Remote start allowed* entity: the integration ships it disabled, and without it Control cannot check that the appliance is ready.
- **Miele@LAN** (HACS, `miele_lan`): Control starts Miele appliances over the local network with their *Start* button, after *Mobile start* is on and the door is closed.
- For a brand device, Control no longer suggests an entity that is disabled.

### 0.1.117 — The message after the last boost of the day fits every device
- "Boosted enough today" spoke of the air conditioner's cloud, also on a heat pump or boiler and when you had set the daily maximum yourself. It now names the maximum: "the daily maximum (4) is reached".

### 0.1.116 — Week schedule and "Leave on when full" for chargers
- A charger's *Ready by* is now set per weekday. Leave a day empty when the car does not leave that day. When you plug in, Control picks the next departure; if that is two days away, it spreads the charging over both days. When the departure lies further ahead than ZEPHYR can plan, Control plans to the end of ZEPHYR's plan and moves along as new prices arrive. The charger row shows that departure. Existing chargers keep their one time on every day.
- New option *Leave on when full*: once the goal is reached, charging stays on at the lowest current, so the car can keep itself topped up and precondition before leaving. ZEPHYR does not plan that use. Control's grid protection keeps working.

### 0.1.115 — Heat pump and air conditioner: a boost survives a restart
- After a restart of Home Assistant during a boost, a heat pump could stay on the raised setpoint and heating curve offset, and the next boost even came on top of that. Control now keeps the values from before the boost until the device shows them again.
- A device, offset or cloud that comes back late, or a write that fails, no longer makes Control forget the boost: it waits up to 5 minutes after the start, and tries again with growing pauses. The card then says that Control waits for the device.
- The values from before are saved before the boost is sent, so a crash or a reload right after it loses nothing.
- When ZEPHYR starts a little later than Control, the boost goes on instead of going down and up again.
- No boost while the heating curve offset is unknown, because Control would not know what to put back.
- The same for hot water, SG-ready relays, a switch, and an air conditioner turned down at expensive moments.
- A device that is already stuck on raised values from an earlier version is not repaired: set its setpoint and offset back once by hand.

### 0.1.114 — Car connected: the states of the last 30 days to choose from
For a status sensor that does not list its states, the choice of states that mean *car connected* only offered the state of the moment. It now also offers the states the sensor had in the last 30 days, from the history.

### 0.1.113 — Cloud chargers: a slow command is no longer taken for another captain
Some cloud chargers, such as a myenergi Zappi, show the new setting at once, put the old one back shortly after and carry the command out only minutes later. Control took that for someone else steering and let go. It now waits up to 6 minutes for a cloud charger, and sends a command again if it still has not been carried out.

### 0.1.112 — The car is no longer planned twice in ZEPHYR
When ZEPHYR turned out to know your charger as one of your own consumers, Control switched to that consumer but left its earlier plan in ZEPHYR. ZEPHYR then planned the car twice, and *Planned by ZEPHYR* showed a second, unknown block. Control now clears that old plan, for a charger and for an EVCC loadpoint.

### 0.1.111 — Tighter safety net for a charger that balances its load itself
When the charger balances its load itself, Control now steps in when the grid stays over ZEPHYR's limit by more than 300 W for a minute, instead of 1 kW for 2 minutes. Users saw 12 kW go on against an 11 kW limit.

### 0.1.110 — Diagnostics no longer list your charger as not taken over
A charger that Control steers through your own consumer in ZEPHYR showed up in the diagnostics as not taken over. It is now counted as in Control, also for an EVCC loadpoint.

### 0.1.109 — A car that stays suspended is woken once
After a finished session many cars stay *suspended* and ignore a charger that already allows charging, so *Now* or a new goal did nothing until you unplugged. When Control wants to charge and the charger still says *suspended* after 5 minutes, Control now switches charging off and on again once, as you would by hand. If the car still takes nothing, you get the notification 5 minutes later, as before. For chargers that report *suspended*, such as Peblar.

### 0.1.108 — A bar when the browser shows an old panel
After an update, a browser can keep showing the old panel from its cache, or Home Assistant still serves the old one until it restarts. The panel now notices that it is not the one on disk and shows a bar with *Reload*, as ZEPHYR does.

### 0.1.107 — Appliances card no longer blinks on a proposal to start now
A proposal to start now was asked again with every update of the panel, and the card blinked between the proposal and *Asking ZEPHYR for a proposal…*. It is now asked again after 5 minutes, and the proposal stays in view while a new one is asked. An appliance that Control added to ZEPHYR is also no longer added again after you rename it there.

### 0.1.106 — Appliances without a meter now get a plan
An appliance in Control that ZEPHYR did not know, such as a dishwasher without a plug or power sensor, got no plan and no proposal. Control now adds it to ZEPHYR by name and kind, and keeps the link when you rename it there. The *Appliances* card also says when Control cannot start an appliance because its start button is unavailable, for instance when remote start is off on the appliance.

### 0.1.105 — Appliances card no longer blinks when ZEPHYR gives no proposal
When ZEPHYR refused a proposal for an appliance, the *Appliances* card asked again with every change in Home Assistant and blinked between *Asking ZEPHYR for a proposal…* and *No proposal*. It now shows ZEPHYR's reason and asks again after 15 minutes or when the appliances change.

### 0.1.104 — Choose the language and the theme
Settings has a new card *Display*. Language: Automatic (your Home Assistant profile), Nederlands or English. Theme: Automatic (Home Assistant), Light or Dark. Both hold for this browser only. Texts of Home Assistant itself, such as the forms and notifications, keep following your profile.

### 0.1.103 — Set charging before you plug in, and a fixed charging current
Without a car plugged in, *Adjust…* now sets the next session: ready by, the goal, not before and the charging current. Control uses it when you plug in, then goes back to the settings; plug in after the start time and it charges right away, until ready by. *Adjust…* also has a charging current: automatic (the range of the settings) or a fixed current for this session. The grid still comes first.

### 0.1.102 — Clearer charging current field
The charger's field *Charging current (A)* is now *Set the charging current (A)*. Its help says it is what Control sets the current with, not a sensor that measures it, and that on some chargers this number sits on another device, such as the installation.

### 0.1.101 — Not before: plug in now, charge later
The dialog *Adjust charging* has a new field *Not before*, with today or tomorrow. The charger then only charges between that moment and *Ready by*, for this session only. Leave it empty to charge right after plugging in. The charger row shows the moment.

### 0.1.100 — A test switch to find a part of the panel that hangs or flickers
Add `?zephyr_control_off=` with one or more parts to the panel's address (`summary`, `chart`, `charge`, `ready`, `climate`, `log`, `live`, `planview`, `hass`, or `all`) to leave those parts out. The panel shows which parts are off.

### 0.1.99 — The panel shows chargers with unusable settings, and who steers EVCC
- A charger whose settings cannot be used now appears under *Charging* and in *Settings* with the reason and a way to change it, instead of being missing.
- A charger that Control steers through EVCC says so (*via EVCC*); in *Settings* an EVCC charge point shows whether EVCC or Control steers it.
- The EVCC card explains how to let Control steer EVCC by ZEPHYR's plan.

### 0.1.98 — Charging no longer slows down or stops halfway a quarter
A charging session asked for a new plan after every kWh charged, often halfway a quarter. The charger then got a lower power for the rest of that quarter, or stopped when that fell under its minimum current, and could miss its goal. The plan is now only renewed at the start of a quarter.

### 0.1.97 — Times in Dutch always on 24 hours
- In Dutch, every time you type in the panel (off at, ready by, not before, done by, and the time fields in the settings) is now a 24-hour field (for example 07:30 or 23:00), also on a browser or computer set to English. Typing 2300 or 7.30 works too.
- Times the panel shows are on 24 hours in Dutch. In English the browser's own time picker stays (AM/PM).

### 0.1.96 — Simulator: no more thread warnings
- For testing only: the simulator now updates its devices in Home Assistant's event loop. Before, it did so from a worker thread every 10 seconds, which filled the log with warnings and could leave its entities out of date.

### 0.1.95 — Airco off while expensive: whole blocks, not every red quarter
- A short expensive moment (less than 30 minutes) no longer switches the airco off.
- Expensive moments at most 45 minutes apart are joined into one block, so the airco stays off instead of going off and on again in between.
- Both are set per airco (*Shorter than this: not off*, *Closer together: one block*); 0 turns them off. The old settings *Off at most in one go* and *per day* are gone from the form, as they no longer did anything.
- The chart still shows every red quarter; the airco's lane shows the blocks it is really switched off for.

### 0.1.94 — A screenshot in the README
- The README now shows the ZEPHYR Control panel, with example data.

### 0.1.93 — The panel no longer redraws every 10 seconds
- An EV charger sent the panel new data every 10 seconds even when nothing changed, because the latest allowed *Ready by* moved along with the clock. The panel then redrew everything, which could make it flicker. It now moves per quarter of an hour.

### 0.1.92 — Panel: everything on the overview
- The tab *Charger* is gone. Chargers and EVCC loadpoints are rows in a new card *Charging* on the overview, like *Appliances*: status, car, ready by, goal, when it charges and the cost, a thin progress bar, the modes (Plan / Now / Sun / Off) and *Adjust…*. Tap a row for the details (car, what Control asks, progress, planned energy, cost, on time).
- The overview no longer has a tile for the charger, and *Prices and plan* no longer says that tomorrow's prices are not known yet (the striped bars show it).
- The lanes in *Devices in the plan* only show use: the light block for the window an appliance may run in is gone. Tapping a lane names until when it may run.

### 0.1.91 — The settings of an EVCC charger can be changed again
- Opening *Change* (or *Reconfigure*) on an EVCC charger failed with an error. It now opens the form, including *Who steers* and the EVCC API key.

### 0.1.90 — Simulator: Sim EVCC can be steered
- For testing only: the simulated EVCC now accepts a new mode from Control, as a real EVCC does, and reports the energy charged in the current session. So *Who steers: Control* can be tried without an EVCC.

### 0.1.89 — Control can steer EVCC by ZEPHYR's plan
- An EVCC charger has a new setting *Who steers*. *EVCC* (the default) works as before: EVCC plans and steers, Control reads along.
- With *Control*, the EVCC loadpoint becomes one of Control's chargers, with the modes *Plan*, *Now*, *Solar* and *Off*, your goal and *Ready by*. Control only sets EVCC's mode (now in the planned charging blocks, off outside them, solar for *Solar*); EVCC keeps setting current and phases itself.
- If you change the mode in EVCC yourself, Control steps back for that session.
- An optional EVCC API key can be entered for an EVCC that protects changes.

### 0.1.88 — A charger with unusable settings is no longer silently missing
- When the settings of an EV charger cannot be used (for example a required entity is missing after an update), Control now says so in *Repairs*, with the charger's name and the reason, instead of only leaving it out of the panel.
- The panel and the diagnostics get the list of such chargers, so they can show them with the reason.

### 0.1.87 — Several runs per appliance, and lighter proposals
- When an appliance is planned to run more than once (for example washing twice), Control now keeps every run: the panel and the diagnostics show all of them, and after the first run the appliance waits for the next one instead of showing *done*.
- A proposal in the panel now shows every run, with the first start, the last finish and the costs added up.
- Proposals are shared by all open browsers, asked one at a time and kept for 5 minutes or until the plan changes, so Home Assistant has less to calculate.

### 0.1.86 — Rules per airco: off at a set time, off while expensive
- New rule *Off at*: an airco that heats or cools is switched off at a set time every day (for example 23:00), once a day. Control does not switch it on again.
- *Off while expensive* now means the quarters the panel shows red: per day, every quarter at or above the day's mean price + 10 %. Control works these out itself from known prices only, and only in winter (October – March). The room limits still apply.
- *Only on solar* can be switched on and off as a rule; off again puts back the boost mode from before.
- The rules also work when boosting is off. Every switch-off is in the panel's log.
- The panel gets the season, the red blocks and when Control switches the airco off next.

### 0.1.85 — Settings: download diagnostics
- *Help with a problem* at the bottom of *Settings* (administrators only): *Download diagnostics* saves the same file as the integration's diagnostics in Home Assistant, to send with a report. It contains no names, entities, serial numbers or addresses.

### 0.1.84 — A clearer README
- The README now opens with the logo, a short overview of what ZEPHYR Control does, the requirements and the installation steps, and ends with how to support the project, where it comes from and its license.

### 0.1.83 — Overview: one list Appliances, also with what is planned
- *Ready to plan* became *Appliances*: every appliance in one list. Running: progress and when it is ready. Planned (also in *Plan only*): time, cost, what it saves and *ready by*, with *Change…*, *Clear plan* and *Start now*. Waiting or failed: the reason. Nothing planned: ZEPHYR's proposal with *Plan at …*, as before.
- The separate cards of appliances that wait or failed are gone; they are in the list.

### 0.1.82 — Prices and plan: device names in a column
- The lanes under the chart have the device names in a column on the left, so the names never cover the bars; the chart moves over to keep one time axis. Tapping a lane shows its time and cost (and *Change…* for an appliance).
- *Nothing planned* is gone from the card: appliances are in *Ready to plan*, aircos in *Climate*.

### 0.1.81 — Overview: aircos as compact rows with rules
- Each airco is one row in *Climate*: temperature now and set, the state, and its rules in short. *Rules…* opens a small window with the rules for winter (October – March: *off when power is expensive*, and *off at* a time once Control supports it) and summer (April – September: *solar only*).
- *Off when power is expensive* only shows in winter; the next red block of the chart is named in the row.
- The note "the airco is off…" and the four mode buttons are gone from the card; *Follow the plan* and *Plan only* are chosen in *Settings*, next to the airco. *Turn back on* stays in the row when Control switched it off.
- Heat pumps, boilers and infrared aircos keep their card.

### 0.1.80 — Ready to plan: also appliances in Plan only
- Appliances in *Plan only* (where appliances taken over from ZEPHYR start) are in *Ready to plan* too, marked *plan only*, and their lanes open the plan dialog.

### 0.1.79 — Overview: "Ready to plan" with ZEPHYR's proposal
- The section *Appliances* is replaced by *Ready to plan*: every appliance with nothing planned shows ZEPHYR's proposal (start, finish, cost) with *Plan at …* in one click, *Other…* for the plan dialog, and *Plan all as proposed* with the total cost. The proposal is asked when the page opens and again at most every 15 minutes, or once its start has passed.
- What is planned or running is in the lanes of *Prices and plan*; tapping an appliance's lane opens the plan dialog, which now also has *Start now* and *Clear plan*. An appliance that waits for its start or failed keeps its card.
- The chargers and EVCC are no longer repeated as cards in the overview; they have their lanes and the *Charger* tab.

### 0.1.78 — Prices and plan: lanes only for what is planned
- Only devices with something planned, running or off at an expensive moment get a lane; the others are small chips under *Nothing planned* (an appliance's chip opens *Plan*). With nothing planned at all, the card offers *Plan everything for tonight*.
- The overview no longer shows the tile *Now: nothing* when nothing runs.

### 0.1.77 — Safety net for chargers that balance their load themselves
- When a charger set to *Balances its load itself* keeps the grid over its limit by more than 1 kW for 2 minutes, its own balancing evidently does not work: Control then guards the grid again, until there is room again.
- The README explains the setting.

### 0.1.76 — Chargers that balance their load themselves are left alone by the grid
- New charger setting *Balances its load itself*, for a charger with its own load balancing on the grid connection.
- With it on, Control no longer lowers or stops the charger for the grid room (also not when that room is unknown): the charger itself keeps the main fuse safe. The plan, the sun and the mode still decide what Control asks. With it off, everything works as before.
- Such a charger also no longer takes a turn in the grid room shared with other chargers.
- The diagnostics show whether the setting is on.

### 0.1.75 — Prices and plan: one lane per device, a tidier header and a folded legend
- Under the chart, every appliance, charger, EVCC loadpoint and airco or heat pump has its own slim lane on the same time axis: light where it may run, solid where it is planned, a stripe at *ready by*, outlined for *plan only*, dashed for the plan of EVCC or the car's app, and striped when an airco goes off at an expensive moment. Tapping an appliance's lane opens *Plan*.
- The price cells show only the price and the spread; a new cell *Planned* shows what the planned runs cost together and what planning saves.
- The forecast lines under the cells are gone, and the legend is folded behind a button.

### 0.1.74 — Tests guard the link between devices and their settings
- A new test checks, for every kind of device and every entity type, that each entity hangs under the device's own entry in the settings, and that entity ids stay the same after a reload. Newer Home Assistant versions remove entities whose link is wrong, so this guards against losing entities and their history. Nothing changes for users.

### 0.1.73 — EV charger: pick a later date for one session
- *Adjust charging* now has a date next to *Ready by*, and the new entity *Ready by (date)* sets the same from Home Assistant. After plugging in, the session is ready by the next moment of the time in the settings, as before; pick a later date to give ZEPHYR more room for that one session. The next session gets the time from the settings again.
- A later date can go as far as ZEPHYR plans ahead: its known prices plus its *forecast days*.
- The charger card and the overview show the date when *ready by* lies more than a day ahead.

### 0.1.72 — Wants solar: let the car go before the home battery
- A charger with its own solar mode gets a sensor *Wants solar*: on while a car is plugged in and the charger is in its solar mode, off once the car has reached its goal. It also says why.
- A sensor *Solar start power* shows the surplus the charger needs to start on the sun (its minimum current on the phases it uses).
- Pick *Wants solar* as the condition in ZEPHYR so the home battery leaves the solar surplus to the charger and the car can start charging.

### 0.1.71 — Shadow is now called Plan only
- The mode *Shadow* is now called *Plan only*: ZEPHYR plans and you see what it brings, but Control switches nothing. It works as before.
- The switch *Shadow mode* is now *Plan only for everything*. Existing entity ids, automations and stored settings keep working.
- Texts in the settings, the entity states, the take-over notification and the README follow the new name.

### 0.1.70 — Panel: "Plan only" instead of "Shadow"
- The mode that plans and shows but switches nothing is now called "Plan only" in the panel, for every device and for all devices at once.
- Found in ZEPHYR: only appliances Control can start are listed up front; others (a fridge, a PC) are folded under "Other appliances in ZEPHYR".

### 0.1.69 — Diagnostics show what each device looks like
- The diagnostics now show, for each device, which integration it uses, its make, model and firmware, and what it offers: the modes and temperature limits of a heat pump or airco, the range of a charge current, the options of a mode select. They still hold no names, entity ids, serial numbers or addresses.
- The diagnostics also list the devices in ZEPHYR that were not taken over, with the reason (for example an infrared airco, or a device without a brand integration or plug), and the open repairs.
- The panel can fetch the same diagnostics, for a download button.

### 0.1.68 — Panel: lowered at expensive moments, heating curve and charging through your own automation
- Climate card: "Lowered until 18:30: 18 °C (was 20 °C)" when the air conditioner is turned down instead of off, and the setting says "2 °C down" or "switch off"; "Not off today: the room is above …" when cooling.
- Heat pump steered by its heating curve: "Heating curve 0 K → +3 K" during a boost, with the limit.
- Charger switched by your own automation: what Control asks ("charge · 10 A · 3 phases"), that Control writes nothing itself, and a warning when the automation does not follow.
- Prices and plan: stays today and tomorrow when ZEPHYR sends more days.

### 0.1.67 — Take over a planned appliance from the panel
- New commands `zephyr_control/candidates` (ZEPHYR's planned appliances not in Control yet, with the adapter Control would use or why it cannot) and `zephyr_control/take_over` (take one over now, in mode *Shadow*, also one removed before).
- Each charger in the panel data gets `follows_solar`: the charger follows the sun itself in *Solar only*.

### 0.1.66 — Settings: take over appliances from ZEPHYR
- Settings shows the appliances that are in ZEPHYR but not in Control yet, with what Control found (a brand or a smart plug) and a button to take one or all over (they start in shadow). Without a brand or plug: "Add yourself…". Shown once Control can list them.

### 0.1.65 — Panel: boost limit, infrared and chargers that follow the sun themselves
- Climate card: "Boosts 2 of 4 today" with a daily limit; "Boosted enough" when the cloud's quota is used; an infrared air conditioner is explained and has no controls.
- Charger card: "The charger follows the sun itself" instead of the surplus, when Control says so.
- Settings: an optional choice can be cleared again by tapping it once more.

### 0.1.64 — The charging current through a script, and which devices work
- The current of a generic charger can be a script: Control runs it with the variable `amps`, for chargers that set the current with an action (for example a dynamic current limit).
- The README lists which chargers, heat pumps and aircos work and how to set them up, including steering the car instead of a read-only charger.

### 0.1.63 — Infrared aircos are refused for now
- A climate entity whose state Home Assistant only assumes (infrared integrations, SmartIR) is refused when adding heating or cooling, skipped when taking over from ZEPHYR, and does nothing when set up earlier (reason `assumed_state`, a notice in *Repairs*). Control cannot see whether such an airco is on.

### 0.1.62 — Heat pump: the offset as a climate entity, and boosts per day for a cloud quota
- *Heating curve offset* can now also be a climate entity whose setpoint is the offset (as some integrations show the leaving water offset), or a number with the target flow temperature.
- *Boosts per day at most* for heating and cooling devices. Integrations whose cloud counts every call in a daily quota (Viessmann, tado) default to four boosts a day; then the reason is `boost_limit`. The panel gets `boosts_today` and `max_boosts`.

### 0.1.61 — Chargers without a plain switch: a mode select, a pause switch, start and stop buttons
- *Charge* of a generic charger can now be a switch, a switch that pauses (*The switch pauses*), a **mode select** or a **start button or script with a stop button**. For a select the next step asks which modes mean off, charge and, optionally, the charger's own solar mode; with a solar mode *Solar only* asks for it and the charger follows the surplus itself.
- *One phase* can be a switch, a number (1 or 3) or a select (with its options for one and three phases).
- Covers chargers such as Ohme, Silla Prism, myenergi Zappi, OpenEVSE's override, V2C, Lektrico and NRGkick's phase count, without an automation.

### 0.1.60 — Release notes for users only
- The CHANGELOG and the release notes no longer refer to internal documents or planning steps. New change notes are checked for this, and for English, in every pull request.

### 0.1.59 — Charger without a switch: via your own automation
- New way to drive a charger, *Via my own automation* (e.g. a Zappi with only a charging mode): Control writes nothing to the charger and gives it the sensors *Charge request* (`off`, `charge`, `solar`), *Wanted current* (A) and *Wanted phases*; the user's automation follows them. The power sensor is required.
- *Follows the sun itself*: with *Solar only* Control asks for `solar` and the charger follows the surplus.
- Not followed (asked to charge, nothing drawn for five minutes with a car connected; or still charging two minutes after `off`): reason `automation_not_following` and a notice in *Repairs*.
- The panel gets `control: automation`, `request`, `target_current` and `target_phases` per charger.

### 0.1.58 — Heat pump: boost the heating curve offset too
- A heat pump with the setpoint way of control can get a *Heating curve offset* (a `number` or `input_number` of its integration). In a boost block Control raises it by *Offset boost* (default +3 K, on the entity's step, never above *Highest offset* or the entity's maximum) and puts the old offset back after; only while heating. With *Raise the setpoint too* off, only the offset. Same rules as the setpoint: one captain, the grid first, shadow, kept over a restart.
- The panel gets `curve_offset` (`now`, `base`, `boost`, `max`) per climate, or null.

### 0.1.57 — Take over ZEPHYR's planned appliances
- With the entities ZEPHYR now gives for its planned appliances, Control adds at start each washer, dryer and dishwasher it can start: with its brand adapter when the appliance's device belongs to Home Connect, Miele, Electrolux or LG ThinQ, else as a plug (switch and power sensor). They start in mode *Shadow* and are listed in the notification. One removed in Control is not taken over again.

### 0.1.56 — Off at expensive moments: turn the setpoint down instead, only for the airco
- New choice *At expensive moments*: switch off (as before) or turn the setpoint down (heating) or up (cooling) by *Turn down by* (default 2 °C), and put it back after the moment. Control puts back only its own setting; changed by someone in between, it leaves it and stops for that day.
- Off at expensive moments is now only for an airco (not a heat pump).
- The panel gets `avoid_action`, `avoid_lower` and `lowered` per climate.
- Follows ZEPHYR's event `zephyr_avoid_changed`: when ZEPHYR moves the expensive moments, Control acts on the new blocks at once.

### 0.1.55 — Home batteries in another planner's blocks, and the batteries' breaker
- EVCC chargers and chargers the car's app steers get *Home batteries in its blocks*: hold (default), no charging from the grid, free, or limit charging from the grid (W). Sent as `battery` with the reported blocks (ZEPHYR feature `fixed_block_battery`).
- Chargers, EVCC chargers and heating devices get *On the breaker of the home batteries* (L1, L2, L3, all or no), sent as `sets_breaker` with `register_load` (ZEPHYR 0.8.498 or later, with a power sensor).

### 0.1.54 — Take over ZEPHYR's aircos, heat pumps and boilers
- With ZEPHYR's list of large consumers (feature `list_consumers`), Control adds at start the user's own aircos and heat pumps (with a `climate` entity) and boilers (with a `water_heater` entity) as heating and cooling devices, with ZEPHYR's counter and power meter. They start in boost mode *Shadow*; a notification lists them. One removed in Control is not taken over again.

### 0.1.53 — Offer ZEPHYR's own consumer, and take out old loads (feature list_consumers)
- Adding or changing a charger, EVCC charger or heating device that ZEPHYR already has as a large consumer (same power meter, climate entity or device) says so and fills in ZEPHYR's counter, so no second consumer is made. Saving again with your own choice keeps that.
- At start, any consumer Control made in ZEPHYR that no device uses any more is taken out, also one from an older version.

### 0.1.52 — No double consumers in ZEPHYR, and taken out again
- Control keeps which large consumers it made in ZEPHYR (`register_load`) and takes them out (`unregister_load`) when the device is removed in Control, when its counter no longer fits, or when ZEPHYR Control is removed. The user's own consumer in ZEPHYR is never removed; when a device turns out to be one, the consumer Control made for it earlier goes.
- A kWh counter that starts again per run, session or day (`…_cycle`, `…_session…`, `…_today`) or is not a total is refused when adding a charger, EVCC charger or heating device; one set up earlier gets a notice in *Repairs* and is not registered.

### 0.1.51 — Panel: EVCC chargers
- Overview and the charger tab show EVCC loadpoints (the tab also with only EVCC): EVCC's mode and plan as a window ("EVCC charges 01:00 – 04:00 · 11 kWh"), the power now, ready by, the saving when there is one, grid-limit conflicts, solar, and warnings for two controllers and unreachable. No controls: EVCC steers.
- Timeline and prices chart: EVCC's plan dashed, like the app's window.

### 0.1.50 — Panel: shadow mode
- A banner on every tab while shadow mode is on, with "Shadow mode off"; the switch in Settings.
- On the cards the chip "Shadow" and a dashed line with what Control would do now: start at …, charge at … kW, boost to … °C, switch off until …. A charge point the car's app steers stays as it is.

### 0.1.49 — Shadow mode for all devices
- New switch *Shadow mode* on the device *ZEPHYR Control*: everything is planned with ZEPHYR and shown, nothing is switched (appliances, chargers including current and phases, heating and cooling including *off at expensive moments*). Kept over a restart.
- Websocket command `zephyr_control/shadow`; the snapshot and each charger and climate have `shadow`.

### 0.1.48 — What EVCC's and the app's plan cost, and ZEPHYR's cheaper plan
- Next to the conflicts, the panel snapshot has `feedback` for a charger EVCC or the car's app steers: what its plan costs, how much of it the solar covers, and ZEPHYR's own cheaper plan with the saving. The saving shows only from € 0.25 and when it stays about the same two plans in a row. Control changes nothing about the plan.

### 0.1.47 — A simulator to test without a charger or EVCC
For testing only; not part of the integration.
- The folder `sim/` holds the *ZEPHYR simulator*: a simulated charger (switch, current, car connected, power, energy, the car's state of charge) and a simulated EVCC (mode, plan, target, EVCC's `/api/state`) to try ZEPHYR Control's charger and EVCC adapters without them. It switches no real power. See `sim/README.md`.

### 0.1.46 — Fixed
- Settings: number fields accept the steps Control allows, such as 1.5 °C for the boost (the browser took only whole numbers).

### 0.1.45 — Airco off at expensive moments
- New setting *off at expensive moments* for an airco or heat pump room: ZEPHYR picks the moments (`plan_avoid`), Control switches the airco off and never on again; after the block a notification and *Turn on again* in the panel (`climate_turn_on`). Limits: off at most 60 min in one go, 2 hours a day, not in a room below 19 °C (heating) or above 27 °C (cooling).
- In `climates`: `avoid`, `avoid_blocks`, `avoid_until`, `avoid_saving_eur`, `left_off_since`, `before_off`, `avoid_limits`; state `avoiding`; reasons `expensive`, `left_off`, `too_cold`, `too_warm`, `no_zephyr_avoid`. Needs ZEPHYR's feature `plan_avoid`; without it nothing happens.

### 0.1.44 — Overview: air conditioner off at expensive moments
- Climate card: "Off: power expensive" and "Still off" with the reason in plain words, the room now and how it was, the button "Switch back on" (the user's action, not Control's), the setting "Off at expensive moments" with its limits, the off blocks and what they save.
- Timeline: off blocks striped; no column or label for them in the prices chart.

### 0.1.43 — Settings: chargers, heating and cooling, and cars in the panel
Mock "Instellingen: alle soorten" (approved 11-12).
- Settings: "Add device" first asks what to add (appliance, charger, heating or cooling, car) and then runs Control's own steps for it, with Control's own texts. The list shows everything by kind, each with Change and Remove. A step that stops (e.g. a limit of this version) says why.

### 0.1.42 — Panel: boost mode of heating and cooling
- New panel command `zephyr_control/climate_mode` (`climate_id`, `mode`): the boost mode of an airco, heat pump or boiler, as the select *Boost mode*. Errors `unknown_climate` and `unknown_mode`.

### 0.1.41 — Charger tab: two charge points, cars and the car's app
- Charger tab: the charge points side by side, each named after its car, with a car choice; the plan as a concrete window ("01:00 – 05:00 · 12 kWh").
- A charge point the car's app steers: no mode buttons; the app's window, ZEPHYR's advice for the app (or "the app's window is good"), the assumed power and the measured power with "Take over".
- "Full or no car" as a neutral state, "a car is always plugged in", the grid room going to the other charge point, "waiting for sun", solar to spare next to the power, and a line when the charger works through the cloud.
- Timeline: the app's window dashed; adjacent blocks as one span.

### 0.1.40 — Overview: climate cards
- Overview: a "Climate" section with a card per air conditioner, heat pump or boiler: temperature now and the set point with the boost arrow, the water temperature and target, the SG-ready state in words, or the switch on/off; the reason in plain words and the four boost modes (Control's `climate_mode`, else the select *Boost mode*). Their boost blocks are on the timeline and in the prices chart.

### 0.1.39 — Panel: ZEPHYR's view "Prices and plan"
- New panel command `zephyr_control/plan_view`: ZEPHYR's view *Prices and plan* (its action `get_plan_view`) passed on unchanged, at most every 30 s; `null` when ZEPHYR does not have it yet.

### 0.1.38 — ZEPHYR's feedback on EVCC's and the app's plan
- For a charger EVCC or the car's app steers, the panel snapshot has `conflicts`: where its plan and the house go over the grid limit, from ZEPHYR's event `zephyr_plan_feedback` and, after a restart, from `get_plan`. Kinds Control does not know are left out; null with a ZEPHYR without the feature.

### 0.1.37 — Overview: ZEPHYR's "Prices and plan" card with the appliances
- Overview: the "Prices and plan" card of ZEPHYR (today, tomorrow or 48 hours, tiles, home battery and solar strips, expected charge), with the planned appliances and the charger as labels and columns in the chart instead of the lowest and highest price. Shown when Control passes ZEPHYR's plan view on (`zephyr_control/plan_view`, or `plan_view` in the snapshot); otherwise the 24-hour chart stays.

### 0.1.36 — The home battery now, and ZEPHYR's consumer checked
- The panel snapshot has `battery_now`: the home battery's power now (+ charging) from ZEPHYR's grid room, and its state of charge when ZEPHYR gives it.
- For a charger EVCC or the car's app steers, Control checks how ZEPHYR has it as a consumer (also the user's own one): not *not from the battery*, or no power meter, gives a notice in *Repairs*. Nothing is changed in ZEPHYR.

### 0.1.35 — Two chargers, cars, a switch and the car's app
- More chargers at once: each its own load in ZEPHYR; one raises its power at a time on the shared grid room (the car that must be ready first). A one-phase charger can be set to its phase: the room on that phase counts.
- Cars (*Add car*): battery, state of charge, charging power, rather in one run; a charger has a usual car, per session another can be picked (select *Car*, `charger_car`).
- A charger with only a switch: *a car is always there* (a session per day), the car's fixed power, kWh from the power sensor; no power for five minutes: *full or absent*, done, no fault.
- A charger the car's app steers (*The car's app*): read only. Its window goes to ZEPHYR as fixed blocks; Control shows the cheapest window to set in the app and what it saves; the car's power is measured and used only when taken over (`charger_accept_power`); a notification when the grid is full while it charges.
- Someone else switching a charger (an own automation) gets a notification. README: turn your own charging planner off.

### 0.1.34 — Overview: ZEPHYR's battery plan per quarter
- Every quarter of `timeline` in the panel snapshot also has ZEPHYR's battery plan: `action` (ZEPHYR's code), `battery_kw` (+ charging) and `soc` (expected at the end of the quarter); null without a battery.

### 0.1.33 — Hot water, SG-ready and a switch
- *Add heating or cooling* now asks how Control boosts the device: a climate setpoint (as before), the temperature of a water heater (default +5 °C, at most 55 °C), a heat pump's SG-ready relays (state 3 in a block, state 2 after; state 1 or 4 left alone), or a switch (on in a block, only when it was off).
- With an energy counter the device is registered in ZEPHYR as a large consumer.
- The panel snapshot `climates` has `control`, `sg_state` and `switch_on`; new type *electric water heater*.

### 0.1.32 — EV charger: ZEPHYR plans the charger again
Fix.
- The request to ZEPHYR (`plan_flexible`) carried fields meant for the panel (`cloud`, `phases`, `solar_surplus_w`, `soc`, `soc_target`); ZEPHYR refuses unknown fields, so the charger got no plan since 0.1.19. The request has only ZEPHYR's fields again; the tests check them against ZEPHYR's contract.

### 0.1.31 — EVCC: report the plan with `origin`
ZEPHYR's contract (feature `fixed_blocks`).
- EVCC's plan is sent to ZEPHYR with `origin: evcc`, as ZEPHYR's contract has it; `source` stays for any or solar only. Before, ZEPHYR refused the request and heard nothing of EVCC's plan.

### 0.1.30 — Price chart as in ZEPHYR, with the planned appliances
- *Next 24 hours* is now ZEPHYR's price chart: a bar per quarter, green when cheap, grey when normal, red when dear (the same colours and rule as in ZEPHYR), with the price now and the range.
- Instead of the lowest and highest price, the chart shows the planned appliances and the charger: a coloured column behind the bars and a label with the name and the times above it, so you see at a glance whether a run falls in the cheap part. *Ready by* stays as a red line.
- Without prices (no ZEPHYR plan yet) the timeline keeps a row per appliance.

### 0.1.29 — EVCC: read its plan and report it to ZEPHYR
- New charger choice *EVCC (read only)*: Control reads EVCC's REST API (`/api/state`, one loadpoint) and never sends EVCC anything.
- EVCC's plan goes to ZEPHYR as fixed blocks (*smart* with a goal time: the planned slots; *now*: one block to the estimated end); *smart* without a plan is only shown; off, no car or goal reached clears them. A block EVCC does not charge in is cleared.
- The charger is registered in ZEPHYR as a large consumer, not from the battery. *Repairs* warns about a missing power sensor and about EVCC steering the home battery.
- Sensor *EVCC*; `evcc` in the panel snapshot and in the diagnostics (without the address). Needs ZEPHYR's feature `fixed_blocks`.

### 0.1.28 — Dialog Plan says what it does
- The button in the dialog *Plan* names the start of ZEPHYR's proposal (*Plan for 13:00*), and *Not before* and *Ready by* say that empty is fine (from now / the appliance's own setting). Nothing has to be filled in.
- The labels *Cheapest* and *Most sun* on the 24-hour timeline stay inside the panel near either end.

### 0.1.27 — Choice lists show names
- When adding or changing an appliance in the panel, the list *Appliance in ZEPHYR* shows the names of the appliances instead of their ids.

### 0.1.26 — Airco and heat pump boost
- New: *Add airco or heat pump*. Control raises the setpoint a little (default +1.5 °C, at most 23 °C; down when cooling) in the blocks ZEPHYR plans for a daily boost energy, and puts the old setpoint back afterwards.
- Only while the device already heats or cools; never switched on or off, never another mode. Someone else changing it during a boost: hands off until tomorrow. The grid comes first.
- Entities *Boost* (sensor) and *Boost mode* (select: by plan, solar only, shadow, off); `climates` in the panel snapshot and in the diagnostics.

### 0.1.25 — EV charger: one phase on little sun
- With a phase switch (Peblar: *Force single phase*), *solar only* charges a three-phase charger on one phase when the sun stays below the three-phase minimum for five minutes, so it starts from about 1.4 kW instead of 4.1 kW; back to three phases with clearly enough sun.
- At most one switch per ten minutes, and always paused while switching. Other modes use three phases; a single phase set by someone else is left alone.
- Adding a Peblar suggests its *Force single phase* switch.

### 0.1.24 — Pick the ZEPHYR appliance from a list
- *Add appliance* shows ZEPHYR's planned appliances in a list (the one with the same name preselected) instead of a text field. Control keeps it by its id, so renaming it in ZEPHYR does not break the link.
- With an older ZEPHYR you type the name as before; appliances set up by name keep working.

### 0.1.23 — Data for the panel's overview
- The panel gets ZEPHYR's price and solar per quarter for the next 24 hours, the power of each appliance now, and the car's battery (%) and goal at the EV charger.
- A log of the last day (started, done, failed, skipped, charged; who started it; energy and cost when measured), kept over a restart.
- Today's costs, and what planning saved when ZEPHYR gives the cost of starting at once and at the chosen start. No estimates.

### 0.1.22 — Overview: summary, next 24 hours, compact cards, log
- The tab *Appliances* is now *Overview*: a summary on top (what runs now, what starts next, the charger, saved today), then *Next 24 hours* with a row per appliance and for the charger on one time axis, under a band with the electricity price and solar. With nothing planned it marks the cheapest hours and the most sun, with *Plan…* per row.
- Compact cards in two columns with a coloured icon per kind; appliances with nothing planned fold to one line. A running appliance shows its power, progress and time left; a planned one what it saves. The charger card shows the car's battery as a ring.
- *Plan everything for tonight* plans each appliance without a plan, ready by its own time or 07:00.
- A log of the last 24 hours with costs and today's totals.
- Price and solar, power, the car's battery, the log and today's totals appear as soon as Control sends them.

### 0.1.21 — EV charger: solar only follows the surplus live
- *Solar only* now follows ZEPHYR's live solar surplus: the charging current is what the car draws plus what is left over, at least the minimum. It starts after a minute with enough sun and stops after two minutes below the minimum, so clouds do not switch it on and off.
- The grid still comes first. ZEPHYR is told the need as solar only, so it plans the batteries around it.
- The sensor *Charger* and the panel show the surplus, and the reason *no surplus* while waiting for the sun.

### 0.1.20 — Own icon and logo
- Zephyr Control has its own icon and logo in Home Assistant and HACS (wind, lightning bolt and sliders in ZEPHYR's colours), with a logo for the dark theme.

### 0.1.19 — Other EV chargers: car connected from a status sensor
- For a charger through another integration (Wallbox, Easee, Zaptec, Alfen, go-e, OCPP, …), *car connected* can now also be a status sensor: you pick which of its states mean a car is plugged in.
- A charger whose integration works through a cloud service gets a warning in *Repairs*: the grid cannot be followed within seconds then. The panel API shows it as `cloud`.

### 0.1.18 — Haier, Candy, Hoover: through the generic adapter
- The README explains how to drive hOn appliances (and other brands without their own adapter) with *Other integration*: a start button, switch or script, optional ready and door, and a power sensor. There is no separate hOn adapter, because the community hOn integrations differ and change.

### 0.1.17 — The panel sees a new appliance at once
- After adding, changing or removing an appliance or the EV charger, Control reloads and now sends the new set to every open `zephyr_control/subscribe` right away; before, the panel only got it at the next change.

### 0.1.16 — Panel shows a new or removed appliance right away
- After adding, changing or removing an appliance in the panel, the list updates by itself; a refresh of the browser is no longer needed.

### 0.1.15 — LG ThinQ appliances
- Washers, dryers and dishwashers of the LG ThinQ integration: Control presses *Operation* at the planned moment when remote start is on and the door is closed.
- That button starts and pauses, so LG needs a power sensor: Control presses only while it shows the appliance stands still, and never presses a second time when the start is not confirmed (a notification instead).
- Adding one suggests the button, remote start and door of its device.

### 0.1.14 — Electrolux and AEG appliances
- Washers, dryers and dishwashers of the Electrolux integration (Electrolux, AEG): Control presses *Appliance start* at the planned moment, once the door is closed and the button is available; a refused start is tried again until *start at most later*. Confirmation with a power sensor.
- Adding one suggests the start button and the door of its device.

### 0.1.13 — EV charger: commands for the panel, last session
- Panel commands `zephyr_control/charger_mode` and `zephyr_control/charger_goal` (ready by and goal together, one new plan), with translated errors (`unknown_charger`, `unknown_mode`, `no_session`).
- The panel gets the last session (kWh, and when it finished: the goal reached, otherwise unplugged; kept over a restart) and the default *ready by* for the next session.

### 0.1.12 — The EV charger in the panel
- New tab *Charger*: power now, the four modes (by plan, charge now, solar only, don't charge), ready by and the goal with *Adjust*, what is charged and still needed, the cost of the plan, the plan's blocks on the 24-hour bar, and the reasons in plain language (grid full, someone else drives the charger, the charger's own smart charging, no pauses, not full in time).
- Dialog *Adjust charging*: ready by and the goal (kWh to add with +10/+20/+40, or charge to %).
- The 24-hour bars no longer put a clock label against the end time.

### 0.1.11 — EV charger follows ZEPHYR's plan
- *Add EV charger*: Peblar (local; its entities are suggested) or any other integration (switch, optional current, car connected, power, session energy). One charger in this version.
- A session starts when the car is plugged in, with the default goal *ready by* + kWh (or % with the car's battery sensor), per session to change.
- Charging *by plan*: ZEPHYR places the kWh still needed in the cheapest quarters (`plan_flexible`), the batteries do not feed the car; Control charges in its blocks and asks again every 15 minutes. Also *solar only*, *charge now* and *don't charge*.
- The grid comes first: capped at what ZEPHYR's grid room allows, at once when it drops; without it only the minimum current.
- One captain: Peblar's own smart charging, or someone else's change of the switch or current, makes Control stop until you pick a mode again; with EVCC the first mode is *don't charge*.
- A car that does not resume after a pause: a notification, and the plan without pauses.
- With an energy counter Control registers the charger in ZEPHYR and reports its state (ZEPHYR with `register_load`).
- The panel API sends the charger too (`chargers`).

### 0.1.10 — Settings in the panel
- New tab *Settings*: the appliances with Change and Remove (with a question first), Add appliance, and the connection with ZEPHYR with both versions. Adding and changing run Control's own steps (what, details, the entities found) in the panel's style; only an administrator can use them.
- An empty *Appliances* tab shows a button to add the first appliance instead of a pointer to Devices & services.

### 0.1.9 — Panel errors in the language of Home Assistant
- Errors of the panel's commands (*ZEPHYR cannot plan right now*, *no proposal yet*, …) now come in the language of Home Assistant instead of always in English. The translation key stays, for the panel's own texts.

### 0.1.8 — Own sidebar icon, name Zephyr Control
- The panel has its own icon in the sidebar (wind, lightning bolt and sliders), coloured by Home Assistant like its other icons, and is called *Zephyr Control* in the sidebar and the panel.

### 0.1.7 — Panel: plan, costs and the dialog Plan
- The panel reads Control's websocket API: per appliance *ready by*, when it last finished, the chosen start or the window ZEPHYR may use, a 24-hour bar with the run and the goal, the costs and what starting now would cost (as soon as ZEPHYR delivers them), and the reason with the minutes left.
- New dialog *Plan*: not before, ready by, how many times, and ZEPHYR's proposal (start, ready, cost, solar share, saving) when ZEPHYR offers a preview.
- Recovers by itself after a reload of Control.

### 0.1.6 — Releases with a version
- After every merge the change notes become versions: the CHANGELOG and the version in `manifest.json` are updated and a release `v<version>` is created, with the notes of that merge. HACS shows the version instead of a commit.
- Optional beta channel (repository variable `BETA_CHANNEL`), and a workflow to make a pre-release stable.

### 0.1.5 — Data for the panel
- Websocket API for the panel: `zephyr_control/subscribe` (everything at once and after every change), `plan_preview`, `plan` (with *not before*, *finished by* and the number of runs), `start_now`, `cancel`.
- The planned start is now the start ZEPHYR chose, no longer the beginning of its window; the window is shown apart. Costs, the chosen start, the profile and the preview follow as soon as ZEPHYR offers them (features `appliance_plan`, `appliance_preview`); until then they are empty.
- *Last finished* per appliance is kept over a restart.

### 0.1.4 — Panel in the sidebar
- New panel *ZEPHYR Control* in the sidebar, light and dark, desktop and phone: per appliance its state, the planned start and finish, why it waits (remote start off, door open, …) with the minutes left, and the buttons Plan / Start now / Cancel. Costs, the 24-hour bar and the plan dialog follow with Control's websocket API.

### 0.1.3 — Appliances start at ZEPHYR's planned moment
- Washers, dryers and dishwashers start at the moment ZEPHYR plans (event `zephyr_appliance_start`), via Home Connect (the program chosen on the appliance), Miele (the Start button), a smart plug, or any other integration (a button, switch or script you pick).
- Before the start Control waits until the appliance is ready (remote/mobile start on, door closed), at most *start at most later*; after the start it confirms with the power sensor or the status, within *confirm within*. Otherwise a notification.
- One captain: an appliance that already runs at the planned start is left alone. Shadow mode only shows and logs.
- Per appliance the buttons *Plan*, *Start now* and *Cancel*, a sensor *State*, and the event `zephyr_control_appliance`.
- Adding a Home Connect or Miele appliance suggests the entities of its device.

### 0.1.2 — Appliances in ZEPHYR Control
- *Add appliance*: per washer, dryer or dishwasher the kind, how Control reaches it (Home Connect, Miele or a smart plug), the appliance in ZEPHYR it follows, a power sensor to confirm it runs, the goal (*finished by*), the limits and the mode (*Control* or *Shadow*).
- One Control appliance per ZEPHYR appliance; kind and adapter stay fixed after adding (remove and add again to change them).
- Adding, changing or removing an appliance reloads ZEPHYR Control.
- The diagnostics list the appliances without names, entities or devices.

### 0.1.1 — The link with ZEPHYR
- ZEPHYR Control installs as its own integration (one per Home Assistant) and checks ZEPHYR's contract (`zephyr.get_api`): at the start, when ZEPHYR starts or is updated, and every 10 minutes.
- A repair issue says what to do when ZEPHYR is missing, too old, or newer than this ZEPHYR Control knows.
- The diagnostic sensor *ZEPHYR link* shows the state.


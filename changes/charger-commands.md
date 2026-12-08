### EV charger: commands for the panel, last session
OPDRACHT-control-api-laadpaal.
- Panel commands `zephyr_control/charger_mode` and `zephyr_control/charger_goal` (ready by and goal together, one new plan), with translated errors (`unknown_charger`, `unknown_mode`, `no_session`).
- The panel gets the last session (kWh, and when it finished: the goal reached, otherwise unplugged; kept over a restart) and the default *ready by* for the next session.

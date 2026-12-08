### Data for the panel
SPEC-zephyr-control C8 (OPDRACHT-control-api-panel).
- Websocket API for the panel: `zephyr_control/subscribe` (everything at once and after every change), `plan_preview`, `plan` (with *not before*, *finished by* and the number of runs), `start_now`, `cancel`.
- The planned start is now the start ZEPHYR chose, no longer the beginning of its window; the window is shown apart. Costs, the chosen start, the profile and the preview follow as soon as ZEPHYR offers them (features `appliance_plan`, `appliance_preview`); until then they are empty.
- *Last finished* per appliance is kept over a restart.

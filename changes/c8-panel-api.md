### Panel: plan, costs and the dialog Plan
SPEC-zephyr-control C8, OPDRACHT-control-api-panel.
- The panel reads Control's websocket API: per appliance *ready by*, when it last finished, the chosen start or the window ZEPHYR may use, a 24-hour bar with the run and the goal, the costs and what starting now would cost (as soon as ZEPHYR delivers them), and the reason with the minutes left.
- New dialog *Plan*: not before, ready by, how many times, and ZEPHYR's proposal (start, ready, cost, solar share, saving) when ZEPHYR offers a preview.
- Recovers by itself after a reload of Control.

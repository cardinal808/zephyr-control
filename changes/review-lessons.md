### Admin rights for taking over, quieter logs, and how to remove Control

- *Take over* (adding a device from ZEPHYR to Control) now needs an admin, like the diagnostics. Following the panel and steering devices stay open to every user, like Home Assistant's own entities.
- When EVCC cannot be reached, Control logs it once as a warning and once when it is back, instead of only in the debug log; a repeating read error is logged once.
- The README says how to remove Control.

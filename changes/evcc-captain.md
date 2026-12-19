### Control can steer EVCC by ZEPHYR's plan

- An EVCC charger has a new setting *Who steers*. *EVCC* (the default) works as before: EVCC plans and steers, Control reads along.
- With *Control*, the EVCC loadpoint becomes one of Control's chargers, with the modes *Plan*, *Now*, *Solar* and *Off*, your goal and *Ready by*. Control only sets EVCC's mode (now in the planned charging blocks, off outside them, solar for *Solar*); EVCC keeps setting current and phases itself.
- If you change the mode in EVCC yourself, Control steps back for that session.
- An optional EVCC API key can be entered for an EVCC that protects changes.

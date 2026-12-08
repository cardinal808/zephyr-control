### The panel sees a new appliance at once
OPDRACHT-control-api-refresh.
- After adding, changing or removing an appliance or the EV charger, Control reloads and now sends the new set to every open `zephyr_control/subscribe` right away; before, the panel only got it at the next change.

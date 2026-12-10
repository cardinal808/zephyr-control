### Hot water, SG-ready and a switch
ONTWERP-C6-warmtepomp-airco (C6b, C6c).
- *Add heating or cooling* now asks how Control boosts the device: a climate setpoint (as before), the temperature of a water heater (default +5 °C, at most 55 °C), a heat pump's SG-ready relays (state 3 in a block, state 2 after; state 1 or 4 left alone), or a switch (on in a block, only when it was off).
- With an energy counter the device is registered in ZEPHYR as a large consumer.
- The panel snapshot `climates` has `control`, `sg_state` and `switch_on`; new type *electric water heater*.

### Off at expensive moments: turn the setpoint down instead, only for the airco
- New choice *At expensive moments*: switch off (as before) or turn the setpoint down (heating) or up (cooling) by *Turn down by* (default 2 °C), and put it back after the moment. Control puts back only its own setting; changed by someone in between, it leaves it and stops for that day.
- Off at expensive moments is now only for an airco (not a heat pump).
- The panel gets `avoid_action`, `avoid_lower` and `lowered` per climate.
- Follows ZEPHYR's event `zephyr_avoid_changed`: when ZEPHYR moves the expensive moments, Control acts on the new blocks at once.

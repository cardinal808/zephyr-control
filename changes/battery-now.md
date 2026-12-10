### The home battery now, and ZEPHYR's consumer checked
OPDRACHT-control-api-accu (optional part), OPDRACHT-control-evcc-adapter §3.
- The panel snapshot has `battery_now`: the home battery's power now (+ charging) from ZEPHYR's grid room, and its state of charge when ZEPHYR gives it.
- For a charger EVCC or the car's app steers, Control checks how ZEPHYR has it as a consumer (also the user's own one): not *not from the battery*, or no power meter, gives a notice in *Repairs*. Nothing is changed in ZEPHYR.

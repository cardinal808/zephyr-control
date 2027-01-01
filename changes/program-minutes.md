### Appliances: the chosen program's duration goes to ZEPHYR

- New optional appliance entity *Program duration*: a sensor with the duration of the chosen program, or its finish time. Control passes it to ZEPHYR when planning (needs a ZEPHYR with `appliance_minutes`), so the plan uses the real length of this program, for example a long eco program, instead of the learned one. Home Connect Local / Direct suggests its *Remaining program time*.

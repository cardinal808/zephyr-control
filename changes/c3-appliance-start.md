### Appliances start at ZEPHYR's planned moment
SPEC-zephyr-control C3.
- Washers, dryers and dishwashers start at the moment ZEPHYR plans (event `zephyr_appliance_start`), via Home Connect (the program chosen on the appliance), Miele (the Start button), a smart plug, or any other integration (a button, switch or script you pick).
- Before the start Control waits until the appliance is ready (remote/mobile start on, door closed), at most *start at most later*; after the start it confirms with the power sensor or the status, within *confirm within*. Otherwise a notification.
- One captain: an appliance that already runs at the planned start is left alone. Shadow mode only shows and logs.
- Per appliance the buttons *Plan*, *Start now* and *Cancel*, a sensor *State*, and the event `zephyr_control_appliance`.
- Adding a Home Connect or Miele appliance suggests the entities of its device.

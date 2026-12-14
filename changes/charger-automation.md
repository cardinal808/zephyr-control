### Charger without a switch: via your own automation
- New way to drive a charger, *Via my own automation* (e.g. a Zappi with only a charging mode): Control writes nothing to the charger and gives it the sensors *Charge request* (`off`, `charge`, `solar`), *Wanted current* (A) and *Wanted phases*; the user's automation follows them. The power sensor is required.
- *Follows the sun itself*: with *Solar only* Control asks for `solar` and the charger follows the surplus.
- Not followed (asked to charge, nothing drawn for five minutes with a car connected; or still charging two minutes after `off`): reason `automation_not_following` and a notice in *Repairs*.
- The panel gets `control: automation`, `request`, `target_current` and `target_phases` per charger.

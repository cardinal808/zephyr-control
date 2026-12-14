### Heat pump: the offset as a climate entity, and boosts per day for a cloud quota
- *Heating curve offset* can now also be a climate entity whose setpoint is the offset (as some integrations show the leaving water offset), or a number with the target flow temperature.
- *Boosts per day at most* for heating and cooling devices. Integrations whose cloud counts every call in a daily quota (Viessmann, tado) default to four boosts a day; then the reason is `boost_limit`. The panel gets `boosts_today` and `max_boosts`.

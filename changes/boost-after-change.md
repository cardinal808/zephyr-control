### Keep boosting after a change by hand
- New setting *Keep boosting after a change by hand* for heating and cooling with a setpoint, and for hot water (off by default). When someone changes the setpoint or the heating curve offset during a boost, Control no longer leaves the device alone until tomorrow, but boosts on from the new value. After the boost, the new value comes back.
- Never a boost on top of a boost: change only the setpoint, and the offset keeps the boost it already has, and the other way round.
- The limits, the grid protection and *Boosts per day at most* keep working; each new boost counts. A device that is switched off stays off.

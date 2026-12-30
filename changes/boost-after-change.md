### Keep boosting after a change by hand
- New setting *Keep boosting after a change by hand* for heating and cooling with a setpoint, and for hot water (off by default). When someone changes the setpoint or the heating curve offset during a boost, Control no longer leaves the device alone until tomorrow, but boosts on from the new value. After the boost, the new value comes back.
- Never a boost on top of a boost: change only the setpoint, and the offset keeps the boost it already has, and the other way round.
- To stop a boost, set back the value from before it: Control then leaves the device alone until tomorrow. No need to choose *Off*. With a heating curve offset, set back both; set back only one, and that one is not boosted again until tomorrow while the other keeps its boost.
- The limits, the grid protection and *Boosts per day at most* keep working; each new boost counts. Without a daily maximum, Control boosts again at most three times in a block and then lets go until tomorrow, so it does not fight a schedule or automation.
- A device that is switched off stays off.

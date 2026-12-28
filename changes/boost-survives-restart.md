### Heat pump and air conditioner: a boost survives a restart

- After a restart of Home Assistant during a boost, a heat pump could stay on the raised setpoint and heating curve offset, and the next boost even came on top of that. Control now keeps the values from before the boost until the device shows them again.
- A device, offset or cloud that comes back late, or a write that fails, no longer makes Control forget the boost: it waits up to 5 minutes after the start, and tries again with growing pauses. The card then says that Control waits for the device.
- The values from before are saved before the boost is sent, so a crash or a reload right after it loses nothing.
- When ZEPHYR starts a little later than Control, the boost goes on instead of going down and up again.
- No boost while the heating curve offset is unknown, because Control would not know what to put back.
- The same for hot water, SG-ready relays, a switch, and an air conditioner turned down at expensive moments.
- A device that is already stuck on raised values from an earlier version is not repaired: set its setpoint and offset back once by hand.

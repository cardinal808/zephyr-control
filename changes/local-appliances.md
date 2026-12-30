### Local integrations for Bosch, Siemens, Neff and Miele appliances

- **Home Connect Local / Direct** (HACS, `homeconnect_ws`): Control starts Bosch, Siemens and Neff appliances over the local network. It presses the appliance's *Start program* button, or calls `homeconnect_ws.start_program` when there is none, and confirms through *Operation state*. Enable the *Remote start allowed* entity: the integration ships it disabled, and without it Control cannot check that the appliance is ready.
- **Miele@LAN** (HACS, `miele_lan`): Control starts Miele appliances over the local network with their *Start* button, after *Mobile start* is on and the door is closed.
- For a brand device, Control no longer suggests an entity that is disabled.

### Tests guard the link between devices and their settings

- A new test checks, for every kind of device and every entity type, that each entity hangs under the device's own entry in the settings, and that entity ids stay the same after a reload. Newer Home Assistant versions remove entities whose link is wrong, so this guards against losing entities and their history. Nothing changes for users.

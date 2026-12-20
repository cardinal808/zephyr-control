### The panel no longer redraws every 10 seconds

- An EV charger sent the panel new data every 10 seconds even when nothing changed, because the latest allowed *Ready by* moved along with the clock. The panel then redrew everything, which could make it flicker. It now moves per quarter of an hour.

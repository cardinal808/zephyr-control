### Simulator: no more thread warnings

- For testing only: the simulator now updates its devices in Home Assistant's event loop. Before, it did so from a worker thread every 10 seconds, which filled the log with warnings and could leave its entities out of date.

### Appliances: no "started by someone else" during Control's own run, and the right end time

- When ZEPHYR fires a start again for an appliance that Control already started and that is still running (ZEPHYR re-planned the run), Control leaves the run alone. The log no longer shows a second start "by someone else".
- Home Connect and Home Connect Local / Direct: a run counts as done as soon as the appliance reports *Finished*, instead of 10 minutes later.
- The log shows a run as done at the moment it stopped, not when Control was sure.

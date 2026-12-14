### Home batteries in another planner's blocks, and the batteries' breaker
- EVCC chargers and chargers the car's app steers get *Home batteries in its blocks*: hold (default), no charging from the grid, free, or limit charging from the grid (W). Sent as `battery` with the reported blocks (ZEPHYR feature `fixed_block_battery`).
- Chargers, EVCC chargers and heating devices get *On the breaker of the home batteries* (L1, L2, L3, all or no), sent as `sets_breaker` with `register_load` (ZEPHYR 0.8.498 or later, with a power sensor).

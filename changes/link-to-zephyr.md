### The link with ZEPHYR
SPEC-zephyr-control C1.
- ZEPHYR Control installs as its own integration (one per Home Assistant) and checks ZEPHYR's contract (`zephyr.get_api`): at the start, when ZEPHYR starts or is updated, and every 10 minutes.
- A repair issue says what to do when ZEPHYR is missing, too old, or newer than this ZEPHYR Control knows.
- The diagnostic sensor *ZEPHYR link* shows the state.

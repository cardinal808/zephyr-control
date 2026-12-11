"""ZEPHYR simulator: a charger and an EVCC that do everything except draw power."""

from typing import Final

DOMAIN: Final = "zephyr_sim"
VOLTAGE: Final = 230
TICK_S: Final = 10
EVCC_PATH: Final = "/api/zephyr_sim/evcc"
"""Give ZEPHYR Control ``http://<home assistant>:8123/api/zephyr_sim/evcc`` as the EVCC address."""

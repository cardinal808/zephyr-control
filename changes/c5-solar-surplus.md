### EV charger: solar only follows the surplus live
SPEC-zephyr-control C5.
- *Solar only* now follows ZEPHYR's live solar surplus: the charging current is what the car draws plus what is left over, at least the minimum. It starts after a minute with enough sun and stops after two minutes below the minimum, so clouds do not switch it on and off.
- The grid still comes first. ZEPHYR is told the need as solar only, so it plans the batteries around it.
- The sensor *Charger* and the panel show the surplus, and the reason *no surplus* while waiting for the sun.

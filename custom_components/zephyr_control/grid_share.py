"""Two or more chargers on one grid connection (C9): who may take more of the room first.

Every charger reads the same ``sensor.zephyr_grid_headroom``. If two raised their power on the same
reading, together they would take the room twice. So only one charger raises at a time: the one
whose car must be ready first (then the one set up first). The others keep their power until it
has what it wants or the room is gone; lowering is always allowed (the grid comes first).
"""

from __future__ import annotations

import math
from datetime import datetime


class GridShare:
    def __init__(self) -> None:
        self._wants: dict[str, tuple[datetime | None, int]] = {}
        self._order: dict[str, int] = {}

    def join(self, charger_id: str) -> None:
        self._order.setdefault(charger_id, len(self._order))

    def want(self, charger_id: str, ready_by: datetime | None) -> None:
        """This charger wants more than it draws now."""
        self._wants[charger_id] = (ready_by, self._order.get(charger_id, 99))

    def done(self, charger_id: str) -> None:
        self._wants.pop(charger_id, None)

    def may_raise(self, charger_id: str) -> bool:
        if charger_id not in self._wants:
            return True
        first = min(
            self._wants.items(),
            key=lambda item: (item[1][0].timestamp() if item[1][0] is not None else math.inf, item[1][1]),
        )
        return first[0] == charger_id

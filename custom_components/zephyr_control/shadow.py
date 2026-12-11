"""Shadow mode for all of ZEPHYR Control: plan everything, switch nothing.

With shadow on, every device still asks ZEPHYR for its plan and shows what it would do, but
Control writes nothing to a device: no appliance started, no charger switched or current set, no
setpoint boosted, no airco switched off. What Control already changed stays as it is (a boost is
put back, as always). The per-device shadow (an appliance's *shadow*, a boost mode *shadow*)
keeps working beside it.
"""

from __future__ import annotations

from collections.abc import Callable


class Shadow:
    def __init__(self, on: bool, save: Callable[[bool], None]) -> None:
        self.on = on
        self._save = save
        self._listeners: list[Callable[[], None]] = []

    def set(self, on: bool) -> None:
        if on == self.on:
            return
        self.on = on
        self._save(on)
        for listener in list(self._listeners):
            listener()

    def add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

"""The loads Control made in ZEPHYR (register_load), so it can take them out again.

ZEPHYR adds a large consumer for each ``register_load`` with a counter it does not know
(``known: false``). Control keeps which of its devices made which load, and calls
``zephyr.unregister_load`` when the device is gone: removed in Control, its counter no longer
fit, or the integration removed. A consumer the user made in ZEPHYR (``known: true``) is the
user's: Control never takes it out. When a device turns out to be the user's consumer after all,
the load Control made for it earlier goes.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store

from .const import LOGGER, REGISTERED_STORAGE_KEY, STORAGE_VERSION, ZEPHYR


class Registrations:
    def __init__(self, hass: HomeAssistant, kept: dict[str, str]) -> None:
        self.hass = hass
        self.loads: dict[str, str] = dict(kept)
        """Device (subentry id) → the load Control made for it in ZEPHYR."""
        self._store: Store[dict[str, str]] = Store(hass, STORAGE_VERSION, REGISTERED_STORAGE_KEY)

    @classmethod
    async def async_load(cls, hass: HomeAssistant) -> Registrations:
        store: Store[dict[str, str]] = Store(hass, STORAGE_VERSION, REGISTERED_STORAGE_KEY)
        return cls(hass, await store.async_load() or {})

    async def _save(self) -> None:
        await self._store.async_save(dict(self.loads))  # now: a reload or removal reads it right after

    async def async_registered(self, owner: str, asked: str, response: Any) -> None:
        """After ``register_load`` for a device: keep Control's own load, or let it go for the user's."""
        if not isinstance(response, dict) or not isinstance(response.get("load"), str):
            return
        load: str = response["load"]
        if not response.get("known"):
            if self.loads.get(owner) != load:
                old = self.loads.get(owner)
                self.loads[owner] = load
                await self._save()
                if old is not None:
                    await self.async_unregister(old)
            return
        # The user's own consumer: what Control made for this device before goes (also from before this list).
        for old in {self.loads.pop(owner, None), asked} - {None, load}:
            await self.async_unregister(str(old))
        await self._save()

    async def async_forget(self, owner: str) -> None:
        """The device does not register any more (no or no fitting counter): its load goes."""
        load = self.loads.pop(owner, None)
        if load is not None:
            await self._save()
            await self.async_unregister(load)

    async def async_clean_up(self, owners: set[str]) -> None:
        """At start: loads of devices that are gone from Control."""
        for owner in [o for o in self.loads if o not in owners]:
            await self.async_forget(owner)

    async def async_unregister(self, load: str) -> bool:
        if not self.hass.services.has_service(ZEPHYR, "unregister_load"):
            return False
        try:
            await self.hass.services.async_call(ZEPHYR, "unregister_load", {"load": load}, blocking=True, return_response=True)
        except HomeAssistantError as err:
            LOGGER.warning("Taking a load out of ZEPHYR failed: %s", err)
            return False
        LOGGER.info("Took a load Control made out of ZEPHYR")
        return True


async def async_remove_all(hass: HomeAssistant) -> None:
    """Control removed: every load it made goes from ZEPHYR, and the list with it."""
    registrations = await Registrations.async_load(hass)
    for owner in list(registrations.loads):
        await registrations.async_forget(owner)
    await registrations._store.async_remove()

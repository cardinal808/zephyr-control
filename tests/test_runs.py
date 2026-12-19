"""Several runs per appliance (washing twice), and ZEPHYR's proposals shared and one at a time."""

from __future__ import annotations

import asyncio
from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_mock_service
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from test_overview import SID, _later, _setup, _snapshot, _washer

FEATURES = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "appliance_plan", "appliance_preview"]


class Zephyr:
    """ZEPHYR placing *runs* runs, at +1 h and +5 h, 60 min each; counts its proposals."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.previews = 0
        self.hold: asyncio.Event | None = None

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.700", "features": FEATURES}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            return {"state": "ok", "calculated_at": None, "blocks": [], "timeline": []}

        async def plan(call: ServiceCall) -> ServiceResponse:
            if call.data.get("preview"):
                self.previews += 1
                if self.hold is not None:
                    await self.hold.wait()
            now = dt_util.utcnow()
            runs = []
            for i in range(int(call.data.get("runs", 1))):
                start = now + timedelta(hours=1 + 4 * i)
                runs.append(
                    {
                        "appliance": "01WASHER",
                        "best_start": start.isoformat(),
                        "finish": (start + timedelta(minutes=60)).isoformat(),
                        "window_start": now.isoformat(),
                        "window_end": (now + timedelta(hours=12)).isoformat(),
                        "minutes": 60,
                        "kwh": 0.9 if i == 0 else 0.3,
                        "cost": 0.12,
                        "cost_now": 0.30,
                        "saving": 0.18,
                        "solar_share": 0.5 if i == 0 else 0.1,
                        "index": i,
                    }
                )
            return {"planned": runs, **({"preview": True} if call.data.get("preview") else {})}

        async def clear(call: ServiceCall) -> None:
            return None

        hass.services.async_register("zephyr", "get_api", get_api, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "get_plan", get_plan, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "plan_appliance", plan, supports_response=SupportsResponse.OPTIONAL)
        hass.services.async_register("zephyr", "clear_appliance", clear)


async def test_two_runs_kept_shown_and_started_one_after_the_other(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, freezer: FrozenDateTimeFactory
) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    hass.states.async_set("sensor.test_plug_power", "0", {"unit_of_measurement": "W"})
    entry = await _setup(hass, [_washer()])
    async_mock_service(hass, "switch", "turn_on")
    runner = entry.runtime_data.runners[SID]
    await runner.async_plan(runs=2)
    first, second = runner.runs
    assert runner.planned_start == first["start"] and second["start"] - first["start"] == timedelta(hours=4)
    appliance = (await _snapshot(hass, hass_ws_client))["appliances"][0]
    assert len(appliance["runs"]) == 2 and appliance["planned_start"] == appliance["runs"][0]["start"]
    assert appliance["runs"][1]["cost_eur"] == 0.12 and appliance["runs"][1]["saving_eur"] == 0.18
    assert len(runner.as_dict()["runs"]) == 2  # also in the diagnostics

    # ZEPHYR starts the first run; when it is done, the runner waits for the second, not done.
    hass.bus.async_fire("zephyr_appliance_start", {"appliance": "Wasmachine", "start": first["start"].isoformat()})
    await hass.async_block_till_done()
    hass.states.async_set("sensor.test_plug_power", "2000", {"unit_of_measurement": "W"})
    await _later(hass, freezer, timedelta(seconds=15))
    assert runner.state == "running"
    hass.states.async_set("sensor.test_plug_power", "1", {"unit_of_measurement": "W"})
    for _ in range(12):
        await _later(hass, freezer, timedelta(seconds=60))
    assert runner.state == "planned" and runner.planned_start == second["start"] and len(runner.runs) == 1

    # The event replaces the whole list.
    hass.bus.async_fire("zephyr_appliance_plan_changed", {"appliance": "Wasmachine", "planned": []})
    await hass.async_block_till_done()
    assert runner.state == "idle" and runner.runs == [] and runner.planned_start is None


async def test_the_proposal_has_every_run_and_their_sum(hass: HomeAssistant) -> None:
    Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    entry = await _setup(hass, [_washer()])
    runner = entry.runtime_data.runners[SID]
    proposal = await runner.async_preview(runs=2)
    assert len(proposal["runs"]) == 2
    assert proposal["start"] == proposal["runs"][0]["start"] and proposal["finish"] == proposal["runs"][1]["finish"]
    assert (proposal["cost_eur"], proposal["cost_now_eur"]) == (0.24, 0.6) and proposal["reachable"] is True
    assert proposal["solar_share"] == 0.4  # weighed by energy: (0.5 × 0.9 + 0.1 × 0.3) / 1.2


async def test_proposals_are_shared_and_asked_one_at_a_time(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    zephyr = Zephyr(hass)
    hass.states.async_set("switch.test_plug", "off")
    entry = await _setup(hass, [_washer()])
    runner = entry.runtime_data.runners[SID]

    # Three browsers ask the same at once: ZEPHYR is asked once, all get that answer.
    zephyr.hold = asyncio.Event()
    asks = [hass.async_create_task(runner.async_preview(runs=1)) for _ in range(3)]
    other = hass.async_create_task(runner.async_preview(runs=2))
    for _ in range(5):
        await asyncio.sleep(0)
    assert zephyr.previews == 1  # the other question waits for the first
    zephyr.hold.set()
    answers: list[Any] = [await a for a in asks]
    await other
    assert zephyr.previews == 2 and all(a == answers[0] for a in answers)

    # Kept 5 minutes; a change in ZEPHYR's plan asks again.
    await runner.async_preview(runs=1)
    assert zephyr.previews == 2
    hass.bus.async_fire("zephyr_plan_changed", {"load": "x"})
    await hass.async_block_till_done()
    await runner.async_preview(runs=1)
    assert zephyr.previews == 3
    freezer.tick(timedelta(minutes=5))
    await runner.async_preview(runs=1)
    assert zephyr.previews == 4

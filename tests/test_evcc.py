"""EVCC drives the charger; Control reads its REST API and reports the plan to ZEPHYR (read only)."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker

from custom_components.zephyr_control.const import DOMAIN, SUBENTRY_CHARGER
from custom_components.zephyr_control.evcc_runner import EvccRunner

URL = "http://evcc.test:7070"
EID = "01TESTEVCC"
EVCC_DATA: dict[str, Any] = {
    "adapter": "evcc",
    "url": URL,
    "loadpoint": 1,
    "energy_entity": "sensor.test_charger_energy",
    "power_entity": "sensor.test_charger_power",
}
FEATURES = ["get_plan", "plan_appliance", "clear_appliance", "appliance_start_event", "plan_flexible", "plan_changed_event"]


class Zephyr:
    """ZEPHYR by its contract, with fixed blocks (Z8)."""

    def __init__(
        self,
        hass: HomeAssistant,
        fixed_blocks: bool = True,
        known: bool = False,
        consumer: dict[str, bool] | None = None,
        extra: tuple[str, ...] = (),
    ) -> None:
        self.requests: list[dict[str, Any]] = []
        self.cleared: list[str] = []
        self.registered: list[dict[str, Any]] = []
        features = [*FEATURES, "register_load", "plan_feedback", *(["fixed_blocks"] if fixed_blocks else []), *extra]

        async def get_api(call: ServiceCall) -> ServiceResponse:
            return {"api_version": 1, "zephyr_version": "0.8.470", "features": features}

        async def get_plan(call: ServiceCall) -> ServiceResponse:
            return {"state": None, "blocks": [], "timeline": []}

        async def plan_flexible(call: ServiceCall) -> ServiceResponse:
            # As ZEPHYR's schema: source is only any or solar_only; who planned fixed blocks is origin.
            assert call.data.get("source", "any") in ("any", "solar_only")
            assert set(call.data) <= {
                "load",
                "fixed_blocks",
                "origin",
                "consumer",
                "energy_kwh",
                "deadline",
                "max_w",
                "battery",
                "battery_max_charge_w",
            }
            self.requests.append(dict(call.data))
            return {"load": call.data["load"], "blocks": call.data.get("fixed_blocks", [])}

        async def clear_flexible(call: ServiceCall) -> None:
            self.cleared.append(call.data["load"])

        async def register_load(call: ServiceCall) -> ServiceResponse:
            self.registered.append(dict(call.data))
            return {"load": "laadpaal" if known else call.data["load"], "known": known, "changed": True, "reload": True, **(consumer or {})}

        for name, handler in (
            ("get_api", get_api),
            ("get_plan", get_plan),
            ("plan_flexible", plan_flexible),
            ("register_load", register_load),
        ):
            hass.services.async_register("zephyr", name, handler, supports_response=SupportsResponse.ONLY)
        hass.services.async_register("zephyr", "clear_flexible", clear_flexible)


class Evcc:
    """EVCC's /api/state for one loadpoint (field names from EVCC's REST API documentation)."""

    def __init__(self, aioclient_mock: AiohttpClientMocker) -> None:
        self.mock = aioclient_mock
        self.site: dict[str, Any] = {"batteryMode": "normal", "batteryDischargeControl": False}
        self.lp: dict[str, Any] = {
            "title": "Garage",
            "mode": "off",
            "connected": False,
            "charging": False,
            "chargePower": 0,
            "phasesActive": 1,
            "phasesConfigured": 1,
            "minCurrent": 6,
            "maxCurrent": 16,
            "effectivePlanTime": None,
            "plan": None,
        }
        self.serve()

    def serve(self, **changes: Any) -> None:
        self.lp.update(changes)
        self.mock.clear_requests()
        self.mock.get(f"{URL}/api/state", json={"result": {**self.site, "loadpoints": [self.lp]}})

    def plan(self, *slots: tuple[float, float]) -> None:
        """Slots in hours from now; the goal at the end of the last."""
        now = dt_util.utcnow()
        plan = [
            {"start": (now + timedelta(hours=a)).isoformat(), "end": (now + timedelta(hours=b)).isoformat(), "value": 0.2} for a, b in slots
        ]
        goal = now + timedelta(hours=max(b for _, b in slots) + 1)
        self.serve(mode="smart", connected=True, effectivePlanTime=goal.isoformat(), plan=plan)


async def _setup(hass: HomeAssistant, data: dict[str, Any] | None = None) -> EvccRunner:
    hass.states.async_set("sensor.test_charger_energy", "1000", {"unit_of_measurement": "kWh"})
    hass.states.async_set("sensor.test_charger_power", "0", {"unit_of_measurement": "W"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(data=data or EVCC_DATA, subentry_type=SUBENTRY_CHARGER, title="Laadpaal", unique_id=None, subentry_id=EID)
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry.runtime_data.evcc[EID]


async def _tick(hass: HomeAssistant, freezer: FrozenDateTimeFactory, seconds: float = 30) -> None:
    freezer.tick(timedelta(seconds=seconds))
    async_fire_time_changed(hass, dt_util.utcnow())
    await hass.async_block_till_done()


async def test_a_plan_is_reported_once_and_again_on_a_change(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    assert runner.load == "control_evcc_1" and zephyr.registered[0]["not_from_battery"] is True
    assert runner.state == "no_car" and zephyr.requests == []
    assert not runner.as_dict()["charging"]
    assert zephyr.cleared == ["control_evcc_1"]  # once after a start: nothing left from before

    evcc.plan((1, 4))  # 01:00–04:00 from now, 16 A on one phase: 3.7 kW
    await _tick(hass, freezer)
    (request,) = zephyr.requests
    assert request["origin"] == "evcc" and request["consumer"] == "control_evcc_1" and "energy_kwh" not in request
    (block,) = request["fixed_blocks"]
    assert block["power_w"] == 3680
    assert dt_util.parse_datetime(block["end"]) - dt_util.parse_datetime(block["start"]) == timedelta(hours=3)  # type: ignore[operator]
    assert runner.state == "planned" and runner.as_dict()["planned_kwh"] == 11.0

    await _tick(hass, freezer)  # nothing changed: ZEPHYR is left alone
    assert len(zephyr.requests) == 1

    evcc.plan((1, 2), (3, 4))  # EVCC plans again
    await _tick(hass, freezer)
    assert len(zephyr.requests) == 2 and len(zephyr.requests[1]["fixed_blocks"]) == 2

    evcc.serve(connected=False)  # car gone
    await _tick(hass, freezer)
    assert zephyr.cleared == ["control_evcc_1", "control_evcc_1"] and runner.state == "no_car"


async def test_a_block_evcc_does_not_charge_in_goes(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    await _setup(hass)
    evcc.plan((0, 2), (3, 4))
    await _tick(hass, freezer)
    assert len(zephyr.requests[-1]["fixed_blocks"]) == 2
    for _ in range(11):  # five and a half minutes in the first block without charging
        await _tick(hass, freezer)
    assert len(zephyr.requests[-1]["fixed_blocks"]) == 1


async def test_now_reports_one_block_to_the_estimated_end(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.serve(mode="now", connected=True, charging=True, chargePower=3600, chargeRemainingEnergy=7200)
    await _tick(hass, freezer)
    (request,) = zephyr.requests
    (block,) = request["fixed_blocks"]
    assert block["power_w"] == 3600 and runner.state == "now"
    assert dt_util.parse_datetime(block["end"]) - dt_util.parse_datetime(block["start"]) == timedelta(hours=2)  # type: ignore[operator]

    for _ in range(30):  # a quarter of charging: brought up to date
        await _tick(hass, freezer)
    assert len(zephyr.requests) == 2

    evcc.serve(mode="off", charging=False, chargePower=0)
    await _tick(hass, freezer)
    assert runner.state == "off" and zephyr.cleared[-1] == "control_evcc_1"


async def test_smart_without_a_plan_reports_nothing(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.serve(mode="pv", connected=True, charging=True, chargePower=2000)  # the old name of smart
    await _tick(hass, freezer)
    assert zephyr.requests == [] and runner.state == "solar" and runner.as_dict()["evcc_mode"] == "smart"


async def test_a_zephyr_without_fixed_blocks_hears_nothing(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass, fixed_blocks=False)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    assert zephyr.requests == [] and zephyr.cleared == [] and runner.reason == "no_fixed_blocks"


async def test_the_checks(hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker) -> None:
    Zephyr(hass, known=True)
    evcc = Evcc(aioclient_mock)
    evcc.site["batteryDischargeControl"] = True
    evcc.serve()
    runner = await _setup(hass, {k: v for k, v in EVCC_DATA.items() if k != "power_entity"})
    issues = ir.async_get(hass)
    assert issues.async_get_issue(DOMAIN, f"evcc_no_power_meter_{EID}") is not None
    assert issues.async_get_issue(DOMAIN, f"evcc_battery_control_{EID}") is not None
    assert runner.load == "laadpaal" and runner.known  # the user's own consumer in ZEPHYR

    evcc.site["batteryDischargeControl"] = False
    evcc.serve()
    await _tick(hass, freezer)
    assert issues.async_get_issue(DOMAIN, f"evcc_battery_control_{EID}") is None


async def test_unreachable_is_logged_once_and_once_when_back(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker, caplog: pytest.LogCaptureFixture
) -> None:
    Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    aioclient_mock.clear_requests()
    aioclient_mock.get(f"{URL}/api/state", status=500)
    caplog.clear()
    for _ in range(5):
        await _tick(hass, freezer)
    warned = [r for r in caplog.records if r.levelno >= logging.WARNING and "EVCC" in r.getMessage()]
    assert len(warned) == 1
    aioclient_mock.clear_requests()
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    assert sum("reachable again" in r.getMessage() for r in caplog.records) == 1


async def test_unreachable_clears_what_was_reported(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    aioclient_mock.clear_requests()
    aioclient_mock.get(f"{URL}/api/state", status=500)
    for _ in range(5):
        await _tick(hass, freezer)
    assert runner.state == "unreachable" and zephyr.cleared[-1] == "control_evcc_1" and not runner.reported


async def test_the_flow_adds_evcc(hass: HomeAssistant, aioclient_mock: AiohttpClientMocker) -> None:
    Zephyr(hass)
    Evcc(aioclient_mock)
    hass.states.async_set("sensor.test_charger_energy", "1000", {"unit_of_measurement": "kWh", "device_class": "energy"})
    entry = MockConfigEntry(domain=DOMAIN, title="ZEPHYR Control")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    flows = hass.config_entries.subentries
    result = await flows.async_init((entry.entry_id, SUBENTRY_CHARGER), context={"source": "user"})
    result = await flows.async_configure(result["flow_id"], {"name": "Laadpaal", "adapter": "evcc"})
    assert result["step_id"] == "evcc"
    data = {"url": "evcc.test:7070/", "loadpoint": 2, "energy_entity": "sensor.test_charger_energy"}
    result = await flows.async_configure(result["flow_id"], data)
    assert result["errors"] == {"loadpoint": "loadpoint_not_found"}
    result = await flows.async_configure(result["flow_id"], {**data, "loadpoint": 1})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {
        "adapter": "evcc",
        "url": URL,
        "loadpoint": 1,
        "energy_entity": "sensor.test_charger_energy",
        "block_battery": "hold",
        "evcc_captain": "evcc",  # EVCC steers unless the user makes Control its captain
    }
    await hass.async_block_till_done()
    assert entry.runtime_data.chargers == {} and len(entry.runtime_data.evcc) == 1


async def test_zephyrs_own_consumer_is_checked(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    """The user's own consumer in ZEPHYR is not *not from the battery*: a notice, nothing changed."""
    Zephyr(hass, known=True, consumer={"not_from_battery": False, "has_power": True})
    Evcc(aioclient_mock)
    await _setup(hass)
    issue = ir.async_get(hass).async_get_issue(DOMAIN, f"consumer_settings_{EID}")
    assert issue is not None and issue.translation_key == "consumer_settings_not_from_battery"
    assert issue.translation_placeholders == {"name": "Laadpaal", "consumer": "laadpaal"}


async def test_a_right_consumer_has_no_notice(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    Zephyr(hass, consumer={"not_from_battery": True, "has_power": True})
    Evcc(aioclient_mock)
    await _setup(hass)
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"consumer_settings_{EID}") is None


async def test_zephyrs_feedback_on_evccs_plan(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    """Z9: where EVCC's plan and the house go over the grid limit; unknown kinds are left out."""
    Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    assert runner.as_dict()["conflicts"] == []
    hass.bus.async_fire(
        "zephyr_plan_feedback",
        {
            "load": runner.load,
            "conflicts": [
                {"start": "2026-12-11T00:15:00+00:00", "end": "2026-12-11T01:00:00+00:00", "kind": "grid_limit", "over_w": 1400},
                {"start": "2026-12-11T02:00:00+00:00", "end": "2026-12-11T02:15:00+00:00", "kind": "something_new"},
            ],
        },
    )
    await hass.async_block_till_done()
    (conflict,) = runner.as_dict()["conflicts"]
    assert conflict["kind"] == "grid_limit" and conflict["over_w"] == 1400
    assert dt_util.parse_datetime(conflict["start"]) == dt_util.parse_datetime("2026-12-11T00:15:00+00:00")
    hass.bus.async_fire("zephyr_plan_feedback", {"load": runner.load, "conflicts": []})
    await hass.async_block_till_done()
    assert runner.as_dict()["conflicts"] == []


async def test_zephyrs_cheaper_plan_shows_when_it_holds(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    """Z9: what EVCC's plan costs, and ZEPHYR's cheaper one only from € 0.25 and two plans in a row."""
    Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    runner = await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    best = {
        "blocks": [{"start": "2026-12-11T02:00:00+00:00", "end": "2026-12-11T05:00:00+00:00", "power_w": 3680}],
        "cost": 2.22,
        "solar_kwh": 0.0,
    }

    def feedback(saving: float) -> None:
        hass.bus.async_fire(
            "zephyr_plan_feedback",
            {"load": runner.load, "conflicts": [], "cost": 2.22 + saving, "solar_kwh": 0.0, "saving": saving, "best": best},
        )

    feedback(1.11)
    await hass.async_block_till_done()
    first = runner.as_dict()["feedback"]
    assert first["cost_eur"] == 3.33 and first["saving_eur"] is None and first["best"] is None  # once is not enough
    feedback(1.10)
    await hass.async_block_till_done()
    shown = runner.as_dict()["feedback"]
    assert shown["saving_eur"] == 1.1 and shown["best"]["cost_eur"] == 2.22
    assert dt_util.parse_datetime(shown["best"]["blocks"][0]["start"]) == dt_util.parse_datetime("2026-12-11T02:00:00+00:00")
    feedback(0.5)  # moved a lot: wait again
    await hass.async_block_till_done()
    assert runner.as_dict()["feedback"]["saving_eur"] is None
    feedback(0.2)
    feedback(0.2)
    await hass.async_block_till_done()
    assert runner.as_dict()["feedback"]["saving_eur"] is None  # below € 0.25


async def test_the_batteries_hold_in_evccs_blocks(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    zephyr = Zephyr(hass, extra=("fixed_block_battery",))
    evcc = Evcc(aioclient_mock)
    await _setup(hass)
    evcc.plan((1, 4))
    await _tick(hass, freezer)
    (request,) = zephyr.requests
    assert request["battery"] == "hold"  # by default the home batteries never feed the car


async def test_control_steers_evcc_by_its_mode(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, aioclient_mock: AiohttpClientMocker
) -> None:
    """Captain Control: EVCC's loadpoint is one of Control's chargers; Control writes only its mode."""
    Zephyr(hass)
    evcc = Evcc(aioclient_mock)
    evcc.serve(connected=True, mode="off", phasesActive=3, maxCurrent=16)
    for mode in ("now", "off", "pv"):
        aioclient_mock.post(f"{URL}/api/loadpoints/1/mode/{mode}", json={"result": mode})
    hass.states.async_set("sensor.zephyr_grid_headroom", "20000", {"unit_of_measurement": "W"})
    hass.states.async_set("sensor.test_charger_energy", "1000", {"unit_of_measurement": "kWh"})
    hass.states.async_set("sensor.test_charger_power", "0", {"unit_of_measurement": "W"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[
            ConfigSubentryData(
                data={**EVCC_DATA, "evcc_captain": "control", "evcc_api_key": "evcc_testkey"},
                subentry_type=SUBENTRY_CHARGER,
                title="Laadpaal",
                unique_id=None,
                subentry_id=EID,
            )
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.evcc == {}  # not also read as EVCC's own plan
    runner = entry.runtime_data.chargers[EID]
    assert runner.charger.evcc and runner.fixed_w() == 16 * 3 * 230

    def posted() -> list[tuple[str, str | None]]:
        return [
            (str(url).rsplit("/", 1)[-1], (headers or {}).get("Authorization"))
            for method, url, _data, headers in aioclient_mock.mock_calls
            if method == "POST"
        ]

    await runner.async_set_mode("now")
    await _tick(hass, freezer, 10)
    assert posted()[-1] == ("now", "Bearer evcc_testkey")

    evcc.serve(mode="now", charging=True, chargePower=11000, chargedEnergy=2500)
    for mode in ("now", "off", "pv"):
        aioclient_mock.post(f"{URL}/api/loadpoints/1/mode/{mode}", json={"result": mode})
    await _tick(hass, freezer, 10)
    assert runner.adapter.session_kwh() == 2.5 and runner.adapter.charging() is True

    await runner.async_set_mode("solar")
    await _tick(hass, freezer, 10)
    assert posted()[-1] == ("pv", "Bearer evcc_testkey")

    await runner.async_set_mode("off")
    await _tick(hass, freezer, 10)
    assert posted()[-1] == ("off", "Bearer evcc_testkey")


async def test_reconfigure_evcc_and_make_control_its_captain(hass: HomeAssistant, aioclient_mock: AiohttpClientMocker) -> None:
    """The EVCC form could not be opened again (its step did not exist); now it can, with *Who steers*."""
    from homeassistant.config_entries import SOURCE_RECONFIGURE
    from homeassistant.data_entry_flow import FlowResultType

    Zephyr(hass)
    Evcc(aioclient_mock).serve(connected=True)
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="ZEPHYR Control",
        subentries_data=[ConfigSubentryData(data=EVCC_DATA, subentry_type=SUBENTRY_CHARGER, title="EVCC", unique_id=None, subentry_id=EID)],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_CHARGER), context={"source": SOURCE_RECONFIGURE, "subentry_id": EID}
    )
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "reconfigure_evcc"
    assert {"evcc_captain", "evcc_api_key"} <= {str(key) for key in result["data_schema"].schema}
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"],
        {"url": URL, "loadpoint": 1, "energy_entity": "sensor.test_charger_energy", "evcc_captain": "control", "evcc_api_key": "evcc_k"},
    )
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "reconfigure_successful"
    assert entry.subentries[EID].data["evcc_captain"] == "control"

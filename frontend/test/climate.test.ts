import { describe, expect, it } from "vitest";

import type { ClimateView, Snapshot } from "../src/api";
import { climateChip, climateNote, nextBlock } from "../src/climate-rules";
import { lanesOf } from "../src/overview-rules";
import { t } from "../src/i18n";

const NOW = "2026-12-10T12:00:00Z";
const base: ClimateView = {
  id: "c1", name: "Woonkamer", kind: "airco", control: "climate", state: "idle", mode: "plan", reason: null,
  hvac: "heat", setpoint: 20, current_temperature: 20.3, base_setpoint: null, boost_setpoint: null,
  sg_state: null, switch_on: null, ready_by: null, boost_kwh: 1.5, planned_kwh: null, cost_eur: null,
  blocks: [], blocked_until: null,
};
const c = (over: Partial<ClimateView>): ClimateView => ({ ...base, ...over });

describe("climate chip and note", () => {
  it("says boost, per kind of control", () => {
    expect(climateChip(c({ state: "boosting" }))).toEqual({ key: "climate.chip.boosting", tone: "good" });
    expect(climateChip(c({ state: "boosting", control: "sg_ready" })).key).toBe("climate.chip.sg_3");
    expect(climateChip(c({ state: "boosting", control: "switch" })).key).toBe("climate.chip.on");
  });

  it("explains blocked, another state and an airco that is off", () => {
    expect(climateChip(c({ state: "blocked" })).tone).toBe("warn");
    expect(climateNote(c({ state: "blocked" }))?.key).toBe("climate.note.blocked");
    expect(climateNote(c({ state: "blocked", reason: "other_captain" }))?.key).toBe("climate.note.blocked");
    expect(climateNote(c({ state: "blocked", reason: "kept_changing" }))?.key).toBe("climate.note.kept_changing");
    expect(climateNote(c({ state: "blocked", reason: "set_back" }))?.key).toBe("climate.note.set_back");
    expect(climateNote(c({ reason: "other_state", control: "sg_ready" }))?.key).toBe("climate.note.other_state_sg");
    expect(climateNote(c({ reason: "other_state", control: "switch" }))?.key).toBe("climate.note.other_state_switch");
    expect(climateNote(c({ reason: "device_off" }))?.key).toBe("climate.note.device_off_airco");
    expect(climateNote(c({ reason: "device_off", kind: "boiler" }))?.key).toBe("climate.note.device_off");
  });

  it("waits for sun in solar only, and is quiet otherwise", () => {
    expect(climateChip(c({ mode: "solar" })).key).toBe("climate.chip.wait_sun");
    expect(climateNote(c({ mode: "solar" }))?.key).toBe("climate.note.solar");
    expect(climateNote(c({}))).toBeNull();
    expect(climateChip(c({ state: "planned" })).tone).toBe("info");
  });
});

describe("climate blocks", () => {
  const blocks = [
    { start: "2026-12-10T14:00:00Z", end: "2026-12-10T15:00:00Z" },
    { start: "2026-12-10T11:30:00Z", end: "2026-12-10T12:30:00Z" },
  ];
  it("finds the block now, then the next", () => {
    expect(nextBlock(c({ blocks }), NOW)).toEqual({ start: blocks[1].start, end: blocks[1].end, now: true });
    expect(nextBlock(c({ blocks }), "2026-12-10T13:00:00Z")?.start).toBe(blocks[0].start);
    expect(nextBlock(c({ blocks }), "2026-12-10T16:00:00Z")).toBeNull();
  });

  it("gets a lane on the timeline, not when off", () => {
    const d = { link: { state: "ok", zephyr_version: null }, now: NOW, horizon_end: "2026-12-11T12:00:00Z", appliances: [], chargers: [] } as Snapshot;
    const lanes = lanesOf({ ...d, climates: [c({ blocks, state: "boosting" })] });
    expect(lanes).toHaveLength(1);
    expect(lanes[0].kind).toBe("airco");
    expect(lanes[0].spans[0].kind).toBe("running");
    expect(lanesOf({ ...d, climates: [c({ blocks, mode: "off" })] })).toHaveLength(0);
  });
});

import { hasAvoid, isOffByControl } from "../src/climate-rules";
import { plannedDevices } from "../src/zephyr/plan-view";

describe("off at expensive moments (C6d)", () => {
  it("says off, and still off after the moment", () => {
    expect(climateChip(c({ state: "avoiding" }))).toEqual({ key: "climate.chip.avoiding", tone: "warn" });
    expect(climateNote(c({ state: "avoiding" }))?.key).toBe("climate.note.avoiding");
    expect(climateChip(c({ reason: "left_off" })).key).toBe("climate.chip.left_off");
    expect(climateNote(c({ reason: "left_off" }))?.key).toBe("climate.note.left_off");
    expect(isOffByControl(c({ reason: "left_off" }))).toBe(true);
    expect(isOffByControl(c({}))).toBe(false);
  });

  it("shows the setting only when Control sends it", () => {
    expect(hasAvoid(c({}))).toBe(false);
    expect(hasAvoid(c({ avoid: false }))).toBe(true);
  });

  it("draws the off blocks striped, not as a column in the prices chart", () => {
    const d = { link: { state: "ok", zephyr_version: null }, now: NOW, horizon_end: "2026-12-11T12:00:00Z", appliances: [], chargers: [] } as Snapshot;
    const off = { start: "2026-12-10T17:30:00Z", end: "2026-12-10T18:30:00Z" };
    const lanes = lanesOf({ ...d, climates: [c({ avoid: true, avoid_blocks: [off] })] });
    expect(lanes[0].spans.map((s) => s.kind)).toEqual(["avoid"]);
    expect(plannedDevices({ ...d, climates: [c({ avoid: true, avoid_blocks: [off] })] })).toEqual([]);
    expect(lanesOf({ ...d, climates: [c({ avoid: false, avoid_blocks: [off] })] })).toHaveLength(0);
  });
});

describe("shadow mode for climates", () => {
  it("says shadow", () => {
    expect(climateChip(c({ shadow: true }))).toEqual({ key: "climate.chip.shadow", tone: "warn" });
  });
});

import { isAssumed } from "../src/climate-rules";

describe("brands: boost limit and infrared", () => {
  it("says boosted enough, neutral", () => {
    expect(climateChip(c({ reason: "boost_limit" }))).toEqual({ key: "climate.chip.boost_limit", tone: "neutral" });
    expect(climateNote(c({ reason: "boost_limit" }))?.key).toBe("climate.note.boost_limit");
  });
  it("names the daily maximum, not a kind of device or a cloud: the limit can be on any device and set by hand", () => {
    for (const kind of ["airco", "heat_pump", "boiler"]) {
      const key = climateNote(c({ kind, reason: "boost_limit" }))!.key;
      expect(t("nl", key, { max_boosts: 4 })).toBe("Vandaag al genoeg geboost: het maximum per dag (4) is bereikt. Morgen weer.");
      expect(t("en", key, { max_boosts: 4 })).toBe("Boosted enough today: the daily maximum (4) is reached. Tomorrow again.");
    }
  });
  it("explains infrared and has no controls", () => {
    expect(climateChip(c({ reason: "assumed_state", state: "planned" })).key).toBe("climate.chip.assumed_state");
    expect(climateNote(c({ reason: "assumed_state" }))?.tone).toBe("warn");
    expect(isAssumed(c({ reason: "assumed_state" }))).toBe(true);
  });
});

import { describe, expect, it } from "vitest";

import type { ApplianceView, ChargerView, ClimateView, Snapshot } from "../src/api";
import { deviceLanes, plannedTotals, readyByIso } from "../src/zephyr/device-lanes";

const NOW = "2026-12-18T21:00:00Z";
const appliance = (over: Partial<ApplianceView>): ApplianceView => ({
  id: "a1", name: "Vaatwasser", kind: "dishwasher", mode: "control", state: "idle", reason: null, by: null,
  done_by: null, planned_start: null, planned_finish: null, window_start: null, window_end: null,
  start_deadline: null, started_at: null, last_finished: null, cost_eur: null, cost_now_eur: null,
  solar_share: null, profile: null, ...over,
});
const climate = (over: Partial<ClimateView>): ClimateView => ({
  id: "c1", name: "Woonkamer", kind: "airco", control: "climate", state: "idle", mode: "plan", reason: null,
  hvac: "heat", setpoint: 20, current_temperature: 20, base_setpoint: null, boost_setpoint: null,
  sg_state: null, switch_on: null, ready_by: null, boost_kwh: 1.5, planned_kwh: null, cost_eur: null,
  blocks: [], blocked_until: null, ...over,
} as ClimateView);
const snap = (over: Partial<Snapshot>): Snapshot => ({
  link: { state: "ok", zephyr_version: null }, now: NOW, horizon_end: "2026-12-19T21:00:00Z",
  appliances: [], chargers: [], ...over,
});

describe("device lanes", () => {
  it("draws only the chosen run (no window), with cost, saving, ready by and until when it may run", () => {
    const [l] = deviceLanes(snap({ appliances: [appliance({
      state: "planned", window_start: "2026-12-18T21:30:00Z", window_end: "2026-12-19T06:00:00Z",
      planned_start: "2026-12-19T00:15:00Z", planned_finish: "2026-12-19T02:20:00Z",
      cost_eur: 0.21, cost_now_eur: 0.35, done_by: "07:00",
    })] }));
    expect(l.blocks.map((b) => b.kind)).toEqual(["planned"]);
    expect(l.until).toBe("2026-12-19T06:00:00Z");
    expect(l.note).toBe("plan");
    expect(l.start).toBe("2026-12-19T00:15:00Z");
    expect(l.cost).toBe(0.21);
    expect(l.saving).toBeCloseTo(0.14);
    expect(l.readyBy).not.toBeNull();
    expect(l.plannable).toBe(true);
  });

  it("shows an appliance with nothing planned, as a dryer", () => {
    const [l] = deviceLanes(snap({ appliances: [appliance({ kind: "dryer_heat_pump", name: "Droger" })] }));
    expect(l.note).toBe("nothing");
    expect(l.blocks).toEqual([]);
    expect(l.kind).toBe("dryer");
  });

  it("outlines plan only, dashes the app's window, stripes off at expensive moments", () => {
    const blocks = [{ start: "2026-12-19T01:00:00Z", end: "2026-12-19T03:00:00Z", power_w: 1000 }];
    const d = snap({
      appliances: [appliance({ state: "shadow", planned_start: blocks[0].start, planned_finish: blocks[0].end })],
      chargers: [{ id: "ch", name: "Laadpunt", control: "external", mode: "plan", state: "idle", blocks: [],
        external_window: { start: blocks[0].start, end: blocks[0].end } } as unknown as ChargerView],
      climates: [climate({ avoid: true, avoid_blocks: [{ start: "2026-12-19T16:45:00Z", end: "2026-12-19T17:45:00Z" }] })],
    });
    const [a, ch, cl] = deviceLanes(d);
    expect(a.blocks[0].kind).toBe("shadow");
    expect(a.note).toBe("shadow");
    expect(ch.blocks[0].kind).toBe("external");
    expect(ch.note).toBe("external");
    expect(cl.blocks[0].kind).toBe("avoid");
    expect(cl.note).toBe("avoid");
  });

  it("joins adjacent charger blocks and leaves out a climate that is off", () => {
    const d = snap({
      chargers: [{ id: "ch", name: "Laadpaal", mode: "plan", state: "connected", cost_eur: 2.1, blocks: [
        { start: "2026-12-19T01:00:00Z", end: "2026-12-19T02:00:00Z", power_w: 7000 },
        { start: "2026-12-19T02:00:00Z", end: "2026-12-19T03:00:00Z", power_w: 7000 },
      ] } as unknown as ChargerView],
      climates: [climate({ mode: "off" })],
    });
    const lanes = deviceLanes(d);
    expect(lanes).toHaveLength(1);
    expect(lanes[0].blocks).toEqual([{ start: "2026-12-19T01:00:00Z", end: "2026-12-19T03:00:00Z", kind: "planned" }]);
    expect(plannedTotals(lanes)).toEqual({ cost: 2.1, saving: null });
  });

  it("has no totals without any cost", () => {
    expect(plannedTotals(deviceLanes(snap({ appliances: [appliance({})] })))).toBeNull();
  });

  it("puts ready by after now", () => {
    const iso = readyByIso(NOW, "07:00");
    expect(iso && Date.parse(iso) > Date.parse(NOW)).toBe(true);
    expect(readyByIso(NOW, null)).toBeNull();
  });
});

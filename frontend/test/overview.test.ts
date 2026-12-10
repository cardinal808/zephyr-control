import { describe, expect, it } from "vitest";

import type { ApplianceView, ChargerView, Snapshot, TimelineQuarter } from "../src/api";
import {
  CHEAP_STEPS,
  DEAR_STEPS,
  MID_COLOUR,
  applianceSpans,
  barsOf,
  lanesOf,
  priceColours,
  chargerSpans,
  goalAt,
  isQuiet,
  nowAndNext,
  plannableTonight,
  runProgress,
  savedOf,
} from "../src/overview-rules";

const NOW = "2026-12-08T12:00:00Z";
const END = "2026-12-09T12:00:00Z";
const a = (o: Partial<ApplianceView>): ApplianceView => ({
  id: "x", name: "X", kind: "washer", mode: "control", state: "idle", reason: null, by: null, done_by: null,
  planned_start: null, planned_finish: null, window_start: null, window_end: null, start_deadline: null,
  started_at: null, last_finished: null, cost_eur: null, cost_now_eur: null, solar_share: null, profile: null, ...o,
});
const snap = (o: Partial<Snapshot> = {}): Snapshot => ({ link: { state: "ok", zephyr_version: "1" }, now: NOW, horizon_end: END, appliances: [], ...o });

describe("timeline rows", () => {
  it("shows running, the chosen run, else the window", () => {
    expect(applianceSpans(snap(), a({ state: "running", started_at: "2026-12-08T11:00:00Z", planned_finish: "2026-12-08T18:00:00Z" }))).toEqual([
      { from: 0, to: 0.25, kind: "running" },
    ]);
    expect(applianceSpans(snap(), a({ state: "planned", planned_start: "2026-12-09T00:00:00Z", planned_finish: "2026-12-09T06:00:00Z" }))[0].kind).toBe("planned");
    expect(applianceSpans(snap(), a({ state: "planned", window_start: "2026-12-08T18:00:00Z", window_end: "2026-12-09T00:00:00Z" }))).toEqual([
      { from: 0.25, to: 0.5, kind: "window" },
    ]);
    expect(applianceSpans(snap(), a({ state: "idle" }))).toEqual([]);
  });

  it("colours the charger's blocks, the current one as charging", () => {
    const c = { state: "charging", mode: "plan", blocks: [{ start: "2026-12-08T11:00:00Z", end: "2026-12-08T13:00:00Z", power_w: 1 }, { start: "2026-12-09T00:00:00Z", end: "2026-12-09T03:00:00Z", power_w: 1 }] } as ChargerView;
    expect(chargerSpans(snap(), c).map((s) => s.kind)).toEqual(["running", "planned"]);
    expect(chargerSpans(snap(), { ...c, mode: "solar" }).map((s) => s.kind)).toEqual(["solar", "solar"]);
  });

  it("marks the next ready-by", () => {
    expect(goalAt(snap({ now: new Date(2026, 11, 8, 12).toISOString(), horizon_end: new Date(2026, 11, 9, 12).toISOString() }), "18:00")).toBeCloseTo(0.25);
    expect(goalAt(snap(), null)).toBeNull();
  });
});

describe("cards and the summary", () => {
  it("shows progress and what was saved", () => {
    const run = a({ state: "running", started_at: "2026-12-08T11:00:00Z", planned_finish: "2026-12-08T13:00:00Z" });
    expect(runProgress(run, Date.parse(NOW))).toBe(50);
    expect(runProgress(a({ state: "idle" }), Date.parse(NOW))).toBeNull();
    expect(savedOf(a({ cost_eur: 0.21, cost_now_eur: 0.35 }))).toBeCloseTo(0.14);
    expect(savedOf(a({ cost_eur: 0.21, cost_now_eur: 0.21 }))).toBeNull();
    expect(savedOf(a({ cost_eur: 0.21 }))).toBeNull();
  });

  it("folds quiet appliances, and plans tonight only those without a plan", () => {
    expect(isQuiet(a({ state: "idle" }))).toBe(true);
    expect(isQuiet(a({ state: "failed" }))).toBe(false);
    const d = snap({ appliances: [a({ id: "1", state: "idle" }), a({ id: "2", state: "planned" }), a({ id: "3", state: "idle", mode: "shadow" }), a({ id: "4", state: "failed" })] });
    expect(plannableTonight(d).map((x) => x.id)).toEqual(["1", "4"]);
  });

  it("names what runs now and what starts next", () => {
    const d = snap({
      appliances: [
        a({ id: "w", state: "running" }),
        a({ id: "late", state: "planned", planned_start: "2026-12-09T03:00:00Z" }),
        a({ id: "early", state: "planned", window_start: "2026-12-09T01:00:00Z" }),
      ],
    });
    const r = nowAndNext(d);
    expect(r.now?.id).toBe("w");
    expect(r.next?.id).toBe("early");
  });
});


describe("price chart (as in ZEPHYR)", () => {
  const quarter = (h: number, price: number | null): TimelineQuarter => ({
    start: new Date(Date.parse(NOW) + h * 3_600_000).toISOString(),
    price,
    solar_kw: 0,
  });

  it("colours per day: cheap ≥10 % below the mean, dear ≥10 % above, grey between, two steps", () => {
    // one UTC day: mean 0.25 → cheap ≤ 0.225, dear ≥ 0.275
    const q = [quarter(0, 0.1), quarter(1, 0.22), quarter(2, 0.25), quarter(3, 0.28), quarter(4, 0.4), quarter(5, 0.25), quarter(6, null)];
    expect(priceColours(q, "UTC")).toEqual([CHEAP_STEPS[1], CHEAP_STEPS[0], MID_COLOUR, DEAR_STEPS[0], DEAR_STEPS[1], MID_COLOUR, null]);
  });

  it("scales the bars from a zero line, below it for a negative price", () => {
    const d = snap({ timeline: [quarter(0, 0.3), quarter(1, -0.1), quarter(2, 0.2)] });
    const c = barsOf(d, "UTC")!;
    expect(c.bars).toHaveLength(3);
    expect(c.zero).toBeCloseTo(0.25);
    expect(c.bars[0].value).toBeCloseTo(0.75);
    expect(c.bars[1].value).toBeCloseTo(-0.25);
    expect(barsOf(snap(), "UTC")).toBeNull();
    expect(barsOf(snap({ timeline: [quarter(0, null)] }), "UTC")).toBeNull();
  });

  it("puts one lane per planned appliance or charger, with its times, sorted by start", () => {
    const d = snap({
      appliances: [
        a({ id: "v", name: "Vaatwasser", kind: "dishwasher", state: "planned", planned_start: "2026-12-09T01:15:00Z", planned_finish: "2026-12-09T03:15:00Z" }),
        a({ id: "d", name: "Droger", state: "idle" }),
        a({ id: "w", name: "Wasmachine", state: "planned", planned_start: "2026-12-09T10:00:00Z", planned_finish: "2026-12-09T11:00:00Z" }),
      ],
      chargers: [{ id: "c", name: "Laadpaal", state: "connected", mode: "plan", blocks: [{ start: "2026-12-09T00:00:00Z", end: "2026-12-09T02:00:00Z", power_w: 1 }, { start: "2026-12-09T04:00:00Z", end: "2026-12-09T06:00:00Z", power_w: 1 }] } as ChargerView],
    });
    const lanes = lanesOf(d);
    expect(lanes.map((l) => l.name)).toEqual(["Laadpaal", "Vaatwasser", "Wasmachine"]);
    expect(lanes[0].times).toEqual([
      { start: "2026-12-09T00:00:00.000Z", end: "2026-12-09T02:00:00.000Z" },
      { start: "2026-12-09T04:00:00.000Z", end: "2026-12-09T06:00:00.000Z" },
    ]);
    expect(lanes[2].alignEnd).toBe(true);
    expect(lanes[0].alignEnd).toBe(false);
  });
});

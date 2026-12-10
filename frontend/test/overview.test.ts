import { describe, expect, it } from "vitest";

import type { ApplianceView, ChargerView, Snapshot, TimelineQuarter } from "../src/api";
import {
  applianceSpans,
  bandOf,
  bestMoments,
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

const q = (h: number, price: number, solar = 0): TimelineQuarter => ({
  start: new Date(Date.parse(NOW) + h * 3_600_000).toISOString(), price, solar_kw: solar,
});

describe("price, solar and the best moments", () => {
  const timeline: TimelineQuarter[] = [];
  for (let i = 0; i < 96; i++) {
    const h = i / 4;
    const price = h >= 12 && h < 16 ? 0.1 : 0.3; // cheap 00:00–04:00 (UTC)
    const solar = h >= 20 && h < 24 ? 3 - Math.abs(22 - h) : 0; // peak 22 h after now
    timeline.push(q(h, price, solar));
  }

  it("scales price 0..1 and solar 0..1", () => {
    const band = bandOf(snap({ timeline }))!;
    expect(band.cells).toHaveLength(96);
    expect(Math.min(...band.cells.map((c) => c.price ?? 1))).toBe(0);
    expect(Math.max(...band.cells.map((c) => c.solar))).toBeCloseTo(1);
    expect(bandOf(snap())).toBeNull();
  });

  it("finds the cheapest three hours and the sunny stretch", () => {
    const best = bestMoments(snap({ timeline }));
    expect(best.cheapest?.start).toBe("2026-12-09T00:00:00.000Z");
    expect(best.cheapest?.value).toBeCloseTo(0.1);
    expect(best.solar?.value).toBeCloseTo(3);
    expect(best.solar!.from).toBeLessThan(22 / 24);
    expect(best.solar!.to).toBeGreaterThan(22 / 24);
    expect(bestMoments(snap())).toEqual({ cheapest: null, solar: null });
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

import { labelAlign } from "../src/timeline";

describe("best-moment labels", () => {
  it("stay inside the band near either end", () => {
    expect(labelAlign(0.05)).toBe("start");
    expect(labelAlign(0.5)).toBe("mid");
    expect(labelAlign(0.95)).toBe("end");
  });
});

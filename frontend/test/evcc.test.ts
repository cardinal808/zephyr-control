import { describe, expect, it } from "vitest";

import type { EvccView, Snapshot } from "../src/api";
import { windowText } from "../src/evcc";
import { evccChip, evccNotes, evccWindows } from "../src/evcc-rules";
import { lanesOf } from "../src/overview-rules";

const base: EvccView = {
  id: "e", name: "EVCC", state: "planned", reason: null, evcc_mode: "pv", connected: true, charging: false,
  power_w: 0, plan_time: null, blocks: [], planned_kwh: null, reported: true, battery_control: false,
  known_consumer: false, conflicts: null, feedback: null,
};
const e = (over: Partial<EvccView>): EvccView => ({ ...base, ...over });
const at = (h: number) => new Date(2026, 11, 12, h).toISOString();

describe("EVCC", () => {
  it("warns first: unreachable, then two controllers", () => {
    expect(evccChip(e({ state: "unreachable", battery_control: true })).key).toBe("evcc.state.unreachable");
    expect(evccChip(e({ battery_control: true })).tone).toBe("warn");
    expect(evccChip(e({ state: "solar", charging: true })).key).toBe("evcc.state.charging_solar");
    expect(evccChip(e({ state: "no_car" })).tone).toBe("neutral");
  });

  it("explains solar, two controllers and a missing loadpoint", () => {
    expect(evccNotes(e({ state: "solar", battery_control: true })).map((n) => n.key)).toEqual([
      "evcc.note.battery_control",
      "evcc.note.solar",
    ]);
    expect(evccNotes(e({ state: "unreachable", reason: "loadpoint_not_found" }))[0].key).toBe("evcc.note.loadpoint_not_found");
  });

  it("joins the plan into windows, with now for a running one", () => {
    const w = evccWindows(e({ blocks: [{ start: at(1), end: at(2), power_w: 11000 }, { start: at(2), end: at(4), power_w: 11000 }] }));
    expect(w).toEqual([{ start: at(1), end: at(4) }]);
    expect(windowText(w[0], Date.parse(at(3)), "nu")).toBe("nu – 04:00");
    expect(windowText(w[0], Date.parse(at(0)), "nu")).toBe("01:00 – 04:00");
  });

  it("gets a dashed lane on the timeline", () => {
    const d = { link: { state: "ok", zephyr_version: null }, now: at(0), horizon_end: at(24), appliances: [] } as unknown as Snapshot;
    const lanes = lanesOf({ ...d, evcc: [e({ blocks: [{ start: at(1), end: at(4) }] })] });
    expect(lanes).toHaveLength(1);
    expect(lanes[0].spans[0].kind).toBe("window");
  });
});

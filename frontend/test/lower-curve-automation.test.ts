import { describe, expect, it } from "vitest";

import type { ChargerView, ClimateView } from "../src/api";
import { chargerTone, chipKey, requestParts } from "../src/charger-rules";
import { climateChip, climateNote, isOffByControl } from "../src/climate-rules";
import type { PlanView } from "../src/zephyr/plan";
import { twoDays } from "../src/zephyr/plan-view";

const cl = { id: "c", name: "x", kind: "airco", control: "climate", state: "avoiding", mode: "plan", reason: "expensive", blocks: [] } as unknown as ClimateView;

describe("lowered at expensive moments", () => {
  it("says lowered, not off, and keeps the temperatures", () => {
    const c = { ...cl, lowered: { setpoint: 20, written: 18 } };
    expect(climateChip(c).key).toBe("climate.chip.lowering");
    expect(climateNote(c)?.key).toBe("climate.note.lowering");
    expect(isOffByControl(c)).toBe(false);
    expect(isOffByControl(cl)).toBe(true);
  });
  it("explains too warm when cooling", () => {
    expect(climateNote({ ...cl, state: "idle", reason: "too_warm" })?.key).toBe("climate.note.too_warm");
  });
});

describe("charger through the user's automation", () => {
  const ch = { id: "a", name: "L", state: "charging", mode: "plan", reason: null, blocks: [], control: "automation" } as unknown as ChargerView;
  it("shows what Control asks", () => {
    expect(requestParts({ ...ch, request: "charge", target_current: 10, target_phases: 3 })).toEqual({ key: "charger.request.charge", current: 10, phases: 3 });
    expect(requestParts({ ...ch, request: "solar" })?.key).toBe("charger.request.solar");
    expect(requestParts({ ...ch, control: "switch", request: "charge" })).toBeNull();
  });
  it("warns when the automation does not follow", () => {
    const c = { ...ch, reason: "automation_not_following" };
    expect(chipKey(c)).toBe("charger.state.not_following");
    expect(chargerTone(c)).toBe("warn");
  });
});

describe("plan view with more than two days", () => {
  const q = (d: number, h: number) => ({ start: new Date(Date.UTC(2026, 11, 14 + d, h)).toISOString() });
  const view = {
    quarters: [q(0, 12), q(1, 12), q(2, 12), q(3, 12)],
    blocks: [{ start: q(0, 12).start }, { start: q(2, 12).start }],
  } as unknown as PlanView;
  it("keeps today and tomorrow", () => {
    const v = twoDays(view, "UTC");
    expect(v.quarters).toHaveLength(2);
    expect(v.blocks).toHaveLength(1);
    expect(twoDays(view, "UTC")).toBe(v);
  });
  it("leaves a two-day view alone", () => {
    const two = { ...view, quarters: view.quarters.slice(0, 2) } as PlanView;
    expect(twoDays(two, "UTC")).toBe(two);
  });
});

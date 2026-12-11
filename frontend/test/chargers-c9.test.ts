import { describe, expect, it } from "vitest";

import type { ChargerView } from "../src/api";
import { chargerTone, chipKey, notesOf, titleOf, windowsOf, windowsText } from "../src/charger-rules";

const base = {
  id: "a", name: "Laadpunt 1", state: "charging", mode: "plan", reason: null, target_w: 3000, power_w: 3000,
  connected_at: null, ready_by: null, goal: 12, goal_unit: "kWh", charged_kwh: 1, remaining_kwh: 11,
  planned_kwh: 12, cost_eur: 2.1, reachable: true, blocks: [], continuous: false,
} as ChargerView;
const c = (over: Partial<ChargerView>): ChargerView => ({ ...base, ...over });
const at = (h: number, m = 0) => new Date(2026, 11, 11, h, m).toISOString();

describe("two chargers (C9)", () => {
  it("joins adjacent blocks into windows and writes them", () => {
    const w = windowsOf([
      { start: at(4), end: at(5), power_w: 3000 },
      { start: at(1), end: at(2), power_w: 3000 },
      { start: at(2), end: at(2, 30), power_w: 3000 },
    ]);
    expect(w).toEqual([
      { start: at(1), end: at(2, 30) },
      { start: at(4), end: at(5) },
    ]);
    expect(windowsText(w, "en")).toBe("01:00 – 02:30 en 04:00 – 05:00");
    expect(windowsText([], "en")).toBeNull();
  });

  it("names the card after the car", () => {
    expect(titleOf(c({ car: { id: "k", name: "Kia", soc: null } }))).toBe("Kia");
    expect(titleOf(c({}))).toBe("Laadpunt 1");
  });

  it("is neutral for the app, full or no car, and waiting for sun", () => {
    expect(chipKey(c({ control: "external", reason: "external_captain" }))).toBe("charger.state.external");
    expect(chipKey(c({ reason: "full_or_absent", state: "done" }))).toBe("charger.state.full_or_absent");
    expect(chipKey(c({ reason: "no_surplus", mode: "solar" }))).toBe("charger.state.wait_sun");
    expect(chargerTone(c({ reason: "full_or_absent" }))).toBe("neutral");
    expect(notesOf(c({ reason: "external_captain", control: "external" }))).toEqual([]);
  });

  it("explains the grid room going to the other charger", () => {
    const other = c({ id: "b", state: "charging" });
    expect(notesOf(c({ reason: "grid_limit" }), [other])[0].key).toBe("charger.reason.grid_limit_other");
    expect(notesOf(c({ reason: "grid_limit" }), [c({ id: "b", state: "idle" })])[0].key).toBe("charger.reason.grid_limit");
  });
});

describe("shadow mode", () => {
  it("shows the charger as shadow, but not one the app steers", () => {
    expect(chipKey(c({ shadow: true }))).toBe("charger.state.shadow");
    expect(chargerTone(c({ shadow: true }))).toBe("warn");
    expect(chipKey(c({ shadow: true, control: "external" }))).toBe("charger.state.external");
  });
});

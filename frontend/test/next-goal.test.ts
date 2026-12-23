import { describe, expect, it, vi } from "vitest";

import type { ChargerView } from "../src/api";
import { nextText } from "../src/charger";
import { setGoal } from "../src/charger-control";
import type { Hass } from "../src/types";

describe("volgende keer inpluggen en vaste laadstroom", () => {
  it("names what is set for the next session", () => {
    const c = {
      goal_unit: "kWh",
      next: { ready_by: null, goal: 10, not_before: null, fixed_current: 10 },
    } as unknown as ChargerView;
    expect(nextText(c, "nl", "nl")).toBe("Volgende keer: +10 kWh erbij · 10 A");
    expect(nextText({ ...c, next: null } as ChargerView, "nl", "nl")).toBe("");
  });

  it("sends a fixed current, back to automatic with null, and clears the next session", async () => {
    const callWS = vi.fn().mockResolvedValue(null);
    const hass = { states: {}, entities: {}, callWS } as unknown as Hass;
    const base = { type: "zephyr_control/charger_goal", charger_id: "c1" };
    await setGoal(hass, "c1", null, null, "kWh", undefined, { fixedCurrent: 10 });
    expect(callWS).toHaveBeenLastCalledWith({ ...base, fixed_current: 10 });
    await setGoal(hass, "c1", null, null, "kWh", undefined, { fixedCurrent: null });
    expect(callWS).toHaveBeenLastCalledWith({ ...base, fixed_current: null });
    await setGoal(hass, "c1", null, null, "kWh", undefined, { clearNext: true });
    expect(callWS).toHaveBeenLastCalledWith({ ...base, clear_next: true });
    await setGoal(hass, "c1", null, 12, "kWh");
    expect(callWS).toHaveBeenLastCalledWith({ ...base, goal: 12 });
  });
});

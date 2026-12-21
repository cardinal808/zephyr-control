import { describe, expect, it, vi } from "vitest";

import { setGoal } from "../src/charger-control";
import { dayLabel, dayOf, notBeforeOf } from "../src/ready-by";
import { t } from "../src/i18n";
import type { Hass } from "../src/types";

// Monday 21 December 2026, 17:30 local.
const NOW = new Date(2026, 11, 21, 17, 30).getTime();

describe("niet laden vóór", () => {
  it("is a local date and time today or tomorrow", () => {
    expect(notBeforeOf("19:00", "today", NOW)).toBe("2026-12-21T19:00");
    expect(notBeforeOf("06:00", "tomorrow", NOW)).toBe("2026-12-22T06:00");
  });

  it("reads back on its day", () => {
    expect(dayOf(new Date(2026, 11, 22, 6, 0).toISOString(), NOW)).toBe("tomorrow");
    expect(dayOf(new Date(2026, 11, 21, 19, 0).toISOString(), NOW)).toBe("today");
    expect(dayOf(null, NOW)).toBe("today");
  });

  it("names the day in the choice", () => {
    expect(t("nl", "charger.dialog.tomorrow", { date: dayLabel("tomorrow", "nl", NOW) })).toBe("Morgen (di 22 dec)");
  });

  it("is sent only when given; null clears it", async () => {
    const callWS = vi.fn().mockResolvedValue(null);
    const hass = { states: {}, entities: {}, callWS } as unknown as Hass;
    await setGoal(hass, "c1", null, 10, "kWh");
    expect(callWS).toHaveBeenLastCalledWith({ type: "zephyr_control/charger_goal", charger_id: "c1", goal: 10 });
    await setGoal(hass, "c1", null, null, "kWh", "2026-12-21T19:00");
    expect(callWS).toHaveBeenLastCalledWith({
      type: "zephyr_control/charger_goal",
      charger_id: "c1",
      not_before: "2026-12-21T19:00",
    });
    await setGoal(hass, "c1", null, null, "kWh", null);
    expect(callWS).toHaveBeenLastCalledWith({ type: "zephyr_control/charger_goal", charger_id: "c1", not_before: null });
  });
});

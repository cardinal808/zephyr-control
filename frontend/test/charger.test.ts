import { describe, expect, it, vi } from "vitest";

import type { ChargerView } from "../src/api";
import { setGoal, setMode } from "../src/charger-control";
import { chargerTone, chipKey, markOf, notesOf, progressOf, spansOf } from "../src/charger-rules";
import { nextDateOf, readyByText, ymdOf } from "../src/ready-by";
import { t } from "../src/i18n";
import type { Hass } from "../src/types";

const base: ChargerView = {
  id: "c1", name: "Laadpaal", state: "charging", mode: "plan", reason: null, target_w: 6900, power_w: 6850,
  connected_at: null, ready_by: null, goal: 18, goal_unit: "kWh", charged_kwh: 4.2, remaining_kwh: 13.8,
  planned_kwh: 13.8, cost_eur: 2.1, reachable: true, blocks: [], continuous: false,
};

describe("charger rules", () => {
  it("colours the chip and says solar only while charging on solar", () => {
    expect(chargerTone(base)).toBe("good");
    expect(chargerTone({ ...base, state: "blocked" })).toBe("bad");
    expect(chargerTone({ ...base, state: "idle" })).toBe("neutral");
    expect(chipKey({ ...base, mode: "solar" })).toBe("charger.state.solar");
    expect(chipKey(base)).toBe("charger.state.charging");
  });

  it("turns the reason, a plan without pauses and an unreachable goal into messages", () => {
    expect(notesOf({ ...base, reason: "grid_limit" })).toEqual([{ key: "charger.reason.grid_limit", tone: "warn" }]);
    expect(notesOf({ ...base, reason: "something_new" })).toEqual([]);
    expect(notesOf({ ...base, continuous: true, reachable: false }).map((n) => n.key)).toEqual([
      "charger.continuous",
      "charger.unreachable",
    ]);
    expect(notesOf({ ...base, state: "idle", continuous: true, reachable: false })).toEqual([]);
  });

  it("shows progress as charged of charged + remaining", () => {
    expect(progressOf(base)).toBe(23);
    expect(progressOf({ ...base, charged_kwh: null })).toBeNull();
    expect(progressOf({ ...base, charged_kwh: 0, remaining_kwh: 0 })).toBeNull();
  });

  it("places the plan's blocks and ready-by on the 24-hour bar", () => {
    const now = "2026-12-08T12:00:00Z";
    const end = "2026-12-09T12:00:00Z";
    const spans = spansOf(now, end, [
      { start: "2026-12-08T10:00:00Z", end: "2026-12-08T11:00:00Z", power_w: 1 },
      { start: "2026-12-09T00:00:00Z", end: "2026-12-09T03:00:00Z", power_w: 1 },
    ]);
    expect(spans).toHaveLength(1);
    expect(spans[0].from).toBeCloseTo(0.5);
    expect(markOf(now, end, "2026-12-09T06:00:00Z")).toBeCloseTo(0.75);
    expect(markOf(now, end, "2026-12-10T06:00:00Z")).toBeNull();
  });
});

describe("ready by with a date", () => {
  // Local times: the test runs in any time zone.
  const now = new Date(2026, 11, 17, 22, 0).getTime();
  const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).toISOString();

  it("lands a time alone on its next moment", () => {
    expect(nextDateOf("23:30", now)).toBe("2026-12-17");
    expect(nextDateOf("07:00", now)).toBe("2026-12-18");
    expect(nextDateOf("22:00", now)).toBe("2026-12-18");
    expect(ymdOf(at(19, 7))).toBe("2026-12-19");
  });

  it("shows the date only when ready by lies more than a day ahead", () => {
    const text = (lang: "en" | "nl", ready_by: string | null, locale: string) => {
      const r = readyByText({ ready_by, default_ready_by: "07:00" }, locale, now);
      return r ? t(lang, r.key, r.params) : null;
    };
    expect(text("en", at(18, 7), "en-GB")).toBe("Ready by 07:00");
    expect(text("en", null, "en-GB")).toBe("Ready by 07:00");
    expect(text("nl", at(20, 7), "nl-NL")).toMatch(
      /^Klaar op zo 20 dec\.? om 07:00$/,
    );
  });
});

describe("driving the charger", () => {
  const entities = {
    "select.mode": { entity_id: "select.mode", platform: "zephyr_control", translation_key: "charge_mode" },
    "time.ready": { entity_id: "time.ready", platform: "zephyr_control", translation_key: "ready_by" },
    "number.goal": { entity_id: "number.goal", platform: "zephyr_control", translation_key: "goal_kwh" },
  };

  it("uses Control's command when it has one", async () => {
    const callWS = vi.fn().mockResolvedValue(null);
    const callService = vi.fn();
    await setMode({ states: {}, entities, callWS, callService } as Hass, "c1", "now");
    expect(callWS).toHaveBeenCalledWith({ type: "zephyr_control/charger_mode", charger_id: "c1", mode: "now" });
    expect(callService).not.toHaveBeenCalled();
  });

  it("falls back to the entities while Control has no command", async () => {
    const callWS = vi.fn().mockRejectedValue({ code: "unknown_command", message: "Unknown command." });
    const callService = vi.fn().mockResolvedValue(null);
    const hass = { states: {}, entities, callWS, callService } as Hass;
    await setMode(hass, "c1", "solar");
    expect(callService).toHaveBeenCalledWith("select", "select_option", { entity_id: "select.mode", option: "solar" });
    await setGoal(hass, "c1", "07:00", 20, "kWh");
    expect(callService).toHaveBeenCalledWith("time", "set_value", { entity_id: "time.ready", time: "07:00:00" });
    expect(callService).toHaveBeenCalledWith("number", "set_value", { entity_id: "number.goal", value: 20 });
  });

  it("sends a date and time for one session, and only its time to the entity", async () => {
    const callWS = vi.fn().mockResolvedValue(null);
    await setGoal({ states: {}, entities, callWS } as Hass, "c1", "2026-12-20T07:30", null, "kWh");
    expect(callWS).toHaveBeenCalledWith({ type: "zephyr_control/charger_goal", charger_id: "c1", ready_by: "2026-12-20T07:30" });
    const old = vi.fn().mockRejectedValue({ code: "unknown_command", message: "Unknown command." });
    const callService = vi.fn().mockResolvedValue(null);
    await setGoal({ states: {}, entities, callWS: old, callService } as Hass, "c1", "2026-12-20T07:30", null, "kWh");
    expect(callService).toHaveBeenCalledWith("time", "set_value", { entity_id: "time.ready", time: "07:30:00" });
  });

  it("passes other errors on", async () => {
    const callWS = vi.fn().mockRejectedValue({ code: "no_session", message: "Geen auto" });
    await expect(setGoal({ states: {}, entities, callWS } as Hass, "c1", "07:00", null, "kWh")).rejects.toMatchObject({
      code: "no_session",
    });
  });
});

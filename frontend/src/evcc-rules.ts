// Rules of the EVCC card (OPDRACHT-control-ui-evcc, mock approved 12-12): EVCC steers the charger
// itself; Control only reports its plan to ZEPHYR. Pure functions, tested without a browser.
import type { EvccView } from "./api";
import { windowsOf } from "./charger-rules";

export type Tone = "good" | "info" | "neutral" | "warn" | "bad";

/** The chip: two controllers and unreachable first, then EVCC's own state. */
export function evccChip(e: EvccView): { key: string; tone: Tone } {
  if (e.state === "unreachable") return { key: "evcc.state.unreachable", tone: "bad" };
  if (e.battery_control) return { key: "evcc.state.two_controllers", tone: "warn" };
  if (e.charging && e.state === "solar") return { key: "evcc.state.charging_solar", tone: "good" };
  if (e.charging) return { key: "evcc.state.charging", tone: "good" };
  switch (e.state) {
    case "no_car":
      return { key: "evcc.state.no_car", tone: "neutral" };
    case "off":
      return { key: "evcc.state.off", tone: "neutral" };
    case "planned":
      return { key: "evcc.state.planned", tone: "info" };
    case "solar":
      return { key: "evcc.state.solar", tone: "neutral" };
    case "now":
      return { key: "evcc.state.now", tone: "info" };
  }
  return { key: "evcc.state.idle", tone: "neutral" };
}

/** EVCC's mode in words (off, now, minpv, pv); unknown modes as EVCC names them. */
export function evccModeKey(mode: string | null | undefined): string | null {
  return mode ? `evcc.mode.${mode}` : null;
}

/** The plan as windows (adjacent blocks joined). */
export function evccWindows(e: EvccView): { start: string; end: string }[] {
  return windowsOf((e.blocks ?? []).map((b) => ({ start: b.start, end: b.end, power_w: b.power_w ?? 0 })));
}

/** The warnings, in the order of the mock. */
export function evccNotes(e: EvccView): { key: string; tone: "info" | "warn" | "bad" }[] {
  const out: { key: string; tone: "info" | "warn" | "bad" }[] = [];
  if (e.state === "unreachable") {
    out.push({ key: e.reason === "loadpoint_not_found" ? "evcc.note.loadpoint_not_found" : "evcc.note.unreachable", tone: "bad" });
    return out;
  }
  if (e.battery_control) out.push({ key: "evcc.note.battery_control", tone: "warn" });
  if (e.state === "solar") out.push({ key: "evcc.note.solar", tone: "info" });
  if (e.reason === "no_fixed_blocks") out.push({ key: "evcc.note.no_fixed_blocks", tone: "info" });
  return out;
}

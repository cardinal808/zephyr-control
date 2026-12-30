// Rules of the climate cards (mock C6, approved 10-12): the chip, the note in plain words, the
// line under the name and the next block. Pure functions, so they are tested without a browser.
import type { ClimateView } from "./api";

export type Tone = "good" | "info" | "neutral" | "warn" | "bad";

export const BOOST_MODES = ["plan", "solar", "shadow", "off"] as const;

/** The chip: a text key and a tone. */
export function climateChip(c: ClimateView): { key: string; tone: Tone } {
  if (c.reason === "assumed_state") return { key: "climate.chip.assumed_state", tone: "warn" };
  if (c.state === "avoiding") return { key: c.lowered ? "climate.chip.lowering" : "climate.chip.avoiding", tone: "warn" };
  if (c.reason === "left_off") return { key: "climate.chip.left_off", tone: "warn" };
  if (c.state === "boosting") {
    if (c.control === "sg_ready") return { key: "climate.chip.sg_3", tone: "good" };
    if (c.control === "switch") return { key: "climate.chip.on", tone: "good" };
    return { key: "climate.chip.boosting", tone: "good" };
  }
  if (c.state === "blocked") return { key: "climate.chip.blocked", tone: "warn" };
  if (c.reason === "other_state") return { key: "climate.chip.other_state", tone: "warn" };
  if (c.reason === "other_captain") return { key: "climate.chip.other_captain", tone: "warn" };
  if (c.reason === "boost_limit") return { key: "climate.chip.boost_limit", tone: "neutral" };
  if (c.state === "off" || c.mode === "off") return { key: "climate.chip.off", tone: "neutral" };
  if (c.reason === "device_off") return { key: "climate.chip.device_off", tone: "neutral" };
  if (c.state === "shadow" || c.shadow) return { key: "climate.chip.shadow", tone: "warn" };
  if (c.state === "planned") return { key: "climate.chip.planned", tone: "info" };
  if (c.mode === "solar") return { key: "climate.chip.wait_sun", tone: "neutral" };
  return { key: "climate.chip.idle", tone: "neutral" };
}

/** The note on the card, or null. Params are filled in by the card. */
export function climateNote(c: ClimateView): { key: string; tone: "info" | "warn" | "bad" } | null {
  if (c.state === "avoiding") return { key: c.lowered ? "climate.note.lowering" : "climate.note.avoiding", tone: "info" };
  if (c.reason === "left_off") return { key: "climate.note.left_off", tone: "warn" };
  if (c.reason === "kept_changing") return { key: "climate.note.kept_changing", tone: "warn" };
  if (c.reason === "set_back") return { key: "climate.note.set_back", tone: "info" };
  if (c.state === "blocked") return { key: "climate.note.blocked", tone: "warn" };
  switch (c.reason) {
    case "other_state":
      return {
        key: c.control === "sg_ready" ? "climate.note.other_state_sg" : "climate.note.other_state_switch",
        tone: "warn",
      };
    case "other_captain":
      return { key: "climate.note.other_captain", tone: "warn" };
    case "device_off":
      return { key: c.kind === "airco" ? "climate.note.device_off_airco" : "climate.note.device_off", tone: "info" };
    case "waiting_device":
      return { key: "climate.note.waiting_device", tone: "info" };
    case "at_limit":
      return { key: "climate.note.at_limit", tone: "info" };
    case "grid_limit":
      return { key: "climate.note.grid_limit", tone: "warn" };
    case "no_zephyr":
      return { key: "climate.note.no_zephyr", tone: "bad" };
    case "assumed_state":
      return { key: "climate.note.assumed_state", tone: "warn" };
    case "boost_limit":
      return { key: "climate.note.boost_limit", tone: "info" };
    case "water_cold":
      return { key: "climate.note.water_cold", tone: "info" };
    case "no_zephyr_avoid":
      return { key: "climate.note.no_zephyr_avoid", tone: "info" };
    case "too_cold":
      return { key: "climate.note.too_cold", tone: "info" };
    case "too_warm":
      return { key: "climate.note.too_warm", tone: "info" };
  }
  if (c.mode === "solar" && c.state !== "boosting") return { key: "climate.note.solar", tone: "info" };
  return null;
}

/** The block that runs now or comes next, or null. */
export function nextBlock(c: ClimateView, nowIso: string): { start: string; end: string; now: boolean } | null {
  const now = Date.parse(nowIso);
  for (const b of [...c.blocks].sort((x, y) => x.start.localeCompare(y.start))) {
    const s = Date.parse(b.start);
    const e = Date.parse(b.end);
    if (e <= now) continue;
    return { start: b.start, end: b.end, now: s <= now };
  }
  return null;
}

/** The text key of the SG-ready state 1–4. */
export function sgKey(n: number): string {
  return `climate.sg.${n}`;
}

/** Off at expensive moments (C6d) is there once Control sends the setting. */
export function hasAvoid(c: ClimateView): boolean {
  return typeof c.avoid === "boolean";
}

/** The airco is off because of Control (now, or left off after the expensive moment). */
export function isOffByControl(c: ClimateView): boolean {
  return (c.state === "avoiding" && !c.lowered) || c.reason === "left_off";
}

/** Infrared: Home Assistant only assumes the state, so Control does not steer it (no controls). */
export function isAssumed(c: ClimateView): boolean {
  return c.reason === "assumed_state";
}

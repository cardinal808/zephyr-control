// Small rules of the EV charger card (mock C8, Laadpaal): chip colour, the message, progress, bar.
import type { ChargerBlock, ChargerView } from "./api";
import type { Tone } from "./appliances";

export const MODES = ["plan", "now", "solar", "off"] as const;

export function chargerTone(c: ChargerView): Tone {
  switch (c.state) {
    case "charging":
    case "done":
      return c.mode === "solar" && c.state === "charging" ? "info" : "good";
    case "connected":
      return "info";
    case "blocked":
      return "bad";
    default:
      return "neutral";
  }
}

/** The chip's text key: the state, but *Alleen zon* while charging on solar (mock). */
export function chipKey(c: ChargerView): string {
  if (c.mode === "solar" && (c.state === "charging" || c.state === "connected"))
    return "charger.state.solar";
  return `charger.state.${c.state}`;
}

export type NoteTone = "warn" | "info" | "bad";

export interface Note {
  key: string;
  tone: NoteTone;
}

const REASON_TONE: Record<string, NoteTone> = {
  grid_limit: "warn",
  no_headroom: "warn",
  other_captain: "warn",
  charger_smart_mode: "info",
  evcc_found: "info",
  plan_failed: "bad",
};

/** The messages under the mode buttons: the reason, a plan without pauses, not reachable. */
export function notesOf(c: ChargerView): Note[] {
  const out: Note[] = [];
  const reason = c.reason?.split(":")[0].trim();
  if (reason && reason in REASON_TONE)
    out.push({ key: `charger.reason.${reason}`, tone: REASON_TONE[reason] });
  if (c.continuous && c.state !== "idle")
    out.push({ key: "charger.continuous", tone: "info" });
  if (c.reachable === false && c.state !== "idle" && c.mode === "plan")
    out.push({ key: "charger.unreachable", tone: "bad" });
  return out;
}

/** Charged share of this session, 0..100, or null without the figures. */
export function progressOf(c: ChargerView): number | null {
  if (c.charged_kwh === null || c.remaining_kwh === null) return null;
  const total = c.charged_kwh + c.remaining_kwh;
  if (total <= 0) return c.charged_kwh > 0 ? 100 : null;
  return Math.round((100 * c.charged_kwh) / total);
}

/** kW with one decimal, from W. */
export function kw(watts: number | null, locale: string): string | null {
  if (watts === null || watts === undefined) return null;
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(watts / 1000)} kW`;
}

export function kwh(value: number | null, locale: string): string | null {
  if (value === null || value === undefined) return null;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} kWh`;
}

export interface Span {
  from: number;
  to: number;
}

/** The plan's blocks as fractions of [now, horizon_end]; blocks outside are left out. */
export function spansOf(nowIso: string, endIso: string, blocks: ChargerBlock[]): Span[] {
  const now = Date.parse(nowIso);
  const end = Date.parse(endIso);
  if (Number.isNaN(now) || Number.isNaN(end) || end <= now) return [];
  const at = (ms: number) => Math.min(1, Math.max(0, (ms - now) / (end - now)));
  const out: Span[] = [];
  for (const b of blocks) {
    const x = Date.parse(b.start);
    const y = Date.parse(b.end);
    if (Number.isNaN(x) || Number.isNaN(y) || y <= now || x >= end) continue;
    out.push({ from: at(x), to: at(y) });
  }
  return out;
}

/** Where *ready by* falls on the bar, or null outside it. */
export function markOf(nowIso: string, endIso: string, iso: string | null): number | null {
  if (!iso) return null;
  const now = Date.parse(nowIso);
  const end = Date.parse(endIso);
  const t = Date.parse(iso);
  if ([now, end, t].some(Number.isNaN) || t < now || t > end) return null;
  return (t - now) / (end - now);
}

/** HH:MM of an ISO time (local), for the time input and the session line. */
export function hhmmOf(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// Small rules of the EV charger card (mock C8, Laadpaal): chip colour, the message, progress, bar.
import type { ChargerBlock, ChargerView } from "./api";
import type { Tone } from "./appliances";
import { t, type Lang } from "./i18n";

export const MODES = ["plan", "now", "solar", "off"] as const;

export function chargerTone(c: ChargerView): Tone {
  if (c.shadow && c.control !== "external") return "warn";
  if (c.reason === "automation_not_following") return "warn";
  if (c.control === "external" || c.reason === "full_or_absent" || c.reason === "no_surplus") return "neutral";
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
  if (c.control === "external") return "charger.state.external";
  if (c.shadow) return "charger.state.shadow";
  if (c.reason === "automation_not_following") return "charger.state.not_following";
  if (c.reason === "full_or_absent") return "charger.state.full_or_absent";
  if (c.reason === "no_surplus") return "charger.state.wait_sun";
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
  no_surplus: "info",
  automation_not_following: "warn",
  full_or_absent: "info",
};

/** The messages under the mode buttons: the reason, a plan without pauses, not reachable.
 * `others` = other chargers in the snapshot: with one of them charging, a grid limit is explained
 * as the room going to the other charger and the house (C9). */
export function notesOf(c: ChargerView, others: ChargerView[] = []): Note[] {
  const out: Note[] = [];
  const reason = c.reason?.split(":")[0].trim();
  if (reason === "grid_limit" && others.some((o) => o.id !== c.id && o.state === "charging"))
    out.push({ key: "charger.reason.grid_limit_other", tone: "warn" });
  else if (reason && reason in REASON_TONE)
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

/** YYYY-MM-DD of a local date, for the date input. */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** YYYY-MM-DD of an ISO time (local), for the date input. */
export function ymdOf(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : ymd(d);
}

/** The date of the next moment at HH:MM after now: where a time alone lands (the default). */
export function nextDateOf(time: string, nowMs = Date.now()): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(nowMs);
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= nowMs) d.setDate(d.getDate() + 1);
  return ymd(d);
}

/** How far ahead *ready by* may be set (as Control allows). */
export const READY_BY_DAYS = 14;

/** *Ready by* of the session (or the default) as text: with the date when it lies more than a day
 * ahead, because a date was picked for this session. */
export function readyByText(
  lang: Lang,
  c: Pick<ChargerView, "ready_by" | "default_ready_by">,
  locale: string,
  nowMs = Date.now(),
): string | null {
  const time = hhmmOf(c.ready_by) ?? c.default_ready_by ?? null;
  if (!time) return null;
  const at = c.ready_by ? Date.parse(c.ready_by) : NaN;
  if (!Number.isNaN(at) && at - nowMs > 24 * 3600 * 1000) {
    const date = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(at);
    return t(lang, "charger.ready_on", { date, time });
  }
  return t(lang, "charger.ready_by", { time });
}

/** HH:MM of an ISO time (local), for the time input and the session line. */
export function hhmmOf(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Adjacent blocks as one window, in time order. */
export function windowsOf(blocks: ChargerBlock[]): { start: string; end: string }[] {
  const out: { start: string; end: string }[] = [];
  for (const b of [...blocks].sort((x, y) => x.start.localeCompare(y.start))) {
    const last = out[out.length - 1];
    if (last && Date.parse(b.start) <= Date.parse(last.end)) {
      if (Date.parse(b.end) > Date.parse(last.end)) last.end = b.end;
    } else out.push({ start: b.start, end: b.end });
  }
  return out;
}

/** "01:00 – 02:30 en 04:00 – 05:00": the windows as a sentence, with `and` in the user's language. */
export function windowsText(windows: { start: string; end: string }[], and: string): string | null {
  if (!windows.length) return null;
  const parts = windows.map((w) => `${hhmmOf(w.start)} – ${hhmmOf(w.end)}`);
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} ${and} ${parts[parts.length - 1]}`;
}

/** The car's name as the card title, else the charger's. */
export function titleOf(c: ChargerView): string {
  return c.car?.name ?? c.name;
}

/** What Control asks of the user's own automation: "laden · 10 A · 3 fasen", "zon" or "niets". */
export function requestParts(c: ChargerView): { key: string; current: number | null; phases: number | null } | null {
  if (c.control !== "automation" || !c.request) return null;
  if (c.request === "charge")
    return { key: "charger.request.charge", current: c.target_current ?? null, phases: c.target_phases ?? null };
  return { key: `charger.request.${c.request}`, current: null, phases: null };
}

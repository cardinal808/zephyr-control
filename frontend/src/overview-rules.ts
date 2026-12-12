// Rules of the overview (mock C8, Overzicht): the summary tiles, the rows of the 24-hour timeline,
// the price and solar band with the best moments, progress of what runs, and what was saved.
import type { ApplianceView, ChargerView, ClimateView, Snapshot, TimelineQuarter } from "./api";

const QUARTER_MS = 15 * 60_000;

export interface Span {
  from: number;
  to: number;
  kind: "running" | "planned" | "window" | "solar" | "avoid";
}

/** A fraction 0..1 of [now, horizon_end] for a time, or null when the times are unusable. */
export function scale(nowIso: string, endIso: string): ((iso: string | null) => number | null) | null {
  const now = Date.parse(nowIso);
  const end = Date.parse(endIso);
  if (Number.isNaN(now) || Number.isNaN(end) || end <= now) return null;
  return (iso) => {
    if (!iso) return null;
    const t = Date.parse(iso);
    if (Number.isNaN(t)) return null;
    return Math.min(1, Math.max(0, (t - now) / (end - now)));
  };
}

function span(at: (iso: string | null) => number | null, a: string | null, b: string | null, kind: Span["kind"]): Span | null {
  const x = at(a);
  const y = at(b);
  if (x === null || y === null || y <= x) return null;
  return { from: x, to: y, kind };
}

/** The row of an appliance: running (green), the chosen run (blue) or the window (light blue). */
export function applianceSpans(d: Snapshot, a: ApplianceView): Span[] {
  const at = scale(d.now, d.horizon_end);
  if (!at) return [];
  if (a.state === "running" || a.state === "starting") {
    const s = span(at, a.started_at ?? d.now, a.planned_finish, "running");
    return s ? [s] : [];
  }
  if (!["planned", "waiting", "shadow"].includes(a.state)) return [];
  const run = span(at, a.planned_start, a.planned_finish, "planned");
  if (run) return [run];
  const win = span(at, a.window_start, a.window_end, "window");
  return win ? [win] : [];
}

/** The row of the EV charger: the plan's blocks (yellow on *solar only*), and *charging* now. */
export function chargerSpans(d: Snapshot, c: ChargerView): Span[] {
  const at = scale(d.now, d.horizon_end);
  if (!at) return [];
  const out: Span[] = [];
  if (c.control === "external") {
    // The app's window, not ZEPHYR's plan: drawn lighter (C9).
    const w = c.external_window;
    const s = w ? span(at, w.start, w.end, "window") : null;
    return s ? [s] : [];
  }
  for (const b of c.blocks) {
    const s = span(at, b.start, b.end, c.mode === "solar" ? "solar" : "planned");
    if (s) out.push(s.from === 0 && c.state === "charging" ? { ...s, kind: c.mode === "solar" ? "solar" : "running" } : s);
  }
  return out;
}

/** The boost blocks of a climate: the one running now green, the rest planned. */
export function climateSpans(d: Snapshot, c: ClimateView): Span[] {
  const at = scale(d.now, d.horizon_end);
  if (!at || c.mode === "off") return [];
  const out: Span[] = [];
  for (const b of c.blocks) {
    const s = span(at, b.start, b.end, "planned");
    if (s) out.push(s.from === 0 && c.state === "boosting" ? { ...s, kind: "running" } : s);
  }
  // C6d: off at an expensive moment, drawn striped.
  for (const b of c.avoid ? (c.avoid_blocks ?? []) : []) {
    const s = span(at, b.start, b.end, "avoid");
    if (s) out.push(s);
  }
  return out.sort((x, y) => x.from - y.from);
}

/** Where *ready by* falls (the next HH:MM, or an ISO time), or null outside the bar. */
export function goalAt(d: Snapshot, value: string | null | undefined): number | null {
  if (!value) return null;
  const at = scale(d.now, d.horizon_end);
  if (!at) return null;
  let iso: string | null = value;
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (m) {
    const t = new Date(Date.parse(d.now));
    t.setHours(Number(m[1]), Number(m[2]), 0, 0);
    if (t.getTime() < Date.parse(d.now)) t.setDate(t.getDate() + 1);
    iso = t.toISOString();
  }
  const x = at(iso);
  return x === null || x <= 0 || x >= 1 ? null : x;
}

/** Share 0..100 of a running appliance, from its start and planned finish. */
export function runProgress(a: ApplianceView, nowMs: number): number | null {
  if (a.state !== "running") return null;
  const s = a.started_at ? Date.parse(a.started_at) : NaN;
  const f = a.planned_finish ? Date.parse(a.planned_finish) : NaN;
  if (Number.isNaN(s) || Number.isNaN(f) || f <= s) return null;
  return Math.round(Math.min(100, Math.max(0, (100 * (nowMs - s)) / (f - s))));
}

/** Minutes until the planned finish, or null. */
export function minutesTo(iso: string | null, nowMs: number): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t) || t <= nowMs) return null;
  return Math.ceil((t - nowMs) / 60_000);
}

/** Saved by planning instead of starting now, or null without both costs. */
export function savedOf(a: ApplianceView): number | null {
  if (a.cost_eur === null || a.cost_now_eur === null) return null;
  const s = a.cost_now_eur - a.cost_eur;
  return s > 0.005 ? s : null;
}

/** Collapsed to one line (mock): nothing planned and nothing to tell. */
export function isQuiet(a: ApplianceView): boolean {
  return (a.state === "idle" || a.state === "done") && !a.reason;
}

/** The appliances *Alles voor vannacht plannen* plans: in control mode and with nothing planned. */
export function plannableTonight(d: Snapshot): ApplianceView[] {
  return d.appliances.filter((a) => a.mode === "control" && ["idle", "done", "failed"].includes(a.state));
}

/** The summary's *Nu* and *Volgende*: what runs now (first), and the next planned start. */
export function nowAndNext(d: Snapshot): { now: ApplianceView | null; next: ApplianceView | null } {
  const now = d.appliances.find((a) => a.state === "running" || a.state === "starting") ?? null;
  const planned = d.appliances
    .filter((a) => ["planned", "waiting"].includes(a.state) && (a.planned_start || a.window_start))
    .sort((x, y) => Date.parse(x.planned_start ?? x.window_start!) - Date.parse(y.planned_start ?? y.window_start!));
  return { now, next: planned[0] ?? null };
}

// --- The price chart (mock *Prijsgrafiek zoals ZEPHYR*) ---

/**
 * Price colours and their rule, from the ZEPHYR panel (frontend/src/plan.ts: `priceBands`,
 * `CHEAP_STEPS`, `DEAR_STEPS`): per calendar day, a quarter at least 10 % of the mean below the
 * mean is cheap, at least 10 % above it dear, the rest normal (grey). Two steps per side: light up
 * to halfway to the day's extreme, deep beyond.
 */
export const CHEAP_STEPS = ["#65A982", "#238B57"] as const;
export const DEAR_STEPS = ["#D77979", "#C74747"] as const;
export const MID_COLOUR = "#858B89";
const PRICE_BAND = 0.1;

function dayKey(iso: string, timeZone: string | undefined): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function priceColours(q: TimelineQuarter[], timeZone?: string): (string | null)[] {
  const days = new Map<string, number[]>();
  for (const x of q) {
    if (x.price === null || x.price === undefined) continue;
    const k = dayKey(x.start, timeZone);
    const list = days.get(k);
    if (list) list.push(x.price);
    else days.set(k, [x.price]);
  }
  const stats = new Map(
    [...days].map(([k, v]) => [k, { mean: v.reduce((a, b) => a + b, 0) / v.length, lo: Math.min(...v), hi: Math.max(...v) }]),
  );
  return q.map((x) => {
    if (x.price === null || x.price === undefined) return null;
    const d = stats.get(dayKey(x.start, timeZone));
    if (!d || d.mean <= 0) return MID_COLOUR;
    const step = Math.abs(d.mean) * PRICE_BAND;
    const low = d.mean - step;
    const high = d.mean + step;
    if (x.price <= low) {
      const k = d.lo < low ? (low - x.price) / (low - d.lo) : 1;
      return CHEAP_STEPS[k < 0.5 ? 0 : 1];
    }
    if (x.price >= high) {
      const k = d.hi > high ? (x.price - high) / (d.hi - high) : 1;
      return DEAR_STEPS[k < 0.5 ? 0 : 1];
    }
    return MID_COLOUR;
  });
}

export interface Bar {
  from: number;
  width: number;
  /** 0..1 of the chart height, measured from the zero line (negative = below it). */
  value: number;
  colour: string | null;
  start: string;
  price: number | null;
}

/** The bars of the chart, and where the zero line sits (0..1 from the bottom). */
export function barsOf(d: Snapshot, timeZone?: string): { bars: Bar[]; zero: number } | null {
  const q = (d.timeline ?? []).filter((x) => !Number.isNaN(Date.parse(x.start)));
  const at = scale(d.now, d.horizon_end);
  if (!at || !q.some((x) => x.price !== null && x.price !== undefined)) return null;
  const prices = q.map((x) => x.price).filter((p): p is number => p !== null && p !== undefined);
  const lo = Math.min(0, ...prices);
  const hi = Math.max(0.01, ...prices);
  const span = hi - lo;
  const colours = priceColours(q, timeZone);
  const bars: Bar[] = [];
  q.forEach((x, i) => {
    const start = Date.parse(x.start);
    const from = at(x.start);
    const to = at(new Date(start + QUARTER_MS).toISOString());
    if (from === null || to === null || to <= from) return;
    bars.push({
      from,
      width: to - from,
      value: x.price === null || x.price === undefined ? 0 : x.price / span,
      colour: colours[i],
      start: x.start,
      price: x.price ?? null,
    });
  });
  return bars.length ? { bars, zero: -lo / span } : null;
}

export interface Lane {
  id: string;
  name: string;
  kind: string;
  spans: Span[];
  /** The times as written on the label, e.g. "00:00 – 02:00, 04:00 – 06:00". */
  times: { start: string; end: string }[];
  /** Put the label against the last block's end (near the right edge) instead of the first's start. */
  alignEnd: boolean;
}

/** One lane above the chart per appliance or charger with something planned or running. */
export function lanesOf(d: Snapshot): Lane[] {
  const at = scale(d.now, d.horizon_end);
  if (!at) return [];
  const now = Date.parse(d.now);
  const end = Date.parse(d.horizon_end);
  const iso = (f: number) => new Date(Math.round((now + f * (end - now)) / 60_000) * 60_000).toISOString();
  const lane = (id: string, name: string, kind: string, raw: Span[]): Lane | null => {
    if (!raw.length) return null;
    // Adjacent blocks of the same kind as one span: 01:00 – 05:00, not 01:00 – 03:00, 03:00 – 05:00.
    const spans: Span[] = [];
    for (const s of [...raw].sort((x, y) => x.from - y.from)) {
      const last = spans[spans.length - 1];
      if (last && last.kind === s.kind && s.from - last.to < 1e-6) last.to = Math.max(last.to, s.to);
      else spans.push({ ...s });
    }
    return {
      id,
      name,
      kind,
      spans,
      times: spans.map((s) => ({ start: iso(s.from), end: iso(s.to) })),
      alignEnd: spans[0].from > 0.7,
    };
  };
  const out: Lane[] = [];
  for (const a of d.appliances) {
    const l = lane(a.id, a.name, a.kind ?? "washer", applianceSpans(d, a));
    if (l) out.push(l);
  }
  for (const c of d.chargers ?? []) {
    const l = lane(c.id, c.car?.name ?? c.name, "charger", chargerSpans(d, c));
    if (l) out.push(l);
  }
  // EVCC's plan, not ZEPHYR's: drawn like the app's window (dashed).
  for (const e of d.evcc ?? []) {
    const at = scale(d.now, d.horizon_end);
    const spans: Span[] = [];
    for (const b of at ? e.blocks ?? [] : []) {
      const s = span(at!, b.start, b.end, "window");
      if (s) spans.push(s);
    }
    const l = lane(e.id, e.name, "charger", spans);
    if (l) out.push(l);
  }
  for (const c of d.climates ?? []) {
    const l = lane(c.id, c.name, c.kind, climateSpans(d, c));
    if (l) out.push(l);
  }
  return out.sort((x, y) => x.spans[0].from - y.spans[0].from);
}

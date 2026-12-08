// Rules of the overview (mock C8, Overzicht): the summary tiles, the rows of the 24-hour timeline,
// the price and solar band with the best moments, progress of what runs, and what was saved.
import type { ApplianceView, ChargerView, Snapshot, TimelineQuarter } from "./api";

const QUARTER_MS = 15 * 60_000;

export interface Span {
  from: number;
  to: number;
  kind: "running" | "planned" | "window" | "solar";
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
  for (const b of c.blocks) {
    const s = span(at, b.start, b.end, c.mode === "solar" ? "solar" : "planned");
    if (s) out.push(s.from === 0 && c.state === "charging" ? { ...s, kind: c.mode === "solar" ? "solar" : "running" } : s);
  }
  return out;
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

export interface Band {
  /** Per quarter: start fraction, width, price 0..1 (cheap..dear), solar 0..1. */
  cells: { from: number; width: number; price: number | null; solar: number }[];
}

export function bandOf(d: Snapshot): Band | null {
  const q = d.timeline ?? [];
  const at = scale(d.now, d.horizon_end);
  if (!q.length || !at) return null;
  const prices = q.map((x) => x.price).filter((p): p is number => p !== null && p !== undefined);
  const lo = prices.length ? Math.min(...prices) : 0;
  const hi = prices.length ? Math.max(...prices) : 0;
  const top = Math.max(0.001, ...q.map((x) => x.solar_kw ?? 0));
  const cells = [];
  for (const x of q) {
    const start = Date.parse(x.start);
    if (Number.isNaN(start)) continue;
    const from = at(x.start);
    const to = at(new Date(start + QUARTER_MS).toISOString());
    if (from === null || to === null || to <= from) continue;
    cells.push({
      from,
      width: to - from,
      price: x.price === null || x.price === undefined || hi === lo ? (x.price == null ? null : 0.5) : (x.price - lo) / (hi - lo),
      solar: Math.max(0, (x.solar_kw ?? 0) / top),
    });
  }
  return cells.length ? { cells } : null;
}

export interface Moment {
  from: number;
  to: number;
  start: string;
  end: string;
  value: number;
}

/**
 * The best moments when nothing is planned (mock *Overzicht zonder plan*): the cheapest run of
 * `hours` consecutive hours (lowest mean price), and the stretch with solar above a third of the
 * peak around the peak. Null without data.
 */
export function bestMoments(
  d: Snapshot,
  hours = 3,
): { cheapest: Moment | null; solar: Moment | null } {
  const q = (d.timeline ?? []).filter((x) => !Number.isNaN(Date.parse(x.start)));
  const at = scale(d.now, d.horizon_end);
  if (!q.length || !at) return { cheapest: null, solar: null };
  const end = (x: TimelineQuarter) => new Date(Date.parse(x.start) + QUARTER_MS).toISOString();
  const n = Math.max(1, Math.round(hours * 4));
  let cheapest: Moment | null = null;
  for (let i = 0; i + n <= q.length; i++) {
    const part = q.slice(i, i + n);
    if (part.some((x) => x.price === null || x.price === undefined)) continue;
    const mean = part.reduce((s, x) => s + (x.price as number), 0) / n;
    if (!cheapest || mean < cheapest.value - 1e-9)
      cheapest = { from: at(part[0].start)!, to: at(end(part[n - 1]))!, start: part[0].start, end: end(part[n - 1]), value: mean };
  }
  let peak = -1;
  for (let i = 0; i < q.length; i++) if ((q[i].solar_kw ?? 0) > (peak < 0 ? 0 : (q[peak].solar_kw ?? 0))) peak = i;
  let solar: Moment | null = null;
  if (peak >= 0 && (q[peak].solar_kw ?? 0) > 0.2) {
    const limit = (q[peak].solar_kw ?? 0) / 3;
    let a = peak;
    let b = peak;
    while (a > 0 && (q[a - 1].solar_kw ?? 0) >= limit) a--;
    while (b < q.length - 1 && (q[b + 1].solar_kw ?? 0) >= limit) b++;
    solar = { from: at(q[a].start)!, to: at(end(q[b]))!, start: q[a].start, end: end(q[b]), value: q[peak].solar_kw ?? 0 };
  }
  return { cheapest, solar };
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

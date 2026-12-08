// The 24-hour bar of a card (mock C8): the run (or the window ZEPHYR may use), the goal *ready by*,
// and a few clock labels. Positions are fractions 0..1 of [now, horizon_end].

export interface BarSpan {
  from: number;
  to: number;
}

export interface BarView {
  /** The chosen run (solid) or, without a chosen start, the window (light). */
  span: BarSpan | null;
  window: boolean;
  /** The next *ready by* inside the horizon, or null. */
  goal: number | null;
  /** Clock labels on whole 6-hour marks. */
  ticks: { at: number; ms: number }[];
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** The next HH:MM at or after `fromMs` (local time). */
export function nextClock(hhmm: string, fromMs: number): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  if (!m) return null;
  const d = new Date(fromMs);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (d.getTime() < fromMs) d.setDate(d.getDate() + 1);
  return d.getTime();
}

export function barOf(
  nowIso: string,
  endIso: string,
  start: string | null,
  finish: string | null,
  windowStart: string | null,
  windowEnd: string | null,
  doneBy: string | null,
): BarView | null {
  const now = Date.parse(nowIso);
  const end = Date.parse(endIso);
  if (Number.isNaN(now) || Number.isNaN(end) || end <= now) return null;
  const at = (ms: number) => (ms - now) / (end - now);
  const span = (a: string | null, b: string | null): BarSpan | null => {
    const x = a ? Date.parse(a) : NaN;
    const y = b ? Date.parse(b) : NaN;
    if (Number.isNaN(x) || Number.isNaN(y) || y <= now || x >= end) return null;
    return { from: clamp(at(x)), to: clamp(at(y)) };
  };
  const run = span(start, finish);
  const window = run ? null : span(windowStart, windowEnd);
  if (!run && !window) return null;
  const goalMs = doneBy ? nextClock(doneBy, now) : null;
  const goal = goalMs !== null && goalMs <= end ? at(goalMs) : null;
  const ticks: { at: number; ms: number }[] = [];
  const t = new Date(now);
  t.setMinutes(0, 0, 0);
  t.setHours(Math.ceil((t.getHours() + 1) / 6) * 6);
  for (let ms = t.getTime(); ms < end; ms += 6 * 3_600_000) {
    const x = at(ms);
    if (x > 0.08 && x < 0.92) ticks.push({ at: x, ms });
  }
  return { span: run ?? window, window: !run, goal, ticks };
}

// *Ready by* with a date (a later day for one session): the date input and the session line.
// Its own module, loaded with the charger tab: no i18n here and none in charger-rules.ts, so the
// built bundle keeps its order.
import type { ChargerView } from "./api";
import { hhmmOf } from "./charger-rules";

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

/** *Ready by* of the session (or the default) as a text key with its values, for `t()`: with the
 * date when it lies more than a day ahead, because a date was picked for this session. */
export function readyByText(
  c: Pick<ChargerView, "ready_by" | "default_ready_by">,
  locale: string,
  nowMs = Date.now(),
): { key: string; params: Record<string, string> } | null {
  const time = hhmmOf(c.ready_by) ?? c.default_ready_by ?? null;
  if (!time) return null;
  const at = c.ready_by ? Date.parse(c.ready_by) : NaN;
  if (!Number.isNaN(at) && at - nowMs > 24 * 3600 * 1000) {
    const date = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(at);
    return { key: "charger.ready_on", params: { date, time } };
  }
  return { key: "charger.ready_by", params: { time } };
}

export type Day = "today" | "tomorrow";

/** *Not before* as the panel sends it: HH:MM today or tomorrow, local (`YYYY-MM-DDTHH:MM`). */
export function notBeforeOf(time: string, day: Day, nowMs = Date.now()): string {
  const d = new Date(nowMs);
  if (day === "tomorrow") d.setDate(d.getDate() + 1);
  return `${ymd(d)}T${time}`;
}

/** The day of a saved *not before*: tomorrow when its date is after today. */
export function dayOf(iso: string | null | undefined, nowMs = Date.now()): Day {
  const date = ymdOf(iso ?? null);
  return date !== null && date > ymd(new Date(nowMs)) ? "tomorrow" : "today";
}

/** Today's or tomorrow's date, short with the weekday (*ma 21 dec*). */
export function dayLabel(day: Day, locale: string, nowMs = Date.now()): string {
  const d = new Date(nowMs);
  if (day === "tomorrow") d.setDate(d.getDate() + 1);
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(d);
}

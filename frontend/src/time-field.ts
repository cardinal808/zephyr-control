// A time of day the user types. In Dutch always 24 hours (14:30), whatever the browser or the
// computer's own language: a native <input type="time"> follows those and may show AM/PM. In
// English the browser's own time picker (AM/PM is fine there).

import { html, type TemplateResult } from "lit";

import type { Lang } from "./i18n";

/** "1430", "14.30", "9:5", "14:30:00" → "14:30"; "" for empty; null for anything that is not a time. */
export function normalizeTime(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  const m = /^(\d{1,2})(?:[:.h ]?(\d{2}))?(?::\d{2})?$/.exec(s) ?? /^(\d{1,2})[:.](\d)$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Use the 24-hour text field (Dutch), or the browser's time picker (English). */
export function uses24h(lang: Lang | string): boolean {
  return !String(lang).toLowerCase().startsWith("en");
}

/**
 * A time field. *onValue* gets "HH:MM" (or "" when emptied) once the user is done; a text that is
 * not a time is marked as invalid and not passed on.
 */
export function timeField(
  lang: Lang | string,
  value: string,
  onValue: (value: string) => void,
  opts: { name?: string; required?: boolean; invalid?: string } = {},
): TemplateResult {
  if (!uses24h(lang)) {
    return html`<input
      type="time"
      name=${opts.name ?? ""}
      ?required=${Boolean(opts.required)}
      .value=${value}
      @change=${(e: Event) => onValue((e.target as HTMLInputElement).value)}
    />`;
  }
  return html`<input
    type="text"
    class="time24"
    style="width: 7ch; text-align: center; font-variant-numeric: tabular-nums"
    inputmode="numeric"
    autocomplete="off"
    maxlength="5"
    placeholder="uu:mm"
    name=${opts.name ?? ""}
    ?required=${Boolean(opts.required)}
    .value=${value}
    @change=${(e: Event) => {
      const el = e.target as HTMLInputElement;
      const t = normalizeTime(el.value);
      if (t === null) {
        el.setCustomValidity(opts.invalid ?? "Gebruik uu:mm, bijvoorbeeld 07:30 of 23:00.");
        el.reportValidity();
        return;
      }
      el.setCustomValidity("");
      el.value = t;
      onValue(t);
    }}
  />`;
}

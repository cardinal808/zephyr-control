// Times and money in the user's notation (like the ZEPHYR panel: € 0,21 / €0.21).

/** Dutch (and any language but English) always on 24 hours; English as its locale does (AM/PM is fine). */
function hours(locale: string): Intl.DateTimeFormatOptions {
  return locale.toLowerCase().startsWith("en") ? {} : { hourCycle: "h23" };
}

/** HH:MM, with the weekday when it is not today; null for no or a bad time. */
export function clock(iso: string | null, locale: string, nowMs = Date.now()): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const sameDay = d.toDateString() === new Date(nowMs).toDateString();
  return new Intl.DateTimeFormat(locale, {
    ...(sameDay ? {} : { weekday: "short" }),
    hour: "2-digit",
    minute: "2-digit",
    ...hours(locale),
  }).format(d);
}

/** HH:MM without the weekday, for the bar's labels. */
export function hhmm(ms: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", ...hours(locale) }).format(
    new Date(ms),
  );
}

export function number(value: number, locale: string, digits: number): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Money: two decimals, true minus sign. */
export function euro(value: number, locale: string): string {
  const text = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return value < 0 ? "−" + text : text;
}

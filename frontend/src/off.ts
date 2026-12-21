// Test switch for a browser that hangs or flickers (OPDRACHT-control-ui-chrome-vastloper-preventie):
// `?zephyr_control_off=chart,log` leaves those parts out, so a user finds the part that does it
// in a few minutes. `all` leaves every part out. Unknown names are ignored.

export const PARTS = [
  "summary",
  "chart",
  "charge",
  "ready",
  "climate",
  "log",
  "live",
  "planview",
  "hass",
] as const;
export type Part = (typeof PARTS)[number];

/** The parts switched off by the address, in a fixed order. */
export function offParts(search: string): Part[] {
  const value = new URLSearchParams(search).get("zephyr_control_off");
  if (!value) return [];
  const asked = new Set(value.split(",").map((s) => s.trim().toLowerCase()));
  return asked.has("all") ? [...PARTS] : PARTS.filter((p) => asked.has(p));
}

export function currentOff(): Part[] {
  try {
    return offParts(window.location.search);
  } catch {
    return [];
  }
}

// Small rules of the appliance cards: chip colour, which buttons, the reason code, minutes left.

/** good / warn / bad / info / neutral: the colour of the state chip. */
export type Tone = "good" | "warn" | "bad" | "info" | "neutral";

export type ButtonKey = "plan" | "start_now" | "cancel";


export function toneOf(state: string): Tone {
  switch (state) {
    case "running":
    case "done":
      return "good";
    case "planned":
      return "info";
    case "waiting":
    case "starting":
    case "shadow":
      return "warn";
    case "failed":
      return "bad";
    default:
      return "neutral";
  }
}

/** Which buttons the card shows, in order; the first idle one is the main button. */
export function actionsOf(state: string): ButtonKey[] {
  switch (state) {
    case "planned":
      return ["plan", "start_now", "cancel"];
    case "waiting":
    case "starting":
    case "shadow":
      return ["start_now", "cancel"];
    case "running":
      return [];
    default:
      return ["plan", "start_now"];
  }
}

/** Whole minutes from now until an ISO time; null when unknown or past. */
export function minutesLeft(iso: string | null, nowMs: number): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t) || t <= nowMs) return null;
  return Math.ceil((t - nowMs) / 60_000);
}

const REASONS = new Set([
  "remote_start_off",
  "door_open",
  "unavailable",
  "start_unavailable",
  "start_refused",
  "unconfirmed",
  "not_ready",
  "too_late",
  "not_running",
]);

/** The known code in a reason (a failure reads e.g. "not_ready: remote_start_off"); the detail wins. */
export function reasonKey(reason: string | null): string | null {
  if (!reason) return null;
  const parts = reason.split(":").map((p) => p.trim());
  for (const p of parts.reverse()) if (REASONS.has(p)) return p;
  return null;
}

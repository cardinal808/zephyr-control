// The appliances of Control, read from its own entities until Control has a websocket API
// (OPDRACHT-control-api-panel).
import type { Hass, HassEntityState } from "./types";

export const DOMAIN = "zephyr_control";

/** good / warn / bad / info / neutral: the colour of the state chip. */
export type Tone = "good" | "warn" | "bad" | "info" | "neutral";

export type ButtonKey = "plan" | "start_now" | "cancel";

export interface ApplianceRow {
  entityId: string;
  name: string;
  kind: string | null;
  state: string;
  reason: string | null;
  plannedStart: string | null;
  plannedFinish: string | null;
  deadline: string | null;
  startedAt: string | null;
  shadow: boolean;
  /** The button entities of the appliance (Plan, Start now, Cancel). */
  buttons: Partial<Record<ButtonKey, string>>;
}

const BUTTON_KEYS: readonly ButtonKey[] = ["plan", "start_now", "cancel"];

const text = (v: unknown): string | null =>
  typeof v === "string" && v !== "" ? v : null;

function buttonsOf(
  hass: Hass,
  deviceId: string | null | undefined,
): Partial<Record<ButtonKey, string>> {
  const found: Partial<Record<ButtonKey, string>> = {};
  if (!deviceId) return found;
  for (const e of Object.values(hass.entities ?? {})) {
    if (e.platform !== DOMAIN || e.device_id !== deviceId) continue;
    const key = BUTTON_KEYS.find((k) => k === e.translation_key);
    if (key) found[key] = e.entity_id;
  }
  return found;
}

function rowOf(
  hass: Hass,
  state: HassEntityState,
  deviceId: string | null | undefined,
): ApplianceRow {
  const device = deviceId ? hass.devices?.[deviceId] : undefined;
  const a = state.attributes;
  return {
    entityId: state.entity_id,
    name:
      device?.name_by_user ||
      device?.name ||
      text(a.friendly_name) ||
      state.entity_id,
    kind: device?.model ?? null,
    state: state.state,
    reason: text(a.reason),
    plannedStart: text(a.planned_start),
    plannedFinish: text(a.planned_finish),
    deadline: text(a.deadline),
    startedAt: text(a.started_at),
    shadow: a.mode === "shadow",
    buttons: buttonsOf(hass, deviceId),
  };
}

/** One row per appliance (its *State* sensor), sorted by name. */
export function appliancesOf(hass: Hass): ApplianceRow[] {
  const rows: ApplianceRow[] = [];
  for (const entry of Object.values(hass.entities ?? {})) {
    if (entry.platform !== DOMAIN || entry.translation_key !== "appliance_state")
      continue;
    const state = hass.states[entry.entity_id];
    if (state) rows.push(rowOf(hass, state, entry.device_id));
  }
  return rows.sort((x, y) => x.name.localeCompare(y.name));
}

/** The link with ZEPHYR (sensor *Connection with ZEPHYR*), or null before it exists. */
export function linkOf(hass: Hass): HassEntityState | null {
  for (const entry of Object.values(hass.entities ?? {})) {
    if (entry.platform === DOMAIN && entry.translation_key === "zephyr_link")
      return hass.states[entry.entity_id] ?? null;
  }
  return null;
}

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

// The appliances of Control, read from its own entities until Control has a websocket API.
import type { Hass, HassEntityState } from "./types";

export const DOMAIN = "zephyr_control";

export type ApplianceState =
  | "idle"
  | "planned"
  | "waiting"
  | "starting"
  | "running"
  | "done"
  | "failed"
  | "shadow";

/** good / warn / bad / neutral: the colour of the state chip. */
export type Tone = "good" | "warn" | "bad" | "neutral";

export interface ApplianceRow {
  entityId: string;
  name: string;
  state: string;
  plannedStart: string | null;
  plannedFinish: string | null;
  reason: string | null;
  shadow: boolean;
}

export type LinkState = "ok" | "missing" | "too_old" | "unsupported" | "error";

const text = (v: unknown): string | null =>
  typeof v === "string" && v !== "" ? v : null;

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
    state: state.state,
    plannedStart: text(a.planned_start),
    plannedFinish: text(a.planned_finish),
    reason: text(a.reason),
    shadow: a.mode === "shadow",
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

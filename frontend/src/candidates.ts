// Planned appliances in ZEPHYR that are not in Control yet (mock *Instellingen: witgoed uit ZEPHYR
// overnemen*, approved 14-12; OPDRACHT-control-api-overnemen). Read and taken over through Control.
import { errorCode } from "./api";
import type { Hass } from "./types";

export interface Candidate {
  appliance_id: string;
  name: string;
  kind: string;
  /** The adapter Control would use, or null when it cannot take it over. */
  adapter: string | null;
  reason: string | null;
}

/** The candidates, or null when this Control cannot list them (then the card is not shown). */
export async function loadCandidates(hass: Hass): Promise<Candidate[] | null> {
  if (!hass.callWS) return null;
  try {
    const r = await hass.callWS<{ appliances?: Candidate[] }>({ type: "zephyr_control/candidates" });
    return Array.isArray(r?.appliances) ? r.appliances : [];
  } catch (err) {
    if (errorCode(err) === "unknown_command") return null;
    throw err;
  }
}

export async function takeOver(hass: Hass, applianceId: string): Promise<void> {
  await hass.callWS!({ type: "zephyr_control/take_over", appliance_id: applianceId });
}

/** Kinds Control can start; other planned appliances in ZEPHYR (a fridge, a PC) are folded away. */
export const STARTABLE = new Set(["washer", "dryer", "dishwasher", "washer_dryer", "dryer_heat_pump", "dryer_condenser"]);

export function isStartable(c: Candidate): boolean {
  return STARTABLE.has(c.kind) || c.adapter !== null;
}

/** The line under the name: what Control found, or why it cannot take it over. */
export function candidateKey(c: Candidate): string {
  if (c.adapter) return c.adapter === "plug" ? "found.plug" : "found.brand";
  return `found.reason.${c.reason ?? "no_brand_or_plug"}`;
}

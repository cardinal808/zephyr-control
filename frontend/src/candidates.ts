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
/** For now only washers, dryers and dishwashers: Control cannot start a fridge, a router or a TV. */
export const APPLIANCE_KINDS = new Set(["washer", "dryer", "dishwasher"]);

export async function loadCandidates(hass: Hass): Promise<Candidate[] | null> {
  if (!hass.callWS) return null;
  try {
    const r = await hass.callWS<{ appliances?: Candidate[] }>({ type: "zephyr_control/candidates" });
    return Array.isArray(r?.appliances) ? r.appliances.filter((c) => APPLIANCE_KINDS.has(c.kind)) : [];
  } catch (err) {
    if (errorCode(err) === "unknown_command") return null;
    throw err;
  }
}

export async function takeOver(hass: Hass, applianceId: string): Promise<void> {
  await hass.callWS!({ type: "zephyr_control/take_over", appliance_id: applianceId });
}

/** The line under the name: what Control found, or why it cannot take it over. */
export function candidateKey(c: Candidate): string {
  if (c.adapter) return c.adapter === "plug" ? "found.plug" : "found.brand";
  return `found.reason.${c.reason ?? "no_brand_or_plug"}`;
}

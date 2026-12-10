// Where the card gets ZEPHYR's plan view: from Control (OPDRACHT-control-api-plan-view), never from
// ZEPHYR directly. Pushed in the snapshot when Control does that, else asked with
// zephyr_control/plan_view; an older Control without it keeps the 24-hour chart.
import { errorCode, type Snapshot } from "../api";
import type { Hass } from "../types";
import type { PlanView } from "./plan";
import type { PlannedDevice } from "./device-pills";
import { lanesOf } from "../overview-rules";

/** At most one request per this many ms; a snapshot arrives on every change. */
export const PLAN_VIEW_MIN_MS = 30_000;

export type PlanViewState =
  | { kind: "unknown" }
  | { kind: "unsupported" }
  | { kind: "ok"; view: PlanView; at: number };

export async function fetchPlanView(hass: Hass): Promise<PlanViewState> {
  if (!hass.callWS) return { kind: "unsupported" };
  try {
    const view = await hass.callWS<PlanView | null>({ type: "zephyr_control/plan_view" });
    return view && Array.isArray(view.quarters) ? { kind: "ok", view, at: Date.now() } : { kind: "unknown" };
  } catch (err) {
    return errorCode(err) === "unknown_command" ? { kind: "unsupported" } : { kind: "unknown" };
  }
}

/** The plan view pushed in the snapshot, when Control does that. */
export function pushedView(d: Snapshot | null): PlanView | null {
  const v = (d as { plan_view?: PlanView | null } | null)?.plan_view;
  return v && Array.isArray(v.quarters) ? v : null;
}

/** The planned and running appliances and chargers, for the pills and columns on the card. */
export function plannedDevices(d: Snapshot): PlannedDevice[] {
  // An airco that is off at an expensive moment uses nothing then: no column or label for it.
  return lanesOf(d)
    .map((l) => ({ id: l.id, name: l.name, kind: l.kind, blocks: l.times.filter((_, i) => l.spans[i]?.kind !== "avoid") }))
    .filter((p) => p.blocks.length);
}

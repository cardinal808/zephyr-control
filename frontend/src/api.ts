// Control's websocket API for the panel (OPDRACHT-control-api-panel, websocket_api.py).

export interface ApplianceView {
  id: string;
  name: string;
  kind: string | null;
  mode: string;
  state: string;
  reason: string | null;
  by: string | null;
  done_by: string | null;
  planned_start: string | null;
  planned_finish: string | null;
  window_start: string | null;
  window_end: string | null;
  start_deadline: string | null;
  started_at: string | null;
  last_finished: string | null;
  cost_eur: number | null;
  cost_now_eur: number | null;
  solar_share: number | null;
  profile: { duration_min: number | null; energy_kwh: number | null } | null;
}

export interface Snapshot {
  link: { state: string; zephyr_version: string | null };
  now: string;
  horizon_end: string;
  appliances: ApplianceView[];
  /** The EV charger (C4); at most one in version 1. Absent with an older Control. */
  chargers?: ChargerView[];
}

export interface PlanRequest {
  appliance_id: string;
  earliest?: string | null;
  done_by?: string | null;
  runs?: number;
}

export interface Preview {
  start: string | null;
  finish: string | null;
  cost_eur: number | null;
  cost_now_eur: number | null;
  solar_share: number | null;
  reachable: boolean;
}

/** A websocket error from HA: `code` is Control's key (not_loaded, preview_unsupported, …). */
export interface WsError {
  code?: string;
  message?: string;
}

export function errorCode(err: unknown): string | null {
  return err && typeof err === "object" && "code" in err
    ? String((err as WsError).code)
    : null;
}

export function errorText(err: unknown): string {
  if (err && typeof err === "object" && "message" in err)
    return String((err as WsError).message);
  return String(err);
}

export interface ChargerBlock {
  start: string;
  end: string;
  power_w: number;
}

export interface ChargerView {
  id: string;
  name: string;
  state: "idle" | "connected" | "charging" | "done" | "blocked" | string;
  mode: "plan" | "now" | "solar" | "off" | string;
  reason: string | null;
  target_w: number | null;
  power_w: number | null;
  connected_at: string | null;
  ready_by: string | null;
  goal: number | null;
  goal_unit: "kWh" | "%" | string;
  charged_kwh: number | null;
  remaining_kwh: number | null;
  planned_kwh: number | null;
  cost_eur: number | null;
  reachable: boolean | null;
  blocks: ChargerBlock[];
  continuous: boolean;
  /** OPDRACHT-control-api-laadpaal §3–4; absent until Control delivers them. */
  last_session?: { energy_kwh: number | null; finished_at: string | null } | null;
  default_ready_by?: string | null;
}

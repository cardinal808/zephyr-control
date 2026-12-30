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
  /** OPDRACHT-control-api-overview §2; absent until Control delivers it. */
  power_w?: number | null;
  /** Its start (a button of the brand) is unavailable: remote start off on the appliance? */
  start_unavailable?: boolean;
}

export interface Snapshot {
  link: { state: string; zephyr_version: string | null };
  now: string;
  horizon_end: string;
  appliances: ApplianceView[];
  /** Shadow mode for all devices: plan and show, switch nothing. Absent with an older Control. */
  shadow?: boolean;
  /** The EV charger (C4); at most one in version 1. Absent with an older Control. */
  chargers?: ChargerView[];
  /** OPDRACHT-control-api-overview §1: price and solar per quarter, now → horizon_end. */
  timeline?: TimelineQuarter[];
  /** §4: the last 24 hours, newest first, and today's totals. */
  log?: LogEntry[];
  today?: { cost_eur: number | null; saved_eur: number | null } | null;
  /** EVCC loadpoints that Control reads and reports to ZEPHYR (it does not steer them). */
  evcc?: EvccView[];
  /** C9: the cars to choose from at a charger. */
  cars?: CarView[];
  /** OPDRACHT-control-ui-klimaat (C6a–c): aircos, heat pumps and boilers that Control boosts. */
  climates?: ClimateView[];
  /** Chargers whose settings Control cannot use (so it does not run them), with why. Absent with an older Control. */
  unusable?: UnusableView[];
}

export interface UnusableView {
  id: string;
  name: string;
  kind: "charger" | string;
  /** A key of the charger form's errors (for example `charger_entities_required`), or a technical text. */
  error: string;
}

export interface ClimateView {
  id: string;
  name: string;
  kind: "airco" | "heat_pump" | "boiler" | string;
  control: "climate" | "water_heater" | "sg_ready" | "switch" | string;
  state: "idle" | "planned" | "boosting" | "blocked" | "shadow" | "off" | string;
  mode: "plan" | "solar" | "shadow" | "off" | string;
  reason: string | null;
  hvac: string | null;
  setpoint: number | null;
  current_temperature: number | null;
  base_setpoint: number | null;
  boost_setpoint: number | null;
  sg_state: number | null;
  switch_on: boolean | null;
  ready_by: string | null;
  boost_kwh: number | null;
  planned_kwh: number | null;
  cost_eur: number | null;
  blocks: { start: string; end: string; power_w?: number | null }[];
  blocked_until: string | null;
  /** C6d (ONTWERP-C6 §8): off at expensive moments. Absent while Control has not built it. */
  /** OPDRACHT-control-ui-merken: boosts today and the daily limit (null = no limit). */
  boosts_today?: number | null;
  max_boosts?: number | null;
  /** A boiler with a switch: below this the water heats outside a block too (comfort). */
  water_min?: number | null;
  /** Shadow mode for all devices, or the boost mode *shadow*. */
  shadow?: boolean;
  avoid?: boolean | null;
  /** Off (default) or the set point down, and back after the block. */
  avoid_action?: "off" | "lower" | string;
  avoid_lower?: number | null;
  /** While lowered: the set point before, and Control's. */
  lowered?: { setpoint: number | null; written: number | null } | null;
  /** A heat pump steered by its heating curve offset (K). */
  curve_offset?: { now: number | null; base: number | null; boost: number | null; max: number | null } | null;
  avoid_blocks?: { start: string; end: string }[];
  avoid_until?: string | null;
  avoid_saving_eur?: number | null;
  avoid_limits?: { block_min: number; day_min: number; min_temp: number | null; max_temp: number | null } | null;
  left_off_since?: string | null;
  before_off?: { hvac: string; setpoint: number | null } | null;
}

export interface TimelineQuarter {
  start: string;
  price: number | null;
  solar_kw: number | null;
  indicative?: boolean;
}

export interface LogEntry {
  at: string;
  id: string;
  event: "started" | "done" | "failed" | "charged" | "skipped" | string;
  by: string | null;
  cost_eur: number | null;
  energy_kwh: number | null;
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

export interface NextGoalView {
  ready_by: string | null;
  goal: number | null;
  not_before: string | null;
  fixed_current: number | null;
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
  /** The latest *ready by* a session may get: the end of ZEPHYR's plan, at least a day ahead. */
  latest_ready_by?: string | null;
  /** No charging before this moment (this session only); null: from plugging in. */
  not_before?: string | null;
  /** A fixed current for this session (A); null: the range of the settings. */
  fixed_current?: number | null;
  /** The phases it charges on now (1 when switched to one phase). */
  phases?: number;
  /** The settings' current range [min, max] A; null when Control does not set the current. */
  current_range?: [number, number] | null;
  /** Set without a car, for the next session. */
  next?: NextGoalView | null;
  /** The week's departure when further than ZEPHYR plans now (ready_by moves along to it). */
  wanted_by?: string | null;
  /** Ready by per weekday (Monday first, null = no departure); null without a week. */
  week?: (string | null)[] | null;
  /** Charging stays on once the goal is reached. */
  keep_on_full?: boolean;
  /** OPDRACHT-control-api-overview §3: the car's battery in %. */
  soc?: number | null;
  soc_target?: number | null;
  /** OPDRACHT-control-ui-laadpaal: a cloud integration, and the solar to spare in *Solar only* (C5). */
  cloud?: boolean;
  solar_surplus_w?: number | null;
  /** OPDRACHT-control-ui-twee-laadpunten (C9). */
  control?: "current" | "switch" | "external" | string;
  car?: { id: string; name: string; soc: number | null } | null;
  assumed_connected?: boolean;
  phase_line?: string | null;
  external_window?: { start: string; end: string } | null;
  advice?: { start: string; end: string; kwh: number; cost_eur: number; saving_eur: number | null } | null;
  power_estimate_w?: number | null;
  /** The user's own automation switches the charger; Control only asks (off, charge or solar). */
  request?: "off" | "charge" | "solar" | string | null;
  target_current?: number | null;
  target_phases?: number | null;
  /** The charger follows the sun itself in *Solar only* (its own solar mode of a mode select). */
  follows_solar?: boolean;
  /** Shadow mode for all devices: the charger keeps its state and target_w (what it would do). */
  shadow?: boolean;
}

export interface CarView {
  id: string;
  name: string;
  battery_kwh: number | null;
  charge_power_w: number | null;
}

export interface EvccView {
  id: string;
  name: string;
  state: "unreachable" | "no_car" | "off" | "now" | "solar" | "planned" | string;
  reason: string | null;
  evcc_mode: string | null;
  connected: boolean | null;
  charging: boolean | null;
  power_w: number | null;
  plan_time: string | null;
  blocks: { start: string; end: string; power_w?: number | null }[];
  planned_kwh: number | null;
  reported: boolean;
  battery_control: boolean;
  known_consumer: boolean;
  conflicts: { start: string; end: string; kind: string; over_w?: number | null }[] | null;
  feedback: { cost_eur: number | null; solar_kwh: number | null; saving_eur: number | null } | null;
}

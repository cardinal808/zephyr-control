// Control's own addition to the ported card: one compact lane per device on the chart's time axis.
import type { ApplianceView, ChargerView, ClimateView, EvccView, Snapshot } from "../api";
import { savedOf } from "../overview-rules";

/** How a block is drawn: window (light), planned (full), running, shadow (outlined),
 * external (dashed: the plan of EVCC or the car's app), avoid (striped: off at an expensive moment). */
export type LaneBlockKind = "window" | "planned" | "running" | "shadow" | "external" | "avoid";

export interface LaneBlock {
  start: string;
  end: string;
  kind: LaneBlockKind;
}

/** What the label says after the name. */
export type LaneNote = "plan" | "running" | "shadow" | "external" | "avoid" | "nothing";

export interface DeviceLane {
  id: string;
  name: string;
  /** Badge kind: washer, dishwasher, dryer, charger, airco, heat_pump, boiler. */
  kind: string;
  blocks: LaneBlock[];
  note: LaneNote;
  /** The times on the label: the chosen run, else the first block. */
  start: string | null;
  end: string | null;
  cost: number | null;
  saving: number | null;
  /** *Ready by* as an ISO time, drawn as a stripe. */
  readyBy: string | null;
  /** An appliance that can be planned or has a plan: the lane opens the plan dialog. */
  plannable: boolean;
}

const APPLIANCE_KIND: Record<string, string> = {
  washer: "washer",
  washer_dryer: "washer",
  dishwasher: "dishwasher",
  dryer: "dryer",
  dryer_heat_pump: "dryer",
  dryer_condenser: "dryer",
};

/** The next HH:MM after now, or an ISO time as given; null when unusable. */
export function readyByIso(nowIso: string, value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) return Number.isNaN(Date.parse(value)) ? null : value;
  const now = Date.parse(nowIso);
  if (Number.isNaN(now)) return null;
  const t = new Date(now);
  t.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (t.getTime() < now) t.setDate(t.getDate() + 1);
  return t.toISOString();
}

function valid(b: { start: string | null; end: string | null }): b is { start: string; end: string } {
  if (!b.start || !b.end) return false;
  const s = Date.parse(b.start);
  const e = Date.parse(b.end);
  return !Number.isNaN(s) && !Number.isNaN(e) && e > s;
}

/** Adjacent blocks of the same kind as one: 01:00 – 05:00, not 01:00 – 03:00, 03:00 – 05:00. */
function merged(blocks: LaneBlock[]): LaneBlock[] {
  const out: LaneBlock[] = [];
  for (const b of [...blocks].sort((x, y) => Date.parse(x.start) - Date.parse(y.start))) {
    const last = out[out.length - 1];
    if (last && last.kind === b.kind && Date.parse(b.start) <= Date.parse(last.end)) {
      if (Date.parse(b.end) > Date.parse(last.end)) last.end = b.end;
    } else out.push({ ...b });
  }
  return out;
}

function firstOf(blocks: LaneBlock[], kinds: LaneBlockKind[]): LaneBlock | null {
  return blocks.find((b) => kinds.includes(b.kind)) ?? null;
}

export function applianceLane(d: Snapshot, a: ApplianceView): DeviceLane {
  const blocks: LaneBlock[] = [];
  let note: LaneNote = "nothing";
  const shadow = a.state === "shadow" || a.mode === "shadow";
  if (a.state === "running" || a.state === "starting") {
    const run = { start: a.started_at ?? d.now, end: a.planned_finish };
    if (valid(run)) blocks.push({ ...run, kind: "running" });
    note = "running";
  } else if (["planned", "waiting", "shadow"].includes(a.state)) {
    const win = { start: a.window_start, end: a.window_end };
    if (valid(win)) blocks.push({ ...win, kind: "window" });
    const run = { start: a.planned_start, end: a.planned_finish };
    if (valid(run)) blocks.push({ ...run, kind: shadow ? "shadow" : "planned" });
    if (blocks.length) note = shadow ? "shadow" : "plan";
  }
  const shown = firstOf(blocks, ["running", "planned", "shadow"]) ?? firstOf(blocks, ["window"]);
  return {
    id: a.id,
    name: a.name,
    kind: APPLIANCE_KIND[a.kind ?? ""] ?? "washer",
    blocks,
    note,
    start: shown?.start ?? null,
    end: shown?.end ?? null,
    cost: note === "plan" || note === "shadow" ? a.cost_eur : null,
    saving: note === "plan" ? savedOf(a) : null,
    readyBy: note === "plan" || note === "shadow" ? readyByIso(d.now, a.done_by) : null,
    // A lane opens the plan dialog; with nothing planned only when Control steers it (else a chip).
    plannable: a.mode === "control" || note !== "nothing",
  };
}

export function chargerLane(d: Snapshot, c: ChargerView): DeviceLane {
  let blocks: LaneBlock[] = [];
  let note: LaneNote = "nothing";
  if (c.control === "external") {
    const w = c.external_window;
    if (w && valid(w)) blocks.push({ start: w.start, end: w.end, kind: "external" });
    if (blocks.length) note = "external";
  } else if (c.mode !== "off") {
    const shadow = Boolean(c.shadow);
    const nowMs = Date.parse(d.now);
    for (const b of c.blocks) {
      if (!valid(b)) continue;
      const now = Date.parse(b.start) <= nowMs && Date.parse(b.end) > nowMs;
      blocks.push({ start: b.start, end: b.end, kind: shadow ? "shadow" : now && c.state === "charging" ? "running" : "planned" });
    }
    blocks = merged(blocks);
    if (blocks.length) note = shadow ? "shadow" : blocks[0].kind === "running" ? "running" : "plan";
  }
  const shown = blocks[0] ?? null;
  return {
    id: c.id,
    name: c.car?.name ?? c.name,
    kind: "charger",
    blocks,
    note,
    start: shown?.start ?? null,
    end: shown?.end ?? null,
    cost: note === "plan" || note === "running" ? c.cost_eur : null,
    saving: null,
    readyBy: blocks.length ? readyByIso(d.now, c.ready_by) : null,
    plannable: false,
  };
}

export function evccLane(e: EvccView): DeviceLane {
  const blocks = merged(
    (e.blocks ?? []).filter(valid).map((b) => ({ start: b.start, end: b.end, kind: "external" as const })),
  );
  return {
    id: e.id,
    name: e.name,
    kind: "charger",
    blocks,
    note: blocks.length ? "external" : "nothing",
    start: blocks[0]?.start ?? null,
    end: blocks[0]?.end ?? null,
    cost: null,
    saving: null,
    readyBy: null,
    plannable: false,
  };
}

export function climateLane(d: Snapshot, c: ClimateView): DeviceLane {
  const raw: LaneBlock[] = [];
  const shadow = c.mode === "shadow" || c.state === "shadow";
  const nowMs = Date.parse(d.now);
  if (c.mode !== "off") {
    for (const b of c.blocks ?? []) {
      if (!valid(b)) continue;
      const now = Date.parse(b.start) <= nowMs && Date.parse(b.end) > nowMs;
      raw.push({ start: b.start, end: b.end, kind: shadow ? "shadow" : now && c.state === "boosting" ? "running" : "planned" });
    }
  }
  for (const b of c.avoid ? (c.avoid_blocks ?? []) : []) {
    if (valid(b)) raw.push({ start: b.start, end: b.end, kind: "avoid" });
  }
  const blocks = merged(raw);
  const boost = firstOf(blocks, ["running", "planned", "shadow"]);
  const avoid = firstOf(blocks, ["avoid"]);
  // The label names the first that comes: a boost, or an off block.
  const first = boost && (!avoid || Date.parse(boost.start) <= Date.parse(avoid.start)) ? boost : avoid;
  const note: LaneNote = !first
    ? "nothing"
    : first.kind === "avoid"
      ? "avoid"
      : first.kind === "shadow"
        ? "shadow"
        : first.kind === "running"
          ? "running"
          : "plan";
  return {
    id: c.id,
    name: c.name,
    kind: c.kind === "heat_pump" || c.kind === "boiler" ? c.kind : "airco",
    blocks,
    note,
    start: first?.start ?? null,
    end: first?.end ?? null,
    cost: note === "plan" || note === "running" ? (c.cost_eur ?? null) : null,
    saving: null,
    readyBy: null,
    plannable: false,
  };
}

/** One lane per appliance, charger, EVCC loadpoint and climate; a climate that is off and never
 * goes off at an expensive moment has nothing to show and is left out. */
export function deviceLanes(d: Snapshot): DeviceLane[] {
  const out: DeviceLane[] = [];
  for (const a of d.appliances) out.push(applianceLane(d, a));
  for (const c of d.chargers ?? []) out.push(chargerLane(d, c));
  for (const e of d.evcc ?? []) out.push(evccLane(e));
  for (const c of d.climates ?? []) {
    const l = climateLane(d, c);
    if (l.blocks.length || c.mode !== "off" || c.avoid) out.push(l);
  }
  return out;
}

/** The tile *Planned*: what the planned runs cost together, and what planning saves. Null without any cost. */
export function plannedTotals(lanes: DeviceLane[]): { cost: number; saving: number | null } | null {
  const costs = lanes.map((l) => l.cost).filter((c): c is number => c !== null && c !== undefined);
  if (!costs.length) return null;
  const savings = lanes.map((l) => l.saving).filter((s): s is number => s !== null && s !== undefined);
  const saving = savings.reduce((a, b) => a + b, 0);
  return { cost: costs.reduce((a, b) => a + b, 0), saving: saving > 0.005 ? saving : null };
}

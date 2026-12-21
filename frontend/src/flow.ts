// Adding, changing and removing an appliance from the panel (mock C8, Instellingen).
// The panel drives Control's own subentry flow through Home Assistant's flow API, so the questions,
// the checks and the defaults stay in one place (config_flow.py); the panel only draws them.
import { normalizeTime } from "./time-field";
import type { Hass } from "./types";

export const DOMAIN = "zephyr_control";
export const SUBENTRY = "appliance";

/** The kinds of things the panel can add, in the order of the chooser (mock *Instellingen: alle soorten*). */
export const SUBENTRY_TYPES = ["appliance", "charger", "climate", "car"] as const;
export type SubentryType = (typeof SUBENTRY_TYPES)[number];

/** One field of a form step, as Home Assistant serialises it (voluptuous_serialize + selectors). */
export interface FlowField {
  name: string;
  required?: boolean;
  optional?: boolean;
  default?: unknown;
  description?: { suggested_value?: unknown };
  selector?: Record<string, Record<string, unknown> | null>;
}

export interface FlowStep {
  type: "form" | "create_entry" | "abort" | string;
  flow_id: string;
  step_id?: string;
  data_schema?: FlowField[];
  errors?: Record<string, string> | null;
  description_placeholders?: Record<string, string> | null;
  reason?: string;
}

/** The fields that start folded under *Geavanceerd* (mock), unless the form needs them. */
export const ADVANCED = new Set([
  "running_w",
  "confirm_within",
  "start_grace",
  "power_entity",
]);

export type FieldKind =
  | "text"
  | "time"
  | "number"
  | "choice"
  | "device"
  | "entity"
  | "boolean"
  | "multi"
  | "unknown";

export function kindOf(field: FlowField): FieldKind {
  const sel = field.selector ?? {};
  if ("text" in sel) return "text";
  if ("time" in sel) return "time";
  if ("number" in sel) return "number";
  if ("select" in sel) return sel.select?.multiple ? "multi" : "choice";
  if ("boolean" in sel) return "boolean";
  if ("device" in sel) return "device";
  if ("entity" in sel) return "entity";
  return "unknown";
}

export interface FlowOption {
  value: string;
  /** Control's own label (e.g. the name of an appliance in ZEPHYR), or null for a plain value. */
  label: string | null;
}

/** The options of a select: plain values, or `{value, label}` as Control sends them. */
export function optionsOf(field: FlowField): FlowOption[] {
  const opts = field.selector?.select?.options;
  if (!Array.isArray(opts)) return [];
  return opts.map((o) => {
    if (typeof o === "string") return { value: o, label: null };
    const { value, label } = o as { value: unknown; label?: unknown };
    return { value: String(value), label: typeof label === "string" && label !== "" ? label : null };
  });
}

export function unitOf(field: FlowField): string | null {
  const u = field.selector?.number?.unit_of_measurement;
  return typeof u === "string" ? u : null;
}

/** step, min and max of a number field for the browser; without a step any value is allowed (not only whole ones). */
export function numberAttrs(field: FlowField): { step: string; min?: string; max?: string } {
  const n = field.selector?.number ?? {};
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : undefined);
  const step = typeof n.step === "number" && n.step > 0 ? String(n.step) : "any";
  return { step, min: num(n.min), max: num(n.max) };
}

/** The value a field starts with: what the user had, else the suggestion, else the default. */
export function initialValue(field: FlowField): unknown {
  const v = field.description?.suggested_value ?? field.default;
  if (v !== undefined && v !== null) return v;
  const k = kindOf(field);
  return k === "boolean" ? false : k === "multi" ? [] : "";
}

/** Folded under *Geavanceerd*: an advanced field that the user need not fill (optional or has a value). */
export function isAdvanced(field: FlowField): boolean {
  if (!ADVANCED.has(field.name)) return false;
  return !field.required || initialValue(field) !== "";
}

/** The step number shown to the user: what (1), details (2), the entities found (3, brands only). */
export function stepNumber(stepId: string | undefined): number {
  return stepId === "entities" ? 3 : stepId === "user" ? 1 : 2;
}

/** The data to send: empty optional fields are left out (the flow then keeps or clears them). */
export function payload(
  fields: FlowField[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    if (v === undefined || v === null || v === "") continue;
    if (kindOf(f) === "boolean") {
      out[f.name] = Boolean(v);
    } else if (kindOf(f) === "multi") {
      out[f.name] = Array.isArray(v) ? v : String(v).split(",").map((x) => x.trim()).filter(Boolean);
    } else if (kindOf(f) === "number") {
      const n = Number(v);
      if (!Number.isNaN(n)) out[f.name] = n;
    } else if (kindOf(f) === "time") {
      // HA's time selector wants HH:MM:SS
      const hm = normalizeTime(String(v));
      out[f.name] = hm ? `${hm}:00` : v;
    } else out[f.name] = v;
  }
  return out;
}

/** HH:MM for an <input type="time"> from HA's HH:MM:SS. */
export function timeInput(value: unknown): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(value ?? ""));
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
}

/** The devices a device selector offers: those of a config entry of the given integration. */
export function devicesFor(
  hass: Hass,
  integration: string | undefined,
  entryDomains: Record<string, string>,
): { id: string; name: string }[] {
  return Object.values(hass.devices ?? {})
    .filter(
      (d) =>
        !integration ||
        (d.config_entries ?? []).some((id) => entryDomains[id] === integration),
    )
    .map((d) => ({ id: d.id, name: d.name_by_user || d.name || d.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The entities an entity selector offers (domain, device class or a fixed list). */
export function entitiesFor(
  hass: Hass,
  config: Record<string, unknown> | null | undefined,
): { id: string; name: string }[] {
  const c = config ?? {};
  const include = Array.isArray(c.include_entities)
    ? (c.include_entities as string[])
    : null;
  const domains = ([] as unknown[])
    .concat(c.domain ?? [])
    .map(String)
    .filter(Boolean);
  const classes = ([] as unknown[])
    .concat(c.device_class ?? [])
    .map(String)
    .filter(Boolean);
  const ids = include ?? Object.keys(hass.states);
  return ids
    .filter((id) => {
      const st = hass.states[id];
      if (!include && !st) return false;
      if (domains.length && !domains.includes(id.split(".")[0])) return false;
      if (classes.length && !classes.includes(String(st?.attributes.device_class ?? "")))
        return false;
      return true;
    })
    .map((id) => ({
      id,
      name: String(hass.states[id]?.attributes.friendly_name ?? id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// --- Home Assistant's flow API (admin only) ---

const FLOW = "config/config_entries/subentries/flow";

export function startAdd(hass: Hass, entryId: string, type: string = SUBENTRY): Promise<FlowStep> {
  return hass.callApi!<FlowStep>("POST", FLOW, {
    handler: [entryId, type],
    show_advanced_options: false,
  });
}

export function startChange(
  hass: Hass,
  entryId: string,
  subentryId: string,
  type: string = SUBENTRY,
): Promise<FlowStep> {
  return hass.callApi!<FlowStep>("POST", FLOW, {
    handler: [entryId, type],
    show_advanced_options: false,
    source: "reconfigure",
    subentry_id: subentryId,
  });
}

export function submit(
  hass: Hass,
  flowId: string,
  data: Record<string, unknown>,
): Promise<FlowStep> {
  return hass.callApi!<FlowStep>("POST", `${FLOW}/${flowId}`, data);
}

export function abort(hass: Hass, flowId: string): Promise<unknown> {
  return hass.callApi!("DELETE", `${FLOW}/${flowId}`);
}

export function removeAppliance(
  hass: Hass,
  entryId: string,
  subentryId: string,
): Promise<unknown> {
  return hass.callWS!({
    type: "config_entries/subentries/delete",
    entry_id: entryId,
    subentry_id: subentryId,
  });
}

/** Control's config entry, and the domain of every config entry (for the device picker). */
export async function entries(
  hass: Hass,
): Promise<{ controlEntryId: string | null; domains: Record<string, string> }> {
  const list = await hass.callWS!<{ entry_id: string; domain: string }[]>({
    type: "config_entries/get",
  });
  const domains: Record<string, string> = {};
  for (const e of list) domains[e.entry_id] = e.domain;
  return {
    controlEntryId: list.find((e) => e.domain === DOMAIN)?.entry_id ?? null,
    domains,
  };
}

/** Control's subentries (all kinds), as Home Assistant lists them. */
export interface SubentryInfo {
  subentry_id: string;
  subentry_type: string;
  title: string;
}

export function listSubentries(hass: Hass, entryId: string): Promise<SubentryInfo[]> {
  return hass.callWS!<SubentryInfo[]>({ type: "config_entries/subentries/list", entry_id: entryId });
}

/** Control's own texts for its flows (steps, fields, hints, errors, choices), in the user's language. */
export async function flowTexts(hass: Hass, language: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const category of ["config_subentries", "selector"]) {
    try {
      const r = await hass.callWS!<{ resources: Record<string, string> }>({
        type: "frontend/get_translations",
        language,
        category,
        integration: [DOMAIN],
      });
      Object.assign(out, r.resources ?? {});
    } catch {
      // older Home Assistant or no texts: the panel falls back to its own words or the field name
    }
  }
  return out;
}

/** A text from Control's translations for a flow, with {placeholders} filled in; null if there is none. */
export function flowText(
  texts: Record<string, string>,
  key: string,
  params: Record<string, string> | null | undefined = null,
): string | null {
  const text = texts[`component.${DOMAIN}.${key}`];
  if (!text) return null;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (params && k in params ? params[k] : m));
}

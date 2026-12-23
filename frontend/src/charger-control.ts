// Driving the EV charger from the panel: Control's commands (OPDRACHT-control-api-laadpaal), or,
// while Control does not have them yet, its entities Laden / Klaar om / Doel (one charger in v1).
import { errorCode } from "./api";
import type { Hass } from "./types";

const DOMAIN = "zephyr_control";

/** Control's entity with this translation key (v1 has one charger, so the key is enough). */
export function chargerEntity(hass: Hass, key: string): string | null {
  for (const e of Object.values(hass.entities ?? {}))
    if (e.platform === DOMAIN && e.translation_key === key) return e.entity_id;
  return null;
}

async function command(
  hass: Hass,
  msg: Record<string, unknown>,
  fallback: () => Promise<void>,
): Promise<void> {
  try {
    await hass.callWS!(msg);
  } catch (err) {
    if (errorCode(err) !== "unknown_command") throw err;
    await fallback();
  }
}

export function setMode(hass: Hass, chargerId: string, mode: string): Promise<void> {
  return command(
    hass,
    { type: `${DOMAIN}/charger_mode`, charger_id: chargerId, mode },
    async () => {
      const entity = chargerEntity(hass, "charge_mode");
      if (!entity) throw new Error("charge_mode");
      await hass.callService!("select", "select_option", { entity_id: entity, option: mode });
    },
  );
}

/** `readyBy`: "HH:MM" (its next moment) or "YYYY-MM-DDTHH:MM" (that moment, this session only). */
export function setGoal(
  hass: Hass,
  chargerId: string,
  readyBy: string | null,
  goal: number | null,
  unit: string,
  notBefore?: string | null,
  extra: { fixedCurrent?: number | null; clearNext?: boolean } = {},
): Promise<void> {
  const msg: Record<string, unknown> = { type: `${DOMAIN}/charger_goal`, charger_id: chargerId };
  // *Not before*: a local date and time, null clears it, left out (undefined) stays as it is.
  if (notBefore !== undefined) msg.not_before = notBefore;
  // A fixed current (A), null for the settings' range; left out: unchanged.
  if (extra.fixedCurrent !== undefined) msg.fixed_current = extra.fixedCurrent;
  if (extra.clearNext) msg.clear_next = true;
  if (readyBy) msg.ready_by = readyBy;
  if (goal !== null) msg.goal = goal;
  return command(hass, msg, async () => {
    if (readyBy) {
      const entity = chargerEntity(hass, "ready_by");
      if (!entity) throw new Error("ready_by");
      await hass.callService!("time", "set_value", { entity_id: entity, time: `${readyBy.slice(-5)}:00` });
    }
    if (goal !== null) {
      const entity = chargerEntity(hass, unit === "%" ? "goal_soc" : "goal_kwh");
      if (!entity) throw new Error("goal");
      await hass.callService!("number", "set_value", { entity_id: entity, value: goal });
    }
  });
}

/** The car of this session (C9); null = no car chosen. Only through Control's command. */
export async function setCar(hass: Hass, chargerId: string, carId: string | null): Promise<void> {
  await hass.callWS!({ type: `${DOMAIN}/charger_car`, charger_id: chargerId, car_id: carId });
}

/** Take over the measured power of a charger that the car's app steers (C9). */
export async function acceptPower(hass: Hass, chargerId: string): Promise<void> {
  await hass.callWS!({ type: `${DOMAIN}/charger_accept_power`, charger_id: chargerId });
}

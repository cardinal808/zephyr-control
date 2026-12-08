import { describe, expect, it } from "vitest";

import { actionsOf, appliancesOf, linkOf, minutesLeft, reasonKey, toneOf } from "../src/appliances";
import type { Hass } from "../src/types";

const hass: Hass = {
  states: {
    "sensor.b_state": {
      entity_id: "sensor.b_state",
      state: "planned",
      attributes: {
        planned_start: "2026-12-08T13:15:00+01:00",
        planned_finish: "2026-12-08T15:00:00+01:00",
        mode: "control",
      },
    },
    "sensor.a_state": {
      entity_id: "sensor.a_state",
      state: "shadow",
      attributes: { mode: "shadow", friendly_name: "A State" },
    },
    "sensor.link": { entity_id: "sensor.link", state: "too_old", attributes: {} },
    "sensor.other": { entity_id: "sensor.other", state: "1", attributes: {} },
  },
  entities: {
    "sensor.b_state": {
      entity_id: "sensor.b_state",
      platform: "zephyr_control",
      translation_key: "appliance_state",
      device_id: "dev_b",
    },
    "sensor.a_state": {
      entity_id: "sensor.a_state",
      platform: "zephyr_control",
      translation_key: "appliance_state",
      device_id: null,
    },
    "sensor.link": {
      entity_id: "sensor.link",
      platform: "zephyr_control",
      translation_key: "zephyr_link",
    },
    "sensor.other": {
      entity_id: "sensor.other",
      platform: "zephyr",
      translation_key: "appliance_state",
    },
  },
  devices: { dev_b: { id: "dev_b", name: "Washer", name_by_user: null } },
};

describe("appliancesOf", () => {
  it("lists only Control's state sensors, by name, with the device name", () => {
    const rows = appliancesOf(hass);
    expect(rows.map((r) => r.name)).toEqual(["A State", "Washer"]);
    expect(rows[1]).toMatchObject({
      state: "planned",
      plannedStart: "2026-12-08T13:15:00+01:00",
      shadow: false,
    });
    expect(rows[0].shadow).toBe(true);
  });

  it("is empty without the entity registry", () => {
    expect(appliancesOf({ states: {} })).toEqual([]);
  });
});

describe("linkOf / toneOf", () => {
  it("finds the link sensor", () => {
    expect(linkOf(hass)?.state).toBe("too_old");
  });
  it("colours the states", () => {
    expect(toneOf("running")).toBe("good");
    expect(toneOf("waiting")).toBe("warn");
    expect(toneOf("failed")).toBe("bad");
    expect(toneOf("idle")).toBe("neutral");
    expect(toneOf("planned")).toBe("info");
  });
});

describe("buttons, actions, reasons", () => {
  const withButtons: Hass = {
    ...hass,
    entities: {
      ...hass.entities,
      "button.b_plan": { entity_id: "button.b_plan", platform: "zephyr_control", translation_key: "plan", device_id: "dev_b" },
      "button.b_start": { entity_id: "button.b_start", platform: "zephyr_control", translation_key: "start_now", device_id: "dev_b" },
      "button.x_plan": { entity_id: "button.x_plan", platform: "zephyr", translation_key: "plan", device_id: "dev_b" },
    },
  };

  it("finds the appliance's own buttons", () => {
    const washer = appliancesOf(withButtons).find((r) => r.name === "Washer");
    expect(washer?.buttons).toEqual({ plan: "button.b_plan", start_now: "button.b_start" });
  });

  it("shows the buttons that fit the state", () => {
    expect(actionsOf("idle")).toEqual(["plan", "start_now"]);
    expect(actionsOf("planned")).toEqual(["plan", "start_now", "cancel"]);
    expect(actionsOf("waiting")).toEqual(["start_now", "cancel"]);
    expect(actionsOf("running")).toEqual([]);
  });

  it("reads the reason code, the detail first", () => {
    expect(reasonKey("remote_start_off")).toBe("remote_start_off");
    expect(reasonKey("not_ready: door_open")).toBe("door_open");
    expect(reasonKey("not_ready: something new")).toBe("not_ready");
    expect(reasonKey("something new")).toBeNull();
    expect(reasonKey(null)).toBeNull();
  });

  it("counts the minutes left", () => {
    const now = Date.parse("2026-12-08T12:20:00+01:00");
    expect(minutesLeft("2026-12-08T12:45:00+01:00", now)).toBe(25);
    expect(minutesLeft("2026-12-08T12:00:00+01:00", now)).toBeNull();
    expect(minutesLeft(null, now)).toBeNull();
  });
});

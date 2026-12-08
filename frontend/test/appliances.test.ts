import { describe, expect, it } from "vitest";

import { appliancesOf, linkOf, toneOf } from "../src/appliances";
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
  });
});

import { describe, expect, it } from "vitest";

import {
  devicesFor,
  entitiesFor,
  initialValue,
  isAdvanced,
  kindOf,
  optionsOf,
  payload,
  stepNumber,
  timeInput,
  unitOf,
  type FlowField,
} from "../src/flow";
import type { Hass } from "../src/types";

const f = (o: Partial<FlowField> & { name: string }): FlowField => o;

describe("form fields", () => {
  it("reads the selector kind, options and unit", () => {
    expect(kindOf(f({ name: "x", selector: { text: {} } }))).toBe("text");
    expect(kindOf(f({ name: "x", selector: { time: {} } }))).toBe("time");
    expect(kindOf(f({ name: "x", selector: { device: { integration: "miele" } } }))).toBe("device");
    expect(kindOf(f({ name: "x" }))).toBe("unknown");
    expect(optionsOf(f({ name: "x", selector: { select: { options: ["a", { value: "01M8GM4T", label: "Vaatwasser" }, { value: "c", label: "" }] } } }))).toEqual([
      { value: "a", label: null },
      { value: "01M8GM4T", label: "Vaatwasser" },
      { value: "c", label: null },
    ]);
    expect(unitOf(f({ name: "x", selector: { number: { unit_of_measurement: "W" } } }))).toBe("W");
  });

  it("starts with the suggestion, else the default", () => {
    expect(initialValue(f({ name: "x", default: 20, description: { suggested_value: 30 } }))).toBe(30);
    expect(initialValue(f({ name: "x", default: 20 }))).toBe(20);
    expect(initialValue(f({ name: "x" }))).toBe("");
  });

  it("folds the limits, but not a required one without a value", () => {
    expect(isAdvanced(f({ name: "running_w", required: true, default: 20 }))).toBe(true);
    expect(isAdvanced(f({ name: "power_entity", optional: true }))).toBe(true);
    expect(isAdvanced(f({ name: "power_entity", required: true }))).toBe(false);
    expect(isAdvanced(f({ name: "done_by", optional: true }))).toBe(false);
  });

  it("numbers the steps", () => {
    expect(stepNumber("user")).toBe(1);
    expect(stepNumber("details")).toBe(2);
    expect(stepNumber("entities")).toBe(3);
  });

  it("sends only filled fields, numbers as numbers and times with seconds", () => {
    const fields = [
      f({ name: "name", selector: { text: {} } }),
      f({ name: "running_w", selector: { number: {} } }),
      f({ name: "done_by", selector: { time: {} } }),
      f({ name: "door_entity", selector: { entity: {} } }),
    ];
    expect(payload(fields, { name: "Wasmachine", running_w: "25", done_by: "18:00", door_entity: "" })).toEqual({
      name: "Wasmachine",
      running_w: 25,
      done_by: "18:00:00",
    });
    expect(timeInput("7:05:00")).toBe("07:05");
    expect(timeInput(null)).toBe("");
  });
});

describe("pickers", () => {
  const hass: Hass = {
    states: {
      "sensor.plug_power": { entity_id: "sensor.plug_power", state: "3", attributes: { device_class: "power", friendly_name: "Plug power" } },
      "sensor.temp": { entity_id: "sensor.temp", state: "20", attributes: { device_class: "temperature" } },
      "switch.plug": { entity_id: "switch.plug", state: "on", attributes: { friendly_name: "Plug" } },
    },
    devices: {
      d1: { id: "d1", name: "Washer", config_entries: ["e_miele"] },
      d2: { id: "d2", name: "Lamp", config_entries: ["e_hue"] },
    },
  };

  it("offers the devices of the integration", () => {
    expect(devicesFor(hass, "miele", { e_miele: "miele", e_hue: "hue" })).toEqual([{ id: "d1", name: "Washer" }]);
  });

  it("offers entities by domain and device class, or a fixed list", () => {
    expect(entitiesFor(hass, { domain: ["sensor"], device_class: "power" }).map((e) => e.id)).toEqual(["sensor.plug_power"]);
    expect(entitiesFor(hass, { domain: ["switch"] }).map((e) => e.id)).toEqual(["switch.plug"]);
    expect(entitiesFor(hass, { include_entities: ["sensor.temp"] }).map((e) => e.id)).toEqual(["sensor.temp"]);
    expect(entitiesFor(hass, { include_entities: [] })).toEqual([]);
  });
});

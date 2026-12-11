import { describe, expect, it } from "vitest";

import { flowText, initialValue, kindOf, payload, type FlowField } from "../src/flow";

const bool: FlowField = { name: "assumed_connected", optional: true, selector: { boolean: {} } };
const multi: FlowField = { name: "connected_states", optional: true, selector: { select: { options: ["on", "charging"], multiple: true } } };

describe("flows for chargers, climates and cars", () => {
  it("knows a yes/no and a multiple choice", () => {
    expect(kindOf(bool)).toBe("boolean");
    expect(kindOf(multi)).toBe("multi");
    expect(initialValue(bool)).toBe(false);
    expect(initialValue(multi)).toEqual([]);
  });

  it("sends false and a list", () => {
    expect(payload([bool, multi], { assumed_connected: false, connected_states: ["on"] })).toEqual({
      assumed_connected: false,
      connected_states: ["on"],
    });
  });

  it("reads Control's own texts with placeholders", () => {
    const texts = { "component.zephyr_control.config_subentries.charger.step.user.title": "Laadpaal {name}" };
    expect(flowText(texts, "config_subentries.charger.step.user.title", { name: "1" })).toBe("Laadpaal 1");
    expect(flowText(texts, "config_subentries.charger.step.user.description")).toBeNull();
  });
});

import { numberAttrs } from "../src/flow";

describe("number fields", () => {
  it("take the step of the selector, so 1.5 °C is allowed", () => {
    const f: FlowField = { name: "offset", required: true, selector: { number: { min: 0.5, max: 5, step: 0.5, unit_of_measurement: "°C" } } };
    expect(numberAttrs(f)).toEqual({ step: "0.5", min: "0.5", max: "5" });
  });
  it("allow any value without a step", () => {
    expect(numberAttrs({ name: "x", selector: { number: { step: "any" } } }).step).toBe("any");
  });
});

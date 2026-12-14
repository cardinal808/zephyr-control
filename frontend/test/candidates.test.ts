import { describe, expect, it } from "vitest";

import { candidateKey, loadCandidates } from "../src/candidates";
import type { Hass } from "../src/types";

describe("found in ZEPHYR", () => {
  it("hides the card on an older Control", async () => {
    const hass = { callWS: () => Promise.reject({ code: "unknown_command" }) } as unknown as Hass;
    expect(await loadCandidates(hass)).toBeNull();
  });
  it("lists what Control found", async () => {
    const list = [{ appliance_id: "a", name: "Wasmachine", kind: "washer", adapter: "miele", reason: null }];
    const hass = { callWS: () => Promise.resolve({ appliances: list }) } as unknown as Hass;
    expect(await loadCandidates(hass)).toEqual(list);
  });
  it("says what was found, or why not", () => {
    const c = { appliance_id: "a", name: "x", kind: "washer", adapter: null, reason: null };
    expect(candidateKey({ ...c, adapter: "miele" })).toBe("found.brand");
    expect(candidateKey({ ...c, adapter: "plug" })).toBe("found.plug");
    expect(candidateKey(c)).toBe("found.reason.no_brand_or_plug");
    expect(candidateKey({ ...c, reason: "no_entities" })).toBe("found.reason.no_entities");
  });
});

import { isStartable } from "../src/candidates";

describe("only what Control can start up front", () => {
  const c = { appliance_id: "a", name: "x", kind: "other", adapter: null, reason: null };
  it("folds a fridge or PC away, keeps washers and dryers", () => {
    expect(isStartable(c)).toBe(false);
    expect(isStartable({ ...c, kind: "dryer_heat_pump" })).toBe(true);
    expect(isStartable({ ...c, adapter: "plug" })).toBe(true);
  });
});

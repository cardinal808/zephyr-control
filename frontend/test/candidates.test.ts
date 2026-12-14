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

describe("only washers, dryers and dishwashers", () => {
  it("leaves out a fridge, a router and a TV", async () => {
    const list = [
      { appliance_id: "a", name: "Wasmachine", kind: "washer", adapter: "miele", reason: null },
      { appliance_id: "b", name: "Koelkast", kind: "other", adapter: null, reason: "no_brand_or_plug" },
      { appliance_id: "c", name: "TV", kind: "tv", adapter: null, reason: "no_brand_or_plug" },
      { appliance_id: "d", name: "Vaatwasser", kind: "dishwasher", adapter: null, reason: "no_brand_or_plug" },
    ];
    const hass = { callWS: () => Promise.resolve({ appliances: list }) } as unknown as Hass;
    expect((await loadCandidates(hass))?.map((c) => c.name)).toEqual(["Wasmachine", "Vaatwasser"]);
  });
});

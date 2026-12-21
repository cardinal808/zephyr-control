import { describe, expect, it } from "vitest";

import { normalizeTime, uses24h } from "../src/time-field";

describe("a time the user types", () => {
  it("is always 24 hours in Dutch, the browser's picker in English", () => {
    expect(uses24h("nl")).toBe(true);
    expect(uses24h("nl-NL")).toBe(true);
    expect(uses24h("en")).toBe(false);
    expect(uses24h("en-GB")).toBe(false);
  });

  it("reads the usual ways to write it", () => {
    expect(normalizeTime("23:00")).toBe("23:00");
    expect(normalizeTime("2300")).toBe("23:00");
    expect(normalizeTime("7.30")).toBe("07:30");
    expect(normalizeTime("7")).toBe("07:00");
    expect(normalizeTime("07:30:00")).toBe("07:30");
    expect(normalizeTime("")).toBe("");
  });

  it("refuses what is not a time", () => {
    expect(normalizeTime("24:00")).toBeNull();
    expect(normalizeTime("12:60")).toBeNull();
    expect(normalizeTime("11 pm")).toBeNull();
    expect(normalizeTime("abc")).toBeNull();
  });
});

describe("a time the panel shows", () => {
  it("is on 24 hours in Dutch", async () => {
    const { clock, hhmm } = await import("../src/format");
    const at = new Date(2026, 11, 21, 19, 5).getTime();
    expect(hhmm(at, "nl")).toBe("19:05");
    expect(clock(new Date(at).toISOString(), "nl", at)).toBe("19:05");
  });
});

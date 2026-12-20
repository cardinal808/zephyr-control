import { describe, expect, it } from "vitest";

import { unusableText } from "../src/i18n";

describe("a charger whose settings cannot be used", () => {
  it("says why with the form's own words for a known reason", () => {
    expect(unusableText("en", "charger_entities_required")).toContain("switch is missing");
    expect(unusableText("nl", "select_options_required")).toContain("select");
  });

  it("falls back to a general line for anything else", () => {
    expect(unusableText("en", "KeyError: 'x'")).toBe("Control cannot use these settings. Open Change to see what is missing.");
  });
});

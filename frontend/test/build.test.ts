import { describe, expect, it } from "vitest";

import { panelStale } from "../src/build";

describe("panel on disk vs in this browser", () => {
  it("is stale only when the backend knows another build than this one", () => {
    expect(panelStale("abc123def456", "0123456789ab")).toBe(true);
    expect(panelStale("0123456789ab", "0123456789ab")).toBe(false);
    expect(panelStale(null, "0123456789ab")).toBe(false); // an older Control: no build
    expect(panelStale("abc123def456", "dev")).toBe(false); // tests and development
  });
});

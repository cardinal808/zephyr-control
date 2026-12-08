import { describe, expect, it } from "vitest";

import { barOf, nextClock } from "../src/bar";

const NOW = "2026-12-08T12:00:00Z";
const END = "2026-12-09T12:00:00Z";

describe("barOf", () => {
  it("places the chosen run", () => {
    const b = barOf(NOW, END, "2026-12-09T00:00:00Z", "2026-12-09T03:00:00Z", null, null, null)!;
    expect(b.window).toBe(false);
    expect(b.span!.from).toBeCloseTo(0.5);
    expect(b.span!.to).toBeCloseTo(0.625);
  });

  it("shows the window when ZEPHYR chose no start", () => {
    const b = barOf(NOW, END, null, null, "2026-12-08T12:00:00Z", "2026-12-08T18:00:00Z", null)!;
    expect(b.window).toBe(true);
    expect(b.span).toEqual({ from: 0, to: 0.25 });
  });

  it("clips to the horizon and has no bar without a plan", () => {
    const b = barOf(NOW, END, "2026-12-09T10:00:00Z", "2026-12-09T14:00:00Z", null, null, null)!;
    expect(b.span!.to).toBe(1);
    expect(barOf(NOW, END, null, null, null, null, "07:00")).toBeNull();
    expect(barOf(NOW, END, "2026-12-08T08:00:00Z", "2026-12-08T09:00:00Z", null, null, null)).toBeNull();
  });

  it("marks the next ready-by inside the horizon, and labels whole 6-hour marks", () => {
    const b = barOf(NOW, END, "2026-12-09T00:00:00Z", "2026-12-09T03:00:00Z", null, null, "07:00")!;
    expect(b.goal).not.toBeNull();
    expect(b.goal!).toBeGreaterThan(0);
    expect(b.goal!).toBeLessThanOrEqual(1);
    for (const k of b.ticks) {
      expect(new Date(k.ms).getHours() % 6).toBe(0);
      expect(new Date(k.ms).getMinutes()).toBe(0);
    }
  });
});

describe("nextClock", () => {
  it("is today or tomorrow", () => {
    const from = new Date(2026, 11, 8, 12, 0).getTime();
    expect(new Date(nextClock("18:00", from)!).getDate()).toBe(8);
    expect(new Date(nextClock("07:00", from)!).getDate()).toBe(9);
    expect(nextClock("bad", from)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import type { ApplianceView, Preview } from "../src/api";
import { PROPOSAL_MAX_AGE_MS, readyToPlan, stale } from "../src/ready-list";

const now = Date.parse("2026-12-18T22:00:00Z");
const preview = (start: string): Preview => ({ start, finish: null, cost_eur: 0.31, cost_now_eur: null, solar_share: null, reachable: true });

describe("ready to plan", () => {
  it("asks a proposal once, again after 15 minutes or when its start has passed", () => {
    expect(stale(undefined, now)).toBe(true);
    expect(stale({ kind: "asking" }, now)).toBe(false);
    expect(stale({ kind: "none" }, now)).toBe(false);
    const p = { kind: "ok" as const, preview: preview("2026-12-18T23:00:00Z"), at: now };
    expect(stale(p, now + 60_000)).toBe(false);
    expect(stale(p, now + PROPOSAL_MAX_AGE_MS)).toBe(true);
    const soon = { kind: "ok" as const, preview: preview("2026-12-18T22:05:00Z"), at: now };
    expect(stale(soon, now + 6 * 60_000)).toBe(true);
  });

  it("lists appliances that Control steers and that have nothing planned", () => {
    const a = (id: string, state: string, mode = "control") => ({ id, state, mode }) as ApplianceView;
    expect(readyToPlan([a("1", "idle"), a("2", "done"), a("3", "planned"), a("4", "idle", "shadow"), a("5", "failed")]).map((x) => x.id)).toEqual(["1", "2"]);
  });
});

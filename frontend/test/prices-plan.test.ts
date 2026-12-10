import { describe, expect, it } from "vitest";

import { devicePills } from "../src/zephyr/device-pills";
import type { Quarter } from "../src/zephyr/plan";

const T0 = Date.parse("2026-12-10T00:00:00Z");
const quarters = Array.from({ length: 192 }, (_, i) => ({
  start: new Date(T0 + i * 15 * 60_000).toISOString(),
})) as Quarter[];
const at = (h: number) => new Date(T0 + h * 3_600_000).toISOString();

describe("devicePills", () => {
  it("puts a column per block and one pill at the first block", () => {
    const r = devicePills(quarters, [
      { id: "c", name: "Laadpaal", kind: "charger", blocks: [{ start: at(24), end: at(26) }, { start: at(28), end: at(30) }] },
    ]);
    expect(r.columns).toEqual([
      { kind: "charger", left: 96, width: 8 },
      { kind: "charger", left: 112, width: 8 },
    ]);
    expect(r.pills).toHaveLength(1);
    expect(r.pills[0]).toMatchObject({ id: "c", start: at(24), left: 50, right: false, row: 0 });
  });

  it("stacks pills that would overlap and reuses a free row", () => {
    const r = devicePills(
      quarters,
      [
        { id: "a", name: "A", kind: "washer", blocks: [{ start: at(1), end: at(2) }] },
        { id: "b", name: "B", kind: "dryer", blocks: [{ start: at(3), end: at(4) }] },
        { id: "c", name: "C", kind: "dishwasher", blocks: [{ start: at(30), end: at(31) }] },
      ],
      0.2,
    );
    expect(r.pills.map((p) => p.row)).toEqual([0, 1, 0]);
    expect(r.rows).toBe(2);
  });

  it("clips to the shown quarters, leaves out what is outside and anchors a late pill right", () => {
    const r = devicePills(
      quarters,
      [
        { id: "old", name: "Old", kind: "washer", blocks: [{ start: at(-5), end: at(-1) }] },
        { id: "late", name: "Late", kind: "washer", blocks: [{ start: at(47), end: at(50) }] },
      ],
      0.2,
    );
    expect(r.columns).toEqual([{ kind: "washer", left: 188, width: 4 }]);
    expect(r.pills).toHaveLength(1);
    expect(r.pills[0].right).toBe(true);
  });

  it("is empty without quarters", () => {
    expect(devicePills([], [{ id: "a", name: "A", kind: "washer", blocks: [{ start: at(1), end: at(2) }] }])).toEqual({
      columns: [],
      pills: [],
      rows: 0,
    });
  });
});

import { fetchPlanView, pushedView } from "../src/zephyr/plan-view";
import type { Hass } from "../src/types";

describe("plan view via Control", () => {
  it("falls back for good on an older Control", async () => {
    const hass = { callWS: () => Promise.reject({ code: "unknown_command" }) } as unknown as Hass;
    expect(await fetchPlanView(hass)).toEqual({ kind: "unsupported" });
  });

  it("keeps trying after another error and accepts a view", async () => {
    const fail = { callWS: () => Promise.reject({ code: "zephyr_unavailable" }) } as unknown as Hass;
    expect((await fetchPlanView(fail)).kind).toBe("unknown");
    const ok = { callWS: () => Promise.resolve({ quarters: [] }) } as unknown as Hass;
    expect((await fetchPlanView(ok)).kind).toBe("ok");
  });

  it("uses a view pushed in the snapshot", () => {
    expect(pushedView(null)).toBeNull();
    expect(pushedView({ plan_view: { quarters: [] } } as never)).toEqual({ quarters: [] });
  });
});

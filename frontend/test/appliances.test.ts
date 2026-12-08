import { describe, expect, it } from "vitest";

import { actionsOf, minutesLeft, reasonKey, toneOf } from "../src/appliances";
import { errorCode, errorText } from "../src/api";

describe("card rules", () => {
  it("colours the states", () => {
    expect(toneOf("running")).toBe("good");
    expect(toneOf("planned")).toBe("info");
    expect(toneOf("waiting")).toBe("warn");
    expect(toneOf("failed")).toBe("bad");
    expect(toneOf("idle")).toBe("neutral");
  });

  it("shows the buttons that fit the state", () => {
    expect(actionsOf("idle")).toEqual(["plan", "start_now"]);
    expect(actionsOf("planned")).toEqual(["plan", "start_now", "cancel"]);
    expect(actionsOf("waiting")).toEqual(["start_now", "cancel"]);
    expect(actionsOf("running")).toEqual([]);
  });

  it("reads the reason code, the detail first, free text falls back", () => {
    expect(reasonKey("remote_start_off")).toBe("remote_start_off");
    expect(reasonKey("not_ready: door_open")).toBe("door_open");
    expect(reasonKey("start_refused: Program not selected")).toBe("start_refused");
    expect(reasonKey("something new")).toBeNull();
    expect(reasonKey(null)).toBeNull();
  });

  it("counts the minutes left", () => {
    const now = Date.parse("2026-12-08T12:20:00+01:00");
    expect(minutesLeft("2026-12-08T12:45:00+01:00", now)).toBe(25);
    expect(minutesLeft("2026-12-08T12:00:00+01:00", now)).toBeNull();
    expect(minutesLeft(null, now)).toBeNull();
  });

  it("reads websocket errors", () => {
    expect(errorCode({ code: "preview_unsupported", message: "x" })).toBe("preview_unsupported");
    expect(errorCode("boom")).toBeNull();
    expect(errorText({ code: "plan_failed", message: "No prices" })).toBe("No prices");
  });
});

import { describe, expect, it } from "vitest";
import { PARTS, offParts } from "../src/off";

describe("test switch zephyr_control_off", () => {
  it("is empty without the parameter", () => {
    expect(offParts("")).toEqual([]);
    expect(offParts("?other=1")).toEqual([]);
  });
  it("takes known parts, in a fixed order, ignoring the rest", () => {
    expect(offParts("?zephyr_control_off=log,%20Chart,unknown")).toEqual(["chart", "log"]);
  });
  it("all means every part", () => {
    expect(offParts("?zephyr_control_off=all")).toEqual([...PARTS]);
  });
});

import { describe, expect, it } from "vitest";
import { getMarginStatus } from "./margin-status";

describe("getMarginStatus", () => {
  it("marks margins equal or above the target as meeting the goal", () => {
    expect(getMarginStatus("28.57", "28.00")).toBe("meets");
    expect(getMarginStatus("28.00", "28.00")).toBe("meets");
  });

  it("marks positive margins below the target as a warning", () => {
    expect(getMarginStatus("18.18", "30.00")).toBe("below");
  });

  it("marks negative margins as danger", () => {
    expect(getMarginStatus("-12.93", "25.00")).toBe("negative");
  });

  it("marks missing margins as undefined", () => {
    expect(getMarginStatus(null, "22.00")).toBe("undefined");
  });
});

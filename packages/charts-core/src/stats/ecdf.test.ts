import { describe, expect, it } from "vitest";
import { ecdf } from "./ecdf.js";

describe("ecdf", () => {
  it("steps once per distinct value, to the share at or below it", () => {
    expect(ecdf([3, 1, 2, 2, NaN])).toEqual([
      { x: 1, p: 0.25, count: 1 },
      { x: 2, p: 0.75, count: 3 },
      { x: 3, p: 1, count: 4 },
    ]);
  });

  it("has no steps for no values", () => {
    expect(ecdf([])).toEqual([]);
  });
});

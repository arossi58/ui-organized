import { describe, expect, it } from "vitest";
import { boxSummary } from "./quantile.js";

describe("boxSummary", () => {
  it("summarises one to nine", () => {
    expect(boxSummary([9, 1, 8, 2, 7, 3, 6, 4, 5])).toEqual({
      count: 9,
      min: 1,
      q1: 3,
      median: 5,
      q3: 7,
      max: 9,
      mean: 5,
      lowerWhisker: 1,
      upperWhisker: 9,
      outliers: [],
    });
  });

  it("stops a whisker at the last value within 1.5 IQR and lists the rest", () => {
    const box = boxSummary([1, 2, 3, 4, 5, 6, 7, 8, 100])!;
    // IQR 4: the upper fence is 7 + 6 = 13.
    expect(box.upperWhisker).toBe(8);
    expect(box.outliers).toEqual([100]);
    expect(box.max).toBe(100);
    expect(box.mean).toBeCloseTo(136 / 9);
  });

  it("interpolates quartiles between values, as d3 and R do", () => {
    const box = boxSummary([1, 2, 3, 4])!;
    expect([box.q1, box.median, box.q3]).toEqual([1.75, 2.5, 3.25]);
  });

  it("runs the whiskers to the ends with an infinite reach", () => {
    const box = boxSummary([1, 2, 3, 4, 5, 6, 7, 8, 100], { whisker: Infinity })!;
    expect([box.lowerWhisker, box.upperWhisker, box.outliers]).toEqual([1, 100, []]);
  });

  it("has no summary of no values, and leaves the input as it was", () => {
    expect(boxSummary([])).toBeNull();
    expect(boxSummary([NaN])).toBeNull();
    const values = [3, 1, 2];
    boxSummary(values);
    expect(values).toEqual([3, 1, 2]);
  });
});

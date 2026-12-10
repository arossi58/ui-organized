import { describe, expect, it } from "vitest";
import { alignedAxis } from "./aligned.js";

describe("alignedAxis", () => {
  it("takes as many round steps as the first axis, covering its data", () => {
    const axis = alignedAxis([0, 100], [0, 0.37]);
    expect(axis.domain).toEqual([0, 0.5]);
    expect(axis.ticks).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5]);
    expect(axis.toPrimary(0.25)).toBe(50);
  });

  it("puts its 0 on the first axis' 0 gridline", () => {
    // The first axis' 0 is its second tick, so the second axis' is too,
    // though its data starts above 0: covering the data alone gives 0–40.
    const axis = alignedAxis([-20, 60], [2, 30], { zero: true });
    expect(axis.ticks).toEqual([-10, 0, 10, 20, 30]);
    expect(axis.toPrimary(0)).toBe(0);
    expect(alignedAxis([-20, 60], [2, 30]).ticks).toEqual([0, 10, 20, 30, 40]);
  });

  it("covers its data without the zeros meeting when they can't", () => {
    // The first axis starts at 0, so no step puts a negative value on it.
    const axis = alignedAxis([0, 100], [-10, 40], { zero: true });
    expect(axis.domain).toEqual([-10, 40]);
    expect(axis.ticks).toHaveLength(6);
  });

  it("maps its ends onto the first axis' ends", () => {
    const axis = alignedAxis([-5, 20], [1200, 4100]);
    expect(axis.ticks).toHaveLength(6);
    expect(axis.toPrimary(axis.domain[0])).toBeCloseTo(-5, 9);
    expect(axis.toPrimary(axis.domain[1])).toBeCloseTo(20, 9);
    expect(axis.domain[0]).toBeLessThanOrEqual(1200);
    expect(axis.domain[1]).toBeGreaterThanOrEqual(4100);
  });

  it("gives a flat series a step of its own", () => {
    expect(alignedAxis([0, 100], [5, 5]).domain).toEqual([5, 10]);
  });
});

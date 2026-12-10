import { describe, expect, it } from "vitest";
import { dodge } from "./dodge.js";

describe("dodge", () => {
  it("leaves dots on the line when none overlap", () => {
    expect(dodge([], { radius: 5 })).toEqual([]);
    expect(dodge([0, 100, 200], { radius: 5 })).toEqual([0, 0, 0]);
  });

  it("stacks dots at one value outward, above before below", () => {
    expect(dodge([50, 50, 50, 50, 50], { radius: 3 })).toEqual([0, 6, -6, 12, -12]);
    expect(dodge([50, 50, 50], { radius: 3, side: "positive" })).toEqual([0, 6, 12]);
  });

  it("never lets two dots overlap", () => {
    const positions = Array.from({ length: 200 }, (_, i) => (i * 7919) % 400);
    const offsets = dodge(positions, { radius: 4, padding: 1 });
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const distance = Math.hypot(positions[i]! - positions[j]!, offsets[i]! - offsets[j]!);
        expect(distance).toBeGreaterThanOrEqual(9 - 1e-6);
      }
    }
  });

  it("comes out the same way every time, ties in the order given", () => {
    const positions = [30, 10, 10, 20, 30, 10];
    expect(dodge(positions, { radius: 6 })).toEqual(dodge(positions, { radius: 6 }));
    const [, first, second] = dodge(positions, { radius: 6 });
    expect([first, second]).toEqual([0, 12]);
  });

  it("skips a position that is not a number", () => {
    expect(dodge([10, NaN, 10], { radius: 2 })).toEqual([0, NaN, 4]);
  });
});

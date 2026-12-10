import { describe, expect, it } from "vitest";
import { waterfallSteps } from "./waterfall.js";

describe("waterfallSteps", () => {
  it("starts each change where the last ended, and a total from 0", () => {
    expect(
      waterfallSteps([
        { value: 100 },
        { value: -30 },
        { value: 20 },
        { value: null, total: true },
        { value: -120 },
      ]),
    ).toEqual({
      steps: [
        { start: 0, end: 100, value: 100, kind: "increase" },
        { start: 100, end: 70, value: -30, kind: "decrease" },
        { start: 70, end: 90, value: 20, kind: "increase" },
        { start: 0, end: 90, value: 90, kind: "total" },
        { start: 90, end: -30, value: -120, kind: "decrease" },
      ],
      extent: [-30, 100],
    });
  });

  it("adds without float noise, and counts a missing change as none", () => {
    const { steps } = waterfallSteps([
      { value: 0.1 },
      { value: 0.2 },
      { value: undefined },
      { value: 0, total: true },
    ]);
    expect(steps.map((s) => s.end)).toEqual([0.1, 0.3, 0.3, 0.3]);
    expect(steps[2]).toEqual({ start: 0.3, end: 0.3, value: 0, kind: "increase" });
  });
});

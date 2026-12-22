import { describe, expect, it } from "vitest";
import { STEPS_FOCUS_ROOM, followCurrentStep, scrollCurrentStepIntoView } from "./stepsScroll.js";

describe("scrollCurrentStepIntoView", () => {
  /** A 200px row at x 0–200 scrolled to `scrollLeft`, with the current step at [left, right]. */
  const steps = (scrollLeft: number, current: [number, number] | null, scrollWidth = 600) => {
    const list = {
      scrollLeft,
      scrollWidth,
      clientWidth: 200,
      getBoundingClientRect: () => ({ left: 0, right: 200 }),
      querySelector: () =>
        current && { getBoundingClientRect: () => ({ left: current[0], right: current[1] }) },
    };
    scrollCurrentStepIntoView({ querySelector: () => list });
    return list.scrollLeft;
  };

  it("leaves a step that is already in view", () => {
    expect(steps(0, [10, 90])).toBe(0);
  });

  it("brings a step past the far edge in, with room for its focus ring", () => {
    expect(steps(0, [250, 330])).toBe(330 - 200 + STEPS_FOCUS_ROOM);
  });

  it("brings a step before the near edge back, with room for its focus ring", () => {
    expect(steps(300, [-40, 40])).toBe(300 - 40 - STEPS_FOCUS_ROOM);
  });

  it("shows the near edge of a step wider than the row", () => {
    expect(steps(0, [250, 600])).toBe(250 - STEPS_FOCUS_ROOM);
  });

  it("works in negative scrollLeft, as right to left does", () => {
    // Under rtl the row starts at scrollLeft 0 and scrolls negative toward the
    // left, where the later steps are.
    expect(steps(0, [-200, -120])).toBe(-200 - STEPS_FOCUS_ROOM);
  });

  it("leaves a row that fits, or has no current step", () => {
    expect(steps(0, [250, 330], 200)).toBe(0);
    expect(steps(0, null)).toBe(0);
  });
});

describe("followCurrentStep", () => {
  it("returns a no-op stop without MutationObserver", () => {
    const stop = followCurrentStep({ querySelector: () => null });
    expect(() => stop()).not.toThrow();
  });
});

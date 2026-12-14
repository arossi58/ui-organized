import { describe, expect, it } from "vitest";
import {
  MAX_STAGE_WIDTH,
  MIN_STAGE_WIDTH,
  clampWidth,
  fitScale,
  formatRem,
  keyDirection,
  minWidth,
  stepWidth,
} from "./stageWidth";

describe("clampWidth", () => {
  it("keeps a width inside the range, in whole pixels", () => {
    expect(clampWidth(100, MIN_STAGE_WIDTH, MAX_STAGE_WIDTH)).toBe(MIN_STAGE_WIDTH);
    expect(clampWidth(500.4, MIN_STAGE_WIDTH, MAX_STAGE_WIDTH)).toBe(500);
    expect(clampWidth(2000, MIN_STAGE_WIDTH, MAX_STAGE_WIDTH)).toBe(MAX_STAGE_WIDTH);
  });
});

describe("minWidth", () => {
  it("is a 320px phone", () => {
    expect(minWidth(868)).toBe(MIN_STAGE_WIDTH);
    expect(minWidth(0)).toBe(MIN_STAGE_WIDTH);
  });

  it("drops to a column narrower than that, so Full is never under the minimum", () => {
    // A phone's own docs column is about 317px.
    expect(minWidth(317)).toBe(317);
  });
});

describe("fitScale", () => {
  it("leaves a frame that fits alone", () => {
    expect(fitScale(768, 868)).toBe(1);
    expect(fitScale(868, 868)).toBe(1);
  });

  it("draws a wider frame smaller, so the whole layout shows", () => {
    expect(fitScale(1024, 868)).toBeCloseTo(0.848, 3);
  });

  it("does nothing before the column is measured", () => {
    expect(fitScale(1024, 0)).toBe(1);
  });
});

describe("stepWidth", () => {
  it("snaps to whole rems, so a keyboard lands on a breakpoint exactly", () => {
    // From an odd "Full" width, the first press lands on a rem.
    expect(stepWidth(990, -1, 1)).toBe(976);
    expect(stepWidth(990, 1, 1)).toBe(992);
    // From a rem, a press moves one rem.
    expect(stepWidth(976, -1, 1)).toBe(960);
    expect(stepWidth(704, 1, 1)).toBe(720);
  });

  it("takes ten rems on a large step", () => {
    expect(stepWidth(990, -1, 10)).toBe(832);
    expect(stepWidth(320, 1, 10)).toBe(480);
  });
});

describe("keyDirection", () => {
  it("moves the edge the way the arrow points", () => {
    expect(keyDirection("ArrowRight", false)).toBe(1);
    expect(keyDirection("ArrowLeft", false)).toBe(-1);
  });

  it("widens with ArrowLeft on a right-to-left page, where the edge is on the left", () => {
    expect(keyDirection("ArrowLeft", true)).toBe(1);
    expect(keyDirection("ArrowRight", true)).toBe(-1);
  });

  it("widens with Page Up and narrows with Page Down in either direction", () => {
    for (const rtl of [false, true]) {
      expect(keyDirection("PageUp", rtl)).toBe(1);
      expect(keyDirection("PageDown", rtl)).toBe(-1);
    }
  });

  it("ignores the keys a separator leaves to the page", () => {
    expect(keyDirection("ArrowUp", false)).toBe(0);
    expect(keyDirection("Tab", false)).toBe(0);
  });
});

describe("formatRem", () => {
  it("prints whole rems bare and fractions to two places", () => {
    expect(formatRem(720)).toBe("45rem");
    expect(formatRem(390)).toBe("24.38rem");
  });
});

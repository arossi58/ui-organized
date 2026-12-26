// @vitest-environment jsdom
import type { VirtualItem } from "@tanstack/virtual-core";
import { describe, expect, it } from "vitest";
import {
  focusedRowIndex,
  gapsBefore,
  hasHeightCap,
  rangeWithKept,
  shouldVirtualize,
  spacerHeights,
  virtualWithoutCap,
} from "./virtual.js";

const item = (index: number, start: number, size = 40): VirtualItem => ({
  index,
  key: index,
  start,
  end: start + size,
  size,
  lane: 0,
});

describe("shouldVirtualize (#282)", () => {
  it("virtualizes a capped table above the threshold", () => {
    expect(shouldVirtualize(51, undefined, true)).toBe(true);
    expect(shouldVirtualize(50, undefined, true)).toBe(false);
  });

  it("never virtualizes an uncapped table, however long and however asked", () => {
    expect(shouldVirtualize(1000, undefined, false)).toBe(false);
    expect(shouldVirtualize(1000, true, false)).toBe(false);
    expect(shouldVirtualize(1000, { threshold: 0 }, false)).toBe(false);
  });

  it("honours `false` and a custom threshold", () => {
    expect(shouldVirtualize(1000, false, true)).toBe(false);
    expect(shouldVirtualize(11, { threshold: 10 }, true)).toBe(true);
  });

  it("keeps the old answer for a caller that passes no cap", () => {
    expect(shouldVirtualize(51, undefined)).toBe(true);
  });
});

describe("hasHeightCap", () => {
  it("counts a maxHeight from either place", () => {
    expect(hasHeightCap(undefined, undefined)).toBe(false);
    expect(hasHeightCap(480, undefined)).toBe(true);
    expect(hasHeightCap(undefined, "60vh")).toBe(true);
    expect(hasHeightCap(0)).toBe(true);
    expect(hasHeightCap("", null)).toBe(false);
  });
});

describe("virtualWithoutCap", () => {
  it("is only an explicit request with nothing to virtualize within", () => {
    expect(virtualWithoutCap(true, false)).toBe(true);
    expect(virtualWithoutCap({ overscan: 4 }, false)).toBe(true);
    // The default is not a request.
    expect(virtualWithoutCap(undefined, false)).toBe(false);
    expect(virtualWithoutCap(false, false)).toBe(false);
    expect(virtualWithoutCap(true, true)).toBe(false);
  });
});

describe("rangeWithKept (#285)", () => {
  it("adds the kept row, sorted, when it is outside the range", () => {
    expect(rangeWithKept([500, 501, 502], 3, 1000)).toEqual([3, 500, 501, 502]);
    expect(rangeWithKept([10, 11], 900, 1000)).toEqual([10, 11, 900]);
  });

  it("leaves the range alone when the row is already in it, absent, or gone", () => {
    expect(rangeWithKept([10, 11], 11, 1000)).toEqual([10, 11]);
    expect(rangeWithKept([10, 11], null, 1000)).toEqual([10, 11]);
    // Filtered away since it was focused: there is no such row to keep.
    expect(rangeWithKept([10, 11], 40, 20)).toEqual([10, 11]);
  });
});

describe("gapsBefore", () => {
  it("is zero for a contiguous window", () => {
    expect(gapsBefore([item(5, 200), item(6, 240), item(7, 280)])).toEqual([0, 0, 0]);
  });

  it("is the hole between a kept row and the window", () => {
    const items = [item(3, 120), item(500, 20000), item(501, 20040)];
    expect(gapsBefore(items)).toEqual([0, 20000 - 160, 0]);
    // The outer spacers still frame the whole run.
    expect(spacerHeights(items, 40000)).toEqual({ top: 120, bottom: 40000 - 20080 });
  });
});

describe("focusedRowIndex", () => {
  it("reads the row's data-index, inside the container only", () => {
    document.body.innerHTML = `
      <div id="viewport"><table><tbody>
        <tr data-index="12"><td><input id="check" type="checkbox" /></td></tr>
      </tbody></table></div>
      <div data-index="3"><button id="outside"></button></div>`;
    const viewport = document.getElementById("viewport")!;
    expect(focusedRowIndex(document.getElementById("check"), viewport)).toBe(12);
    expect(focusedRowIndex(document.getElementById("outside"), viewport)).toBeNull();
    expect(focusedRowIndex(null, viewport)).toBeNull();
  });
});

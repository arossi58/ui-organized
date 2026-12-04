import { describe, expect, it } from "vitest";
import { gridKeyDown, type GridState } from "./keyboard.js";
import { resizeKeyDown } from "./resize.js";
import { dropSideAt } from "./reorder.js";
import { coreTableOptions } from "./config.js";

/**
 * Right to left, the columns run the other way: the next column is to the left,
 * a resize handle sits on its column's left edge, and the half of a header
 * nearer the line's start is its right half. Up and down never change.
 */

const grid: GridState = {
  cursor: { row: 1, col: 2 },
  rowCount: 5,
  colCount: 4,
  pageRows: 3,
  editing: false,
};

describe("the grid's arrows under rtl", () => {
  it("moves to the next column on ArrowLeft and the previous on ArrowRight", () => {
    const rtl = { ...grid, dir: "rtl" as const };
    expect(gridKeyDown(rtl, { key: "ArrowLeft" })).toEqual({
      type: "move",
      cursor: { row: 1, col: 3 },
    });
    expect(gridKeyDown(rtl, { key: "ArrowRight" })).toEqual({
      type: "move",
      cursor: { row: 1, col: 1 },
    });
  });

  it("leaves left to right as it was", () => {
    expect(gridKeyDown(grid, { key: "ArrowRight" })).toEqual({
      type: "move",
      cursor: { row: 1, col: 3 },
    });
  });

  it("moves a column toward the end on Alt+ArrowLeft", () => {
    const header = { ...grid, cursor: { row: -1, col: 2 }, reorderable: true, dir: "rtl" as const };
    expect(gridKeyDown(header, { key: "ArrowLeft", alt: true })).toEqual({
      type: "move-column",
      direction: 1,
    });
  });

  it("never swaps up and down", () => {
    const rtl = { ...grid, dir: "rtl" as const };
    expect(gridKeyDown(rtl, { key: "ArrowDown" })).toEqual(gridKeyDown(grid, { key: "ArrowDown" }));
  });
});

describe("keyboard resizing under rtl", () => {
  const bounds = { width: 200, min: 60, max: 600 };

  it("widens on the arrow that points past the handle's edge", () => {
    const ltr = resizeKeyDown(bounds, { key: "ArrowRight" });
    const rtl = resizeKeyDown(bounds, { key: "ArrowLeft" }, "rtl");
    expect(ltr).toEqual(rtl);
    expect(ltr.type === "resize" && ltr.width).toBeGreaterThan(bounds.width);
  });

  it("narrows on the other one", () => {
    const rtl = resizeKeyDown(bounds, { key: "ArrowRight" }, "rtl");
    expect(rtl.type === "resize" && rtl.width).toBeLessThan(bounds.width);
  });
});

describe("dropSideAt under rtl", () => {
  it("lands before the target from its right half", () => {
    expect(dropSideAt(160, { left: 100, width: 100 }, "rtl")).toBe("before");
    expect(dropSideAt(110, { left: 100, width: 100 }, "rtl")).toBe("after");
  });
});

describe("pointer resizing under rtl", () => {
  it("hands TanStack the direction, so a leftward drag widens", () => {
    const options = coreTableOptions({ data: [], columns: [], dir: "rtl" });
    expect(options.columnResizeDirection).toBe("rtl");
    expect(coreTableOptions({ data: [], columns: [] }).columnResizeDirection).toBe("ltr");
  });
});

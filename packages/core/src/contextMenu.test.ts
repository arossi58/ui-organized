import { describe, expect, it } from "vitest";
import { contextMenuOrigin, type ContextMenuArea } from "./contextMenu.js";

/** Just enough of an element: core compiles and tests without the DOM. */
const area = (
  box: { left: number; right: number; top: number },
  direction: string | null,
): ContextMenuArea => ({
  getBoundingClientRect: () => box,
  ownerDocument:
    direction === null ? null : { defaultView: { getComputedStyle: () => ({ direction }) } },
});

describe("contextMenuOrigin", () => {
  const box = { left: 208, right: 1072, top: 128 };

  it("is the top-left corner of the area, left to right", () => {
    expect(contextMenuOrigin(area(box, "ltr"))).toEqual({ x: 208, y: 128 });
  });

  it("is the top-right corner under dir=rtl", () => {
    expect(contextMenuOrigin(area(box, "rtl"))).toEqual({ x: 1072, y: 128 });
  });

  it("reads left to right where nothing says otherwise", () => {
    // An area with no window to compute its style in: a detached document.
    expect(contextMenuOrigin(area(box, null))).toEqual({ x: 208, y: 128 });
  });

  it("measures the area each time it is asked, so it follows an area that moved", () => {
    let top = 128;
    const moving: ContextMenuArea = {
      getBoundingClientRect: () => ({ ...box, top }),
      ownerDocument: { defaultView: { getComputedStyle: () => ({ direction: "ltr" }) } },
    };
    expect(contextMenuOrigin(moving).y).toBe(128);
    top = 40;
    expect(contextMenuOrigin(moving).y).toBe(40);
  });
});

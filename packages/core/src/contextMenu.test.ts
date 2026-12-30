import { describe, expect, it } from "vitest";
import {
  contextMenuOrigin,
  withContextMenuArea,
  type ContextMenuArea,
  type ContextMenuPositioner,
} from "./contextMenu.js";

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

describe("withContextMenuArea", () => {
  const AREA = { name: "area" };
  const OTHER = { name: "an element of another root" };

  /** A document holding the area, with frames run by hand. */
  function setup() {
    const frames = new Map<number, () => void>();
    let next = 1;
    const doc = {
      getElementById: (id: string) => (id === "ctx" ? AREA : null),
      defaultView: {
        requestAnimationFrame: (callback: () => void) => {
          frames.set(next, callback);
          return next++;
        },
        cancelAnimationFrame: (handle: number) => void frames.delete(handle),
      },
    };
    const runFrame = () => {
      const pending = [...frames.values()];
      frames.clear();
      for (const callback of pending) callback();
    };
    return { doc, frames, runFrame };
  }

  it("finds the area in the positioner's document", () => {
    const { doc } = setup();
    const positioner: ContextMenuPositioner<object> = {
      isConnected: true,
      getRootNode: () => doc,
      ownerDocument: doc,
    };
    const placed: object[] = [];
    withContextMenuArea(positioner, "ctx", (area) => placed.push(area));
    expect(placed).toEqual([AREA]);
  });

  it("finds it in the shadow root the positioner is in", () => {
    const { doc } = setup();
    const shadow = { getElementById: (id: string) => (id === "ctx" ? OTHER : null) };
    const placed: object[] = [];
    withContextMenuArea(
      { isConnected: true, getRootNode: () => shadow, ownerDocument: doc },
      "ctx",
      (area) => placed.push(area),
    );
    expect(placed).toEqual([OTHER]);
  });

  it("falls back to the document when the root cannot find by id", () => {
    const { doc } = setup();
    const placed: object[] = [];
    withContextMenuArea(
      { isConnected: true, getRootNode: () => ({}), ownerDocument: doc },
      "ctx",
      (area) => placed.push(area),
    );
    expect(placed).toEqual([AREA]);
  });

  it("waits for a positioner out of the document, and places once it is in (#374)", () => {
    const { doc, frames, runFrame } = setup();
    // Detached, its root is its own top element, which has no getElementById.
    const positioner = { isConnected: false, getRootNode: () => ({}), ownerDocument: doc };
    const placed: object[] = [];
    withContextMenuArea(positioner, "ctx", (area) => placed.push(area));
    expect(placed).toEqual([]);
    runFrame();
    expect(placed).toEqual([]);
    positioner.isConnected = true;
    positioner.getRootNode = () => doc;
    runFrame();
    expect(placed).toEqual([AREA]);
    expect(frames.size).toBe(0);
  });

  it("stops waiting when cancelled", () => {
    const { doc, frames, runFrame } = setup();
    const positioner = { isConnected: false, getRootNode: () => ({}), ownerDocument: doc };
    const placed: object[] = [];
    const cancel = withContextMenuArea(positioner, "ctx", (area) => placed.push(area));
    cancel();
    expect(frames.size).toBe(0);
    positioner.isConnected = true;
    runFrame();
    expect(placed).toEqual([]);
  });

  it("places nothing when there is no area by that id, or no id", () => {
    const { doc } = setup();
    const positioner = { isConnected: true, getRootNode: () => doc, ownerDocument: doc };
    const placed: object[] = [];
    withContextMenuArea(positioner, "missing", (area) => placed.push(area));
    withContextMenuArea(positioner, undefined, (area) => placed.push(area));
    expect(placed).toEqual([]);
  });
});

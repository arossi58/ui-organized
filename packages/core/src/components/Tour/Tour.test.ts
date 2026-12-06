import { describe, it, expect } from "vitest";
import {
  defaultTourActions,
  growTourRect,
  observeDocumentHeight,
  scrollTourTargetIntoView,
  tourClipPath,
  type TourDocument,
  type TourTarget,
} from "./Tour.styles.js";

describe("growTourRect", () => {
  it("grows a rect by the spotlight offset on every side", () => {
    expect(growTourRect({ x: 100, y: 50, width: 40, height: 20 })).toEqual({
      x: 90,
      y: 40,
      width: 60,
      height: 40,
    });
    expect(growTourRect({ x: 0, y: 0, width: 10, height: 10 }, 2)).toEqual({
      x: -2,
      y: -2,
      width: 14,
      height: 14,
    });
  });
});

/**
 * The path zag's `getClipPath` returns for the same input, so Angular's
 * backdrop cuts the same hole as the other three.
 */
describe("tourClipPath", () => {
  it("covers the root and cuts out the rect, rounded", () => {
    expect(
      tourClipPath({
        rootSize: { width: 800, height: 600 },
        rect: { x: 90, y: 40, width: 60, height: 40 },
        radius: 4,
      }),
    ).toBe(
      "M800,600 H0 V0 H800 V600 Z " +
        "M94,40 a4,4,0,0,0-4,4 V76 a4,4,0,0,0,4,4 H146 a4,4,0,0,0,4-4 V44 a4,4,0,0,0-4-4 Z",
    );
  });

  it("draws square corners with no radius", () => {
    expect(
      tourClipPath({
        rootSize: { width: 10, height: 10 },
        rect: { x: 1, y: 2, width: 3, height: 4 },
      }),
    ).toBe(
      "M10,10 H0 V0 H10 V10 Z M1,2 a0,0,0,0,0-0,0 V6 a0,0,0,0,0,0,0 H4 a0,0,0,0,0,0-0 V2 a0,0,0,0,0-0-0 Z",
    );
  });
});

describe("defaultTourActions", () => {
  const steps = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("is Back and Next before the last step", () => {
    expect(defaultTourActions(steps, "a")).toEqual([
      { label: "Back", action: "prev" },
      { label: "Next", action: "next" },
    ]);
    expect(defaultTourActions(steps, "b")[1]).toEqual({ label: "Next", action: "next" });
  });

  it("is Back and Done on the last step, and Done ends the tour", () => {
    expect(defaultTourActions(steps, "c")).toEqual([
      { label: "Back", action: "prev" },
      { label: "Done", action: "dismiss" },
    ]);
  });

  it("takes Done's label from the caller", () => {
    expect(defaultTourActions(steps, "c", "Finish")[1]).toEqual({
      label: "Finish",
      action: "dismiss",
    });
  });

  it("counts the steps a reader sees, so a trailing wait does not keep Next", () => {
    const waiting = [{ id: "a" }, { id: "b" }, { id: "w", type: "wait" }];
    expect(defaultTourActions(waiting, "b")[1]).toEqual({ label: "Done", action: "dismiss" });
    // The waiting step itself is not a card, so it is never "the last one".
    expect(defaultTourActions(waiting, "w")[1]).toEqual({ label: "Next", action: "next" });
  });

  it("is Back and Next with no step", () => {
    expect(defaultTourActions(steps, null)[1]).toEqual({ label: "Next", action: "next" });
    expect(defaultTourActions([], "a")[1]).toEqual({ label: "Next", action: "next" });
  });
});

describe("observeDocumentHeight", () => {
  function fakeDocument() {
    let observed: (() => void) | null = null;
    const listeners = new Set<() => void>();
    const doc = {
      documentElement: { scrollHeight: 1000 },
      defaultView: {
        ResizeObserver: class {
          constructor(callback: () => void) {
            observed = callback;
          }
          observe() {}
          disconnect() {
            observed = null;
          }
        },
        addEventListener: (_type: "resize", listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: "resize", listener: () => void) => listeners.delete(listener),
      },
    } satisfies TourDocument;
    return {
      doc,
      grow: (height: number) => {
        doc.documentElement.scrollHeight = height;
        observed?.();
      },
      resize: () => listeners.forEach((listener) => listener()),
      listening: () => observed != null || listeners.size > 0,
    };
  }

  it("reports now, on every change, and once per height", () => {
    const fake = fakeDocument();
    const heights: number[] = [];
    observeDocumentHeight((height) => heights.push(height), fake.doc);
    fake.grow(2400);
    fake.grow(2400);
    fake.resize();
    fake.grow(900);
    expect(heights).toEqual([1000, 2400, 900]);
  });

  it("stops when told to", () => {
    const fake = fakeDocument();
    const heights: number[] = [];
    const stop = observeDocumentHeight((height) => heights.push(height), fake.doc);
    stop();
    expect(fake.listening()).toBe(false);
    fake.grow(2400);
    expect(heights).toEqual([1000]);
  });

  it("does nothing without a document", () => {
    const heights: number[] = [];
    observeDocumentHeight((height) => heights.push(height), undefined)();
    expect(heights).toEqual([]);
  });
});

describe("scrollTourTargetIntoView", () => {
  /** A target that records the margin it had while it was scrolled to. */
  function fakeTarget(margin = "") {
    const calls: { options: unknown; margin: string }[] = [];
    const target: TourTarget = {
      style: { scrollMargin: margin },
      scrollIntoView(options) {
        calls.push({ options, margin: target.style.scrollMargin });
      },
    };
    return { target, calls };
  }

  it("keeps the spotlight's offset clear for the scroll, as zag's options do", () => {
    const { target, calls } = fakeTarget();
    scrollTourTargetIntoView(target);
    expect(calls).toEqual([
      { options: { behavior: "instant", block: "nearest", inline: "nearest" }, margin: "10px" },
    ]);
  });

  it("puts the target's own margin back", () => {
    const { target, calls } = fakeTarget("4px");
    scrollTourTargetIntoView(target, 24);
    expect(calls[0]!.margin).toBe("24px");
    expect(target.style.scrollMargin).toBe("4px");
  });
});

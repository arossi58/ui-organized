import { describe, expect, it } from "vitest";
import {
  PAGINATION_COMPACT_ATTRIBUTE,
  PAGINATION_FULL_WIDTH_PROPERTY,
  defaultPaginationCompactLabel,
  fitPagination,
  observePaginationFit,
} from "./pagination.js";

describe("fitPagination", () => {
  /** A root whose list is `room` wide and holds items at these [left, right] boxes. */
  const pagination = (room: number, items: [number, number][], compact = false) => {
    const attributes = new Map<string, string>(compact ? [[PAGINATION_COMPACT_ATTRIBUTE, ""]] : []);
    const properties = new Map<string, string>();
    const list = {
      clientWidth: room,
      querySelectorAll: () =>
        items.map(([left, right]) => ({
          getBoundingClientRect: () => ({ left, right, width: right - left }),
        })),
    };
    const root = {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => void attributes.set(name, value),
      removeAttribute: (name: string) => void attributes.delete(name),
      style: {
        setProperty: (name: string, value: string) => void properties.set(name, value),
        removeProperty: (name: string) => {
          const value = properties.get(name) ?? "";
          properties.delete(name);
          return value;
        },
      },
      querySelector: () => list,
    };
    fitPagination(root);
    return {
      compact: attributes.has(PAGINATION_COMPACT_ATTRIBUTE),
      width: properties.get(PAGINATION_FULL_WIDTH_PROPERTY),
    };
  };

  it("keeps every number when the row fits", () => {
    expect(
      pagination(300, [
        [0, 32],
        [36, 68],
        [72, 104],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("goes compact when the items span more than the row, and keeps the full width", () => {
    expect(
      pagination(100, [
        [0, 32],
        [36, 68],
        [72, 104.2],
      ]),
    ).toEqual({ compact: true, width: "105px" });
  });

  it("decides afresh, so a row that fits again leaves the compact form", () => {
    expect(
      pagination(
        300,
        [
          [0, 32],
          [36, 68],
        ],
        true,
      ),
    ).toEqual({ compact: false, width: undefined });
  });

  it("measures the span the same way right to left", () => {
    expect(
      pagination(100, [
        [72, 104],
        [36, 68],
        [-10, 32],
      ]),
    ).toEqual({ compact: true, width: "114px" });
  });

  it("skips items that are not painted", () => {
    expect(
      pagination(100, [
        [0, 32],
        [500, 500],
        [36, 68],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("does nothing without layout", () => {
    expect(
      pagination(0, [
        [0, 32],
        [36, 900],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("says which page of how many by default", () => {
    expect(defaultPaginationCompactLabel(3, 9)).toBe("Page 3 of 9");
  });
});

describe("observePaginationFit", () => {
  /** A row whose list is `room.width` wide, two 100px items, and fake observer and frames. */
  const setup = () => {
    const room = { width: 300 };
    const attributes = new Map<string, string>();
    const list = {
      get clientWidth() {
        return room.width;
      },
      querySelectorAll: () =>
        (
          [
            [0, 100],
            [100, 200],
          ] as [number, number][]
        ).map(([left, right]) => ({
          getBoundingClientRect: () => ({ left, right, width: right - left }),
        })),
    };
    const root = {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => void attributes.set(name, value),
      removeAttribute: (name: string) => void attributes.delete(name),
      style: { setProperty: () => {}, removeProperty: () => "" },
      querySelector: () => list,
    };
    let notify = () => {};
    const observed: unknown[] = [];
    let disconnected = false;
    class FakeObserver {
      constructor(callback: () => void) {
        notify = callback;
      }
      observe(target: unknown) {
        observed.push(target);
      }
      disconnect() {
        disconnected = true;
      }
    }
    const frames = new Map<number, () => void>();
    let next = 1;
    const fit = observePaginationFit(root, {
      ResizeObserver: FakeObserver,
      requestAnimationFrame: (callback) => {
        frames.set(next, callback);
        return next++;
      },
      cancelAnimationFrame: (handle) => void frames.delete(handle),
    });
    const runFrames = () => {
      const due = [...frames.values()];
      frames.clear();
      for (const callback of due) callback();
    };
    return {
      room,
      root,
      fit,
      frames,
      runFrames,
      observed,
      resized: () => notify(),
      compact: () => attributes.has(PAGINATION_COMPACT_ATTRIBUTE),
      disconnected: () => disconnected,
    };
  };

  it("fits the row in the frame after a resize, not in the observer's callback (#382)", () => {
    const row = setup();
    expect(row.observed).toEqual([row.root]);
    row.room.width = 150;
    row.resized();
    // Fitting here could resize what the browser is still reporting on.
    expect(row.compact()).toBe(false);
    row.runFrames();
    expect(row.compact()).toBe(true);
    row.room.width = 300;
    row.resized();
    row.runFrames();
    expect(row.compact()).toBe(false);
  });

  it("fits once for any number of resizes before the frame", () => {
    const row = setup();
    row.resized();
    row.resized();
    row.resized();
    expect(row.frames.size).toBe(1);
  });

  it("cancels a waiting fit and stops observing when disconnected", () => {
    const row = setup();
    row.room.width = 150;
    row.resized();
    row.fit.disconnect();
    expect(row.disconnected()).toBe(true);
    expect(row.frames.size).toBe(0);
    row.runFrames();
    expect(row.compact()).toBe(false);
  });

  it("does nothing without a ResizeObserver", () => {
    const root = {} as Parameters<typeof observePaginationFit>[0];
    const saved = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    try {
      expect(() => observePaginationFit(root).disconnect()).not.toThrow();
    } finally {
      if (saved !== undefined) (globalThis as { ResizeObserver?: unknown }).ResizeObserver = saved;
    }
  });
});

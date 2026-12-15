import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { measureCells, watchCells } from "./columns.js";

/**
 * Just enough of a rendered header for `measureCells`: whole-pixel sizes as the
 * DOM rounds them, plus the fractional rects and text width layout really has.
 */
interface Header {
  id: string;
  /** The inner wrapper's real width, and the label's box and full text width. */
  inner: number;
  label: number;
  text: number;
  /** Width of the inner wrapper's content beyond its box (it overflows). */
  overflow?: number;
}

function fakeRoot(headers: Header[], fonts?: FakeFonts) {
  const doc = {
    fonts,
    createRange: () => {
      let node: { text: number } | undefined;
      return {
        selectNodeContents: (target: { text: number }) => (node = target),
        getBoundingClientRect: () => ({ width: node?.text ?? 0 }),
        detach: () => {},
      };
    },
  };
  const ths = headers.map((h) => {
    const label = {
      ownerDocument: doc,
      get text() {
        return h.text;
      },
      get scrollWidth() {
        return Math.round(h.text);
      },
      get clientWidth() {
        return Math.round(h.label);
      },
      getBoundingClientRect: () => ({ width: h.label }),
    };
    const inner = {
      ownerDocument: doc,
      get offsetWidth() {
        return Math.round(h.inner);
      },
      get scrollWidth() {
        return Math.round(h.inner + (h.overflow ?? 0));
      },
      getBoundingClientRect: () => ({ width: h.inner }),
    };
    return {
      dataset: { columnId: h.id },
      querySelector: (selector: string) =>
        selector === ".data-table__head-inner"
          ? inner
          : selector === ".data-table__head-label"
            ? label
            : null,
    };
  });
  return {
    ownerDocument: doc,
    querySelector: (selector: string) => (selector === "thead" ? null : {}),
    querySelectorAll: () => ths,
    headers,
  } as unknown as Element & { headers: Header[] };
}

class FakeFonts {
  listeners = new Set<() => void>();
  resolveReady!: () => void;
  ready = new Promise<void>((resolve) => (this.resolveReady = resolve));
  addEventListener(_type: string, listener: () => void) {
    this.listeners.add(listener);
  }
  removeEventListener(_type: string, listener: () => void) {
    this.listeners.delete(listener);
  }
  loadingdone() {
    for (const listener of this.listeners) listener();
  }
}

beforeEach(() => {
  vi.stubGlobal("getComputedStyle", () => ({ paddingInlineStart: "12px", paddingLeft: "12px" }));
});
afterEach(() => vi.unstubAllGlobals());

describe("measureCells", () => {
  it("rounds a header's fractional width up, never down", () => {
    // "Status" at 63.4px fits its box exactly; scrollWidth reads 63.
    const root = fakeRoot([{ id: "status", inner: 63.4, label: 63.4, text: 63.4 }]);
    expect(measureCells(root)?.headers.status).toBe(64);
  });

  it("adds a truncated label's full fractional shortfall back", () => {
    // Text 84.28px in a 40px label: whole pixels say 44 short, really 44.28.
    const root = fakeRoot([{ id: "status", inner: 56, label: 40, text: 84.28 }]);
    expect(measureCells(root)?.headers.status).toBe(101);
  });

  it("keeps a whole width whole", () => {
    const root = fakeRoot([{ id: "name", inner: 80, label: 60, text: 60 }]);
    expect(measureCells(root)?.headers.name).toBe(80);
  });

  it("keeps the whole-pixel reading where the content overflows its box", () => {
    const root = fakeRoot([{ id: "name", inner: 80, label: 60, text: 60, overflow: 6 }]);
    expect(measureCells(root)?.headers.name).toBe(86);
  });
});

describe("watchCells", () => {
  it("measures again once the fonts are ready and when more finish loading", async () => {
    const fonts = new FakeFonts();
    const root = fakeRoot([{ id: "status", inner: 50, label: 50, text: 50 }], fonts);
    const seen: (number | undefined)[] = [];
    const stop = watchCells(root, (metrics) => seen.push(metrics?.headers.status));
    expect(seen).toEqual([50]);

    // The web font swaps in: wider text, and no element changed size.
    root.headers[0]!.text = 63.4;
    root.headers[0]!.label = 50;
    fonts.resolveReady();
    await fonts.ready;
    await Promise.resolve();
    expect(seen).toEqual([50, 64]);

    root.headers[0]!.text = 70.2;
    fonts.loadingdone();
    expect(seen).toEqual([50, 64, 71]);

    stop();
    expect(fonts.listeners.size).toBe(0);
  });

  it("does not report after cleanup when the fonts settle late", async () => {
    const fonts = new FakeFonts();
    const root = fakeRoot([{ id: "status", inner: 50, label: 50, text: 50 }], fonts);
    const onChange = vi.fn();
    const stop = watchCells(root, onChange);
    stop();
    root.headers[0]!.text = 63.4;
    fonts.resolveReady();
    await fonts.ready;
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

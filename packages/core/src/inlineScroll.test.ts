import { afterEach, describe, expect, it } from "vitest";
import {
  NO_INLINE_SCROLL,
  createInlineScroller,
  inlineScrollState,
  inlineScrollTarget,
  revealTarget,
  type InlineScrollMetrics,
  type InlineScrollState,
} from "./inlineScroll.js";

/** A 300px frame around a row of 600px of tabs, scrolled `scrollStart` in. */
const metrics = (over: Partial<InlineScrollMetrics> = {}): InlineScrollMetrics => ({
  scrollStart: 0,
  scrollWidth: 600,
  clientWidth: 252,
  needed: 600,
  available: 300,
  ...over,
});

describe("inlineScrollState", () => {
  it("is nothing at all while the row fits its frame", () => {
    expect(inlineScrollState(metrics({ scrollWidth: 300, clientWidth: 300, needed: 300 }))).toBe(
      NO_INLINE_SCROLL,
    );
    expect(inlineScrollState(metrics({ scrollWidth: 280, clientWidth: 300, needed: 280 }))).toBe(
      NO_INLINE_SCROLL,
    );
  });

  it("takes a sub-pixel excess as a fit", () => {
    expect(inlineScrollState(metrics({ needed: 300.6 })).overflowing).toBe(false);
    expect(inlineScrollState(metrics({ needed: 302 })).overflowing).toBe(true);
  });

  it("measures against the frame, so the narrower row beside its buttons cannot flip it", () => {
    // 290px of tabs in a 300px frame fit. With the buttons shown the row is
    // 252px wide and still reports 290 of content; against the row that would
    // read as overflowing for ever, against the frame it lets go.
    expect(
      inlineScrollState(metrics({ scrollWidth: 290, clientWidth: 252, needed: 290 })).overflowing,
    ).toBe(false);
    // And a row of 310px overflows whether or not the buttons are showing yet.
    expect(
      inlineScrollState(metrics({ scrollWidth: 310, clientWidth: 300, needed: 310 })).overflowing,
    ).toBe(true);
    expect(
      inlineScrollState(metrics({ scrollWidth: 310, clientWidth: 252, needed: 310 })).overflowing,
    ).toBe(true);
  });

  it("counts the row's borders as room it needs", () => {
    // A bordered track hugging its tabs: 298px of padding box and 2px of border
    // fill a 300px frame exactly.
    expect(inlineScrollState(metrics({ scrollWidth: 298, needed: 300 })).overflowing).toBe(false);
  });

  it("reports which ways there is more to see", () => {
    expect(inlineScrollState(metrics())).toEqual<InlineScrollState>({
      overflowing: true,
      canScrollStart: false,
      canScrollEnd: true,
    });
    expect(inlineScrollState(metrics({ scrollStart: 100 }))).toEqual<InlineScrollState>({
      overflowing: true,
      canScrollStart: true,
      canScrollEnd: true,
    });
    // 600 − 252 = 348 is the end; a smooth scroll that stops a fraction short is there.
    expect(inlineScrollState(metrics({ scrollStart: 347.5 }))).toEqual<InlineScrollState>({
      overflowing: true,
      canScrollStart: true,
      canScrollEnd: false,
    });
  });

  it("reads a frame with no width as not overflowing", () => {
    // `display: contents` (a vertical list) and a hidden ancestor both report 0.
    expect(inlineScrollState(metrics({ available: 0 }))).toBe(NO_INLINE_SCROLL);
  });
});

describe("inlineScrollTarget", () => {
  it("moves most of the visible row each press", () => {
    expect(inlineScrollTarget(metrics(), 1)).toBeCloseTo(252 * 0.8);
    expect(inlineScrollTarget(metrics({ scrollStart: 300 }), -1)).toBeCloseTo(300 - 252 * 0.8);
  });

  it("stops at either end rather than past it", () => {
    expect(inlineScrollTarget(metrics({ scrollStart: 300 }), 1)).toBe(348);
    expect(inlineScrollTarget(metrics({ scrollStart: 50 }), -1)).toBe(0);
    expect(inlineScrollTarget(metrics({ scrollStart: 348 }), 1)).toBe(348);
  });
});

describe("revealTarget", () => {
  const at = (scrollStart: number) => metrics({ scrollStart });

  it("leaves an item that shows whole where it is", () => {
    expect(revealTarget(at(0), { start: 10, end: 90 })).toBeNull();
    expect(revealTarget(at(0), { start: 172, end: 252 })).toBeNull();
  });

  it("brings an item cut off at the end to the end edge", () => {
    // 40px of it past the 252px edge: move 40.
    expect(revealTarget(at(0), { start: 212, end: 292 })).toBe(40);
  });

  it("brings an item cut off at the start to the start edge", () => {
    expect(revealTarget(at(200), { start: -30, end: 50 })).toBe(170);
  });

  it("aligns an item wider than what shows to its start", () => {
    expect(revealTarget(at(0), { start: 100, end: 400 })).toBe(100);
    expect(revealTarget(at(100), { start: 0, end: 300 })).toBeNull();
  });

  it("keeps clear of the row's padding", () => {
    expect(revealTarget(at(100), { start: 2, end: 60 }, { start: 4, end: 4 })).toBe(98);
    expect(revealTarget(at(0), { start: 180, end: 250 }, { start: 4, end: 4 })).toBe(2);
  });

  it("never asks for a scroll past either end", () => {
    expect(revealTarget(at(340), { start: 200, end: 290 })).toBe(348);
    expect(revealTarget(at(5), { start: -20, end: 40 })).toBe(0);
  });
});

// ─── createInlineScroller ──────────────────────────────────────────────────

class FakeTarget {
  private listeners = new Map<string, Set<(event: any) => void>>();
  addEventListener(type: string, listener: (event: any) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }
  removeEventListener(type: string, listener: (event: any) => void) {
    this.listeners.get(type)?.delete(listener);
  }
  dispatch(type: string, event: object = {}) {
    for (const listener of this.listeners.get(type) ?? []) listener({ target: this, ...event });
  }
  listenerCount() {
    return [...this.listeners.values()].reduce((n, set) => n + set.size, 0);
  }
}

/** One tab: a box at `left` along the content, `width` wide. */
class FakeItem {
  constructor(
    readonly row: FakeRow,
    public left: number,
    public width: number,
  ) {}
  getBoundingClientRect() {
    // Where the browser would draw it: from the row's start edge, less the
    // scroll. Scrolling toward the end moves the content left in ltr and right
    // in rtl.
    const { row } = this;
    if (row.dir === "rtl") {
      const right = row.x + row.clientWidth - this.left + row.scrollStart();
      return { left: right - this.width, right };
    }
    const left = row.x - row.scrollStart() + this.left;
    return { left, right: left + this.width };
  }
}

/**
 * A row with no layout: the test sets its content and its width. `scrollLeft`
 * follows the browsers' rtl model, 0 at the start and negative toward the end.
 */
class FakeRow extends FakeTarget {
  x = 24;
  clientWidth = 252;
  clientLeft = 0;
  borders = 0;
  dir: "ltr" | "rtl" = "ltr";
  padding = { left: 0, right: 0 };
  children: FakeItem[] = [];
  private left = 0;
  smoothTo: number | null = null;
  /** Every smooth scroll asked for, in order. */
  smoothCalls: number[] = [];

  get offsetWidth() {
    return this.clientWidth + this.borders;
  }
  get scrollWidth() {
    // Item offsets already include the start padding; the end padding is added.
    const content = this.children.reduce((end, item) => Math.max(end, item.left + item.width), 0);
    return Math.max(this.clientWidth, content + this.padding.right);
  }
  get scrollLeft() {
    return this.left;
  }
  set scrollLeft(value: number) {
    const max = Math.max(0, this.scrollWidth - this.clientWidth);
    const start = Math.min(Math.max(this.dir === "rtl" ? -value : value, 0), max);
    this.left = this.dir === "rtl" ? -start : start;
  }
  scrollStart() {
    return this.dir === "rtl" ? -this.left : this.left;
  }
  scrollTo({ left, behavior }: { left: number; behavior?: string }) {
    if (behavior === "smooth") {
      this.smoothTo = left;
      this.smoothCalls.push(left);
    } else this.scrollLeft = left;
  }
  getBoundingClientRect() {
    return { left: this.x, right: this.x + this.offsetWidth };
  }
  contains(other: unknown) {
    return other === this || this.children.includes(other as FakeItem);
  }
  /** `count` tabs of `width`, side by side. */
  fill(count: number, width = 80) {
    this.children = Array.from({ length: count }, (_, i) => new FakeItem(this, i * width, width));
    return this;
  }
}

class FakeObserver {
  static instances: FakeObserver[] = [];
  observed: unknown[] = [];
  constructor(readonly callback: () => void) {
    FakeObserver.instances.push(this);
  }
  observe(target: unknown) {
    this.observed.push(target);
  }
  disconnect() {
    this.observed = [];
  }
  fire() {
    this.callback();
  }
}

function setup(row: FakeRow, frameWidth = 300) {
  FakeObserver.instances = [];
  const frame = { clientWidth: frameWidth };
  const states: InlineScrollState[] = [];
  // A frame's handle is its place in the queue, counted from 1, until the queue runs.
  const frames: (() => void)[] = [];
  const cancelled = new Set<number>();
  const scroller = createInlineScroller({
    frame,
    row,
    onChange: (state) => states.push(state),
    ResizeObserver: FakeObserver,
    MutationObserver: FakeObserver,
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame: (handle) => cancelled.add(handle),
    getComputedStyle: (el) =>
      el === row
        ? {
            direction: row.dir,
            paddingLeft: `${row.padding.left}px`,
            paddingRight: `${row.padding.right}px`,
          }
        : {},
  });
  const [resize, mutation] = FakeObserver.instances;
  const nextFrame = () => {
    const due = frames.splice(0);
    const skip = new Set(cancelled);
    cancelled.clear();
    due.forEach((callback, i) => skip.has(i + 1) || callback());
  };
  return { frame, scroller, states, resize: resize!, mutation: mutation!, nextFrame, frames };
}

describe("createInlineScroller", () => {
  it("reports its first reading synchronously, before anything is painted", () => {
    const { states } = setup(new FakeRow().fill(8));
    expect(states).toEqual([{ overflowing: true, canScrollStart: false, canScrollEnd: true }]);
  });

  it("reports a row that fits as nothing, and says nothing more until that changes", () => {
    const row = new FakeRow().fill(3);
    const { states, scroller, resize, nextFrame } = setup(row);
    expect(states).toEqual([NO_INLINE_SCROLL]);
    resize.fire();
    nextFrame();
    scroller.update();
    expect(states).toHaveLength(1);
  });

  it("never measures inside the observer's callback, only in the frame after it", () => {
    const row = new FakeRow().fill(3);
    const { frame, states, resize, frames, nextFrame } = setup(row);
    frame.clientWidth = 200;
    row.clientWidth = 200;
    resize.fire();
    resize.fire();
    // Two notifications, one frame, and no reading yet.
    expect(frames).toHaveLength(1);
    expect(states).toHaveLength(1);
    nextFrame();
    expect(states.at(-1)).toEqual({ overflowing: true, canScrollStart: false, canScrollEnd: true });
  });

  it("watches the frame, the row and every item, and items added later", () => {
    const row = new FakeRow().fill(2);
    const { frame, resize, mutation, states, nextFrame } = setup(row);
    expect(resize.observed).toEqual([frame, row, ...row.children]);
    row.fill(9);
    mutation.fire();
    expect(resize.observed).toEqual([frame, row, ...row.children]);
    nextFrame();
    expect(states.at(-1)?.overflowing).toBe(true);
  });

  it("follows the scroll to either end", () => {
    const row = new FakeRow().fill(8);
    const { states } = setup(row);
    row.scrollLeft = 100;
    row.dispatch("scroll");
    expect(states.at(-1)).toEqual({ overflowing: true, canScrollStart: true, canScrollEnd: true });
    row.scrollLeft = 10_000;
    row.dispatch("scroll");
    expect(states.at(-1)).toEqual({ overflowing: true, canScrollStart: true, canScrollEnd: false });
  });

  it("scrolls by most of a row, smoothly", () => {
    const row = new FakeRow().fill(8);
    const { scroller } = setup(row);
    scroller.scrollBy(1);
    expect(row.smoothTo).toBeCloseTo(252 * 0.8);
  });

  it("counts from the right under rtl, where scrollLeft runs negative", () => {
    const row = new FakeRow().fill(8);
    row.dir = "rtl";
    const { scroller, states } = setup(row);
    expect(states.at(-1)).toEqual({ overflowing: true, canScrollStart: false, canScrollEnd: true });
    scroller.scrollBy(1);
    expect(row.smoothTo).toBeCloseTo(-252 * 0.8);
    row.scrollLeft = -100;
    row.dispatch("scroll");
    expect(states.at(-1)).toEqual({ overflowing: true, canScrollStart: true, canScrollEnd: true });
  });

  it("brings a hidden item into view, moving the row and nothing else", () => {
    const row = new FakeRow().fill(8);
    const { scroller } = setup(row);
    // The seventh tab, 480–560 along the content, against a 252px window.
    scroller.reveal(row.children[6]);
    expect(row.scrollLeft).toBe(560 - 252);
    scroller.reveal(row.children[0]);
    expect(row.scrollLeft).toBe(0);
  });

  it("reveals under rtl too", () => {
    const row = new FakeRow().fill(8);
    row.dir = "rtl";
    const { scroller } = setup(row);
    scroller.reveal(row.children[6]);
    expect(row.scrollLeft).toBe(-(560 - 252));
    scroller.reveal(row.children[1]);
    expect(row.scrollLeft).toBe(-80);
  });

  it("counts the end padding that a row which does not scroll yet leaves out of scrollWidth", () => {
    // A bordered track: 4px of padding and a 1px border each side, its tabs
    // needing 290px. The browser has narrowed it to the 300px frame and reports
    // the overflow into its end padding as nothing at all.
    const row = new FakeRow().fill(29, 10);
    row.padding = { left: 4, right: 4 };
    row.children.forEach((item) => (item.left += 4));
    row.clientLeft = 1;
    row.borders = 2;
    row.clientWidth = 298;
    Object.defineProperty(row, "scrollWidth", { get: () => 298 });
    const { states } = setup(row);
    // 1 + 4 + 290 + 4 + 1 = 300 fits exactly; one more tab does not.
    expect(states.at(-1)?.overflowing).toBe(false);
    row.children.push(new FakeItem(row, 294, 10));
    const second = setup(row);
    expect(second.states.at(-1)?.overflowing).toBe(true);
  });

  it("keeps a revealed item clear of the row's padding", () => {
    const row = new FakeRow().fill(8);
    row.padding = { left: 4, right: 4 };
    row.children.forEach((item) => (item.left += 4));
    const { scroller } = setup(row);
    scroller.reveal(row.children[6]);
    // Its end at 564, the window's usable end at 248.
    expect(row.scrollLeft).toBe(564 - 248);
  });

  it("brings an item that takes focus into view, smoothly, a frame later", () => {
    const row = new FakeRow().fill(8);
    const { nextFrame } = setup(row);
    row.dispatch("focusin", { target: row.children[5] });
    // WebKit scrolls to the focused element itself after `focusin`, which stops
    // a smooth scroll started inside it (#377). So nothing moves yet.
    expect(row.smoothTo).toBeNull();
    nextFrame();
    expect(row.smoothCalls).toEqual([480 - 252]);
  });

  it("measures the focused item where it is by then, after the browser's own scroll", () => {
    const row = new FakeRow().fill(8);
    const { nextFrame } = setup(row);
    // The browser brings the seventh tab whole into view as it takes focus.
    row.dispatch("focusin", { target: row.children[6] });
    row.scrollLeft = 560 - 252;
    nextFrame();
    expect(row.smoothCalls).toEqual([]);
    // And the eighth only part way: 40px of it still past the end.
    row.dispatch("focusin", { target: row.children[7] });
    row.scrollLeft = 640 - 252 - 40;
    nextFrame();
    expect(row.smoothCalls).toEqual([640 - 252]);
  });

  it("follows only the last item to take focus before the frame", () => {
    const row = new FakeRow().fill(8);
    const { nextFrame } = setup(row);
    row.dispatch("focusin", { target: row.children[5] });
    row.dispatch("focusin", { target: row.children[6] });
    nextFrame();
    expect(row.smoothCalls).toEqual([560 - 252]);
  });

  it("lets a press of a button or a reveal replace a focus reveal still waiting", () => {
    const row = new FakeRow().fill(8);
    const { scroller, nextFrame } = setup(row);
    row.dispatch("focusin", { target: row.children[7] });
    scroller.scrollBy(1);
    nextFrame();
    expect(row.smoothCalls).toEqual([252 * 0.8]);

    row.dispatch("focusin", { target: row.children[7] });
    scroller.reveal(row.children[6]);
    nextFrame();
    expect(row.scrollLeft).toBe(560 - 252);
    expect(row.smoothCalls).toEqual([252 * 0.8]);
  });

  describe("under reduced motion", () => {
    const g = globalThis as { matchMedia?: unknown };
    const saved = g.matchMedia;
    afterEach(() => {
      g.matchMedia = saved;
    });

    it("scrolls a focused item into view at once, and instantly", () => {
      g.matchMedia = (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)" });
      const row = new FakeRow().fill(8);
      const { frames } = setup(row);
      row.dispatch("focusin", { target: row.children[5] });
      expect(row.scrollLeft).toBe(480 - 252);
      expect(row.smoothTo).toBeNull();
      expect(frames).toHaveLength(0);
    });
  });

  it("leaves a row that fits alone, whatever is asked of it", () => {
    const row = new FakeRow().fill(3);
    const { scroller, nextFrame } = setup(row);
    scroller.reveal(row.children[2]);
    row.dispatch("focusin", { target: row.children[2] });
    nextFrame();
    expect(row.scrollLeft).toBe(0);
    expect(row.smoothTo).toBeNull();
  });

  it("lets go of everything when destroyed", () => {
    const row = new FakeRow().fill(8);
    const { scroller, resize, mutation, states, frames } = setup(row);
    resize.fire();
    row.dispatch("focusin", { target: row.children[7] });
    scroller.destroy();
    expect(row.listenerCount()).toBe(0);
    expect(resize.observed).toEqual([]);
    expect(mutation.observed).toEqual([]);
    // Even a frame that was asked for before, and runs regardless, does nothing.
    frames.forEach((callback) => callback());
    expect(states).toHaveLength(1);
    expect(row.smoothTo).toBeNull();
  });
});

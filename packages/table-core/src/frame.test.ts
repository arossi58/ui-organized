/**
 * Resize work waits for the next animation frame.
 *
 * Work done inside a ResizeObserver callback (or in a microtask straight after
 * one, where Vue and Svelte re-render) can resize what the browser has just
 * reported on, and Safari raises that as an uncaught "ResizeObserver loop"
 * error. These pin the timing every adapter now inherits: nothing happens in
 * the callback, one run per frame however many callbacks came before it, and
 * none at all after cleanup. The readings taken synchronously at setup stay
 * synchronous.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchCells } from "./columns.js";
import { oncePerFrame } from "./frame.js";
import { watchWidth } from "./responsive.js";
import { watchHorizontalScroll } from "./scroll.js";

/** A frame clock the test advances by hand. */
class FakeFrames {
  private next = 1;
  private pending = new Map<number, () => void>();
  request = vi.fn((callback: () => void) => {
    const handle = this.next++;
    this.pending.set(handle, callback);
    return handle;
  });
  cancel = vi.fn((handle: number) => {
    this.pending.delete(handle);
  });
  get size() {
    return this.pending.size;
  }
  /** Run the next frame: every callback requested before it. */
  flush() {
    const due = [...this.pending.values()];
    this.pending.clear();
    for (const callback of due) callback();
  }
}

/** A ResizeObserver the test fires by hand, as the browser would after layout. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  targets = new Set<object>();
  disconnected = false;
  constructor(private callback: (entries: unknown[]) => void) {
    FakeResizeObserver.instances.push(this);
  }
  observe(target: object) {
    this.targets.add(target);
  }
  unobserve(target: object) {
    this.targets.delete(target);
  }
  disconnect() {
    this.disconnected = true;
    this.targets.clear();
  }
  /** Deliver a notification for `target`, its content box `width` wide. */
  fire(target: object, width = 0) {
    this.callback([{ target, contentRect: { width } }]);
  }
}

const observer = () => {
  const last = FakeResizeObserver.instances.at(-1);
  if (!last) throw new Error("nothing was observed");
  return last;
};

let frames: FakeFrames;
beforeEach(() => {
  frames = new FakeFrames();
  FakeResizeObserver.instances = [];
  vi.stubGlobal("requestAnimationFrame", frames.request);
  vi.stubGlobal("cancelAnimationFrame", frames.cancel);
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
});
afterEach(() => vi.unstubAllGlobals());

describe("oncePerFrame", () => {
  it("runs once in the next frame, however often it was scheduled", () => {
    const run = vi.fn();
    const task = oncePerFrame(run);
    task.schedule();
    task.schedule();
    task.schedule();
    expect(run).not.toHaveBeenCalled();
    expect(frames.request).toHaveBeenCalledTimes(1);
    frames.flush();
    expect(run).toHaveBeenCalledTimes(1);
    // A new frame after that one runs again.
    task.schedule();
    frames.flush();
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("drops a run still waiting for its frame", () => {
    const run = vi.fn();
    const task = oncePerFrame(run);
    task.schedule();
    task.cancel();
    expect(frames.cancel).toHaveBeenCalledTimes(1);
    frames.flush();
    expect(run).not.toHaveBeenCalled();
  });

  it("runs at once where there is no frame clock", () => {
    vi.stubGlobal("requestAnimationFrame", undefined);
    const run = vi.fn();
    oncePerFrame(run).schedule();
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("watchWidth", () => {
  /**
   * An element laid out `rect` wide on screen and `offset` wide in layout (they
   * differ under a scaled ancestor), with `client` inside its border and
   * scrollbar, and the given borders and padding a side.
   */
  function box({
    rect,
    offset = Math.round(rect),
    client = offset,
    border = 0,
    padding = 0,
  }: {
    rect: number;
    offset?: number;
    client?: number;
    border?: number;
    padding?: number;
  }) {
    vi.stubGlobal("getComputedStyle", () => ({
      borderLeftWidth: `${border}px`,
      borderRightWidth: `${border}px`,
      paddingLeft: `${padding}px`,
      paddingRight: `${padding}px`,
    }));
    return {
      offsetWidth: offset,
      clientWidth: client,
      getBoundingClientRect: () => ({ width: rect }),
    } as unknown as Element;
  }

  // Not laid out yet, so only the observer reports.
  const element = {} as Element;

  it("reads the first width at once on setup; a later resize still waits a frame", () => {
    const laidOut = box({ rect: 802, client: 800, border: 1 });
    const onWidth = vi.fn();
    watchWidth(laidOut, onWidth);
    expect(onWidth).toHaveBeenCalledTimes(1);
    expect(onWidth).toHaveBeenLastCalledWith(800);

    observer().fire(laidOut, 640);
    expect(onWidth).toHaveBeenCalledTimes(1);
    frames.flush();
    expect(onWidth).toHaveBeenCalledTimes(2);
    expect(onWidth).toHaveBeenLastCalledWith(640);
  });

  it("reads the content box at setup, as the observer does: no padding, no scrollbar", () => {
    // 820.4 wide, 1px borders, 8px padding and a 15px classic scrollbar.
    const onWidth = vi.fn();
    watchWidth(box({ rect: 820.4, offset: 820, client: 803, border: 1, padding: 8 }), onWidth);
    expect(onWidth.mock.calls[0]![0]).toBeCloseTo(787.4);
  });

  it("reads layout pixels at setup under a scaled ancestor", () => {
    const onWidth = vi.fn();
    watchWidth(box({ rect: 410, offset: 820 }), onWidth);
    expect(onWidth).toHaveBeenCalledWith(820);
  });

  it("reports nothing at setup for an element with no layout, rather than 0", () => {
    // Detached or `display: none`: 0 would read as a real width, and pick cards.
    const hidden = box({ rect: 0 });
    const onWidth = vi.fn();
    watchWidth(hidden, onWidth);
    expect(onWidth).not.toHaveBeenCalled();
    observer().fire(hidden, 480);
    frames.flush();
    expect(onWidth).toHaveBeenCalledWith(480);
  });

  it("reports nothing in the observer's callback, the width in the next frame", () => {
    const onWidth = vi.fn();
    watchWidth(element, onWidth);
    observer().fire(element, 480);
    expect(onWidth).not.toHaveBeenCalled();
    frames.flush();
    expect(onWidth).toHaveBeenCalledTimes(1);
    expect(onWidth).toHaveBeenCalledWith(480);
  });

  it("reports once per frame, with the latest width", () => {
    const onWidth = vi.fn();
    watchWidth(element, onWidth);
    observer().fire(element, 480);
    observer().fire(element, 520);
    observer().fire(element, 600);
    frames.flush();
    expect(onWidth).toHaveBeenCalledTimes(1);
    expect(onWidth).toHaveBeenCalledWith(600);
  });

  it("reports nothing after cleanup, even for a resize already seen", () => {
    const onWidth = vi.fn();
    const stop = watchWidth(element, onWidth);
    observer().fire(element, 480);
    stop();
    expect(observer().disconnected).toBe(true);
    expect(frames.size).toBe(0);
    frames.flush();
    expect(onWidth).not.toHaveBeenCalled();
  });
});

describe("watchCells", () => {
  /** A table whose cells' padding is `padding`, with no headers to measure. */
  function table() {
    const head = {};
    const root = {
      ownerDocument: {},
      querySelector: (selector: string) => (selector === "thead" ? head : {}),
      querySelectorAll: () => [],
    } as unknown as Element;
    return { root, head };
  }
  let padding = 12;
  beforeEach(() => {
    padding = 12;
    vi.stubGlobal("getComputedStyle", () => ({ paddingInlineStart: `${padding}px` }));
  });

  it("measures at once on setup, and after a resize only in the next frame", () => {
    const { root, head } = table();
    const onChange = vi.fn();
    watchCells(root, onChange);
    // The first reading is not deferred: the first paint already has it.
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ paddingX: 12, headers: {} });

    padding = 16;
    observer().fire(head);
    expect(onChange).toHaveBeenCalledTimes(1);
    frames.flush();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ paddingX: 16, headers: {} });
  });

  it("measures once for every resize before the frame", () => {
    const { root, head } = table();
    const style = vi.fn(() => ({ paddingInlineStart: `${padding}px` }));
    vi.stubGlobal("getComputedStyle", style);
    watchCells(root, () => {});
    style.mockClear();
    observer().fire(root);
    observer().fire(head);
    observer().fire(root);
    frames.flush();
    expect(style).toHaveBeenCalledTimes(1);
  });

  it("measures nothing after cleanup", () => {
    const { root, head } = table();
    const onChange = vi.fn();
    const stop = watchCells(root, onChange);
    padding = 16;
    observer().fire(head);
    stop();
    frames.flush();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("watchHorizontalScroll", () => {
  /** A viewport `clientWidth` wide whose content is `scrollWidth` wide. */
  function viewport(scrollWidth: number, clientWidth = 800) {
    const listeners = new Set<() => void>();
    const content = {};
    const element = {
      scrollLeft: 0,
      scrollWidth,
      clientWidth,
      firstElementChild: content,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      scroll(left: number) {
        element.scrollLeft = left;
        for (const listener of listeners) listener();
      },
      listeners,
    };
    return { element, content };
  }
  const narrow = { overflowing: false, canScrollLeft: false, canScrollRight: false };
  const wide = { overflowing: true, canScrollLeft: false, canScrollRight: true };

  it("reads at once on setup and on every scroll", () => {
    const { element } = viewport(1600);
    const onState = vi.fn();
    watchHorizontalScroll(element as unknown as HTMLElement, onState);
    expect(onState).toHaveBeenLastCalledWith(wide);
    element.scroll(800);
    expect(onState).toHaveBeenCalledTimes(2);
    expect(onState).toHaveBeenLastCalledWith({
      ...wide,
      canScrollLeft: true,
      canScrollRight: false,
    });
    expect(frames.request).not.toHaveBeenCalled();
  });

  it("observes the viewport and its content, and reads a resize in the next frame", () => {
    const { element, content } = viewport(800);
    const onState = vi.fn();
    watchHorizontalScroll(element as unknown as HTMLElement, onState);
    expect([...observer().targets]).toEqual([element, content]);
    expect(onState).toHaveBeenLastCalledWith(narrow);

    // A column grew: the content is wider, the viewport is not.
    element.scrollWidth = 1600;
    observer().fire(content);
    expect(onState).toHaveBeenCalledTimes(1);
    frames.flush();
    expect(onState).toHaveBeenCalledTimes(2);
    expect(onState).toHaveBeenLastCalledWith(wide);
  });

  it("reads once for every resize before the frame", () => {
    const { element, content } = viewport(800);
    const onState = vi.fn();
    watchHorizontalScroll(element as unknown as HTMLElement, onState);
    observer().fire(element);
    observer().fire(content);
    frames.flush();
    expect(onState).toHaveBeenCalledTimes(2);
  });

  it("stops listening and drops a pending read on cleanup", () => {
    const { element, content } = viewport(800);
    const onState = vi.fn();
    const stop = watchHorizontalScroll(element as unknown as HTMLElement, onState);
    observer().fire(content);
    stop();
    expect(element.listeners.size).toBe(0);
    expect(observer().disconnected).toBe(true);
    frames.flush();
    expect(onState).toHaveBeenCalledTimes(1);
  });
});

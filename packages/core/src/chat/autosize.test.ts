import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { autosize } from "./autosize.js";

const LINE = 24;
const BORDER = 2;

/**
 * A textarea with no layout: its text is `lines` lines long at the current
 * width, it is one line tall when its height is `auto`, and its border is 1px
 * each side.
 */
class FakeStyle {
  /** How many times the height has been written. */
  writes = 0;
  private value = "";
  get height() {
    return this.value;
  }
  set height(value: string) {
    this.writes++;
    this.value = value;
  }
}

class FakeTextarea {
  lines = 1;
  clientWidth = 300;
  style = new FakeStyle();
  private listeners = new Set<() => void>();

  get scrollHeight() {
    return this.lines * LINE;
  }
  get offsetHeight() {
    return this.style.height === "auto" || this.style.height === ""
      ? LINE + BORDER
      : parseFloat(this.style.height);
  }
  get clientHeight() {
    return this.offsetHeight - BORDER;
  }
  addEventListener(_type: "input", listener: () => void) {
    this.listeners.add(listener);
  }
  removeEventListener(_type: "input", listener: () => void) {
    this.listeners.delete(listener);
  }
  /** The reader types: the text is now `lines` lines long. */
  type(lines: number) {
    this.lines = lines;
    for (const listener of this.listeners) listener();
  }
  listenerCount() {
    return this.listeners.size;
  }
}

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

let frames: FakeFrames;
beforeEach(() => {
  frames = new FakeFrames();
  vi.stubGlobal("requestAnimationFrame", frames.request);
  vi.stubGlobal("cancelAnimationFrame", frames.cancel);
});
afterEach(() => vi.unstubAllGlobals());

function setup(lines = 1) {
  const textarea = new FakeTextarea();
  textarea.lines = lines;
  let resized: (() => void) | null = null;
  const disconnect = vi.fn();
  class FakeObserver {
    constructor(callback: () => void) {
      resized = callback;
    }
    observe() {}
    disconnect = disconnect;
  }
  const sizer = autosize(textarea, { ResizeObserver: FakeObserver });
  const resize = (width: number) => {
    textarea.clientWidth = width;
    resized?.();
  };
  return { textarea, sizer, resize, disconnect };
}

describe("autosize", () => {
  it("fits the text, border included, as soon as it's attached", () => {
    const { textarea } = setup(3);
    expect(textarea.style.height).toBe(`${3 * LINE + BORDER}px`);
    // Not a frame later: the first paint is already the right height.
    expect(frames.request).not.toHaveBeenCalled();
  });

  it("grows as the reader types and shrinks as they delete", () => {
    const { textarea } = setup();
    expect(textarea.style.height).toBe(`${LINE + BORDER}px`);
    textarea.type(4);
    expect(textarea.style.height).toBe(`${4 * LINE + BORDER}px`);
    textarea.type(2);
    expect(textarea.style.height).toBe(`${2 * LINE + BORDER}px`);
  });

  it("measures again on update(), for a value set from code", () => {
    const { textarea, sizer } = setup(5);
    textarea.lines = 1;
    sizer.update();
    expect(textarea.style.height).toBe(`${LINE + BORDER}px`);
  });

  it("measures again when the width changes, but not on its own height changes", () => {
    const { textarea, resize } = setup(2);
    textarea.lines = 4;
    resize(300);
    frames.flush();
    expect(textarea.style.height).toBe(`${2 * LINE + BORDER}px`);
    resize(150);
    frames.flush();
    expect(textarea.style.height).toBe(`${4 * LINE + BORDER}px`);
  });

  it("writes nothing in the observer's callback, only in the next frame", () => {
    // A height written while the browser delivers resizes is a ResizeObserver
    // loop, which Safari raises as an uncaught error.
    const { textarea, resize } = setup(2);
    const before = textarea.style.writes;
    textarea.lines = 4;
    resize(150);
    expect(textarea.style.writes).toBe(before);
    expect(textarea.style.height).toBe(`${2 * LINE + BORDER}px`);
    frames.flush();
    expect(textarea.style.height).toBe(`${4 * LINE + BORDER}px`);
  });

  it("measures once for any number of width changes before the frame", () => {
    const { textarea, resize } = setup(2);
    textarea.lines = 4;
    resize(200);
    resize(150);
    resize(180);
    expect(frames.request).toHaveBeenCalledTimes(1);
    const before = textarea.style.writes;
    frames.flush();
    // `update()` writes twice: `auto` to collapse it, then the height.
    expect(textarea.style.writes - before).toBe(2);
    expect(textarea.style.height).toBe(`${4 * LINE + BORDER}px`);
  });

  it("asks for no frame when only its own height changed", () => {
    const { textarea, resize } = setup(2);
    textarea.type(5);
    resize(300);
    expect(frames.request).not.toHaveBeenCalled();
  });

  it("cancels a pending measure on destroy", () => {
    const { textarea, sizer, resize } = setup(2);
    textarea.lines = 4;
    resize(150);
    expect(frames.size).toBe(1);
    sizer.destroy();
    expect(frames.cancel).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
    const before = textarea.style.writes;
    frames.flush();
    expect(textarea.style.writes).toBe(before);
  });

  it("stops listening on destroy", () => {
    const { textarea, sizer, disconnect } = setup();
    expect(textarea.listenerCount()).toBe(1);
    sizer.destroy();
    expect(disconnect).toHaveBeenCalled();
    expect(textarea.listenerCount()).toBe(0);
  });
});

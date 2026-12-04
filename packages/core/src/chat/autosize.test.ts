import { describe, expect, it, vi } from "vitest";
import { autosize } from "./autosize.js";

const LINE = 24;
const BORDER = 2;

/**
 * A textarea with no layout: its text is `lines` lines long at the current
 * width, it is one line tall when its height is `auto`, and its border is 1px
 * each side.
 */
class FakeTextarea {
  lines = 1;
  clientWidth = 300;
  style = { height: "" };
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
    expect(textarea.style.height).toBe(`${2 * LINE + BORDER}px`);
    resize(150);
    expect(textarea.style.height).toBe(`${4 * LINE + BORDER}px`);
  });

  it("stops listening on destroy", () => {
    const { textarea, sizer, disconnect } = setup();
    expect(textarea.listenerCount()).toBe(1);
    sizer.destroy();
    expect(disconnect).toHaveBeenCalled();
    expect(textarea.listenerCount()).toBe(0);
  });
});

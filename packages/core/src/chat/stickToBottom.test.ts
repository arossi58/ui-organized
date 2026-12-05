import { describe, expect, it, vi } from "vitest";
import { createStickToBottom, type StickToBottomOptions } from "./stickToBottom.js";

/**
 * A viewport with no layout: the test sets the content's height, and a scroll
 * event fires only when `flush()` says the browser would have sent one.
 */
class FakeViewport {
  clientHeight = 100;
  scrollHeight: number;
  private top = 0;
  private pending = false;
  private listeners = new Map<string, Set<(event: any) => void>>();
  smoothTo: number | null = null;

  constructor(contentHeight: number) {
    this.scrollHeight = contentHeight;
  }

  get scrollTop() {
    return this.top;
  }
  set scrollTop(value: number) {
    const next = Math.max(0, Math.min(value, this.scrollHeight - this.clientHeight));
    if (next !== this.top) this.pending = true;
    this.top = next;
  }
  scrollTo({ top, behavior }: { top: number; behavior?: string }) {
    if (behavior === "smooth") this.smoothTo = top;
    else this.scrollTop = top;
  }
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
  /** Fire the scroll event the browser would send after scrollTop changed. */
  flush() {
    if (!this.pending) return;
    this.pending = false;
    this.dispatch("scroll");
  }
  /** The reader scrolls to `top`, after `input` (a wheel, touch, key or scrollbar press). */
  userScroll(top: number, input?: "wheel" | "touchmove" | "keydown" | "scrollbar") {
    if (input === "scrollbar") this.dispatch("pointerdown");
    else if (input) this.dispatch(input);
    this.scrollTop = top;
    this.flush();
  }
  /** Content grows or shrinks; the browser clamps scrollTop to the new end. */
  resize(contentHeight: number) {
    this.scrollHeight = contentHeight;
    this.scrollTop = this.top;
  }
}

function setup(contentHeight: number, options: Partial<StickToBottomOptions> = {}) {
  const viewport = new FakeViewport(contentHeight);
  let observed: (() => void) | null = null;
  const disconnect = vi.fn();
  class FakeObserver {
    constructor(callback: () => void) {
      observed = callback;
    }
    observe() {}
    disconnect = disconnect;
  }
  let time = 1000;
  const onChange = vi.fn();
  const engine = createStickToBottom({
    viewport,
    content: {},
    ResizeObserver: FakeObserver,
    now: () => time,
    onChange,
    ...options,
  });
  viewport.flush();
  const grow = (height: number) => {
    viewport.resize(height);
    observed?.();
    viewport.flush();
  };
  const wait = (ms: number) => {
    time += ms;
  };
  return { viewport, engine, grow, wait, onChange, disconnect };
}

describe("createStickToBottom", () => {
  it("starts at the newest message and follows the content as it grows", () => {
    const { viewport, engine, grow } = setup(300);
    expect(viewport.scrollTop).toBe(200);
    expect(engine.state).toEqual({ atEnd: true, scrollable: true, following: true });
    grow(450);
    expect(viewport.scrollTop).toBe(350);
    expect(engine.state.following).toBe(true);
  });

  it("starts at the oldest message with `initial: start`, and doesn't follow", () => {
    const { viewport, engine, grow } = setup(300, { initial: "start" });
    expect(viewport.scrollTop).toBe(0);
    expect(engine.state).toEqual({ atEnd: false, scrollable: true, following: false });
    grow(400);
    expect(viewport.scrollTop).toBe(0);
  });

  it("lets go when the reader wheels up, even a little, and stays where they put it", () => {
    const { viewport, engine, grow } = setup(300);
    viewport.userScroll(190, "wheel");
    expect(engine.state.following).toBe(false);
    grow(400);
    expect(viewport.scrollTop).toBe(190);
    expect(engine.state.atEnd).toBe(false);
  });

  it("lets go on a touch, a key or a press on the scrollbar too", () => {
    for (const input of ["touchmove", "keydown", "scrollbar"] as const) {
      const { viewport, engine } = setup(300);
      viewport.userScroll(195, input);
      expect(engine.state.following, input).toBe(false);
    }
  });

  it("lets go when the log leaves the end with no input seen, as a scrollbar drag might", () => {
    const { viewport, engine } = setup(300);
    viewport.userScroll(50);
    expect(engine.state.following).toBe(false);
  });

  it("counts input only for a moment, so a later scroll near the end isn't the reader's", () => {
    const { viewport, engine, wait } = setup(300);
    viewport.dispatch("wheel");
    wait(1000);
    viewport.userScroll(190);
    expect(engine.state.following).toBe(true);
  });

  it("ignores a press on a message, which isn't the scrollbar", () => {
    const { viewport, engine } = setup(300);
    viewport.dispatch("pointerdown", { target: {} });
    viewport.userScroll(190);
    expect(engine.state.following).toBe(true);
  });

  it("follows again once the reader scrolls back to the end", () => {
    const { viewport, engine, grow } = setup(300);
    viewport.userScroll(50, "wheel");
    viewport.userScroll(195, "wheel");
    expect(engine.state.following).toBe(true);
    grow(400);
    expect(viewport.scrollTop).toBe(300);
  });

  it("keeps following when the content shrinks and the browser clamps the log up", () => {
    const { viewport, engine, grow } = setup(400);
    grow(350);
    expect(viewport.scrollTop).toBe(250);
    expect(engine.state.following).toBe(true);
  });

  it("scrolls to the end and follows again on scrollToEnd()", () => {
    const { viewport, engine, grow } = setup(300);
    viewport.userScroll(0, "wheel");
    engine.scrollToEnd();
    viewport.flush();
    expect(viewport.scrollTop).toBe(200);
    expect(engine.state).toEqual({ atEnd: true, scrollable: true, following: true });
    grow(400);
    expect(viewport.scrollTop).toBe(300);
  });

  it("asks for a smooth scroll when told to, and isn't released by its own steps down", () => {
    const { viewport, engine } = setup(300);
    viewport.userScroll(0, "wheel");
    engine.scrollToEnd({ smooth: true });
    expect(viewport.smoothTo).toBe(200);
    viewport.scrollTop = 120;
    viewport.flush();
    expect(engine.state.following).toBe(true);
  });

  it("never follows with `follow: false`, but still scrolls to the end when asked", () => {
    const { viewport, engine, grow } = setup(300, { follow: false });
    expect(viewport.scrollTop).toBe(200);
    expect(engine.state.following).toBe(false);
    viewport.userScroll(0, "wheel");
    grow(400);
    expect(viewport.scrollTop).toBe(0);
    engine.scrollToEnd();
    expect(viewport.scrollTop).toBe(300);
    expect(engine.state.following).toBe(false);
  });

  it("turns following on and off with setFollow", () => {
    const { viewport, engine, grow } = setup(300);
    engine.setFollow(false);
    grow(400);
    expect(viewport.scrollTop).toBe(200);
    viewport.userScroll(300);
    engine.setFollow(true);
    expect(engine.state.following).toBe(true);
    grow(500);
    expect(viewport.scrollTop).toBe(400);
  });

  it("reports a log that fits as not scrollable and at its end", () => {
    const { engine, grow, onChange } = setup(80);
    expect(engine.state).toEqual({ atEnd: true, scrollable: false, following: true });
    grow(300);
    expect(engine.state.scrollable).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({ atEnd: true, scrollable: true, following: true });
  });

  it("calls onChange only when the state changes", () => {
    const { viewport, onChange, grow } = setup(300);
    grow(320);
    grow(340);
    expect(onChange).not.toHaveBeenCalled();
    viewport.userScroll(0, "wheel");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ atEnd: false, scrollable: true, following: false });
  });

  it("disconnects and stops listening on destroy", () => {
    const { viewport, engine, disconnect } = setup(300);
    expect(viewport.listenerCount()).toBe(5);
    engine.destroy();
    expect(disconnect).toHaveBeenCalled();
    expect(viewport.listenerCount()).toBe(0);
  });
});

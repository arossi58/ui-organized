import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  blockTimelineStyles,
  observeTimelineReveal,
  TIMELINE_REVEAL_ROOT_MARGIN,
  type TimelineRevealEntry,
  type TimelineRevealList,
} from "./timeline.js";

describe("blockTimelineStyles", () => {
  it("defaults to a vertical timeline with its heading at the start", () => {
    expect(blockTimelineStyles()).toBe(
      "block-timeline block-timeline--vertical block-timeline--align-start",
    );
  });

  it("alternates a vertical timeline", () => {
    expect(blockTimelineStyles({ alternate: true, align: "center" })).toBe(
      "block-timeline block-timeline--vertical block-timeline--align-center block-timeline--alternate",
    );
  });

  it("never alternates a horizontal one", () => {
    expect(blockTimelineStyles({ orientation: "horizontal", alternate: true })).toBe(
      "block-timeline block-timeline--horizontal block-timeline--align-start",
    );
  });
});

// blocks-core runs its tests in Node, with no DOM: the reveal is driven here
// through stand-ins for the few things it touches.

class FakeElement implements TimelineRevealEntry {
  readonly attributes = new Map<string, string>();
  constructor(public top = 0) {}
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  getBoundingClientRect() {
    return { top: this.top };
  }
}

class FakeList extends FakeElement implements TimelineRevealList {
  constructor(readonly children: FakeElement[]) {
    super();
  }
}

type Callback = (entries: { isIntersecting: boolean; target: unknown }[]) => void;

/** Every observer the reveal made, with what it watches. */
const observers: FakeObserver[] = [];

class FakeObserver {
  readonly watching = new Set<unknown>();
  disconnected = false;
  constructor(
    readonly callback: Callback,
    readonly options?: { rootMargin?: string },
  ) {
    observers.push(this);
  }
  observe(target: unknown) {
    this.watching.add(target);
  }
  unobserve(target: unknown) {
    this.watching.delete(target);
  }
  disconnect() {
    this.disconnected = true;
    this.watching.clear();
  }
  /** Bring `targets` into view, as the browser would report it. */
  enter(...targets: unknown[]) {
    this.callback(targets.map((target) => ({ isIntersecting: true, target })));
  }
}

const env = globalThis as unknown as Record<string, unknown>;
const saved = ["IntersectionObserver", "matchMedia", "innerHeight"].map((key) => [key, env[key]]);
let reducedMotion = false;

beforeEach(() => {
  observers.length = 0;
  reducedMotion = false;
  env.IntersectionObserver = FakeObserver;
  env.matchMedia = (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion,
  });
  env.innerHeight = 800;
});

afterEach(() => {
  for (const [key, value] of saved) {
    if (value === undefined) delete env[key as string];
    else env[key as string] = value;
  }
});

const revealed = (entry: FakeElement) => entry.hasAttribute("data-revealed");

describe("observeTimelineReveal", () => {
  it("shows what is on screen or scrolled past at once, and hides the rest", () => {
    const above = new FakeElement(-400);
    const onScreen = new FakeElement(300);
    const belowFold = new FakeElement(900);
    const further = new FakeElement(1500);
    const list = new FakeList([above, onScreen, belowFold, further]);

    observeTimelineReveal(list);

    expect([above, onScreen, belowFold, further].map(revealed)).toEqual([true, true, false, false]);
    expect(list.hasAttribute("data-revealing")).toBe(true);
    expect(observers).toHaveLength(1);
    expect([...observers[0]!.watching]).toEqual([belowFold, further]);
    expect(observers[0]!.options).toEqual({ rootMargin: TIMELINE_REVEAL_ROOT_MARGIN });
  });

  it("counts an entry with no box yet as on screen", () => {
    const unmeasured = new FakeElement(0);
    observeTimelineReveal(new FakeList([unmeasured]));
    expect(revealed(unmeasured)).toBe(true);
  });

  it("shows each entry as it scrolls into view, once", () => {
    const first = new FakeElement(900);
    const second = new FakeElement(1500);
    observeTimelineReveal(new FakeList([first, second]));
    const observer = observers[0]!;

    observer.callback([
      { isIntersecting: true, target: first },
      { isIntersecting: false, target: second },
    ]);
    expect([first, second].map(revealed)).toEqual([true, false]);
    expect([...observer.watching]).toEqual([second]);

    observer.enter(second);
    expect(revealed(second)).toBe(true);
    expect(observer.watching.size).toBe(0);
  });

  it("stops watching on cleanup, showing every entry and keeping what was seen", () => {
    const seen = new FakeElement(100);
    const unseen = new FakeElement(1200);
    const list = new FakeList([seen, unseen]);
    const stop = observeTimelineReveal(list);

    stop();
    expect(observers[0]!.disconnected).toBe(true);
    expect(list.hasAttribute("data-revealing")).toBe(false);
    expect(revealed(seen)).toBe(true);

    // Called again, as after the entries change: what was seen stays seen.
    observeTimelineReveal(list);
    expect(list.hasAttribute("data-revealing")).toBe(true);
    expect([...observers[1]!.watching]).toEqual([unseen]);
  });

  it("does nothing when every entry is already in view", () => {
    const list = new FakeList([new FakeElement(10), new FakeElement(200)]);
    const stop = observeTimelineReveal(list);
    expect(list.hasAttribute("data-revealing")).toBe(false);
    expect(observers).toHaveLength(0);
    expect(() => stop()).not.toThrow();
  });

  it("does nothing for a reader who prefers reduced motion", () => {
    reducedMotion = true;
    const entry = new FakeElement(2000);
    const list = new FakeList([entry]);
    observeTimelineReveal(list);
    expect(list.hasAttribute("data-revealing")).toBe(false);
    expect(revealed(entry)).toBe(false);
    expect(observers).toHaveLength(0);
  });

  it("does nothing where there is no IntersectionObserver", () => {
    delete env.IntersectionObserver;
    const list = new FakeList([new FakeElement(2000)]);
    const stop = observeTimelineReveal(list);
    expect(list.hasAttribute("data-revealing")).toBe(false);
    expect(() => stop()).not.toThrow();
  });
});

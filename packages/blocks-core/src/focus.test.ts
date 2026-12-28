import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BLOCK_TABBABLE,
  blockFocusBeside,
  blockFocusFallback,
  blockFocusLost,
  blockFocusableBeside,
  blockRestoreFocus,
  returnBlockFocus,
  type BlockFocusEvent,
} from "./focus.js";
import { productHeaderFocusFallback } from "./product-header.js";
import { resourceFocusFallback } from "./resource-page.js";

/**
 * blocks-core compiles and tests without a DOM, so these run on a small page
 * of stand-ins: a tree of elements in document order, each matching
 * `BLOCK_TABBABLE` or not, `:disabled` or not, and the selectors it is given.
 * Focusing one sends `focusout` and `focusin` as a browser does; `setDisabled`
 * is what a `MutationObserver` watching `disabled` hears.
 */
class FakeDocument {
  readonly all: FakeElement[] = [];
  readonly body: FakeElement;
  activeElement: FakeElement | null = null;
  constructor() {
    this.body = new FakeElement(this, null, { selectors: ["body"] });
    this.activeElement = this.body;
  }
  querySelectorAll(selector: string) {
    return this.all.filter((element) => element.isConnected && element.matches(selector));
  }
}

interface Shape {
  selectors?: string[];
  tabbable?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  tabIndex?: number;
}

class FakeElement {
  readonly selectors: string[];
  tabbable: boolean;
  disabled: boolean;
  hidden: boolean;
  tabIndex: number;
  isConnected = true;
  readonly listeners = new Map<string, Set<(event: BlockFocusEvent) => void>>();

  constructor(
    readonly ownerDocument: FakeDocument,
    readonly parent: FakeElement | null,
    shape: Shape = {},
  ) {
    this.selectors = shape.selectors ?? [];
    this.tabbable = shape.tabbable ?? false;
    this.disabled = shape.disabled ?? false;
    this.hidden = shape.hidden ?? false;
    this.tabIndex = shape.tabIndex ?? (this.tabbable ? 0 : -1);
    ownerDocument.all.push(this);
  }

  /** A child, after everything already in the document. */
  add(shape: Shape = {}): FakeElement {
    return new FakeElement(this.ownerDocument, this, shape);
  }

  focus() {
    const doc = this.ownerDocument;
    const previous = doc.activeElement === doc.body ? null : doc.activeElement;
    if (previous === this) return;
    previous?.dispatch("focusout", this);
    doc.activeElement = this;
    this.dispatch("focusin", previous);
  }
  matches(selector: string): boolean {
    if (selector === BLOCK_TABBABLE) return this.tabbable;
    if (selector === ":disabled") return this.disabled;
    return this.selectors.includes(selector);
  }
  closest(selector: string): FakeElement | null {
    for (let at: FakeElement | null = this; at != null; at = at.parent) {
      if (selector === "[hidden], [inert]" ? at.hidden : at.matches(selector)) return at;
    }
    return null;
  }
  contains(other: unknown): boolean {
    for (let at = other as FakeElement | null; at != null; at = at.parent) {
      if (at === this) return true;
    }
    return false;
  }
  compareDocumentPosition(other: unknown): number {
    const all = this.ownerDocument.all;
    if (this.contains(other)) return 16;
    return all.indexOf(other as FakeElement) > all.indexOf(this) ? 4 : 2;
  }
  querySelectorAll(selector: string): FakeElement[] {
    return this.ownerDocument.all.filter(
      (element) => element !== this && this.contains(element) && element.matches(selector),
    );
  }
  addEventListener(type: string, listener: (event: BlockFocusEvent) => void) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }
  removeEventListener(type: string, listener: (event: BlockFocusEvent) => void) {
    this.listeners.get(type)?.delete(listener);
  }
  /** How many listeners are still attached, of either type. */
  get listening(): number {
    return [...this.listeners.values()].reduce((sum, listeners) => sum + listeners.size, 0);
  }
  /** A focus event on this element, bubbling. */
  dispatch(type: "focusin" | "focusout", relatedTarget: FakeElement | null) {
    for (let at: FakeElement | null = this; at != null; at = at.parent) {
      for (const listener of at.listeners.get(type) ?? [])
        listener({ target: this, relatedTarget });
    }
  }
  /** What a browser does as it moves focus off this element, to `relatedTarget` or the page. */
  blur(relatedTarget: FakeElement | null = null) {
    this.dispatch("focusout", relatedTarget);
    this.ownerDocument.activeElement = relatedTarget ?? this.ownerDocument.body;
    relatedTarget?.dispatch("focusin", this);
  }
  /** Write `disabled`, as an attribute every observer of this element or one around it sees. */
  setDisabled(disabled: boolean) {
    this.disabled = disabled;
    for (const observer of FakeObserver.all) {
      if (observer.target?.contains(this) && observer.options?.attributeFilter.includes("disabled"))
        observer.callback();
    }
  }
}

/** A `MutationObserver` that hears `setDisabled`, at once rather than a microtask later. */
class FakeObserver {
  static all: FakeObserver[] = [];
  target: FakeElement | null = null;
  options: { attributes: true; attributeFilter: string[]; subtree: true } | null = null;
  constructor(readonly callback: () => void) {
    FakeObserver.all.push(this);
  }
  observe(target: FakeElement, options: FakeObserver["options"]) {
    this.target = target;
    this.options = options;
  }
  disconnect() {
    this.target = null;
  }
}

const page = () => {
  const doc = new FakeDocument();
  return { doc, root: doc.body.add({ selectors: ["#root"] }) };
};

describe("blockFocusLost", () => {
  it("is lost on the page, on nothing, and on or inside what is going", () => {
    const { doc, root } = page();
    const button = root.add({ tabbable: true });
    expect(blockFocusLost(doc)).toBe(true);
    doc.activeElement = null;
    expect(blockFocusLost(doc)).toBe(true);
    button.focus();
    expect(blockFocusLost(doc)).toBe(false);
    expect(blockFocusLost(doc, [button])).toBe(true);
    expect(blockFocusLost(doc, [root])).toBe(true);
  });
});

describe("blockRestoreFocus", () => {
  it("moves focus that is lost, and says so", () => {
    const { doc, root } = page();
    const field = root.add({ tabbable: true });
    expect(blockRestoreFocus(field)).toBe(true);
    expect(doc.activeElement).toBe(field);
  });

  it("never takes focus from somewhere the reader has gone", () => {
    const { doc, root } = page();
    const field = root.add({ tabbable: true });
    const elsewhere = root.add({ tabbable: true });
    elsewhere.focus();
    expect(blockRestoreFocus(field)).toBe(false);
    expect(doc.activeElement).toBe(elsewhere);
  });

  it("moves focus off what is going", () => {
    const { doc, root } = page();
    const field = root.add({ tabbable: true });
    const going = root.add({ tabbable: true });
    going.focus();
    expect(blockRestoreFocus(field, [going])).toBe(true);
    expect(doc.activeElement).toBe(field);
  });

  it("does nothing for a target that is missing, gone or disabled", () => {
    const { doc, root } = page();
    const gone = root.add({ tabbable: true });
    gone.isConnected = false;
    const disabled = root.add({ tabbable: true, disabled: true });
    expect(blockRestoreFocus(null)).toBe(false);
    expect(blockRestoreFocus(gone)).toBe(false);
    expect(blockRestoreFocus(disabled)).toBe(false);
    expect(doc.activeElement).toBe(doc.body);
  });
});

describe("blockFocusableBeside", () => {
  it("is the first Tab reaches after the element, outside it", () => {
    const { root } = page();
    root.add({ tabbable: true });
    const banner = root.add();
    banner.add({ tabbable: true });
    root.add({ tabbable: true, disabled: true });
    root.add({ tabbable: true, tabIndex: -1 });
    const after = root.add({ tabbable: true });
    expect(blockFocusableBeside(banner)).toBe(after);
  });

  it("is the last before it when nothing comes after", () => {
    const { root } = page();
    root.add({ tabbable: true });
    const last = root.add({ tabbable: true });
    const banner = root.add();
    banner.add({ tabbable: true });
    root.add({ tabbable: true, hidden: true });
    expect(blockFocusableBeside(banner)).toBe(last);
  });

  it("is null with nothing else to reach", () => {
    const { root } = page();
    const banner = root.add();
    banner.add({ tabbable: true });
    expect(blockFocusableBeside(banner)).toBeNull();
  });
});

describe("blockFocusBeside", () => {
  it("moves focus out of an element about to go, to what is beside it", () => {
    const { doc, root } = page();
    const banner = root.add();
    const dismiss = banner.add({ tabbable: true });
    const after = root.add({ tabbable: true });
    dismiss.focus();
    expect(blockFocusBeside(banner)).toBe(true);
    expect(doc.activeElement).toBe(after);
  });

  it("leaves focus that is somewhere else", () => {
    const { doc, root } = page();
    const banner = root.add();
    banner.add({ tabbable: true });
    const elsewhere = root.add({ tabbable: true });
    elsewhere.focus();
    expect(blockFocusBeside(banner)).toBe(false);
    expect(doc.activeElement).toBe(elsewhere);
  });
});

describe("timed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => setTimeout(callback, 16));
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => clearTimeout(handle));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("blockFocusFallback", () => {
    it("hands focus on a task after a disabled control's blur to nowhere", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.disabled = true;
      post.blur();
      expect(doc.activeElement).toBe(doc.body);
      vi.advanceTimersByTime(0);
      expect(next).toHaveBeenCalledWith(post);
      expect(doc.activeElement).toBe(field);
    });

    it("leaves a blur to another element, and one from a control still enabled", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const other = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.blur();
      other.focus();
      other.disabled = true;
      other.blur(post);
      vi.advanceTimersByTime(0);
      expect(next).not.toHaveBeenCalled();
      expect(doc.activeElement).toBe(post);
    });

    it("leaves focus the reader has moved by then", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const elsewhere = root.add({ tabbable: true });
      blockFocusFallback(root, () => field);
      post.focus();
      post.disabled = true;
      post.blur();
      elsewhere.focus();
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(elsewhere);
    });

    it("stops listening, and cancels a move still waiting, once cleaned up", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const stop = blockFocusFallback(root, () => field);
      post.focus();
      post.disabled = true;
      post.blur();
      stop();
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(doc.body);
      expect(root.listening).toBe(0);
    });
  });

  // A browser that never blurs a control it has disabled, or blurs it with no
  // event, is heard by the attribute alone.
  describe("blockFocusFallback, by the attribute", () => {
    beforeEach(() => {
      FakeObserver.all = [];
      vi.stubGlobal("MutationObserver", FakeObserver);
    });

    it("watches the root's disabled attributes, all the way down", () => {
      const { root } = page();
      blockFocusFallback(root, () => null);
      expect(FakeObserver.all).toHaveLength(1);
      expect(FakeObserver.all[0]!.target).toBe(root);
      expect(FakeObserver.all[0]!.options).toEqual({
        attributes: true,
        attributeFilter: ["disabled"],
        subtree: true,
      });
    });

    it("moves focus off a control disabled with no focusout at all", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.setDisabled(true);
      // Focus stays on the disabled control, as it does until a browser blurs it.
      expect(doc.activeElement).toBe(post);
      vi.advanceTimersByTime(0);
      expect(next).toHaveBeenCalledWith(post);
      expect(doc.activeElement).toBe(field);
    });

    it("hears a fieldset around the control disabled", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const fieldset = root.add();
      const post = fieldset.add({ tabbable: true });
      blockFocusFallback(root, () => field);
      post.focus();
      post.disabled = true;
      fieldset.setDisabled(true);
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(field);
    });

    it("moves once for a control both disabled and blurred", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.setDisabled(true);
      post.blur();
      vi.advanceTimersByTime(0);
      expect(next).toHaveBeenCalledTimes(1);
      expect(doc.activeElement).toBe(field);
    });

    it("moves once when the blur comes first", () => {
      const { root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.disabled = true;
      post.blur();
      post.setDisabled(true);
      vi.advanceTimersByTime(0);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it("leaves a control that had focus before it went elsewhere", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const elsewhere = doc.body.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      elsewhere.focus();
      post.setDisabled(true);
      vi.advanceTimersByTime(0);
      expect(next).not.toHaveBeenCalled();
      expect(doc.activeElement).toBe(elsewhere);
    });

    it("leaves focus the reader moved to after the control was disabled", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const elsewhere = root.add({ tabbable: true });
      blockFocusFallback(root, () => field);
      post.focus();
      post.setDisabled(true);
      elsewhere.focus();
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(elsewhere);
    });

    it("leaves focus on a control enabled again before the move runs", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const next = vi.fn(() => field);
      blockFocusFallback(root, next);
      post.focus();
      post.setDisabled(true);
      post.setDisabled(false);
      vi.advanceTimersByTime(0);
      expect(next).not.toHaveBeenCalled();
      expect(doc.activeElement).toBe(post);
    });

    it("disconnects its observer, and cancels a move still waiting, once cleaned up", () => {
      const { doc, root } = page();
      const field = root.add({ tabbable: true });
      const post = root.add({ tabbable: true });
      const stop = blockFocusFallback(root, () => field);
      post.focus();
      post.setDisabled(true);
      stop();
      expect(FakeObserver.all[0]!.target).toBeNull();
      expect(root.listening).toBe(0);
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(post);
      post.setDisabled(false);
      post.setDisabled(true);
      vi.advanceTimersByTime(0);
      expect(doc.activeElement).toBe(post);
    });
  });

  describe("returnBlockFocus", () => {
    it("waits a frame and a task, then reads where to go", () => {
      const { doc, root } = page();
      const opener = root.add({ tabbable: true });
      const table = root.add({ tabbable: true });
      returnBlockFocus(() => (opener.isConnected ? opener : table), [opener]);
      opener.isConnected = false;
      vi.advanceTimersByTime(16);
      expect(doc.activeElement).toBe(doc.body);
      vi.runOnlyPendingTimers();
      expect(doc.activeElement).toBe(table);
    });

    it("cancels a move still waiting", () => {
      const { doc, root } = page();
      const opener = root.add({ tabbable: true });
      const cancel = returnBlockFocus(() => opener, [opener]);
      cancel();
      vi.advanceTimersByTime(100);
      expect(doc.activeElement).toBe(doc.body);
    });
  });
});

describe("productHeaderFocusFallback", () => {
  it("is the gallery's other arrow", () => {
    const { root } = page();
    const carousel = root.add({ selectors: [".block-product-header__carousel"] });
    const prev = carousel.add({ tabbable: true, selectors: ['[data-part="prev-trigger"]'] });
    const next = carousel.add({ tabbable: true, selectors: ['[data-part="next-trigger"]'] });
    const thumb = root.add({ tabbable: true });
    expect(productHeaderFocusFallback(next)).toBe(prev);
    expect(productHeaderFocusFallback(prev)).toBe(next);
    expect(productHeaderFocusFallback(thumb)).toBeNull();
  });
});

describe("resourceFocusFallback", () => {
  const resourcePage = () => {
    const { doc, root } = page();
    const region = root.add({ selectors: [".block-resource-page__region"] });
    const table = region.add({ selectors: [".block-resource-page__table"] });
    return { doc, root, region, table };
  };

  it("is the grid's cell its arrows start from", () => {
    const { root, table } = resourcePage();
    const grid = table.add({ selectors: ['[role="grid"]'] });
    grid.add({ tabbable: true, tabIndex: -1 });
    const cell = grid.add({ tabbable: true, selectors: ['[role="grid"] [tabindex="0"]'] });
    expect(resourceFocusFallback(root)).toBe(cell);
  });

  it("is the first thing Tab reaches in any other table", () => {
    const { root, table } = resourcePage();
    table.add({ tabbable: true, disabled: true });
    const first = table.add({ tabbable: true });
    table.add({ tabbable: true });
    expect(resourceFocusFallback(root)).toBe(first);
  });

  it("with nothing to reach in the table, the region, else beside it", () => {
    const { root, region } = resourcePage();
    const after = root.add({ tabbable: true });
    expect(resourceFocusFallback(root)).toBe(after);
    const footer = region.add({ tabbable: true });
    expect(resourceFocusFallback(root)).toBe(footer);
  });

  it("is null without a page", () => {
    expect(resourceFocusFallback(null)).toBeNull();
  });
});

// A row that scrolls sideways once it is wider than the frame around it, with a
// button at each end: Tabs' list on a phone.
//
// Most of it is arithmetic: whether the row overflows, whether there is more of
// it before or after what is showing, where one press of a button lands, and
// how far to move to bring one item fully into view. The rest is the watching:
// re-reading those numbers when the row scrolls, when it or its frame is
// resized, and when its items change. The libraries only render the state and
// call the two actions.
//
// Two things it is careful about:
//
//  - Overflow is measured against the frame, not against the row. While the
//    row overflows, the buttons take room beside it and it narrows; measured
//    against its own width it would go on overflowing after the frame grew
//    wide enough to show everything without them. Against the frame the answer
//    is the same with the buttons shown or not, so it cannot flip back and
//    forth, and a row that fits looks exactly as if none of this existed.
//  - Nothing changes layout inside a ResizeObserver callback. Showing the
//    buttons narrows the row, which is observed, so a change made in the
//    callback is a loop Safari reports as an error. The callback asks for the
//    next animation frame and measures there. The first reading is
//    synchronous, so a row that mounts overflowing is drawn right first time.
//
// Right to left, the row's start is its right edge and browsers count
// `scrollLeft` down from 0 into negative numbers. Everything here works in
// distances from the start edge, and converts only when it touches the DOM.
//
// Core compiles without the DOM lib, so the shapes used here are structural.
// An `HTMLElement` satisfies each of them.

export interface InlineScrollState {
  /** The row needs more room than its frame offers, so it scrolls and the buttons show. */
  overflowing: boolean;
  /** Some of the row is hidden past its start edge (left, or right under rtl). */
  canScrollStart: boolean;
  /** Some of the row is hidden past its end edge. */
  canScrollEnd: boolean;
}

/** A row that fits, or no row at all: the state before the first reading. */
export const NO_INLINE_SCROLL: InlineScrollState = /* @__PURE__ */ Object.freeze({
  overflowing: false,
  canScrollStart: false,
  canScrollEnd: false,
});

/** What one reading of the DOM comes to, in the row's reading direction. */
export interface InlineScrollMetrics {
  /** How far the row is scrolled from its start edge: 0 at the start, whatever the direction. */
  scrollStart: number;
  /** The row's `scrollWidth`. */
  scrollWidth: number;
  /** The row's `clientWidth`: the part of it that shows. */
  clientWidth: number;
  /** The room the row needs to show everything, borders and padding included. */
  needed: number;
  /** The room its frame offers. */
  available: number;
}

/**
 * Sub-pixel slack, as the data table's scroll buttons have it. Fractional tab
 * widths leave `scrollWidth` a hair over `clientWidth` with nothing hidden, and
 * a smooth scroll can stop a fraction short of its end; without it, both show
 * a button that does nothing.
 */
const EPSILON = 1;

/**
 * How much of the visible row one press moves. Not all of it, so the items at
 * the leading edge afterwards are the ones that were at the trailing edge
 * before, and the move reads as a scroll rather than a jump.
 */
const PAGE_FRACTION = 0.8;

export function inlineScrollState(metrics: InlineScrollMetrics): InlineScrollState {
  // No room at all is a frame that is not laid out (hidden, or `display:
  // contents`), not one too narrow for its row.
  if (metrics.available <= 0 || metrics.needed - metrics.available <= EPSILON) {
    return NO_INLINE_SCROLL;
  }
  const max = maxScroll(metrics);
  const start = clamp(metrics.scrollStart, 0, max);
  return {
    overflowing: true,
    canScrollStart: start > EPSILON,
    canScrollEnd: start < max - EPSILON,
  };
}

/**
 * Where one press of a button should land, as a distance from the start edge.
 * A target rather than a step, so a press at either end goes nowhere instead
 * of into the clamp.
 */
export function inlineScrollTarget(
  metrics: Pick<InlineScrollMetrics, "scrollStart" | "scrollWidth" | "clientWidth">,
  direction: -1 | 1,
): number {
  const step = Math.max(metrics.clientWidth * PAGE_FRACTION, 1);
  return clamp(metrics.scrollStart + direction * step, 0, maxScroll(metrics));
}

/** Where an item sits along the row, measured from the start edge of what shows. */
export interface InlineSpan {
  start: number;
  end: number;
}

/**
 * Where to scroll so `item` shows whole, or `null` when it already does.
 *
 * It moves as little as it can: an item cut off at the start edge is brought
 * to the start edge, one cut off at the end to the end edge. One wider than
 * what shows is aligned to the start, where its label begins. `inset` is room
 * at each edge that does not count as showing, such as the row's padding.
 */
export function revealTarget(
  metrics: Pick<InlineScrollMetrics, "scrollStart" | "scrollWidth" | "clientWidth">,
  item: InlineSpan,
  inset: InlineSpan = { start: 0, end: 0 },
): number | null {
  const viewStart = inset.start;
  const viewEnd = metrics.clientWidth - inset.end;
  let delta: number;
  if (item.start < viewStart - EPSILON || item.end - item.start > viewEnd - viewStart) {
    delta = item.start - viewStart;
  } else if (item.end > viewEnd + EPSILON) {
    delta = item.end - viewEnd;
  } else {
    return null;
  }
  const target = clamp(metrics.scrollStart + delta, 0, maxScroll(metrics));
  return Math.abs(target - metrics.scrollStart) < 0.5 ? null : target;
}

function maxScroll(metrics: Pick<InlineScrollMetrics, "scrollWidth" | "clientWidth">): number {
  return Math.max(0, metrics.scrollWidth - metrics.clientWidth);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// ─── Watching the DOM ───────────────────────────────────────────────────────

interface Rect {
  left: number;
  right: number;
}

/** The scrolling row. An `HTMLElement` satisfies it. */
export interface InlineScrollRow {
  scrollLeft: number;
  readonly scrollWidth: number;
  readonly clientWidth: number;
  readonly offsetWidth: number;
  readonly clientLeft: number;
  readonly children: ArrayLike<unknown>;
  getBoundingClientRect(): Rect;
  contains(other: any): boolean;
  scrollTo?(options: { left: number; behavior?: "auto" | "smooth" }): void;
  addEventListener(
    type: string,
    listener: (event: any) => void,
    options?: { passive?: boolean },
  ): void;
  removeEventListener(type: string, listener: (event: any) => void): void;
}

/** The box the row sits in, beside its buttons. Its width is the room the row is offered. */
export interface InlineScrollFrame {
  readonly clientWidth: number;
}

interface ObserverLike {
  observe(target: any, options?: any): void;
  disconnect(): void;
}

export type InlineResizeObserverConstructor = new (callback: () => void) => ObserverLike;
export type InlineMutationObserverConstructor = new (callback: () => void) => ObserverLike;

interface StyleLike {
  direction?: string;
  paddingLeft?: string;
  paddingRight?: string;
}

export interface InlineScrollerOptions {
  /** The box the row and its buttons sit in. */
  frame: InlineScrollFrame;
  /** The row that scrolls. Its children are the items. */
  row: InlineScrollRow;
  /** Called with the first reading, synchronously, and then whenever the state changes. */
  onChange: (state: InlineScrollState) => void;
  /** For tests. Defaults to the global `ResizeObserver`; without one, resizes go unnoticed. */
  ResizeObserver?: InlineResizeObserverConstructor;
  /** For tests. Defaults to the global `MutationObserver`. */
  MutationObserver?: InlineMutationObserverConstructor;
  /** For tests. Defaults to the global `requestAnimationFrame`; without one, readings and reveals on focus are immediate. */
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
  /** For tests. Defaults to the global `getComputedStyle`. */
  getComputedStyle?: (element: any) => StyleLike;
}

export interface InlineScroller {
  readonly state: InlineScrollState;
  /** Measure now, synchronously. The observers call it a frame after anything moves. */
  update(): void;
  /** Scroll most of a row's width toward the start (-1) or the end (1). Smooth, unless the reader asked for less motion. */
  scrollBy(direction: -1 | 1): void;
  /**
   * Bring `item`, an element inside the row, into view if any of it is hidden.
   * Only the row scrolls, never the page. Instant unless `smooth`. This and
   * `scrollBy` both replace a reveal for focus that is still waiting for its frame.
   */
  reveal(item: unknown, options?: { smooth?: boolean }): void;
  destroy(): void;
}

/** Smooth scrolling is motion, so the reader's reduced-motion setting turns it off. */
function prefersReducedMotion(): boolean {
  const match = (globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia;
  return match?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function createInlineScroller(options: InlineScrollerOptions): InlineScroller {
  const { frame, row, onChange } = options;
  const g = globalThis as {
    ResizeObserver?: InlineResizeObserverConstructor;
    MutationObserver?: InlineMutationObserverConstructor;
    requestAnimationFrame?: (callback: () => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
    getComputedStyle?: (element: any) => StyleLike;
  };
  const Resize = options.ResizeObserver ?? g.ResizeObserver;
  const Mutation = options.MutationObserver ?? g.MutationObserver;
  const raf = options.requestAnimationFrame ?? g.requestAnimationFrame?.bind(globalThis);
  const caf = options.cancelAnimationFrame ?? g.cancelAnimationFrame?.bind(globalThis);
  const styleOf = options.getComputedStyle ?? g.getComputedStyle?.bind(globalThis);

  const style = (): StyleLike => styleOf?.(row) ?? {};
  const isRtl = (s: StyleLike) => s.direction === "rtl";
  const px = (value: string | undefined) => parseFloat(value ?? "") || 0;

  const metrics = (s: StyleLike = style()): InlineScrollMetrics => {
    const rtl = isRtl(s);
    const scrollStart = Math.max(0, rtl ? -row.scrollLeft : row.scrollLeft);
    // The row's borders: everything outside its padding box, which `scrollWidth` leaves out.
    const borders = Math.max(0, row.offsetWidth - row.clientWidth);
    // `scrollWidth` also leaves out the end padding of a row that does not
    // scroll yet, which is every row that fits: tabs pressed into a bordered
    // track's padding read as fitting. So the items are measured as well: the
    // far edge of the last one, from the row's own start edge, plus the padding
    // and the border after it.
    const box = row.getBoundingClientRect();
    let end = 0;
    for (let i = 0; i < row.children.length; i++) {
      const item = (
        row.children[i] as { getBoundingClientRect?: () => Rect }
      ).getBoundingClientRect?.();
      // An item with no box (`display: none`) is not in the row.
      if (!item || item.right - item.left <= 0) continue;
      end = Math.max(end, rtl ? box.right - item.left : item.right - box.left);
    }
    const after =
      px(rtl ? s.paddingLeft : s.paddingRight) + (rtl ? row.clientLeft : borders - row.clientLeft);
    return {
      scrollStart,
      scrollWidth: row.scrollWidth,
      clientWidth: row.clientWidth,
      needed: Math.max(row.scrollWidth + borders, end > 0 ? end + scrollStart + after : 0),
      available: frame.clientWidth,
    };
  };

  let state = inlineScrollState(metrics());
  let destroyed = false;

  const update = () => {
    if (destroyed) return;
    const next = inlineScrollState(metrics());
    if (
      next.overflowing === state.overflowing &&
      next.canScrollStart === state.canScrollStart &&
      next.canScrollEnd === state.canScrollEnd
    ) {
      return;
    }
    state = next;
    onChange(state);
  };

  let frameRequest: number | null = null;
  const schedule = () => {
    if (destroyed || frameRequest !== null) return;
    if (!raf) {
      update();
      return;
    }
    frameRequest = raf(() => {
      frameRequest = null;
      update();
    });
  };

  /** Whether a scroll asked to be smooth will be: the row can, and the reader has not asked for less motion. */
  const scrollsSmoothly = () => typeof row.scrollTo === "function" && !prefersReducedMotion();

  const scrollTo = (start: number, smooth: boolean, s: StyleLike) => {
    const left = isRtl(s) ? -start : start;
    if (smooth && scrollsSmoothly()) {
      row.scrollTo?.({ left, behavior: "smooth" });
    } else {
      row.scrollLeft = left;
    }
  };

  // A reveal for an item that took focus, waiting for the next frame (see
  // `onFocusIn`). Anything that scrolls the row before then replaces it, so
  // the row never moves twice for one request.
  let revealRequest: number | null = null;
  const cancelReveal = () => {
    if (revealRequest !== null) caf?.(revealRequest);
    revealRequest = null;
  };

  const revealNow = (item: unknown, smooth: boolean) => {
    if (!state.overflowing || !item || item === row || !row.contains(item)) return;
    const box = (item as { getBoundingClientRect?: () => Rect }).getBoundingClientRect?.();
    if (!box) return;
    const s = style();
    const rtl = isRtl(s);
    const rowBox = row.getBoundingClientRect();
    // The start edge of what shows: the inside of the row's border.
    const edge = rtl
      ? rowBox.left + row.clientLeft + row.clientWidth
      : rowBox.left + row.clientLeft;
    const span = rtl
      ? { start: edge - box.right, end: edge - box.left }
      : { start: box.left - edge, end: box.right - edge };
    const inset = {
      start: px(rtl ? s.paddingRight : s.paddingLeft),
      end: px(rtl ? s.paddingLeft : s.paddingRight),
    };
    const target = revealTarget(metrics(s), span, inset);
    if (target !== null) scrollTo(target, smooth, s);
  };

  const reveal = (item: unknown, { smooth = false } = {}) => {
    cancelReveal();
    revealNow(item, smooth);
  };

  const onScroll = () => update();
  // Focus arriving on an item, by arrow key or by a click on one half cut off
  // at an edge, brings it into view. A browser scrolls a focused element into
  // view itself only on some kinds of focus, and never smoothly.
  //
  // A smooth scroll waits for the next frame. WebKit drops one started inside
  // the handler, most likely because it scrolls to the newly focused element
  // itself once `focusin` has run: an arrow key onto a tab half past the end
  // left it half past the end (#377). A frame later the browser's own scroll
  // is done, so the item is measured where it really is. An instant scroll,
  // under reduced motion, survives in WebKit and goes at once.
  const onFocusIn = (event: { target: unknown }) => {
    cancelReveal();
    const item = event.target;
    if (!raf || !scrollsSmoothly()) {
      revealNow(item, true);
      return;
    }
    revealRequest = raf(() => {
      revealRequest = null;
      if (!destroyed) revealNow(item, true);
    });
  };
  row.addEventListener("scroll", onScroll, { passive: true });
  row.addEventListener("focusin", onFocusIn);

  // The frame for the room it offers, the row for its own size, and each item,
  // because an item that grows (a longer label, a count, a web font arriving)
  // changes what the row needs without changing the size of either box.
  const resizer = Resize ? new Resize(schedule) : null;
  const observeAll = () => {
    if (!resizer) return;
    resizer.disconnect();
    resizer.observe(frame);
    resizer.observe(row);
    for (let i = 0; i < row.children.length; i++) resizer.observe(row.children[i]);
  };
  observeAll();
  const mutations = Mutation
    ? new Mutation(() => {
        observeAll();
        schedule();
      })
    : null;
  mutations?.observe(row, { childList: true });

  onChange(state);

  return {
    get state() {
      return state;
    },
    update,
    scrollBy(direction) {
      cancelReveal();
      const s = style();
      scrollTo(inlineScrollTarget(metrics(s), direction), true, s);
    },
    reveal,
    destroy() {
      destroyed = true;
      if (frameRequest !== null) caf?.(frameRequest);
      frameRequest = null;
      cancelReveal();
      resizer?.disconnect();
      mutations?.disconnect();
      row.removeEventListener("scroll", onScroll);
      row.removeEventListener("focusin", onFocusIn);
    },
  };
}

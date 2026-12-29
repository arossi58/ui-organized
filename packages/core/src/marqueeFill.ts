// How many copies of a horizontal Marquee's content fill its track, and the
// watching that keeps that number current.
//
// `autoFill` promises there is never a gap: enough copies to cover the root,
// and one more, so that while every copy slides by its own width the next one
// is already there. How many that is depends on how wide the root and one copy
// turned out to be, which depends on the items, the font, the spacing and the
// window, so it is measured, as zag measures it: the root's `clientWidth`
// divided by the first copy's, rounded up, plus one.
//
// zag keeps those two numbers in a ref that a ResizeObserver updates and that
// never re-renders, so the count was whatever the last render happened to
// read. The libraries disagreed (in WebKit, Vue and Svelte read before the
// layout settled and drew more copies than React), and a window that widened
// after mount left a gap. Here every reading recounts and a new count is
// reported, so the count follows the latest measurement and comes out the same
// in every library once the layout settles.
//
// Only for a horizontal marquee. A vertical one has no height of its own: it
// is as tall as its copies, so a recount would measure a taller root, ask for
// more copies and grow again. The libraries keep zag's single measurement for
// it. The animation's duration stays zag's too, worked out once from the first
// measurement: each copy travels its own width, so the count changes how much
// of the track is covered, not how fast it moves.
//
// ── A root as wide as its copies ────────────────────────────────────────────
//
// A horizontal root is usually as wide as its container, and the copies do
// not change that. But a root in a box that shrinks to fit its content (an
// inline-block, a flex or grid item with an auto width, anything `max-content`)
// is as wide as the copies inside it, and is then where a vertical marquee is:
// with N copies it is N copies wide, the count asks for one more, and every
// recount would grow it. Even a box that stops at its container's edge does not
// stop this, because a row of copies that cannot wrap is its own minimum
// width: the root overflows rather than narrows.
//
// Such a root gives itself away. Its viewport is exactly as wide as the copies
// in it, and stays exactly as wide when there are more of them. A root whose
// width comes from anywhere else is never like that twice: after a recount its
// copies run at least a whole copy past the viewport. So once two readings
// with different numbers of copies both find the viewport exactly as wide as
// its copies, the count stops growing. It can still shrink, and it grows again
// as soon as a reading finds the viewport and its copies apart, which means
// something other than the copies now sets the width. What it holds is the
// first reading's count, which is what zag's single measurement gave such a
// root before.
//
// ── Copies added later keep step ────────────────────────────────────────────
//
// Each copy runs its own animation from the moment it is inserted, so one
// added after mount would start its pass at the beginning while the others are
// partway through, and open a gap at the seam. Every copy that arrives is put
// at the point the first copy has reached.
//
// Nothing is measured inside a ResizeObserver callback. A new count renders
// new copies, which resizes what is observed, and a change made inside the
// callback is a loop the browser reports as an error. The callback asks for
// the next frame and reads there. The first reading is synchronous, so a
// marquee is drawn full the first time.
//
// DOM-touching, like inlineScroll, so it lives behind its own "./marquee-fill"
// entry and never reaches the recipes in "./index". Core compiles without the
// DOM lib, so the shapes used here are structural; an `HTMLElement` satisfies
// each of them.

/** The copies a marquee draws before anything is measured: the content and one clone. */
export const UNMEASURED_MARQUEE_COPIES = 2;

/**
 * How many copies cover the root: zag's `multiplier`, which the count is one
 * more than.
 *
 * Content as wide as the root or wider covers it alone, and so does content
 * that was not measured: dividing by zero would ask for `Infinity` copies,
 * which is a browser that stops responding rather than a wrong number on
 * screen. Without `autoFill` there is always one.
 *
 * @param rootSize    The root's extent along the scroll axis.
 * @param contentSize The first copy's extent along the same axis.
 */
export function marqueeMultiplier(
  rootSize: number,
  contentSize: number,
  autoFill: boolean,
): number {
  if (!autoFill || contentSize <= 0) return 1;
  return contentSize < rootSize ? Math.ceil(rootSize / contentSize) : 1;
}

/**
 * The viewport and its copies may read a little apart even when the viewport
 * is exactly as wide as they are: its `clientWidth` and the copies' offsets
 * are each rounded to whole pixels.
 */
const FIT_SLACK = 2;

/** One reading of a horizontal marquee. */
export interface MarqueeReading {
  /** The root's `clientWidth`: the room to fill. */
  rootSize: number;
  /** The first copy's `clientWidth`. */
  contentSize: number;
  /** How many copies the viewport held. */
  copies: number;
  /** Whether the viewport was exactly as wide as those copies. See the note at the top. */
  fitted: boolean;
}

/** Where the count stands after a reading. */
export interface MarqueeFillState {
  /** The copies to draw. */
  count: number;
  /** The root takes its width from its copies, so the count may not grow. See the note at the top. */
  sizedByCopies: boolean;
  /** The reading this came from, which the next is compared with. */
  last: MarqueeReading | null;
}

/** The state before the first reading, with `count` copies on screen. */
export function initialMarqueeFill(count: number = UNMEASURED_MARQUEE_COPIES): MarqueeFillState {
  return { count, sizedByCopies: false, last: null };
}

/**
 * The count after one more reading.
 *
 * A reading with nothing laid out changes nothing: a root that is hidden, or
 * not attached yet, has no width to fill, and counting from it would draw two
 * copies until something else happened to measure again.
 */
export function nextMarqueeFill(
  state: MarqueeFillState,
  reading: MarqueeReading,
): MarqueeFillState {
  if (reading.rootSize <= 0 || reading.contentSize <= 0) return state;
  const { last } = state;
  // Two readings with different numbers of copies, the viewport exactly as
  // wide as them both times: the copies are what set the width. It holds for
  // as long as the viewport stays as wide as its copies.
  const sizedByCopies =
    reading.fitted &&
    (state.sizedByCopies || (!!last && last.fitted && last.copies !== reading.copies));
  const needed = marqueeMultiplier(reading.rootSize, reading.contentSize, true) + 1;
  return {
    count: sizedByCopies ? Math.min(needed, state.count) : needed,
    sizedByCopies,
    last: reading,
  };
}

// ─── Watching the DOM ───────────────────────────────────────────────────────

/** One copy of the content. An `HTMLElement` satisfies it. */
interface MarqueeCopy {
  readonly clientWidth: number;
  readonly offsetLeft: number;
  readonly offsetWidth: number;
  getAnimations?(): ArrayLike<MarqueeAnimation>;
}

/** A CSS animation, as `getAnimations()` returns it. Only a `CSSAnimation` has a name. */
interface MarqueeAnimation {
  currentTime: unknown;
  startTime: unknown;
  readonly playState?: string;
  readonly animationName?: string;
}

/** The marquee's root. Its width is the room to fill, as zag measures it. */
export interface MarqueeFillRoot {
  readonly clientWidth: number;
}

/** The viewport. Its element children are the copies, the original first, and nothing else. */
export interface MarqueeFillTrack {
  readonly clientWidth: number;
  readonly children: ArrayLike<unknown>;
}

interface ObserverLike {
  observe(target: any, options?: any): void;
  disconnect(): void;
}

export type MarqueeResizeObserverConstructor = new (callback: () => void) => ObserverLike;
export type MarqueeMutationObserverConstructor = new (callback: () => void) => ObserverLike;

export interface MarqueeFillOptions {
  root: MarqueeFillRoot;
  track: MarqueeFillTrack;
  /** Called when the count changes, and never with the count already drawn. */
  onChange: (count: number) => void;
  /** For tests. Defaults to the global `ResizeObserver`; without one, resizes go unnoticed. */
  ResizeObserver?: MarqueeResizeObserverConstructor;
  /** For tests. Defaults to the global `MutationObserver`. */
  MutationObserver?: MarqueeMutationObserverConstructor;
  /** For tests. Defaults to the global `requestAnimationFrame`; without one, readings are immediate. */
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
}

export interface MarqueeFill {
  /** The copies to draw. */
  readonly count: number;
  /** Measure now, synchronously. The observers call it a frame after anything moves. */
  update(): void;
  destroy(): void;
}

/**
 * Count a horizontal marquee's copies, and keep counting them.
 *
 * Starts from the copies already in the viewport, so a library that renders
 * two before it measures, as all four do, hears about the first reading only
 * if it asks for a different number.
 */
export function createMarqueeFill(options: MarqueeFillOptions): MarqueeFill {
  const { root, track, onChange } = options;
  const g = globalThis as {
    ResizeObserver?: MarqueeResizeObserverConstructor;
    MutationObserver?: MarqueeMutationObserverConstructor;
    requestAnimationFrame?: (callback: () => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
  };
  const Resize = options.ResizeObserver ?? g.ResizeObserver;
  const Mutation = options.MutationObserver ?? g.MutationObserver;
  const raf = options.requestAnimationFrame ?? g.requestAnimationFrame?.bind(globalThis);
  const caf = options.cancelAnimationFrame ?? g.cancelAnimationFrame?.bind(globalThis);

  const copies = () => track.children as ArrayLike<MarqueeCopy>;

  const read = (): MarqueeReading | null => {
    const all = copies();
    const first = all[0];
    const last = all[all.length - 1];
    if (!first || !last) return null;
    // From the first copy to the last, by layout offsets, which leave out the
    // animation's translate. Either way round, for a right-to-left track.
    const start = Math.min(first.offsetLeft, last.offsetLeft);
    const end = Math.max(first.offsetLeft + first.offsetWidth, last.offsetLeft + last.offsetWidth);
    return {
      rootSize: root.clientWidth,
      contentSize: first.clientWidth,
      copies: all.length,
      fitted: Math.abs(track.clientWidth - (end - start)) <= FIT_SLACK,
    };
  };

  let state = initialMarqueeFill(copies().length || UNMEASURED_MARQUEE_COPIES);
  let destroyed = false;

  const update = () => {
    if (destroyed) return;
    const reading = read();
    if (!reading) return;
    const next = nextMarqueeFill(state, reading);
    const changed = next.count !== state.count;
    state = next;
    if (changed) onChange(state.count);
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

  /**
   * Every copy after the first, at the point in its animation the first has
   * reached.
   *
   * By start time while both are running: a copy that has just arrived does
   * not start until the next frame, and given only a current time it would
   * start from it then, a frame behind. A paused one has no start time, only
   * the point it stopped at, and setting a start time would set it moving.
   */
  const keepStep = () => {
    const all = copies();
    const reference = new Map<string, MarqueeAnimation>();
    for (const animation of Array.from(all[0]?.getAnimations?.() ?? [])) {
      if (animation.animationName) reference.set(animation.animationName, animation);
    }
    if (reference.size === 0) return;
    for (let i = 1; i < all.length; i++) {
      for (const animation of Array.from(all[i]!.getAnimations?.() ?? [])) {
        const first = animation.animationName ? reference.get(animation.animationName) : undefined;
        if (!first) continue;
        if (first.startTime != null && animation.playState !== "paused") {
          if (animation.startTime !== first.startTime) animation.startTime = first.startTime;
        } else if (animation.currentTime !== first.currentTime) {
          animation.currentTime = first.currentTime;
        }
      }
    }
  };

  // The root for the room it offers, and the first copy for its width, which
  // a web font arriving or new items change without changing the root's.
  const resizer = Resize ? new Resize(schedule) : null;
  let watched: unknown = null;
  const watch = () => {
    const first = copies()[0];
    if (!resizer || first === watched) return;
    resizer.disconnect();
    resizer.observe(root);
    if (first) resizer.observe(first);
    watched = first;
  };
  watch();
  // Copies arriving or leaving: a new first copy to watch, new ones to bring
  // into step, and a viewport to read again, for whether it is still as wide
  // as its copies now that there are a different number of them.
  const mutations = Mutation
    ? new Mutation(() => {
        watch();
        keepStep();
        schedule();
      })
    : null;
  mutations?.observe(track, { childList: true });

  update();

  return {
    get count() {
      return state.count;
    },
    update,
    destroy() {
      destroyed = true;
      if (frameRequest !== null) caf?.(frameRequest);
      frameRequest = null;
      resizer?.disconnect();
      mutations?.disconnect();
    },
  };
}

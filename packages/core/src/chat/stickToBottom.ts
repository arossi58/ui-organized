// Keeps a scrolling log at its end while the reader is there, and lets go the
// moment they scroll away: the behaviour of a chat log, or of an assistant's
// reply streaming in.
//
// It follows the end only while the reader is at it. Content that grows (a new
// message, a streamed token, an image loading) scrolls the log down with it.
// Scrolling up by any means (the wheel, a touch, PageUp or Home, dragging the
// scrollbar) releases it, and the log then stays where the reader put it.
// Scrolling back to the end, or `scrollToEnd()`, takes it up again.
//
// Direction is what tells the reader's scrolling from everything else. Our own
// scrolls only ever go down, so they can never release it. A scroll up releases
// it when it leaves the end, or when it follows the reader's own input (a
// wheel, touch, key or scrollbar press in the last moment). That spares a log
// whose content shrank: the browser clamps it up, the reader did nothing, and
// it keeps following.
//
// Core compiles without the DOM lib, so the shapes used here are structural.

/** The scroll container. An `HTMLElement` satisfies it. */
export interface StickToBottomViewport {
  scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
  scrollTo(options: { top: number; behavior?: "auto" | "smooth" }): void;
  addEventListener(
    type: string,
    listener: (event: any) => void,
    options?: { passive?: boolean },
  ): void;
  removeEventListener(type: string, listener: (event: any) => void): void;
}

interface ResizeObserverLike {
  observe(target: any): void;
  disconnect(): void;
}

export type ResizeObserverConstructor = new (callback: () => void) => ResizeObserverLike;

export interface StickToBottomState {
  /** Within `threshold` of the end. */
  atEnd: boolean;
  /** The content is taller than the viewport. */
  scrollable: boolean;
  /** Content that grows will scroll the log with it. */
  following: boolean;
}

export interface StickToBottomOptions {
  viewport: StickToBottomViewport;
  /** The element whose size changes as messages arrive. Observed, with the viewport. */
  content: unknown;
  /** Follow the end at all. When false, the log only moves when the reader moves it. Defaults to true. */
  follow?: boolean;
  /** Where the log starts: at the newest message (`end`) or the oldest (`start`). Defaults to 'end'. */
  initial?: "end" | "start";
  /** How near the end, in pixels, counts as at it. Defaults to 24. */
  threshold?: number;
  /** Called whenever `atEnd`, `scrollable` or `following` changes. */
  onChange?: (state: StickToBottomState) => void;
  /** For tests. Defaults to the global `ResizeObserver`; without one, call `update()` after content changes. */
  ResizeObserver?: ResizeObserverConstructor;
  /** For tests. Defaults to `Date.now`. */
  now?: () => number;
}

export interface StickToBottom {
  readonly state: StickToBottomState;
  /** Scroll to the newest message and follow it again. `smooth` is instant with reduced motion. */
  scrollToEnd(options?: { smooth?: boolean }): void;
  /** Turn following on or off, as the `follow` option. */
  setFollow(follow: boolean): void;
  /** Re-measure, following the end if it should. The observer calls this on every resize. */
  update(): void;
  destroy(): void;
}

/** Smooth scrolling is motion, so the reader's reduced-motion setting turns it off. */
function prefersReducedMotion(): boolean {
  const match = (globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia;
  return match?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** How long after the reader's input a scroll up still counts as theirs. */
const INTENT_MS = 300;
const INPUT_EVENTS = ["wheel", "touchmove", "keydown"] as const;

export function createStickToBottom(options: StickToBottomOptions): StickToBottom {
  const { viewport, content, threshold = 24, onChange } = options;
  const now = options.now ?? (() => Date.now());
  const startAtEnd = (options.initial ?? "end") === "end";
  let follow = options.follow ?? true;
  let following = follow && startAtEnd;
  let intentAt = Number.NEGATIVE_INFINITY;

  const maxTop = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
  const measure = (): StickToBottomState => {
    const max = maxTop();
    return { atEnd: max - viewport.scrollTop <= threshold, scrollable: max > 1, following };
  };

  const stick = () => {
    const max = maxTop();
    if (viewport.scrollTop < max - 0.5) viewport.scrollTop = max;
  };

  // Open at the newest message even when not following: `follow` is about what
  // happens as content arrives, not where the log starts.
  if (startAtEnd) stick();
  let lastTop = viewport.scrollTop;
  let state = measure();

  const emit = () => {
    const next = measure();
    const changed =
      next.atEnd !== state.atEnd ||
      next.scrollable !== state.scrollable ||
      next.following !== state.following;
    state = next;
    if (changed) onChange?.(state);
  };

  const update = () => {
    if (following) stick();
    lastTop = viewport.scrollTop;
    emit();
  };

  const onScroll = () => {
    const top = viewport.scrollTop;
    const delta = top - lastTop;
    lastTop = top;
    const atEnd = maxTop() - top <= threshold;
    const intent = now() - intentAt < INTENT_MS;
    if (delta < -1 && (intent || !atEnd)) following = false;
    else if (delta > 1 && atEnd && follow) following = true;
    emit();
  };

  const onInput = () => {
    intentAt = now();
  };
  // A press on the viewport itself, not on a message, is a press on its scrollbar.
  const onPointerDown = (event: { target: unknown }) => {
    if (event.target === viewport) intentAt = now();
  };

  viewport.addEventListener("scroll", onScroll, { passive: true });
  for (const type of INPUT_EVENTS) viewport.addEventListener(type, onInput, { passive: true });
  viewport.addEventListener("pointerdown", onPointerDown, { passive: true });

  const Observer =
    options.ResizeObserver ??
    (globalThis as { ResizeObserver?: ResizeObserverConstructor }).ResizeObserver;
  const observer = Observer ? new Observer(update) : null;
  observer?.observe(content);
  observer?.observe(viewport);

  return {
    get state() {
      return state;
    },
    scrollToEnd({ smooth = false } = {}) {
      following = follow;
      intentAt = Number.NEGATIVE_INFINITY;
      if (smooth && !prefersReducedMotion())
        viewport.scrollTo({ top: maxTop(), behavior: "smooth" });
      else stick();
      lastTop = viewport.scrollTop;
      emit();
    },
    setFollow(next) {
      follow = next;
      following = next && measure().atEnd;
      emit();
    },
    update,
    destroy() {
      observer?.disconnect();
      viewport.removeEventListener("scroll", onScroll);
      for (const type of INPUT_EVENTS) viewport.removeEventListener(type, onInput);
      viewport.removeEventListener("pointerdown", onPointerDown);
    },
  };
}

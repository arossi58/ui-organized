/**
 * Resize work, run in the next animation frame rather than in the observer's
 * callback.
 *
 * The browser delivers resize notifications after layout and before paint, and
 * expects nothing it has already reported on to change size before it is done.
 * Something that does makes it stop with "ResizeObserver loop completed with
 * undelivered notifications". Chromium and Firefox only fire that at `window`;
 * Safari raises it as an uncaught error, so error trackers log it for every
 * Safari user.
 *
 * The table's callbacks only set state, which looks harmless. But Vue and
 * Svelte re-render in a microtask, and a microtask runs as soon as the callback
 * returns, inside that delivery. A new responsive mode, a column floored to its
 * header or a fill column taking up the slack could then resize the table there
 * and then. React and Angular render later, which is why they never raised it. In
 * the next frame the same work is ordinary layout, and whatever it resizes is
 * reported in that frame's own turn, so every adapter waits for it.
 */

export interface FrameTask {
  /** Run in the next frame. Further calls before that frame share the one run. */
  schedule(): void;
  /** Drop a run still waiting for its frame. */
  cancel(): void;
}

/** `run`, at most once per animation frame, however often it is scheduled. */
export function oncePerFrame(run: () => void): FrameTask {
  let frame: number | null = null;
  const fire = () => {
    frame = null;
    run();
  };
  return {
    schedule() {
      if (frame !== null) return;
      // Without a frame clock there is no later to wait for.
      if (typeof requestAnimationFrame !== "function") run();
      else frame = requestAnimationFrame(fire);
    },
    cancel() {
      if (frame === null) return;
      cancelAnimationFrame(frame);
      frame = null;
    },
  };
}

export interface FrameResizeObserver {
  observe(target: Element): void;
  /** Stop observing, and drop a call still waiting for its frame. */
  disconnect(): void;
}

/**
 * A ResizeObserver whose callback runs in the next animation frame, once for
 * however many notifications arrive before it, with the latest entry for each
 * element. Null where there is no `ResizeObserver` (SSR, jsdom), so a caller
 * guards exactly as it did for the observer itself.
 */
export function observeResizeInFrames(
  onResize: (entries: readonly ResizeObserverEntry[]) => void,
): FrameResizeObserver | null {
  if (typeof ResizeObserver === "undefined") return null;
  const latest = new Map<Element, ResizeObserverEntry>();
  const task = oncePerFrame(() => {
    const entries = [...latest.values()];
    latest.clear();
    onResize(entries);
  });
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) latest.set(entry.target, entry);
    task.schedule();
  });
  return {
    observe: (target) => observer.observe(target),
    disconnect() {
      task.cancel();
      latest.clear();
      observer.disconnect();
    },
  };
}

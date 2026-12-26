/**
 * A horizontal Steps row that is wider than its container scrolls sideways
 * (see Steps.css), and these keep its current step in view: once when the
 * component mounts, and again whenever the current step moves.
 *
 * Shared by all four libraries, so they scroll the same distance for the same
 * row. Only the row's own `scrollLeft` moves, never the page, and the distance
 * is the difference between two boxes, which is the same arithmetic under
 * `dir="rtl"`, where `scrollLeft` runs negative. A row that fits, a vertical
 * row and a page with no layout (server rendering, jsdom) are left alone.
 */

/** The room the stylesheet leaves around the row for a step's 2px focus ring. */
export const STEPS_FOCUS_ROOM = 2;

interface BoxLike {
  left: number;
  right: number;
}

/** The little of a DOM element these read; core is built without the DOM lib. */
export interface StepsListLike {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
  getBoundingClientRect(): BoxLike;
  querySelector(selector: string): { getBoundingClientRect(): BoxLike } | null;
}

export interface StepsRootLike {
  querySelector(selector: string): StepsListLike | null;
}

/** Scroll the row of a Steps root just far enough to show its current step whole. */
export function scrollCurrentStepIntoView(root: StepsRootLike): void {
  const list = root.querySelector(".steps__list");
  if (!list || list.scrollWidth <= list.clientWidth) return;
  const current = list.querySelector(".steps__trigger[data-current]");
  if (!current) return;
  const view = list.getBoundingClientRect();
  const box = current.getBoundingClientRect();
  const start = view.left + STEPS_FOCUS_ROOM;
  const end = view.right - STEPS_FOCUS_ROOM;
  let delta = 0;
  if (box.left < start) delta = box.left - start;
  // Off the far side: bring its far edge in, unless that would take its near
  // edge out (a step wider than the row shows its near edge).
  else if (box.right > end) delta = Math.min(box.right - end, box.left - start);
  if (delta) list.scrollLeft += delta;
}

type MutationObserverLike = new (callback: () => void) => {
  observe(
    target: unknown,
    options: { subtree: boolean; attributes: boolean; attributeFilter: string[] },
  ): void;
  disconnect(): void;
};

/**
 * Show the current step now, and again each time `data-current` moves, which
 * every library's step parts carry. Returns the function that stops watching.
 */
export function followCurrentStep(root: StepsRootLike): () => void {
  scrollCurrentStepIntoView(root);
  const Observer = (globalThis as { MutationObserver?: MutationObserverLike }).MutationObserver;
  if (!Observer) return () => {};
  const observer = new Observer(() => scrollCurrentStepIntoView(root));
  observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-current"] });
  return () => observer.disconnect();
}

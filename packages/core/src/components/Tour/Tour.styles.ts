import { cva, type VariantProps } from "class-variance-authority";

export const tourStyles = cva("tour__content", {
  variants: {
    size: {
      sm: "tour__content--sm",
      md: "tour__content--md",
      lg: "tour__content--lg",
    },
    variant: {
      default: "tour__content--default",
      compact: "tour__content--compact",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

export type TourVariants = VariantProps<typeof tourStyles>;

// ─── Geometry ────────────────────────────────────────────────────────────────

/**
 * How far the spotlight, and the backdrop's cutout, reach past the target on
 * every side. zag's `spotlightOffset`, which React, Svelte and Vue leave at its
 * default; Angular, which has no zag machine, uses this.
 */
export const TOUR_SPOTLIGHT_OFFSET = 10;

/** The gap between the spotlight and the card, before the arrow. zag's `gutter`. */
export const TOUR_GUTTER = 10;

export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A rect grown by `by` pixels on every side, the way zag grows the target's. */
export function growTourRect(rect: TourRect, by = TOUR_SPOTLIGHT_OFFSET): TourRect {
  return {
    x: rect.x - by,
    y: rect.y - by,
    width: rect.width + 2 * by,
    height: rect.height + 2 * by,
  };
}

/**
 * The backdrop's cutout: an SVG path for `clip-path: path(...)` that covers
 * `rootSize` and leaves a hole over `rect`, its corners rounded by `radius`.
 *
 * zag's `getClipPath` (`@zag-js/tour`, `utils/clip-path`), ported so the one
 * library without a zag machine draws the same hole. The outer rectangle and
 * the hole wind in opposite directions, so the hole is cut out under the
 * default `nonzero` fill rule. A clipped-out area takes no clicks either, which
 * is what lets the target be used through it.
 */
export function tourClipPath(options: {
  rootSize: { width: number; height: number };
  rect: TourRect;
  radius?: number;
}): string {
  const {
    rootSize: { width: w, height: h },
    rect: { x, y, width, height },
    radius: r = 0,
  } = options;
  return (
    `M${w},${h} H0 V0 H${w} V${h} Z ` +
    `M${x + r},${y} a${r},${r},0,0,0-${r},${r} V${height + y - r} ` +
    `a${r},${r},0,0,0,${r},${r} H${width + x - r} a${r},${r},0,0,0,${r}-${r} ` +
    `V${y + r} a${r},${r},0,0,0-${r}-${r} Z`
  );
}

interface DocumentObserver {
  observe(target: object): void;
  disconnect(): void;
}

/** The parts of a `Document` that `observeDocumentHeight` reads. */
export interface TourDocument {
  documentElement: { scrollHeight: number };
  defaultView: {
    ResizeObserver?: new (callback: () => void) => DocumentObserver;
    addEventListener(type: "resize", listener: () => void): void;
    removeEventListener(type: "resize", listener: () => void): void;
  } | null;
}

/**
 * Report the document's scroll height now, and again whenever it changes,
 * until the returned function is called.
 *
 * A tooltip step's backdrop has to span the document, the space zag measures
 * its cutout in (see `Tour.css`), so it is sized from this. The document grows
 * and shrinks with its content and with the window, so both are watched. An
 * environment with no `ResizeObserver` reports once and on window resize only,
 * and one with no document at all (a server) never reports.
 */
export function observeDocumentHeight(
  callback: (height: number) => void,
  doc: TourDocument | undefined = (globalThis as { document?: TourDocument }).document,
): () => void {
  if (!doc) return () => {};
  const root = doc.documentElement;
  const view = doc.defaultView;
  let last = -1;
  const report = () => {
    const height = root.scrollHeight;
    if (height === last) return;
    last = height;
    callback(height);
  };
  report();
  const observer =
    typeof view?.ResizeObserver === "function" ? new view.ResizeObserver(report) : null;
  observer?.observe(root);
  view?.addEventListener("resize", report);
  return () => {
    observer?.disconnect();
    view?.removeEventListener("resize", report);
  };
}

/** The parts of an element that `scrollTourTargetIntoView` uses. */
export interface TourTarget {
  style: { scrollMargin: string };
  scrollIntoView(options: { behavior: "instant"; block: "nearest"; inline: "nearest" }): void;
}

/**
 * Scroll a step's target into view with room for the spotlight around it.
 *
 * zag's own scroll, which Angular copied, is `scrollIntoView` with `"nearest"`.
 * That stops at the target's edge, so a step that scrolled left the outer
 * `offset` pixels of the spotlight past the window's. `scrollIntoView` keeps a
 * target's `scroll-margin` clear as well, so it is set for the call. The
 * position is worked out inside the call, and the margin goes back after it.
 *
 * React, Svelte and Vue pass this to zag as `scrollToTargetFn`; Angular calls
 * it directly.
 */
export function scrollTourTargetIntoView(
  target: TourTarget,
  offset: number = TOUR_SPOTLIGHT_OFFSET,
): void {
  const previous = target.style.scrollMargin;
  target.style.scrollMargin = `${offset}px`;
  target.scrollIntoView({ behavior: "instant", block: "nearest", inline: "nearest" });
  target.style.scrollMargin = previous;
}

// ─── Default actions ─────────────────────────────────────────────────────────

/** What a step's action row holds when the step names no actions of its own. */
export type TourDefaultAction = { label: string; action: "prev" | "next" | "dismiss" };

/**
 * Back and Next, or Back and Done on the last step that shows a card, so the
 * tour can be finished from its own row rather than only by closing it.
 *
 * "Last" counts the steps a reader sees: a `wait` step is a pause for the app,
 * not a card, so a waiting step after the last card does not keep Next on it.
 */
export function defaultTourActions(
  steps: readonly { id: string; type?: string }[],
  stepId: string | null | undefined,
  doneLabel = "Done",
): TourDefaultAction[] {
  const shown = steps.filter((step) => step.type !== "wait");
  const last = shown.length > 0 && shown[shown.length - 1]!.id === stepId;
  return [
    { label: "Back", action: "prev" },
    last ? { label: doneLabel, action: "dismiss" } : { label: "Next", action: "next" },
  ];
}

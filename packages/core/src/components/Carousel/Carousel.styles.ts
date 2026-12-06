import { cva, type VariantProps } from "class-variance-authority";

export const carouselStyles = cva("carousel", {
  variants: {
    size: {
      sm: "carousel--sm",
      md: "carousel--md",
      lg: "carousel--lg",
    },
    variant: {
      default: "carousel--default",
      minimal: "carousel--minimal",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

export type CarouselVariants = VariantProps<typeof carouselStyles>;

// ─── Staying on a page ───────────────────────────────────────────────────────

/** How long a scroll must be quiet before it counts as over, where `scrollend` is missing. */
const SCROLL_IDLE_MS = 150;

/** zag's `DRIFT_THRESHOLD`: how far off its page the strip may rest, in pixels. */
const DRIFT_THRESHOLD = 1;

interface CarouselListeners {
  addEventListener(type: string, listener: () => void, options?: { passive?: boolean }): void;
  removeEventListener(type: string, listener: () => void): void;
}

/** The parts of a window that `keepCarouselOnPage` uses. */
export interface CarouselWindow extends CarouselListeners {
  setTimeout(handler: () => void, ms: number): number;
  clearTimeout(id: number | undefined): void;
  requestAnimationFrame(callback: () => void): number;
  cancelAnimationFrame(id: number): void;
}

/** The parts of a carousel's item group that `keepCarouselOnPage` uses. */
export interface CarouselStrip extends CarouselListeners {
  scrollLeft: number;
  scrollTop: number;
  scrollTo(options: { left?: number; top?: number; behavior?: "instant" }): void;
  ownerDocument: { defaultView: CarouselWindow | null };
}

/** What `keepCarouselOnPage` reads from the machine, fresh each time. */
export interface CarouselPagePosition {
  /** Where the page on show starts along the scroll axis: zag's `pageSnapPoints[page]`. */
  snapPoint(): number | undefined;
  /** Whether the strip scrolls across (`scrollLeft`) rather than down (`scrollTop`). */
  horizontal(): boolean;
}

/**
 * Put a carousel's strip back on its page when a scroll ends between two, until
 * the returned function is called.
 *
 * zag 1.41 re-aligned the strip on every resize, whatever the machine was doing.
 * zag 1.49 does so only while it is idle, focused or autoplaying, so a resize
 * that lands during a smooth scroll strands the strip between slides: paging
 * with Next and then rotating a phone or resizing the window lets the browser
 * finish its glide toward a position measured at the old width, and the machine
 * settles on the closest page without scrolling to it. Ark React, Svelte and Vue
 * all run that machine; Angular's carousel re-aligns on every resize itself.
 *
 * When a scroll ends this waits a frame, so the machine has recorded its page,
 * and if the strip is more than a pixel off that page's snap point it jumps
 * there at once: zag 1.41's `scrollToPageIfDrifted`, run where 1.49 no longer
 * runs it. A scroll the user is still holding is left alone. CSS snapping keeps
 * every other scroll on a page, so in practice this acts only on a stranded one.
 */
export function keepCarouselOnPage(el: CarouselStrip, page: CarouselPagePosition): () => void {
  const win = el.ownerDocument.defaultView;
  if (!win) return () => {};
  let timer: number | undefined;
  let frame = 0;
  let pressed = false;

  const check = () => {
    frame = 0;
    if (pressed) return;
    const target = page.snapPoint();
    if (target == null) return;
    const horizontal = page.horizontal();
    const position = horizontal ? el.scrollLeft : el.scrollTop;
    if (Math.abs(position - target) <= DRIFT_THRESHOLD) return;
    el.scrollTo({ [horizontal ? "left" : "top"]: target, behavior: "instant" });
  };
  const ended = () => {
    if (timer !== undefined) win.clearTimeout(timer);
    timer = undefined;
    if (!frame) frame = win.requestAnimationFrame(check);
  };
  const scrolled = () => {
    if (timer !== undefined) win.clearTimeout(timer);
    timer = win.setTimeout(ended, SCROLL_IDLE_MS);
  };
  const press = () => {
    pressed = true;
  };
  const release = () => {
    pressed = false;
  };

  el.addEventListener("scroll", scrolled, { passive: true });
  el.addEventListener("scrollend", ended);
  el.addEventListener("pointerdown", press);
  win.addEventListener("pointerup", release);
  win.addEventListener("pointercancel", release);
  return () => {
    if (timer !== undefined) win.clearTimeout(timer);
    if (frame) win.cancelAnimationFrame(frame);
    el.removeEventListener("scroll", scrolled);
    el.removeEventListener("scrollend", ended);
    el.removeEventListener("pointerdown", press);
    win.removeEventListener("pointerup", release);
    win.removeEventListener("pointercancel", release);
  };
}

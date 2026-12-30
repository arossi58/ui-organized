/**
 * The page window a pagination control shows: which page numbers, and where the
 * gaps fall.
 *
 * Pure arithmetic on integers — no DOM, no framework — so every ui-organized
 * component library computes the same window from the same inputs rather than
 * each re-deriving it and drifting on the edge cases (a short range with no
 * gaps, a gap exactly one page wide, the window pinned at either end).
 */

import type { ResizeObserverConstructor } from "./chat/stickToBottom.js";

export type Ellipsis = { type: "ellipsis"; pages: number[] };
export type PageItem = number | Ellipsis;

export function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}

/**
 * Builds the visible page list with leading/trailing boundary pages and an
 * ellipsis where pages are collapsed. Mirrors the well-known MUI algorithm.
 */
export function getPageItems(
  page: number,
  count: number,
  siblingCount: number,
  boundaryCount: number,
): (number | "ellipsis")[] {
  const startPages = range(1, Math.min(boundaryCount, count));
  const endPages = range(Math.max(count - boundaryCount + 1, boundaryCount + 1), count);

  const siblingsStart = Math.max(
    Math.min(page - siblingCount, count - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(page + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? endPages[0]! - 2 : count - 1,
  );

  return [
    ...startPages,
    ...(siblingsStart > boundaryCount + 2
      ? (["ellipsis"] as const)
      : boundaryCount + 1 < count - boundaryCount
        ? [boundaryCount + 1]
        : []),
    ...range(siblingsStart, siblingsEnd),
    ...(siblingsEnd < count - boundaryCount - 1
      ? (["ellipsis"] as const)
      : count - boundaryCount > boundaryCount
        ? [count - boundaryCount]
        : []),
    ...endPages,
  ];
}

/**
 * Replaces each "ellipsis" marker with the concrete list of pages it collapses,
 * derived from the visible page numbers on either side. This lets the ellipsis
 * act as a jump menu into the hidden range.
 */
export function withEllipsisPages(items: (number | "ellipsis")[]): PageItem[] {
  return items.map((item, index) => {
    if (item !== "ellipsis") return item;
    const prev = items[index - 1];
    const next = items[index + 1];
    const start = typeof prev === "number" ? prev + 1 : 1;
    const end = typeof next === "number" ? next - 1 : start;
    return { type: "ellipsis", pages: range(start, end) };
  });
}

/**
 * The text a pagination row shows between its previous and next controls when
 * it is too narrow for every page number: "Page 3 of 9". Each library's
 * `compactLabel` prop replaces it, to translate it.
 */
export const defaultPaginationCompactLabel = (page: number, count: number): string =>
  `Page ${page} of ${count}`;

/** The attribute that switches a pagination row to its compact form. */
export const PAGINATION_COMPACT_ATTRIBUTE = "data-compact";

/**
 * The custom property that holds the full row's width while it is compact, so
 * the compact row still asks a content-sized parent (a flex row, an `auto`
 * grid column) for the room the full row needs, and switches back once the
 * parent has it.
 */
export const PAGINATION_FULL_WIDTH_PROPERTY = "--pagination-full-width";

/** The little of a DOM element `fitPagination` reads; core is built without the DOM lib. */
export interface PaginationRootLike {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  style: { setProperty(name: string, value: string): void; removeProperty(name: string): string };
  querySelector(selector: string): PaginationListLike | null;
}

export interface PaginationListLike {
  clientWidth: number;
  querySelectorAll(
    selector: string,
  ): ArrayLike<{ getBoundingClientRect(): { left: number; right: number; width: number } }>;
}

/**
 * Show every page number if they fit on the row's one line, and the compact
 * form (previous, "Page 3 of 9", next) if they do not.
 *
 * Every page number is put back and measured first, so a call after the page,
 * the count or the room changed decides afresh; it is all one synchronous
 * layout, so nothing is painted in between. The full row's width is the span of
 * its items, gaps included, which reads the same under `dir="rtl"`. With no
 * layout to read (server rendering, jsdom) it does nothing, so the first render
 * is the full row everywhere.
 */
export function fitPagination(root: PaginationRootLike): void {
  const list = root.querySelector(".pagination__list");
  if (!list) return;
  if (root.getAttribute(PAGINATION_COMPACT_ATTRIBUTE) !== null) {
    root.removeAttribute(PAGINATION_COMPACT_ATTRIBUTE);
  }
  const available = list.clientWidth;
  if (!available) return;
  let start = Infinity;
  let end = -Infinity;
  for (const item of Array.from(list.querySelectorAll(":scope > li"))) {
    const box = item.getBoundingClientRect();
    if (!box.width) continue;
    start = Math.min(start, box.left);
    end = Math.max(end, box.right);
  }
  const full = end - start;
  if (full > available + 0.5) {
    root.style.setProperty(PAGINATION_FULL_WIDTH_PROPERTY, `${Math.ceil(full)}px`);
    root.setAttribute(PAGINATION_COMPACT_ATTRIBUTE, "");
  } else {
    root.style.removeProperty(PAGINATION_FULL_WIDTH_PROPERTY);
  }
}

/** What `observePaginationFit` can be given instead of the browser's own, for tests. */
export interface PaginationFitOptions {
  /** Defaults to the global `ResizeObserver`; without one, a change of room isn't seen. */
  ResizeObserver?: ResizeObserverConstructor;
  /** Defaults to the global `requestAnimationFrame`; without one, the row is fitted at once. */
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
}

/**
 * Fit the row again whenever its room changes: `fitPagination` in the
 * animation frame after the browser reports a resize, not in the observer's
 * callback.
 *
 * Fitting can resize the very element the browser has just reported on (the
 * compact row is a different size), and doing that while the browser is still
 * delivering makes it give up with "ResizeObserver loop completed with
 * undelivered notifications" (#382). Chromium and Firefox fire that at
 * `window`, where Angular's error handler reports it; Safari raises it as an
 * uncaught error in every library. However many resizes arrive before the
 * frame, the row is fitted once, and fitting is idempotent, so a fit that
 * resizes the row settles on the next one.
 */
export function observePaginationFit(
  root: PaginationRootLike,
  options: PaginationFitOptions = {},
): { disconnect(): void } {
  const g = globalThis as {
    ResizeObserver?: ResizeObserverConstructor;
    requestAnimationFrame?: (callback: () => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
  };
  const Observer = options.ResizeObserver ?? g.ResizeObserver;
  if (!Observer) return { disconnect() {} };
  const raf = options.requestAnimationFrame ?? g.requestAnimationFrame?.bind(globalThis);
  const caf = options.cancelAnimationFrame ?? g.cancelAnimationFrame?.bind(globalThis);
  let frame: number | null = null;
  const fit = () => {
    frame = null;
    fitPagination(root);
  };
  const observer = new Observer(() => {
    if (frame !== null) return;
    if (raf) frame = raf(fit);
    else fit();
  });
  observer.observe(root);
  return {
    disconnect() {
      observer.disconnect();
      if (frame !== null) caf?.(frame);
      frame = null;
    },
  };
}

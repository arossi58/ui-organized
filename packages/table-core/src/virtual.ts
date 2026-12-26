/**
 * Virtualization arithmetic.
 *
 * The interesting decisions — when to virtualize at all, how tall the spacers
 * are, when the viewport is close enough to the end to ask for more rows — are
 * all framework-free. Each adapter only has to own attaching the observer.
 */
import type { VirtualItem } from "@tanstack/virtual-core";
import { OVERSCAN, ROW_HEIGHT, VIRTUAL_THRESHOLD } from "./styles.js";
import type { TableSize } from "./types.js";

export interface VirtualConfig {
  /** Row count above which virtualization pays for itself. */
  threshold?: number;
  /** Rows rendered beyond each edge of the viewport. */
  overscan?: number;
}

/**
 * Whether the table renders a window of rows instead of all of them.
 *
 * Only a capped table virtualizes (#282). Without a height cap nothing clips
 * the rows, so the "window" is every row: each is still rendered, and on top
 * of that each is measured, and every measurement can move the rows after it.
 * Uncapped, rendering the rows plainly is strictly cheaper.
 *
 * `capped` defaults to `true` so that a caller written before the rule keeps the
 * old answer; the four adapters always pass it, from {@link hasHeightCap}.
 */
export function shouldVirtualize(
  rowCount: number,
  enabled: boolean | VirtualConfig | undefined,
  capped = true,
): boolean {
  if (enabled === false || !capped) return false;
  const threshold =
    typeof enabled === "object" ? (enabled.threshold ?? VIRTUAL_THRESHOLD) : VIRTUAL_THRESHOLD;
  return rowCount > threshold;
}

/**
 * The one thing that counts as a cap: a `maxHeight`, either the table's option
 * or the one given to its viewport part. A height set only through CSS does not
 * count, because the table cannot see it without reading layout.
 */
export function hasHeightCap(
  ...caps: readonly (number | string | null | undefined)[]
): boolean {
  return caps.some((cap) => cap !== undefined && cap !== null && cap !== "");
}

/**
 * `virtual` was asked for, explicitly, on a table that has no cap to virtualize
 * within. Each adapter warns about it once, in development only.
 *
 * Pass the option as the caller wrote it: the adapters default an absent
 * `virtual` to `true`, and the default is not a request.
 */
export function virtualWithoutCap(
  requested: boolean | VirtualConfig | undefined,
  capped: boolean,
): boolean {
  return requested !== undefined && requested !== false && !capped;
}

export function virtualWithoutCapMessage(packageName: string): string {
  return (
    `[${packageName}] \`virtual\` is set, but the table has no \`maxHeight\`, so every row ` +
    `renders and nothing is virtualized. Give the table a \`maxHeight\` (or its viewport ` +
    `part one) to scroll and virtualize within, or drop \`virtual\`.`
  );
}

export function overscanFor(enabled: boolean | VirtualConfig | undefined): number {
  return typeof enabled === "object" ? (enabled.overscan ?? OVERSCAN) : OVERSCAN;
}

/**
 * The two spacer heights.
 *
 * Everything above the window becomes one tall empty row and everything below
 * becomes another, which is what lets the rendered rows stay real `<tr>`s in a
 * real `<tbody>` — and therefore keeps the implicit table semantics that a
 * `display: grid` table throws away.
 */
export function spacerHeights(
  items: readonly VirtualItem[],
  totalSize: number,
): { top: number; bottom: number } {
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return { top: 0, bottom: 0 };
  return {
    top: first.start,
    bottom: Math.max(0, totalSize - last.end),
  };
}

/**
 * TanStack's range, plus one row kept rendered wherever it is (#285).
 *
 * The row that holds focus is kept when it scrolls out of the window: removing
 * it would drop focus on the page, and a screen reader would lose its place.
 * Give this TanStack's `defaultRangeExtractor(range)` and the focused row's
 * index; the result stays sorted, which the spacer arithmetic relies on.
 */
export function rangeWithKept(
  indexes: readonly number[],
  keep: number | null | undefined,
  count: number,
): number[] {
  if (keep === null || keep === undefined || keep < 0 || keep >= count || indexes.includes(keep)) {
    return [...indexes];
  }
  return [...indexes, keep].sort((a, b) => a - b);
}

/**
 * The empty space to draw before each rendered item, one entry per item.
 *
 * Zero everywhere but where the window has a hole in it: between a kept row
 * (see {@link rangeWithKept}) and the rows on screen. The first item's space is
 * the top spacer, so its entry is always 0.
 */
export function gapsBefore(items: readonly VirtualItem[]): number[] {
  return items.map((item, i) => {
    const previous = items[i - 1];
    return previous ? Math.max(0, item.start - previous.end) : 0;
  });
}

/**
 * The index of the row holding focus, from a `focusin` inside the table.
 *
 * Rows and cards carry `data-index`, which is also what TanStack measures them
 * by, so the attribute is the one place the row's position is already written.
 */
export function focusedRowIndex(target: EventTarget | null, container: Element): number | null {
  if (!target || typeof (target as Element).closest !== "function") return null;
  const row = (target as Element).closest<HTMLElement>("[data-index]");
  if (!row || !container.contains(row)) return null;
  const index = Number(row.dataset.index);
  return Number.isInteger(index) ? index : null;
}

/** The initial row-height estimate. Every rendered row is measured afterwards. */
export function estimateRowHeight(size: TableSize): number {
  return ROW_HEIGHT[size];
}

export interface ScrollPosition {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/**
 * Infinite scroll: is the viewport close enough to the end to ask for the next
 * page? Measured in rows rather than pixels so it behaves the same at every
 * size, and so a `lg` table does not fetch later than an `sm` one.
 */
export function isNearEnd(position: ScrollPosition, rowHeight: number, rowsFromEnd = 10): boolean {
  const remaining = position.scrollHeight - position.scrollTop - position.clientHeight;
  return remaining < rowHeight * rowsFromEnd;
}

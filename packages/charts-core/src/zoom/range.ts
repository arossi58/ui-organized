/**
 * The range math behind brush and zoom: which rows a range covers, and the
 * range a zoom, a pan or the brush asks for.
 *
 * A range is written in index values, as the rows hold them (`ChartZoomRange`),
 * so it means the same rows when data arrives or the parent stores it. Inside,
 * it is a span of row positions, both ends included: `[2, 7]` is the third row
 * to the eighth. A span always covers at least two rows (`ZOOM_MIN_ROWS`), so
 * a line has a segment to draw and an axis two ends to label.
 */
import { inferIndexType } from "../format.js";
import type { ChartDatum, ChartIndexType, ChartZoomRange } from "../types.js";

/** A run of rows by position, both ends included. */
export type ZoomSpan = readonly [start: number, end: number];

/** The fewest rows a zoomed chart shows. */
export const ZOOM_MIN_ROWS = 2;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A number or a date's place on its axis; null for anything else. */
function placeOf(value: unknown, type: ChartIndexType): number | null {
  if (type === "date") return value instanceof Date ? value.getTime() : null;
  if (type === "number") return typeof value === "number" && Number.isFinite(value) ? value : null;
  return null;
}

/** Two index values are the same category: equal, or the same date or text. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  return a === b || String(a) === String(b);
}

/**
 * A span inside `count` rows: whole rows, in order, at least two (or every
 * row, when there are fewer).
 */
export function fitSpan(span: readonly [number, number], count: number): ZoomSpan {
  const last = count - 1;
  if (count < ZOOM_MIN_ROWS) return [0, Math.max(last, 0)];
  let start = clamp(Math.round(Math.min(span[0], span[1])), 0, last);
  let end = clamp(Math.round(Math.max(span[0], span[1])), 0, last);
  if (end - start + 1 < ZOOM_MIN_ROWS) {
    if (end < last) end = start + ZOOM_MIN_ROWS - 1;
    else start = end - ZOOM_MIN_ROWS + 1;
  }
  return [start, end];
}

/** Every row of `count`. */
export const wholeSpan = (count: number): ZoomSpan => [0, Math.max(count - 1, 0)];

/** Whether a span covers every row. */
export const isWholeSpan = (span: ZoomSpan, count: number) => span[0] <= 0 && span[1] >= count - 1;

export const sameSpan = (a: ZoomSpan, b: ZoomSpan) => a[0] === b[0] && a[1] === b[1];

/**
 * The rows a range covers.
 *
 * On categories, from the row holding `from` to the row holding `to`; an end
 * no row holds is the first or last row. On numbers and dates, every row whose
 * value is between the two, ends included, in the data's order (rows sorted
 * by their index, as an XY chart's are); a range between two rows takes the
 * two around it. Either way the span is at least two rows, and `null` is
 * every row.
 */
export function zoomSpan(
  data: readonly ChartDatum[],
  index: string,
  range: ChartZoomRange | null | undefined,
  type: ChartIndexType = inferIndexType(data, index),
): ZoomSpan {
  const count = data.length;
  if (!range || count < ZOOM_MIN_ROWS) return wholeSpan(count);
  const last = count - 1;
  if (type === "category") {
    const at = (value: unknown) => data.findIndex((row) => sameValue(row[index], value));
    const from = at(range.from);
    const to = at(range.to);
    return fitSpan([from < 0 ? 0 : from, to < 0 ? last : to], count);
  }
  let lo = placeOf(range.from, type) ?? -Infinity;
  let hi = placeOf(range.to, type) ?? Infinity;
  if (lo > hi) [lo, hi] = [hi, lo];
  const place = (row: ChartDatum) => placeOf(row[index], type);
  let start = data.findIndex((row) => (place(row) ?? -Infinity) >= lo);
  let end = -1;
  for (let i = last; i >= 0 && end < 0; i--) if ((place(data[i]!) ?? Infinity) <= hi) end = i;
  // Past either end of the data: the two rows at that end.
  if (start < 0) start = last;
  if (end < 0) end = 0;
  return fitSpan([start, end], count);
}

/** A span written as a range, in the rows' own index values. */
export function zoomRangeOf(
  data: readonly ChartDatum[],
  index: string,
  span: ZoomSpan,
): ChartZoomRange {
  return {
    from: data[span[0]]?.[index],
    to: data[span[1]]?.[index],
  } as ChartZoomRange;
}

/**
 * The span shown when no range is set: every row, or a windowed line chart's
 * last `window` rows.
 */
export function defaultSpan(count: number, window?: number): ZoomSpan {
  if (window !== undefined && Number.isInteger(window) && window > 0 && count > window) {
    return fitSpan([count - window, count - 1], count);
  }
  return wholeSpan(count);
}

/**
 * Zoom a span by `factor` (under 1 in, over 1 out) around the row `anchor`,
 * which keeps its place in the plot as far as the ends allow. It always moves
 * at least a row when it can, so a key press on a short span is never lost.
 */
export function zoomSpanBy(
  span: ZoomSpan,
  count: number,
  factor: number,
  anchor?: number,
): ZoomSpan {
  if (count < ZOOM_MIN_ROWS) return wholeSpan(count);
  const [start, end] = span;
  const size = end - start;
  let next = Math.round(size * factor);
  if (factor < 1) next = Math.min(next, size - 1);
  if (factor > 1) next = Math.max(next, size + 1);
  next = clamp(next, ZOOM_MIN_ROWS - 1, count - 1);
  const at = clamp(anchor ?? (start + end) / 2, start, end);
  const share = size ? (at - start) / size : 0.5;
  const from = clamp(Math.round(at - share * next), 0, count - 1 - next);
  return [from, from + next];
}

/** Move a span `by` rows, keeping its size, as far as the ends allow. */
export function panSpan(span: ZoomSpan, count: number, by: number): ZoomSpan {
  const size = span[1] - span[0];
  const from = clamp(span[0] + by, 0, Math.max(count - 1 - size, 0));
  return [from, from + size];
}

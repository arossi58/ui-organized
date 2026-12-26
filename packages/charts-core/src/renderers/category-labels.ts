import { measureTextWidth } from "@unovis/ts/utils/text-measure";

/** The line height Unovis sets an axis label at, as a multiple of its size. */
const LINE_HEIGHT = 1.25;
/** The least space left between one row's label and the next, in px. */
const GAP = 2;

/** Whether an axis hides labels that collide, and how. */
export interface LabelThinning {
  tickTextHideOverlapping: boolean;
  tickTextAdaptiveSets: boolean;
}

/**
 * How a category axis whose labels stack, one per row, thins them: a
 * horizontal bar chart's categories, a heatmap's rows, a Gantt chart's tasks.
 *
 * Unovis tests labels for overlap with 5px of slack above each and 10px below,
 * so stacked one-line labels need rows 15px taller than their text: 29px at
 * the large text size, about what a heatmap's or a Gantt chart's rows get. A
 * row's name is the only thing that says which row it is, so when every name
 * fits its row (a name that wraps counted line by line) all of them are shown.
 * Only rows too short for their names are thinned, to every k-th of an even set.
 *
 * @param pitch How far apart the rows are, in px.
 * @param wrapWidth The width a label wraps at (the axis' `tickTextWidth`).
 * @param font The labels' CSS font, which measures them.
 */
export function stackedLabelThinning(
  names: readonly string[],
  pitch: number,
  textSize: number,
  wrapWidth: number,
  font: string,
): LabelThinning {
  const lines = Math.max(
    1,
    ...names.map((name) => Math.ceil(measureTextWidth(name, font) / Math.max(wrapWidth, 1))),
  );
  const thin = pitch < lines * textSize * LINE_HEIGHT + GAP;
  return { tickTextHideOverlapping: thin, tickTextAdaptiveSets: thin };
}

/** Thinning for labels that sit side by side: Unovis decides, to an even set. */
export const SIDE_BY_SIDE_THINNING: LabelThinning = {
  tickTextHideOverlapping: true,
  tickTextAdaptiveSets: true,
};

/**
 * The most ticks a category axis is given to choose its labels from.
 *
 * Unovis picks the labels that fit by trying every k-th subset of the ticks it
 * is given, wrapping and measuring each label of each, and that search grows
 * with the square of their count: a line chart of 5,000 categories took
 * seconds to draw, most of it there. No axis has room for this many labels
 * side by side, so a longer one is given an even subset of no more than this
 * many, which Unovis thins further to the labels that fit.
 */
export const MAX_CATEGORY_TICKS = 200;

/**
 * The ticks a category axis of `count` categories is given, as positions from
 * 0: every one, or, when the axis hides labels that collide and there are more
 * than `max`, every s-th from the first, at the smallest stride that leaves no
 * more than `max`.
 *
 * Stacked labels that all have room (see stackedLabelThinning) are never
 * thinned, since a row's name is the only thing that says which row it is.
 */
export function categoryTicks(
  count: number,
  thinning: LabelThinning,
  max = MAX_CATEGORY_TICKS,
): number[] {
  const stride = thinning.tickTextHideOverlapping && count > max ? Math.ceil(count / max) : 1;
  return Array.from({ length: Math.ceil(count / stride) }, (_, i) => i * stride);
}

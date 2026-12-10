/**
 * A box plot's numbers: the five-number summary and Tukey's whiskers.
 *
 * Quartiles interpolate between the two nearest values (type 7, as d3, R's
 * default and spreadsheets do), so a table of these matches what a reader
 * gets from the same data elsewhere.
 */
import { quantileSorted } from "d3-array";

export interface BoxSummary {
  count: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean: number;
  /** The lowest value within `whisker` × IQR below the first quartile. */
  lowerWhisker: number;
  /** The highest value within `whisker` × IQR above the third quartile. */
  upperWhisker: number;
  /** The values past the whiskers, ascending. */
  outliers: number[];
}

/**
 * `whisker` is Tukey's 1.5 by default; `Infinity` runs the whiskers to the
 * minimum and maximum and leaves no outliers. Null when there are no values.
 */
export function boxSummary(
  values: readonly number[],
  { whisker = 1.5 }: { whisker?: number } = {},
): BoxSummary | null {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const q1 = quantileSorted(sorted, 0.25)!;
  const median = quantileSorted(sorted, 0.5)!;
  const q3 = quantileSorted(sorted, 0.75)!;
  const reach = whisker * (q3 - q1);
  const low = q1 - reach;
  const high = q3 + reach;
  const inside = sorted.filter((v) => v >= low && v <= high);
  return {
    count: sorted.length,
    min: sorted[0]!,
    q1,
    median,
    q3,
    max: sorted[sorted.length - 1]!,
    mean: sorted.reduce((sum, v) => sum + v, 0) / sorted.length,
    lowerWhisker: inside[0]!,
    upperWhisker: inside[inside.length - 1]!,
    outliers: sorted.filter((v) => v < low || v > high),
  };
}

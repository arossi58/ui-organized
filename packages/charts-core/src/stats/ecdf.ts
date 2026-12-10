/**
 * The empirical cumulative distribution: for each value in the data, the
 * share of values at or below it. Drawn as a step after each point, from 0
 * just before the lowest value, it shows every value without binning any.
 */
export interface EcdfStep {
  x: number;
  /** The share of values at or below `x`, from just above 0 to 1. */
  p: number;
  /** How many values are at or below `x`. */
  count: number;
}

/** One step per distinct value, ascending. A line starts at `{ x: steps[0].x, p: 0 }`. */
export function ecdf(values: readonly number[]): EcdfStep[] {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const steps: EcdfStep[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i + 1] === sorted[i]) continue;
    steps.push({ x: sorted[i]!, p: (i + 1) / sorted.length, count: i + 1 });
  }
  return steps;
}

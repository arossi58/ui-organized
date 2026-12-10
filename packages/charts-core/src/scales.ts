/**
 * The scales' colours, as marks paint them: a step of the sequential scale
 * (`--color-chart-seq-1..7`) or of the diverging one (`--color-chart-div-1..9`).
 *
 * The scale tokens are optional in a theme, so each step falls back to a mix
 * that runs the same way: the sequential scale is slot 1 mixed into the chart's
 * surface by its step, and the diverging one has slot 7 (red) below a grey
 * midpoint and slot 1 above it, each stronger with distance from the middle.
 */
import type { ResolvedSeries } from "./series.js";

/** How many steps each scale has. */
export const SEQ_STEPS = 7;
export const DIV_STEPS = 9;

const mix = (slot: string, percent: number) =>
  `color-mix(in oklab, var(${slot}) ${Math.round(percent)}%, var(--chart-surface))`;

/** Step 1 (least) to 7 (most) of the sequential scale. */
export function seqColorVar(step: number): string {
  return `var(--color-chart-seq-${step}, ${mix("--color-chart-1", (step / SEQ_STEPS) * 100)})`;
}

/** Step 1 (lowest) to 9 (highest) of the diverging scale; 5 is its midpoint. */
export function divColorVar(step: number): string {
  const middle = (DIV_STEPS + 1) / 2;
  const away = Math.abs(step - middle) / (middle - 1);
  const fallback =
    step === middle
      ? "var(--color-chart-other)"
      : mix(step < middle ? "--color-chart-7" : "--color-chart-1", away * 100);
  return `var(--color-chart-div-${step}, ${fallback})`;
}

/**
 * The diverging step for the `i`th of `n` ordered series: the first at the low
 * end, the last at the high end, the rest spread evenly between, so an odd
 * count puts its middle series on the grey midpoint and an even one has none.
 */
export function divergingStep(i: number, n: number): number {
  if (n <= 1) return (DIV_STEPS + 1) / 2;
  return Math.round(1 + (i * (DIV_STEPS - 1)) / (n - 1));
}

/**
 * Series coloured by their place on the diverging scale rather than by slot,
 * for answers on a scale: what colour says there is where an answer sits, not
 * which series it is. By place among all the series, hidden ones included, so
 * hiding one never repaints the rest.
 */
export function divergingSeries(resolved: readonly ResolvedSeries[]): ResolvedSeries[] {
  return resolved.map((s, i) => ({
    ...s,
    colorVar: divColorVar(divergingStep(i, resolved.length)),
  }));
}

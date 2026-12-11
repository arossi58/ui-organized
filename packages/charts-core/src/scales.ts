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

/** A graded scale: one that runs one way, or one that runs away from a middle both ways. */
export type ChartScaleKind = "sequential" | "diverging";

/**
 * A graded-colour legend, the frame's `.chart__scale`: what the colour
 * measures, its steps from low to high, and the values at either end (and the
 * middle, for a diverging scale). It is not interactive, and the ramp is only
 * paint: the label and the end values are text, and the table holds every value.
 */
export interface ChartScaleLegend {
  kind: ChartScaleKind;
  /** What the colour measures ("Sessions"). */
  label: string;
  /** Each step's colour, low to high: `seqColorVar` or `divColorVar` values. */
  colors: string[];
  /** The value at the low end, formatted. */
  low: string;
  /** The value at the high end, formatted. */
  high: string;
  /** A diverging scale's middle value, formatted. */
  middle?: string;
}

/**
 * The domain a graded scale runs over: the values' extent, or for a diverging
 * scale that extent mirrored about `middle`, so a value as far below the middle
 * as another is above it takes as strong a colour. No values is `[middle, middle]`.
 */
export function scaleDomain(
  kind: ChartScaleKind,
  values: readonly number[],
  middle = 0,
): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < low) low = v;
    if (v > high) high = v;
  }
  if (low > high) return [middle, middle];
  if (kind === "sequential") return [low, high];
  const reach = Math.max(Math.abs(low - middle), Math.abs(high - middle));
  return [middle - reach, middle + reach];
}

/**
 * Which step `value` takes on `domain`, in equal bins: 1–7 on a sequential
 * scale, 1–9 on a diverging one. A domain of one value puts everything on the
 * middle step.
 */
export function scaleStep(
  kind: ChartScaleKind,
  value: number,
  [low, high]: readonly [number, number],
): number {
  const steps = kind === "sequential" ? SEQ_STEPS : DIV_STEPS;
  if (!(high > low)) return Math.ceil(steps / 2);
  const step = 1 + Math.floor(((value - low) / (high - low)) * steps);
  return Math.min(steps, Math.max(1, step));
}

/** The colour `value` takes on `domain`: its step's token. */
export function scaleColorVar(
  kind: ChartScaleKind,
  value: number,
  domain: readonly [number, number],
): string {
  const step = scaleStep(kind, value, domain);
  return kind === "sequential" ? seqColorVar(step) : divColorVar(step);
}

/**
 * The legend for a graded scale over `domain` (from `scaleDomain`), its end
 * values written by `format`. A diverging scale's middle is its domain's.
 */
export function scaleLegend(
  kind: ChartScaleKind,
  label: string,
  domain: readonly [number, number],
  format: (value: number) => string,
): ChartScaleLegend {
  const [low, high] = domain;
  const colors =
    kind === "sequential"
      ? Array.from({ length: SEQ_STEPS }, (_, i) => seqColorVar(i + 1))
      : Array.from({ length: DIV_STEPS }, (_, i) => divColorVar(i + 1));
  const legend: ChartScaleLegend = { kind, label, colors, low: format(low), high: format(high) };
  if (kind === "diverging") legend.middle = format((low + high) / 2);
  return legend;
}

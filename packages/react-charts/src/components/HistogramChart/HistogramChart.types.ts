import type {
  ChartDatum,
  ChartHistogramBins,
  ChartHistogramVariant,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface HistogramChartProps extends ChartFrameProps {
  /** One row per value: an order, a response time, a score. */
  data: readonly ChartDatum[];
  /** The field holding each row's value: a number. `valueFormat` writes it. */
  value: string;
  /**
   * How the values are spread. `histogram` (the default) counts them into
   * bins, a bar each; `density` draws a smoothed curve of their shape;
   * `ecdf` steps up to 100%, the share of values at or below each one, for
   * reading medians and percentiles.
   */
  variant?: ChartHistogramVariant;
  /**
   * The field sorting values into groups, two to four of them, each its own
   * colour and legend entry, in the order they first appear. Bars stack;
   * curves and steps overlap.
   */
  group?: string;
  /** The value's name: across the bottom, and over the table's first column. Default: `value`. */
  valueLabel?: string;
  /**
   * What is measured up the plot, and the series' name with no `group`.
   * Default "Count", "Density" or "Share at or below", by variant.
   */
  measureLabel?: string;
  /**
   * The bins: about this many, at round edges, or `{ width }`, bins of exactly
   * that width. The table's rows and the keyboard's steps in every variant.
   * Default: Freedman–Diaconis, never fewer than Sturges' count.
   */
  bins?: ChartHistogramBins;
  /** The density's kernel width, in the value's units. Default: Silverman's rule, per group. */
  bandwidth?: number;
  /** Gridlines across the measure's axis. Default true. */
  grid?: boolean;
  /** Groups not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

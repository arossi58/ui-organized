import type {
  ChartDatum,
  ChartDistributionVariant,
  ChartIndexFormat,
  DistributionLabels,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface DistributionChartProps extends ChartFrameProps {
  /** One row per value: its group in `index` and the value itself in `value`. */
  data: readonly ChartDatum[];
  /** The field naming each value's group. Groups are drawn in the order they first appear. */
  index: string;
  /** The field holding the values: numbers. */
  value: string;
  /**
   * How each group is drawn. `box` (the default) draws its quartiles, median,
   * whiskers and outliers; `violin` its smoothed shape, with the quartiles and
   * median inside; `ridgeline` that shape as a ridge in a row per group;
   * `beeswarm` a dot per value.
   */
  variant?: ChartDistributionVariant;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What a beeswarm dot's readout calls its value. Default: `value`. */
  valueLabel?: string;
  /**
   * Names for the summary's columns in the table and the readout: `count`,
   * `min`, `q1`, `median`, `q3`, `max` and `outliers`. Each defaults to its
   * English name ("Count", "Min", "Q1"…).
   */
  summaryLabels?: Partial<DistributionLabels>;
  /** How group names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
}

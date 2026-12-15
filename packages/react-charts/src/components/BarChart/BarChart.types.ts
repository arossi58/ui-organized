import type { ChartBarLayout, ChartOrientation } from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../../types.js";

export interface BarChartProps extends XYChartProps, ChartZoomProps {
  /**
   * How series share a row: `grouped` (the default) side by side; `stacked`
   * added into one bar; `expanded` stacked to 100%, for shares; `diverging`
   * either side of zero, for answers on a scale, the first half of the series
   * below and the rest above, coloured from the diverging scale.
   */
  layout?: ChartBarLayout;
  /** `vertical` (the default) draws columns; `horizontal` draws bars, for long category names. */
  orientation?: ChartOrientation;
  /**
   * Name each bar's value at its end; stacked, each stack's total. Labels that
   * would overlap are left out; the readout and table have every value. Not on
   * the `expanded` or `diverging` layouts.
   */
  valueLabels?: boolean;
}

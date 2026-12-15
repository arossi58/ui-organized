import type { ChartComposedSeries, ChartCurve, ChartValueFormat } from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../../types.js";

export interface ComposedChartProps extends Omit<XYChartProps, "series">, ChartZoomProps {
  /**
   * The series to plot, in colour and legend order. Each says how it is drawn
   * (`type`: `bar`, `line` or `area`) and, with `axis: "secondary"`, that it is
   * read against a second value axis on the right, for values in other units.
   */
  series: readonly ChartComposedSeries[];
  /** How a line or an area's edge joins its points: `monotone` (the default), `linear` or `step`. */
  curve?: ChartCurve;
  /** How the right axis, and the readout and the table for its series, write values. */
  secondaryValueFormat?: ChartValueFormat;
  /**
   * How the legend marks a series read against the right axis, after its
   * name: "Conversion rate (right axis)". Default `"right axis"`.
   */
  secondaryAxisLabel?: string;
}

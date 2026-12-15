import type { ChartAreaLayout, ChartCurve } from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../../types.js";

export interface AreaChartProps extends XYChartProps, ChartZoomProps {
  /** How points join: `monotone` (the default), `linear` or `step`. */
  curve?: ChartCurve;
  /**
   * How series share the plot: `overlap` (the default) a light wash under each
   * line, from zero; `stacked` solid bands, one on another, for parts of a
   * total; `expanded` stacked to 100%, for shares; `stream` stacked around a
   * moving centre line, for how a mix changes, with no value axis.
   */
  layout?: ChartAreaLayout;
}

import type { ChartCurve } from "@ui-organized/charts-core";
import type { XYChartProps } from "../../types.js";

export interface AreaChartProps extends XYChartProps {
  /** How points join: `monotone` (the default), `linear` or `step`. */
  curve?: ChartCurve;
}

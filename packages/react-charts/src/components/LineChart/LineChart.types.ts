import type { ChartCurve } from "@ui-organized/charts-core";
import type { XYChartProps } from "../../types.js";

export interface LineChartProps extends XYChartProps {
  /** How points join: `monotone` (the default) curves without overshooting, `linear` is straight, `step` holds each value. */
  curve?: ChartCurve;
}

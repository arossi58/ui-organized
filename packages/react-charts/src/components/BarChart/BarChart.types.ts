import type { ChartBarLayout, ChartOrientation } from "@ui-organized/charts-core";
import type { XYChartProps } from "../../types.js";

export interface BarChartProps extends XYChartProps {
  /** `grouped` (the default) puts series side by side; `stacked` adds them into one bar. */
  layout?: ChartBarLayout;
  /** `vertical` (the default) draws columns; `horizontal` draws bars, for long category names. */
  orientation?: ChartOrientation;
}

import { XYChart } from "../../internal/XYChart.js";
import type { AreaChartProps } from "./AreaChart.types.js";

/**
 * A line chart with a light wash under each line, for a volume over time. The
 * washes overlap rather than stack, so each series still reads from zero.
 */
export function AreaChart(props: AreaChartProps) {
  return <XYChart {...props} kind="area" />;
}

import { XYChart } from "../../internal/XYChart.js";
import type { AreaChartProps } from "./AreaChart.types.js";

/**
 * Volumes over time: a light wash under each line, overlapping so each series
 * reads from zero, or stacked solid bands for parts of a total.
 */
export function AreaChart(props: AreaChartProps) {
  return <XYChart {...props} kind="area" />;
}

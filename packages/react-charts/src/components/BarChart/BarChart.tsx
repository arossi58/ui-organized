import { XYChart } from "../../internal/XYChart.js";
import type { BarChartProps } from "./BarChart.types.js";

/**
 * Amounts compared across categories or periods. Bars are at most 24px thick
 * and rounded only at the data end, growing from a single baseline; hovering
 * one reads its value.
 */
export function BarChart(props: BarChartProps) {
  return <XYChart {...props} kind="bar" />;
}

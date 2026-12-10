import { XYChart } from "../../internal/XYChart.js";
import type { LineChartProps } from "./LineChart.types.js";

/**
 * Values over an ordered index, usually time: one 2px line per series, with a
 * crosshair that reads every series at once. Use it to show change; use a
 * BarChart to compare amounts, and a Stat for a single number. With `points`
 * and `endLabels` it draws a slope or, with `yReverse`, a rank; `bands` adds a
 * forecast's range, and `window` keeps a live chart to its latest rows.
 */
export function LineChart(props: LineChartProps) {
  return <XYChart {...props} kind="line" />;
}

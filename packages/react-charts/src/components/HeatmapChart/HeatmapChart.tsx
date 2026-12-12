import { CHART_HEIGHT, heatmapChartModel, heatmapRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { HeatmapChartProps } from "./HeatmapChart.types.js";

/**
 * A value for each pair of two categories, as a grid of cells shaded by the
 * value: sessions by weekday and hour, change by region and month. A scale
 * legend keys the shades, a missing cell is left empty, and hovering a cell
 * reads its value.
 */
export function HeatmapChart({
  data,
  x,
  y,
  value,
  yLabel,
  valueLabel,
  colorScale,
  valueLabels,
  xFormat,
  yFormat,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: HeatmapChartProps) {
  return (
    <Chart
      {...rest}
      kind="heatmap"
      build={heatmapChartModel}
      renderer={heatmapRenderer}
      input={{
        data,
        x,
        y,
        value,
        yLabel,
        valueLabel,
        colorScale,
        valueLabels,
        xFormat,
        yFormat,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

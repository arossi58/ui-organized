import { CHART_HEIGHT, treemapChartModel, treemapRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { TreemapChartProps } from "./TreemapChart.types.js";

/**
 * Parts of a whole, and the parts of those, as tiles whose areas are their
 * values. Each tile takes its top-level branch's colour, so a branch reads as
 * one colour made of parts. Hovering a tile reads its path, its value, and its
 * shares of its parent and of the whole.
 */
export function TreemapChart({
  data,
  index,
  parent,
  value,
  indexLabel,
  parentLabel,
  valueLabel,
  parentShareLabel,
  totalShareLabel,
  labels,
  nested,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: TreemapChartProps) {
  return (
    <Chart
      {...rest}
      kind="treemap"
      build={treemapChartModel}
      renderer={treemapRenderer}
      input={{
        data,
        index,
        parent,
        value,
        indexLabel,
        parentLabel,
        valueLabel,
        parentShareLabel,
        totalShareLabel,
        labels,
        nested,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

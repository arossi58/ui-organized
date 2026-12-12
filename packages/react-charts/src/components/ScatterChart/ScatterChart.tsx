import { CHART_HEIGHT, scatterChartModel, scatterRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { ScatterChartProps } from "./ScatterChart.types.js";

/**
 * How two measures relate, a point per row: one across, one up. Use it to show
 * a correlation, a cluster or an outlier; use a LineChart for one measure over
 * time. `size` makes it a bubble chart, a third measure as each point's area,
 * and `group` colours points by a category. The pointer reads the nearest point.
 * `variant="hexbin"` counts many points into hexagons coloured by their count.
 */
export function ScatterChart({
  data,
  x,
  y,
  size,
  group,
  index,
  xLabel,
  yLabel,
  sizeLabel,
  groupLabel,
  indexLabel,
  xFormat,
  sizeFormat,
  xDomain,
  yDomain,
  grid,
  variant,
  hexbinColumns,
  countLabel,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: ScatterChartProps) {
  return (
    <Chart
      {...rest}
      kind="scatter"
      build={scatterChartModel}
      renderer={scatterRenderer}
      input={{
        data,
        x,
        y,
        size,
        group,
        index,
        xLabel,
        yLabel,
        sizeLabel,
        groupLabel,
        indexLabel,
        xFormat,
        sizeFormat,
        xDomain,
        yDomain,
        grid,
        variant,
        hexbinColumns,
        countLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

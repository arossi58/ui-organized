import { CHART_HEIGHT, marimekkoChartModel, marimekkoRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { MarimekkoChartProps } from "./MarimekkoChart.types.js";

/**
 * Shares of a whole in two directions: a column per row, as wide as its share
 * of the whole, cut into a cell per series, as tall as its share of the
 * column, so each cell's area is its share of the whole. Hovering a cell reads
 * its value and both shares.
 */
export function MarimekkoChart({
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  seriesLabel,
  valueLabel,
  columnShareLabel,
  totalShareLabel,
  labels,
  grid,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: MarimekkoChartProps) {
  return (
    <Chart
      {...rest}
      kind="marimekko"
      build={marimekkoChartModel}
      renderer={marimekkoRenderer}
      input={{
        data,
        index,
        indexLabel,
        series,
        indexFormat,
        seriesLabel,
        valueLabel,
        columnShareLabel,
        totalShareLabel,
        labels,
        grid,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

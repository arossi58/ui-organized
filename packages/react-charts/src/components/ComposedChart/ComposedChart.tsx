import { CHART_HEIGHT, composedChartModel, composedRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { ComposedChartProps } from "./ComposedChart.types.js";

/**
 * Bars, lines and areas over one index, for measures read together: sessions
 * as bars with their conversion rate as a line. A series in other units can
 * be read against a second value axis on the right, whose ticks fall on the
 * left axis' gridlines.
 */
export function ComposedChart({
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  yDomain,
  grid,
  references,
  curve,
  secondaryValueFormat,
  secondaryAxisLabel,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  syncId,
  height = CHART_HEIGHT,
  ...rest
}: ComposedChartProps) {
  return (
    <Chart
      {...rest}
      kind="composed"
      build={composedChartModel}
      renderer={composedRenderer}
      input={{
        data,
        index,
        indexLabel,
        series,
        indexFormat,
        yDomain,
        grid,
        references,
        curve,
        secondaryValueFormat,
        secondaryAxisLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        syncId,
        height,
      }}
    />
  );
}

import { CHART_HEIGHT, radialChartModel, radialRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { RadialChartProps } from "./RadialChart.types.js";

/**
 * Values round a clock face: each row a spoke, clockwise from the top, so a
 * cycle such as the hours of a day reads as it turns. Bars stand in each
 * row's wedge, or each series is a line closed round the dial; hovering a
 * wedge reads every series' value in it.
 */
export function RadialChart({
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  variant,
  max,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: RadialChartProps) {
  return (
    <Chart
      {...rest}
      kind="radial"
      build={radialChartModel}
      renderer={radialRenderer}
      input={{
        data,
        index,
        indexLabel,
        series,
        indexFormat,
        variant,
        max,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

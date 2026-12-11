import { CHART_HEIGHT, dotChartModel, dotRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { DotChartProps } from "./DotChart.types.js";

/**
 * Values compared across categories, a dot for each: a dot plot, a lollipop
 * on a stem from zero, or a dumbbell joining two values in a row. Rows run
 * down the plot in the data's order; hovering anywhere along one reads all of
 * its values.
 */
export function DotChart({
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  yDomain,
  grid,
  references,
  variant,
  orientation,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: DotChartProps) {
  return (
    <Chart
      {...rest}
      kind="dot"
      build={dotChartModel}
      renderer={dotRenderer}
      input={{
        data,
        index,
        indexLabel,
        series,
        indexFormat,
        yDomain,
        grid,
        references,
        variant,
        orientation,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

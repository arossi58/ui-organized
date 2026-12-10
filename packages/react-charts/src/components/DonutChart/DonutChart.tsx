import {
  CHART_HEIGHT,
  OTHER_LABEL,
  donutChartModel,
  donutRenderer,
} from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { DonutChartProps } from "./DonutChart.types.js";

/**
 * Parts of one whole, as slices of a ring. Keep it to a few slices that differ
 * clearly; to compare close values, or the same parts over time, use a
 * BarChart. Past eight slices the smallest fold into "Other". `shape="pie"`
 * draws wedges with no hole, and `angle="half"` the top half alone.
 */
export function DonutChart({
  data,
  index,
  value,
  indexLabel,
  valueLabel,
  centerLabel,
  centerValue,
  shape,
  angle,
  otherLabel = OTHER_LABEL,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: DonutChartProps) {
  return (
    <Chart
      {...rest}
      kind="donut"
      build={donutChartModel}
      renderer={donutRenderer}
      input={{
        data,
        index,
        value,
        indexLabel,
        valueLabel,
        centerLabel,
        centerValue,
        shape,
        angle,
        otherLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

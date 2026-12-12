import { CHART_HEIGHT, gaugeChartModel, gaugeRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { GaugeChartProps } from "./GaugeChart.types.js";

/**
 * A value against its maximum, as a ring filling its track. `shape="arc"`
 * reads one value on a dial, with the value in the middle; `shape="ring"`
 * draws up to four concentric rings, each filling toward its own goal.
 * Hovering a ring, or its track, reads its value, its maximum and its share.
 */
export function GaugeChart({
  data,
  index,
  value,
  max,
  shape,
  centerLabel,
  centerValue,
  indexLabel,
  valueLabel,
  maxLabel,
  shareLabel,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: GaugeChartProps) {
  return (
    <Chart
      {...rest}
      kind="gauge"
      build={gaugeChartModel}
      renderer={gaugeRenderer}
      input={{
        data,
        index,
        value,
        max,
        shape,
        centerLabel,
        centerValue,
        indexLabel,
        valueLabel,
        maxLabel,
        shareLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

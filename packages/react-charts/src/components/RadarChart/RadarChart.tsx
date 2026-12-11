import { CHART_HEIGHT, radarChartModel, radarRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { RadarChartProps } from "./RadarChart.types.js";

/**
 * Several series scored on the same measures, each a polygon over spokes that
 * run clockwise from the top, so their shapes compare at a glance. Rings mark
 * the values from 0 at the centre; hovering near a spoke reads every series'
 * value on it.
 */
export function RadarChart({
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  max,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: RadarChartProps) {
  return (
    <Chart
      {...rest}
      kind="radar"
      build={radarChartModel}
      renderer={radarRenderer}
      input={{
        data,
        index,
        indexLabel,
        series,
        indexFormat,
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

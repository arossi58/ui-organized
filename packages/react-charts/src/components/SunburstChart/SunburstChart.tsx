import { CHART_HEIGHT, sunburstChartModel, sunburstRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { SunburstChartProps } from "./SunburstChart.types.js";

/**
 * Parts of a whole, and the parts of those, as rings of arcs whose sweeps are
 * their values, the top level innermost. Each arc takes its top-level
 * branch's colour, so a branch reads as one colour fanning outwards. Hovering
 * an arc reads its path, its value, and its shares of its parent and of the
 * whole.
 */
export function SunburstChart({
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
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: SunburstChartProps) {
  return (
    <Chart
      {...rest}
      kind="sunburst"
      build={sunburstChartModel}
      renderer={sunburstRenderer}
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
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

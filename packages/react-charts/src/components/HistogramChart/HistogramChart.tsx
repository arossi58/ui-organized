import { CHART_HEIGHT, histogramChartModel, histogramRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { HistogramChartProps } from "./HistogramChart.types.js";

/**
 * How one measure's values are spread: counted into bins that touch, a bar
 * each (`histogram`), smoothed into a curve (`density`), or stepped up to 100%
 * (`ecdf`). `group` compares two to four distributions, stacked as bars and
 * overlapping as curves. The pointer and the keyboard read one bin at a time.
 */
export function HistogramChart({
  data,
  value,
  variant,
  group,
  valueLabel,
  measureLabel,
  bins,
  bandwidth,
  grid,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: HistogramChartProps) {
  return (
    <Chart
      {...rest}
      kind="histogram"
      build={histogramChartModel}
      renderer={histogramRenderer}
      input={{
        data,
        value,
        variant,
        group,
        valueLabel,
        measureLabel,
        bins,
        bandwidth,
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

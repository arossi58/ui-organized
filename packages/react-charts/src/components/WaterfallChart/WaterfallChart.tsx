import { CHART_HEIGHT, waterfallChartModel, waterfallRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { WaterfallChartProps } from "./WaterfallChart.types.js";

/**
 * How a starting value becomes a final one, a step at a time: each change a
 * bar from where the running total stood to where it leaves it, increases and
 * decreases in two colours, totals standing on 0. Hovering anywhere along a
 * step reads its change and the running total after it.
 */
export function WaterfallChart({
  data,
  index,
  value,
  total,
  indexLabel,
  valueLabel,
  increaseLabel,
  decreaseLabel,
  totalLabel,
  valueLabels,
  orientation,
  indexFormat,
  yDomain,
  grid,
  references,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  onHiddenSeriesChange,
  ...rest
}: WaterfallChartProps) {
  return (
    <Chart
      {...rest}
      // Only kinds of step are ever hidden, so the callback gets kinds.
      onHiddenSeriesChange={onHiddenSeriesChange as ((hidden: string[]) => void) | undefined}
      kind="waterfall"
      build={waterfallChartModel}
      renderer={waterfallRenderer}
      input={{
        data,
        index,
        value,
        total,
        indexLabel,
        valueLabel,
        increaseLabel,
        decreaseLabel,
        totalLabel,
        valueLabels,
        orientation,
        indexFormat,
        yDomain,
        grid,
        references,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

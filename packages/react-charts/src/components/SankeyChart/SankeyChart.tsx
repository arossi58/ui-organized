import { CHART_HEIGHT, sankeyChartModel, sankeyRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { SankeyChartProps } from "./SankeyChart.types.js";

/**
 * How much flows from each thing to the next: a bar per node, as tall as what
 * passes through it, and a band per flow, as wide as its value and tinted by
 * where it comes from. Hovering a node reads what flows in and out of it;
 * hovering a flow, or stepping through them, reads its value.
 */
export function SankeyChart({
  data,
  source,
  target,
  value,
  sourceLabel,
  targetLabel,
  valueLabel,
  inLabel,
  outLabel,
  nodeOrder,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: SankeyChartProps) {
  return (
    <Chart
      {...rest}
      kind="sankey"
      build={sankeyChartModel}
      renderer={sankeyRenderer}
      input={{
        data,
        source,
        target,
        value,
        sourceLabel,
        targetLabel,
        valueLabel,
        inLabel,
        outLabel,
        nodeOrder,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

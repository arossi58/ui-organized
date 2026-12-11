import { CHART_HEIGHT, funnelChartModel, funnelRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { FunnelChartProps } from "./FunnelChart.types.js";

/**
 * How many reach each stage of a process: a bar per stage centred on one
 * line, so the whole narrows as people drop out, with the share of the stage
 * before written between each pair. Hovering anywhere along a stage reads its
 * value, that share, and the share of the first stage that got this far.
 */
export function FunnelChart({
  data,
  index,
  value,
  indexLabel,
  valueLabel,
  conversionLabel,
  overallLabel,
  valueLabels,
  conversionLabels,
  orientation,
  indexFormat,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: FunnelChartProps) {
  return (
    <Chart
      {...rest}
      kind="funnel"
      build={funnelChartModel}
      renderer={funnelRenderer}
      input={{
        data,
        index,
        value,
        indexLabel,
        valueLabel,
        conversionLabel,
        overallLabel,
        valueLabels,
        conversionLabels,
        orientation,
        indexFormat,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

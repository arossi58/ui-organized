import {
  CHART_HEIGHT,
  distributionChartModel,
  distributionRenderer,
} from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { DistributionChartProps } from "./DistributionChart.types.js";

/**
 * How one measure's values spread within each group: a box plot per group by
 * default, or a violin, a ridge or a swarm of dots. Hovering a group reads
 * its count, its five numbers and how many values lie past the whiskers; on a
 * beeswarm, the dot under the pointer.
 */
export function DistributionChart({
  data,
  index,
  value,
  variant,
  indexLabel,
  valueLabel,
  summaryLabels,
  indexFormat,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: DistributionChartProps) {
  return (
    <Chart
      {...rest}
      kind="distribution"
      build={distributionChartModel}
      renderer={distributionRenderer}
      input={{
        data,
        index,
        value,
        variant,
        indexLabel,
        valueLabel,
        summaryLabels,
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

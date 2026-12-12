import { CHART_HEIGHT, networkChartModel, networkRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { NetworkChartProps } from "./NetworkChart.types.js";

/**
 * Who or what links to whom: a dot per node, coloured by its group, and a
 * line per link. Hovering a node, or stepping through them, reads its group
 * and how many links it has, and picks out its neighbours.
 */
export function NetworkChart({
  data,
  links,
  index,
  group,
  source,
  target,
  value,
  indexLabel,
  groupLabel,
  valueLabel,
  linksLabel,
  linkedToLabel,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: NetworkChartProps) {
  return (
    <Chart
      {...rest}
      kind="network"
      build={networkChartModel}
      renderer={networkRenderer}
      input={{
        data,
        links,
        index,
        group,
        source,
        target,
        value,
        indexLabel,
        groupLabel,
        valueLabel,
        linksLabel,
        linkedToLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

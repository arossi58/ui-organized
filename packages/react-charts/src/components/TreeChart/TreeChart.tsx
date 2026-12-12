import { CHART_HEIGHT, treeChartModel, treeRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { TreeChartProps } from "./TreeChart.types.js";

/**
 * How things nest: each node joined to its parent, a level per column, or
 * per row as an org chart. Hovering a node, or stepping through them, reads
 * its parent, its level and its value.
 */
export function TreeChart({
  data,
  index,
  parent,
  value,
  indexLabel,
  parentLabel,
  levelLabel,
  valueLabel,
  orientation,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: TreeChartProps) {
  return (
    <Chart
      {...rest}
      kind="tree"
      build={treeChartModel}
      renderer={treeRenderer}
      input={{
        data,
        index,
        parent,
        value,
        indexLabel,
        parentLabel,
        levelLabel,
        valueLabel,
        orientation,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

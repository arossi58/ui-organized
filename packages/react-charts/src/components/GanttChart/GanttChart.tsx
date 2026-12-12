import { CHART_HEIGHT, ganttChartModel, ganttRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { GanttChartProps } from "./GanttChart.types.js";

/**
 * Tasks as bars across time, a row each, from when each starts to when it
 * ends: a project plan, a release schedule. `group` colours tasks by team or
 * phase, and `references` mark times such as today. The plot grows with the
 * tasks, so every one keeps a readable row.
 */
export function GanttChart({
  data,
  index,
  start,
  end,
  group,
  indexLabel,
  groupLabel,
  startLabel,
  endLabel,
  durationLabel,
  dateFormat,
  grid,
  references,
  legend = "auto",
  // A Gantt chart has no values to write; its times take `dateFormat`.
  valueFormat: _valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: GanttChartProps) {
  return (
    <Chart
      {...rest}
      kind="gantt"
      build={ganttChartModel}
      renderer={ganttRenderer}
      input={{
        data,
        index,
        start,
        end,
        group,
        indexLabel,
        groupLabel,
        startLabel,
        endLabel,
        durationLabel,
        dateFormat,
        grid,
        references,
        legend,
        locale,
        tooltip,
        height,
      }}
    />
  );
}

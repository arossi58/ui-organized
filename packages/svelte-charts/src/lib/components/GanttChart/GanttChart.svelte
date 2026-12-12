<!-- Tasks as bars across time, a row each, from when each starts to when it ends; the plot grows with the tasks. React's GanttChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, ganttChartModel, ganttRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { GanttChartProps } from "../../types.js";

  let {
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
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    // A Gantt chart has no values to write; its times take `dateFormat`.
    valueFormat: _valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: GanttChartProps = $props();

  const input = $derived({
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
  });
</script>

<Chart
  {...rest}
  bind:hiddenSeries
  {defaultHiddenSeries}
  bind:view
  {defaultView}
  kind="gantt"
  build={ganttChartModel}
  renderer={ganttRenderer}
  {input}
/>

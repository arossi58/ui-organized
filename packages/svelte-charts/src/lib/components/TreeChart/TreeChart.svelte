<!-- How things nest: each node joined to its parent, a level per column, or per row as an org chart. React's TreeChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, treeChartModel, treeRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { TreeChartProps } from "../../types.js";

  let {
    data,
    index,
    parent,
    value,
    indexLabel,
    parentLabel,
    levelLabel,
    valueLabel,
    orientation,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: TreeChartProps = $props();

  const input = $derived({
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
  });
</script>

<Chart
  {...rest}
  bind:view
  {defaultView}
  kind="tree"
  build={treeChartModel}
  renderer={treeRenderer}
  {input}
/>

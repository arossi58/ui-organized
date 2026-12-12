<!-- How two measures relate, a point per row; `size` makes it a bubble chart and `group` colours points by a category. React's ScatterChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, scatterChartModel, scatterRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { ScatterChartProps } from "../../types.js";

  let {
    data,
    x,
    y,
    size,
    group,
    index,
    xLabel,
    yLabel,
    sizeLabel,
    groupLabel,
    indexLabel,
    xFormat,
    sizeFormat,
    xDomain,
    yDomain,
    grid,
    variant,
    hexbinColumns,
    countLabel,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: ScatterChartProps = $props();

  const input = $derived({
    data,
    x,
    y,
    size,
    group,
    index,
    xLabel,
    yLabel,
    sizeLabel,
    groupLabel,
    indexLabel,
    xFormat,
    sizeFormat,
    xDomain,
    yDomain,
    grid,
    variant,
    hexbinColumns,
    countLabel,
    legend,
    valueFormat,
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
  kind="scatter"
  build={scatterChartModel}
  renderer={scatterRenderer}
  {input}
/>

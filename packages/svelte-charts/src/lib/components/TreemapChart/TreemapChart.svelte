<!-- Parts of a whole, and the parts of those, as tiles whose areas are their values, each in its top-level branch's colour. React's TreemapChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, treemapChartModel, treemapRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { TreemapChartProps } from "../../types.js";

  let {
    data,
    index,
    parent,
    value,
    indexLabel,
    parentLabel,
    valueLabel,
    parentShareLabel,
    totalShareLabel,
    labels,
    nested,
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
  }: TreemapChartProps = $props();

  const input = $derived({
    data,
    index,
    parent,
    value,
    indexLabel,
    parentLabel,
    valueLabel,
    parentShareLabel,
    totalShareLabel,
    labels,
    nested,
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
  kind="treemap"
  build={treemapChartModel}
  renderer={treemapRenderer}
  {input}
/>

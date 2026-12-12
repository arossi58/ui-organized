<!-- A value for each pair of two categories, as a grid of cells shaded by the value, with a scale legend. React's HeatmapChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, heatmapChartModel, heatmapRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { HeatmapChartProps } from "../../types.js";

  let {
    data,
    x,
    y,
    value,
    yLabel,
    valueLabel,
    colorScale,
    valueLabels,
    xFormat,
    yFormat,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: HeatmapChartProps = $props();

  const input = $derived({
    data,
    x,
    y,
    value,
    yLabel,
    valueLabel,
    colorScale,
    valueLabels,
    xFormat,
    yFormat,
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
  kind="heatmap"
  build={heatmapChartModel}
  renderer={heatmapRenderer}
  {input}
/>

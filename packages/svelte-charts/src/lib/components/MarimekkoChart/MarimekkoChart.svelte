<!-- Shares of a whole in two directions: a column per row as wide as its share, cut into a cell per series as tall as its share of the column. React's MarimekkoChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, marimekkoChartModel, marimekkoRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { MarimekkoChartProps } from "../../types.js";

  let {
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    seriesLabel,
    valueLabel,
    columnShareLabel,
    totalShareLabel,
    labels,
    grid,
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
  }: MarimekkoChartProps = $props();

  const input = $derived({
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    seriesLabel,
    valueLabel,
    columnShareLabel,
    totalShareLabel,
    labels,
    grid,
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
  kind="marimekko"
  build={marimekkoChartModel}
  renderer={marimekkoRenderer}
  {input}
/>

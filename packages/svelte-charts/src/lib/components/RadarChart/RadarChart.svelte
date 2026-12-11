<!-- Several series scored on the same measures, each a polygon over spokes clockwise from the top. React's RadarChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, radarChartModel, radarRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { RadarChartProps } from "../../types.js";

  let {
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    max,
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
  }: RadarChartProps = $props();

  const input = $derived({
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    max,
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
  kind="radar"
  build={radarChartModel}
  renderer={radarRenderer}
  {input}
/>

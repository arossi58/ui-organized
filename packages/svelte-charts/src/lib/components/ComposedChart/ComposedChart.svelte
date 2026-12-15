<!-- Bars, lines and areas over one index, with a second value axis for a series in other units. React's ComposedChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, composedChartModel, composedRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { ComposedChartProps } from "../../types.js";

  let {
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    yDomain,
    grid,
    references,
    curve,
    secondaryValueFormat,
    secondaryAxisLabel,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    view = $bindable(),
    defaultView = "chart",
    zoomRange = $bindable(),
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    syncId,
    height = CHART_HEIGHT,
    ...rest
  }: ComposedChartProps = $props();

  const input = $derived({
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    yDomain,
    grid,
    references,
    curve,
    secondaryValueFormat,
    secondaryAxisLabel,
    legend,
    valueFormat,
    locale,
    tooltip,
    syncId,
    height,
  });
</script>

<Chart
  {...rest}
  bind:hiddenSeries
  {defaultHiddenSeries}
  bind:view
  {defaultView}
  bind:zoomRange
  kind="composed"
  build={composedChartModel}
  renderer={composedRenderer}
  {input}
/>

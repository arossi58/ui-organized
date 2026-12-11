<!-- Values compared across categories, a dot for each: a dot plot, a lollipop or a dumbbell. React's DotChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, dotChartModel, dotRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { DotChartProps } from "../../types.js";

  let {
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    yDomain,
    grid,
    references,
    variant,
    orientation,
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
  }: DotChartProps = $props();

  const input = $derived({
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    yDomain,
    grid,
    references,
    variant,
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
  bind:hiddenSeries
  {defaultHiddenSeries}
  bind:view
  {defaultView}
  kind="dot"
  build={dotChartModel}
  renderer={dotRenderer}
  {input}
/>

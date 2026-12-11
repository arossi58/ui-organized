<!-- How a starting value becomes a final one, a step at a time: a bar per change from where the running total stood, totals from 0. React's WaterfallChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, waterfallChartModel, waterfallRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { WaterfallChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    total,
    indexLabel,
    valueLabel,
    increaseLabel,
    decreaseLabel,
    totalLabel,
    valueLabels,
    orientation,
    indexFormat,
    yDomain,
    grid,
    references,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: WaterfallChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    total,
    indexLabel,
    valueLabel,
    increaseLabel,
    decreaseLabel,
    totalLabel,
    valueLabels,
    orientation,
    indexFormat,
    yDomain,
    grid,
    references,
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
  onHiddenSeriesChange={onHiddenSeriesChange as ((hidden: string[]) => void) | undefined}
  bind:view
  {defaultView}
  kind="waterfall"
  build={waterfallChartModel}
  renderer={waterfallRenderer}
  {input}
/>

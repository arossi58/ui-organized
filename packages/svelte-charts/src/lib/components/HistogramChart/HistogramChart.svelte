<!-- How one measure's values are spread: bins, a density curve or an ECDF, with `group` comparing two to four distributions. React's HistogramChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, histogramChartModel, histogramRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { HistogramChartProps } from "../../types.js";

  let {
    data,
    value,
    variant,
    group,
    valueLabel,
    measureLabel,
    bins,
    bandwidth,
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
  }: HistogramChartProps = $props();

  const input = $derived({
    data,
    value,
    variant,
    group,
    valueLabel,
    measureLabel,
    bins,
    bandwidth,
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
  kind="histogram"
  build={histogramChartModel}
  renderer={histogramRenderer}
  {input}
/>

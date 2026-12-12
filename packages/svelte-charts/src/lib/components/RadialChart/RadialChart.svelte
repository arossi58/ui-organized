<!-- Values round a clock face, a spoke per row clockwise from the top: bars in each wedge, or a line closed round the dial. React's RadialChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, radialChartModel, radialRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { RadialChartProps } from "../../types.js";

  let {
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    variant,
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
  }: RadialChartProps = $props();

  const input = $derived({
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    variant,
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
  kind="radial"
  build={radialChartModel}
  renderer={radialRenderer}
  {input}
/>

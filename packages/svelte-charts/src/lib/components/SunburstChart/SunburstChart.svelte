<!-- Parts of a whole, and the parts of those, as rings of arcs whose sweeps are their values, each in its top-level branch's colour. React's SunburstChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, sunburstChartModel, sunburstRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { SunburstChartProps } from "../../types.js";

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
  }: SunburstChartProps = $props();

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
  kind="sunburst"
  build={sunburstChartModel}
  renderer={sunburstRenderer}
  {input}
/>


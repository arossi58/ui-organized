<!-- A value against its maximum, as a ring filling its track: one on a dial, or up to four concentric rings. React's GaugeChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, gaugeChartModel, gaugeRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { GaugeChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    max,
    shape,
    centerLabel,
    centerValue,
    indexLabel,
    valueLabel,
    maxLabel,
    shareLabel,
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
  }: GaugeChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    max,
    shape,
    centerLabel,
    centerValue,
    indexLabel,
    valueLabel,
    maxLabel,
    shareLabel,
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
  kind="gauge"
  build={gaugeChartModel}
  renderer={gaugeRenderer}
  {input}
/>

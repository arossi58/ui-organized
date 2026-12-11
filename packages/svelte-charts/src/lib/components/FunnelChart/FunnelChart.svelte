<!-- How many reach each stage of a process: a bar per stage centred on one line, with the share of the stage before between each pair. React's FunnelChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, funnelChartModel, funnelRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { FunnelChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    indexLabel,
    valueLabel,
    conversionLabel,
    overallLabel,
    valueLabels,
    conversionLabels,
    orientation,
    indexFormat,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: FunnelChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    indexLabel,
    valueLabel,
    conversionLabel,
    overallLabel,
    valueLabels,
    conversionLabels,
    orientation,
    indexFormat,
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
  kind="funnel"
  build={funnelChartModel}
  renderer={funnelRenderer}
  {input}
/>

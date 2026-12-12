<!-- How much flows from each thing to the next: a bar per node and a band per flow, tinted by where it comes from. React's SankeyChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, sankeyChartModel, sankeyRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { SankeyChartProps } from "../../types.js";

  let {
    data,
    source,
    target,
    value,
    sourceLabel,
    targetLabel,
    valueLabel,
    inLabel,
    outLabel,
    nodeOrder,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: SankeyChartProps = $props();

  const input = $derived({
    data,
    source,
    target,
    value,
    sourceLabel,
    targetLabel,
    valueLabel,
    inLabel,
    outLabel,
    nodeOrder,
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
  kind="sankey"
  build={sankeyChartModel}
  renderer={sankeyRenderer}
  {input}
/>

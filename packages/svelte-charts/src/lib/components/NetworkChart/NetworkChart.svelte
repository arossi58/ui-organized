<!-- Who or what links to whom: a dot per node, coloured by its group, and a line per link. React's NetworkChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, networkChartModel, networkRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { NetworkChartProps } from "../../types.js";

  let {
    data,
    links,
    index,
    group,
    source,
    target,
    value,
    indexLabel,
    groupLabel,
    valueLabel,
    linksLabel,
    linkedToLabel,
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
  }: NetworkChartProps = $props();

  const input = $derived({
    data,
    links,
    index,
    group,
    source,
    target,
    value,
    indexLabel,
    groupLabel,
    valueLabel,
    linksLabel,
    linkedToLabel,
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
  kind="network"
  build={networkChartModel}
  renderer={networkRenderer}
  {input}
/>

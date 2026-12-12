<!-- How one measure's values spread within each group: box plots, violins, ridges or a beeswarm. React's DistributionChart renders the same markup. -->
<script lang="ts">
  import {
    CHART_HEIGHT,
    distributionChartModel,
    distributionRenderer,
  } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { DistributionChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    variant,
    indexLabel,
    valueLabel,
    summaryLabels,
    indexFormat,
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: DistributionChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    variant,
    indexLabel,
    valueLabel,
    summaryLabels,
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
  kind="distribution"
  build={distributionChartModel}
  renderer={distributionRenderer}
  {input}
/>

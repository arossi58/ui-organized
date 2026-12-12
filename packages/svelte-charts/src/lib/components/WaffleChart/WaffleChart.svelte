<!-- Parts of one whole as a 10 × 10 grid of squares, each a hundredth of it, shares rounded to whole squares. React's WaffleChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, OTHER_LABEL, waffleChartModel, waffleRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { WaffleChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    total,
    indexLabel,
    valueLabel,
    shareLabel,
    otherLabel = OTHER_LABEL,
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
  }: WaffleChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    total,
    indexLabel,
    valueLabel,
    shareLabel,
    otherLabel,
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
  kind="waffle"
  build={waffleChartModel}
  renderer={waffleRenderer}
  {input}
/>

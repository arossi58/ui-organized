<!-- Parts of one whole, as slices of a ring, or of a pie (`shape`), whole or the top half (`angle`). React's DonutChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, OTHER_LABEL, donutChartModel, donutRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { DonutChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    indexLabel,
    valueLabel,
    centerLabel,
    centerValue,
    shape,
    angle,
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
  }: DonutChartProps = $props();

  const input = $derived({
    data,
    index,
    value,
    indexLabel,
    valueLabel,
    centerLabel,
    centerValue,
    shape,
    angle,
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
  kind="donut"
  build={donutChartModel}
  renderer={donutRenderer}
  {input}
/>

<!-- Volumes over time: a light wash under each line, or stacked solid bands. React's AreaChart renders the same markup. -->
<script lang="ts">
  import XYChart from "../../internal/XYChart.svelte";
  import type { AreaChartProps } from "../../types.js";

  let {
    hiddenSeries = $bindable(),
    view = $bindable(),
    zoomRange = $bindable(),
    ...props
  }: AreaChartProps = $props();
</script>

<XYChart {...props} bind:hiddenSeries bind:view bind:zoomRange kind="area" />

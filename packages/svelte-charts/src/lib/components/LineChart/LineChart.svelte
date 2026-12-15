<!-- Values over an ordered index: one 2px line per series, with a crosshair that reads every series at once. React's LineChart renders the same markup. -->
<script lang="ts">
  import XYChart from "../../internal/XYChart.svelte";
  import type { LineChartProps } from "../../types.js";

  let {
    hiddenSeries = $bindable(),
    view = $bindable(),
    zoomRange = $bindable(),
    ...props
  }: LineChartProps = $props();
</script>

<XYChart {...props} bind:hiddenSeries bind:view bind:zoomRange kind="line" />

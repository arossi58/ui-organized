<!-- A line chart with a light wash under each line; the washes overlap rather than stack. React's AreaChart renders the same markup. -->
<script lang="ts">
  import XYChart from "../../internal/XYChart.svelte";
  import type { AreaChartProps } from "../../types.js";

  let { hiddenSeries = $bindable(), view = $bindable(), ...props }: AreaChartProps = $props();
</script>

<XYChart {...props} bind:hiddenSeries bind:view kind="area" />

<!-- Amounts compared across categories, grouped or stacked, vertical or horizontal. React's BarChart renders the same markup. -->
<script lang="ts">
  import XYChart from "../../internal/XYChart.svelte";
  import type { BarChartProps } from "../../types.js";

  let { hiddenSeries = $bindable(), view = $bindable(), ...props }: BarChartProps = $props();
</script>

<XYChart {...props} bind:hiddenSeries bind:view kind="bar" />

<script lang="ts">
  import { BarChart, LineChart } from "@ui-organized/svelte-charts";
  import { LINKED_BARS, LINKED_LINE } from "./linkedCharts.js";
</script>

<LineChart {...LINKED_LINE} />
<BarChart {...LINKED_BARS} />

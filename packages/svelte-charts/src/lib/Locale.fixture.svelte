<!--
  Test fixture: a line chart and a sparkline, under a DirectionProvider when
  `dir` is set, for locale.test.ts.
-->
<script lang="ts">
  import { DirectionProvider } from "@ui-organized/svelte";
  import type { ChartDatum } from "@ui-organized/charts-core";
  import LineChart from "./components/LineChart/LineChart.svelte";
  import Sparkline from "./components/Sparkline/Sparkline.svelte";

  let { data, locale, dir }: { data: ChartDatum[]; locale?: string; dir?: "rtl" } = $props();
  const series = [{ key: "revenue", label: "Revenue" }];
</script>

{#snippet charts()}
  <LineChart label="Revenue" {data} index="day" {series} {locale} />
  <Sparkline label="Revenue" {data} value="revenue" {locale} />
{/snippet}

{#if dir}
  <DirectionProvider {dir}>{@render charts()}</DirectionProvider>
{:else}
  {@render charts()}
{/if}

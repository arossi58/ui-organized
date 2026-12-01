<!-- A trend at a glance, for a Stat's chart slot. Named with its trend, since the line itself is not read. React's Sparkline renders the same markup. -->
<script lang="ts">
  import { clsx } from "clsx";
  import { CHART_CLASS, SPARKLINE_HEIGHT, describeTrend, type SparklineSpec } from "@ui-organized/charts-core";
  import { plot } from "../../internal/plot.js";
  import type { SparklineProps } from "../../types.js";

  let {
    label,
    data,
    value,
    index,
    variant,
    color,
    height = SPARKLINE_HEIGHT,
    trendLabel,
    valueFormat,
    locale,
    class: className,
    ...rest
  }: SparklineProps = $props();

  const spec = $derived<SparklineSpec>({ kind: "sparkline", data, value, index, variant, color, height, valueFormat, locale });
  const name = $derived(trendLabel ? `${label}, ${trendLabel}` : describeTrend(label, data, value, { valueFormat, locale }));
</script>

<div
  {...rest}
  class={clsx(CHART_CLASS.sparkline, className)}
  role="img"
  aria-label={name}
  style="--chart-height: {height}px"
>
  <div class={CHART_CLASS.sparklinePlot} aria-hidden="true" use:plot={spec}></div>
</div>

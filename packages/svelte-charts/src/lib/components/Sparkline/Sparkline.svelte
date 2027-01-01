<!-- A trend at a glance, for a Stat's chart slot. Named with its trend, since the line itself is not read. React's Sparkline renders the same markup. -->
<script lang="ts">
  import { clsx } from "clsx";
  import { useLocale } from "@ui-organized/svelte";
  import { CHART_CLASS, SPARKLINE_HEIGHT, sparklineModel, sparklineRenderer } from "@ui-organized/charts-core";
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

  // The sparkline's own `locale`, else the nearest LocaleProvider's (en-US with none).
  const providerLocale = useLocale();
  const model = $derived(
    sparklineModel({
      label,
      data,
      value,
      index,
      variant,
      color,
      height,
      trendLabel,
      valueFormat,
      locale: locale || providerLocale(),
    }),
  );
</script>

<div
  {...rest}
  class={clsx(CHART_CLASS.sparkline, className)}
  role="img"
  aria-label={model.name}
  style="--chart-height: {height}px"
>
  <div class={CHART_CLASS.sparklinePlot} aria-hidden="true" use:plot={{ spec: model.spec, renderer: sparklineRenderer }}></div>
</div>

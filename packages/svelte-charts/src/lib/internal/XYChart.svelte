<!-- Line, area and bar share everything but the marks; this is that everything. React's XYChart is the twin. -->
<script lang="ts">
  import {
    CHART_HEIGHT,
    xyChartModel,
    xyRenderer,
    type ChartAreaLayout,
    type ChartBarLayout,
    type ChartCurve,
    type ChartOrientation,
    type XYChartSpec,
  } from "@ui-organized/charts-core";
  import type { XYChartProps } from "../types.js";
  import Chart from "./Chart.svelte";

  interface Props extends XYChartProps {
    kind: XYChartSpec["kind"];
    curve?: ChartCurve;
    layout?: ChartBarLayout | ChartAreaLayout;
    orientation?: ChartOrientation;
    valueLabels?: boolean;
  }

  let {
    kind,
    data,
    index,
    indexLabel,
    series,
    hiddenSeries = $bindable(),
    view = $bindable(),
    indexFormat,
    yDomain,
    grid,
    references,
    curve,
    layout,
    orientation,
    valueLabels,
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: Props = $props();

  const input = $derived({
    kind,
    data,
    index,
    indexLabel,
    series,
    indexFormat,
    yDomain,
    grid,
    references,
    curve,
    layout,
    orientation,
    valueLabels,
    legend,
    valueFormat,
    locale,
    tooltip,
    height,
  });
</script>

<Chart {...rest} bind:hiddenSeries bind:view {kind} build={xyChartModel} renderer={xyRenderer} {input} />

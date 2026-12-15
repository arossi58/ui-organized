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
    type ChartSeriesBand,
    type XYChartSpec,
  } from "@ui-organized/charts-core";
  import type { ChartZoomProps, XYChartProps } from "../types.js";
  import Chart from "./Chart.svelte";

  interface Props extends XYChartProps, ChartZoomProps {
    kind: XYChartSpec["kind"];
    curve?: ChartCurve;
    layout?: ChartBarLayout | ChartAreaLayout;
    orientation?: ChartOrientation;
    valueLabels?: boolean;
    points?: boolean;
    endLabels?: boolean;
    yReverse?: boolean;
    window?: number;
    bands?: readonly ChartSeriesBand[];
  }

  let {
    kind,
    data,
    index,
    indexLabel,
    series,
    hiddenSeries = $bindable(),
    view = $bindable(),
    zoomRange = $bindable(),
    indexFormat,
    yDomain,
    grid,
    references,
    curve,
    layout,
    orientation,
    valueLabels,
    points,
    endLabels,
    yReverse,
    window,
    bands,
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    syncId,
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
    points,
    endLabels,
    yReverse,
    window,
    bands,
    legend,
    valueFormat,
    locale,
    tooltip,
    syncId,
    height,
  });
</script>

<Chart {...rest} bind:hiddenSeries bind:view bind:zoomRange {kind} build={xyChartModel} renderer={xyRenderer} {input} />

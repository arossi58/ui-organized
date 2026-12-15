<!-- How a price moved in each period: a candle per row, hollow when it rose and filled when it fell. React's CandlestickChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, candlestickChartModel, candlestickRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { CandlestickChartProps } from "../../types.js";

  let {
    data,
    index,
    open,
    high,
    low,
    close,
    indexLabel,
    openLabel,
    highLabel,
    lowLabel,
    closeLabel,
    upLabel,
    downLabel,
    indexFormat,
    yDomain,
    grid,
    references,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    view = $bindable(),
    defaultView = "chart",
    zoomRange = $bindable(),
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    syncId,
    height = CHART_HEIGHT,
    ...rest
  }: CandlestickChartProps = $props();

  const input = $derived({
    data,
    index,
    open,
    high,
    low,
    close,
    indexLabel,
    openLabel,
    highLabel,
    lowLabel,
    closeLabel,
    upLabel,
    downLabel,
    indexFormat,
    yDomain,
    grid,
    references,
    legend,
    valueFormat,
    locale,
    tooltip,
    syncId,
    height,
  });
</script>

<Chart
  {...rest}
  bind:hiddenSeries
  {defaultHiddenSeries}
  onHiddenSeriesChange={onHiddenSeriesChange as ((hidden: string[]) => void) | undefined}
  bind:view
  {defaultView}
  bind:zoomRange
  kind="candlestick"
  build={candlestickChartModel}
  renderer={candlestickRenderer}
  {input}
/>

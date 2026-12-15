import {
  CHART_HEIGHT,
  candlestickChartModel,
  candlestickRenderer,
} from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { CandlestickChartProps } from "./CandlestickChart.types.js";

/**
 * How a price moved in each period: a candle per row, its body from the open
 * to the close and its wick from the low to the high. A candle that rose is
 * hollow and one that fell is filled, in the palette's first two colours.
 * Hovering anywhere along a period reads its change and its four values.
 */
export function CandlestickChart({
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
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  syncId,
  height = CHART_HEIGHT,
  onHiddenSeriesChange,
  ...rest
}: CandlestickChartProps) {
  return (
    <Chart
      {...rest}
      // Only kinds of candle are ever hidden, so the callback gets kinds.
      onHiddenSeriesChange={onHiddenSeriesChange as ((hidden: string[]) => void) | undefined}
      kind="candlestick"
      build={candlestickChartModel}
      renderer={candlestickRenderer}
      input={{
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
      }}
    />
  );
}

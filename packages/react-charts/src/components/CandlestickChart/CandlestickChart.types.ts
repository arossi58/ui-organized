import type {
  ChartCandlestickKind,
  ChartDatum,
  ChartIndexFormat,
  ChartReference,
} from "@ui-organized/charts-core";
import type { ChartFrameProps, ChartZoomProps } from "../../types.js";

export interface CandlestickChartProps extends ChartFrameProps, ChartZoomProps {
  /** One row per period (a day, a week), in order. A row missing any of its four values has no candle. */
  data: readonly ChartDatum[];
  /** The field naming each period. */
  index: string;
  /** The field holding each period's first value. Default "open". */
  open?: string;
  /** The field holding its highest. Default "high". */
  high?: string;
  /** The field holding its lowest. Default "low". */
  low?: string;
  /** The field holding its last. Default "close". */
  close?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the table and the readout call a period's first value. Default "Open". */
  openLabel?: string;
  /** What they call its highest. Default "High". */
  highLabel?: string;
  /** What they call its lowest. Default "Low". */
  lowLabel?: string;
  /** What they call its last. Default "Close". */
  closeLabel?: string;
  /** What the legend and the readout call a candle that closed at or above its open. Default "Up". */
  upLabel?: string;
  /** What they call one that closed below. Default "Down". */
  downLabel?: string;
  /** How periods are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * Fix either end of the value axis; leave an end `undefined` for the data to
   * set it, rounded out to a tick. The axis starts where the prices do, not
   * at 0.
   */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. Default true. */
  grid?: boolean;
  /**
   * Lines and bands to read the prices against: a target, a range. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a period instead.
   */
  references?: readonly ChartReference[];
  /** Kinds of candle not drawn: `up`, `down`. The legend toggles them. */
  hiddenSeries?: readonly ChartCandlestickKind[];
  defaultHiddenSeries?: readonly ChartCandlestickKind[];
  onHiddenSeriesChange?: (hidden: ChartCandlestickKind[]) => void;
  /**
   * Link this chart's cursor to every chart on the page with the same id:
   * hovering or stepping one reads out the same index value on the others, by
   * value, so small multiples can be read across. A chart without that value
   * shows nothing. Pinning and the spoken readout stay with the chart driven.
   */
  syncId?: string;
}

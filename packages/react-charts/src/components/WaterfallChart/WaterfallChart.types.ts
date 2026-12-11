import type {
  ChartDatum,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartWaterfallKind,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface WaterfallChartProps extends ChartFrameProps {
  /** One row per step, in order. */
  data: readonly ChartDatum[];
  /** The field naming each step. */
  index: string;
  /** The field holding each step's change: positive up, negative down. */
  value: string;
  /**
   * The field that marks a total: a row where it is true draws a bar from 0
   * to the running total, such as a subtotal or the final result. A total
   * with a value of its own sets the running total to it, as an opening
   * balance does; without one it shows the sum so far.
   */
  total?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's change column header. Default "Change". */
  valueLabel?: string;
  /** What the legend and the readout call a step up. Default "Increase". */
  increaseLabel?: string;
  /** What they call a step down. Default "Decrease". */
  decreaseLabel?: string;
  /**
   * What they call a total, and the running total after each change, which
   * the readout and the table's last column give. Default "Total".
   */
  totalLabel?: string;
  /** Each step's value past its bar's end: a change with its sign, a total as it is. Default true. */
  valueLabels?: boolean;
  /**
   * `vertical` (the default) runs steps across with values up; `horizontal`
   * lists them down the plot, which keeps long step names readable.
   */
  orientation?: ChartOrientation;
  /** How step names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /** Fix either end of the value axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. Default true. */
  grid?: boolean;
  /**
   * Lines and bands to read the steps against: a target, a threshold. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a step instead.
   */
  references?: readonly ChartReference[];
  /** Kinds of step whose bars are not drawn: `increase`, `decrease`, `total`. The legend toggles them. */
  hiddenSeries?: readonly ChartWaterfallKind[];
  defaultHiddenSeries?: readonly ChartWaterfallKind[];
  onHiddenSeriesChange?: (hidden: ChartWaterfallKind[]) => void;
}

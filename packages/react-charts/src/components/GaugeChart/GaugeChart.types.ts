import type { ChartDatum, ChartGaugeShape } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface GaugeChartProps extends ChartFrameProps {
  /** One row per ring, the first outermost: a value against its maximum. */
  data: readonly ChartDatum[];
  /** The field naming each ring. */
  index: string;
  /** The field holding each ring's value. */
  value: string;
  /**
   * Each ring's maximum, the value its track's end stands for: a number for
   * every ring, or the field holding each ring's own, such as a goal.
   * Default, and wherever a row has none: 100.
   */
  max?: number | string;
  /** Keys of rings not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /**
   * `arc` (the default): three quarters of a turn, open at the foot, as a
   * dial reads one value. `ring`: a whole turn, for concentric rings each
   * filling toward its own goal.
   */
  shape?: ChartGaugeShape;
  /**
   * Text in the middle: a short label, and the figure it names. Default, for
   * a single ring: its value and its name; with several, none.
   */
  centerLabel?: string;
  centerValue?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The value column's header, and its name in the readout. Default: `value`. */
  valueLabel?: string;
  /** The maximum column's header. Default "Max". */
  maxLabel?: string;
  /** The share column's header. Default "Share". */
  shareLabel?: string;
}

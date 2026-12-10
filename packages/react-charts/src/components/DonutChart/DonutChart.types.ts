import type { ChartDatum, ChartDonutAngle, ChartDonutShape } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface DonutChartProps extends ChartFrameProps {
  /** One row per slice. */
  data: readonly ChartDatum[];
  /** The field naming each slice. */
  index: string;
  /** The field holding each slice's size. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's value column header. Default: `value`. */
  valueLabel?: string;
  /** Text in the hole: a short label, and the figure it names. A pie has no hole, so none. */
  centerLabel?: string;
  centerValue?: string;
  /**
   * `donut` (the default) is a ring, its hole free for the total; `pie` is
   * wedges with no hole, and no centre text. A pie reads a share against the
   * whole best with two or three slices.
   */
  shape?: ChartDonutShape;
  /**
   * `full` (the default) is a circle; `half` the top half, flat side down,
   * which fits a wide, short space. Slices keep their order and their share
   * of the sweep.
   */
  angle?: ChartDonutAngle;
  /** The slice that collects everything past the seventh, when there are more than eight. Default "Other". */
  otherLabel?: string;
  /** Slice names not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

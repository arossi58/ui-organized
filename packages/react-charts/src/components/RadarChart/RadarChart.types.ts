import type { ChartDatum, ChartIndexFormat, ChartSeries } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface RadarChartProps extends ChartFrameProps {
  /** One row per spoke, clockwise from the top. */
  data: readonly ChartDatum[];
  /** The field naming each spoke: a measure every series is scored on. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The series to plot, each a polygon, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How spoke names are written beyond the rim, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * The value at the outer ring; the centre is 0. Default: the largest value,
   * rounded out to a ring. Fix it when the scores have a known top, such as 5
   * on a five-point scale.
   */
  max?: number;
}

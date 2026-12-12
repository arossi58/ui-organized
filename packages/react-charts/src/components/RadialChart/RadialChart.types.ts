import type {
  ChartDatum,
  ChartIndexFormat,
  ChartRadialVariant,
  ChartSeries,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface RadialChartProps extends ChartFrameProps {
  /** One row per spoke, clockwise from the top, as the hours of a day run round a clock. */
  data: readonly ChartDatum[];
  /** The field naming each row, such as the hour or the month. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The series to plot, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How row names are written beyond the rim, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * `bar` (the default): each row's series side by side in its wedge, growing
   * out from a small hole. `line`: a line per series, closed round the dial.
   * `area`: the line over a light wash.
   */
  variant?: ChartRadialVariant;
  /** The value at the rim. Default: the largest value, rounded out to a ring. */
  max?: number;
}

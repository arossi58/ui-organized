import type { ChartDatum, ChartIndexFormat, ChartSeries } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface MarimekkoChartProps extends ChartFrameProps {
  /** One row per column, left to right: its name in `index`, and a value for each series. */
  data: readonly ChartDatum[];
  /** The field naming each column. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /**
   * The series cut into each column, bottom to top, in colour and legend order.
   * A column is as wide as the sum of its series' values, and each series'
   * cell as tall as its share of that. A missing or negative value counts as 0.
   */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. The legend toggles them, and the columns are laid out again from the rest. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How column names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /** The table's series column header. Default "Series". */
  seriesLabel?: string;
  /** The table's value column header. Default "Value". */
  valueLabel?: string;
  /** What the readout and the table call a cell's share of its column. Default "Share of column". */
  columnShareLabel?: string;
  /** What they call its share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each cell's share of its column inside it, where it fits whole. Default true. */
  labels?: boolean;
  /** Gridlines across the share axis. Default true. */
  grid?: boolean;
}

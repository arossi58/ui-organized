import type { ChartDatum, ChartIndexFormat, ChartScaleKind } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface HeatmapChartProps extends ChartFrameProps {
  /** One row per cell: its column, its row and its value. */
  data: readonly ChartDatum[];
  /** The field naming each cell's column. Columns take the order their names first appear in. */
  x: string;
  /** The field naming each cell's row. Rows take the order their names first appear in. */
  y: string;
  /** The field holding each cell's value. A cell with no number is drawn empty. */
  value: string;
  /** The table's first column header, naming the rows. Default: `y`. */
  yLabel?: string;
  /** What the scale legend, the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /**
   * `sequential` (the default) shades amounts in 7 steps from the least to the
   * most; `diverging` shades signed values in 9 steps either side of 0.
   */
  colorScale?: ChartScaleKind;
  /** Each cell's value written in it, where it fits. Default false. */
  valueLabels?: boolean;
  /** How column names are written on the axis, in the table and in the readout. */
  xFormat?: ChartIndexFormat;
  /** How row names are written. */
  yFormat?: ChartIndexFormat;
}

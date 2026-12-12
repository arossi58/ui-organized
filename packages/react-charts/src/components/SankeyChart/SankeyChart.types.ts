import type { ChartDatum } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface SankeyChartProps extends ChartFrameProps {
  /**
   * One row per flow: where it comes from, where it goes and how much. The
   * nodes are every name the rows mention. A row with no end, an amount of 0
   * or less, the same name at both ends, or that would close a loop is left
   * out of the plot and the table.
   */
  data: readonly ChartDatum[];
  /** The field naming where each flow comes from. */
  source: string;
  /** The field naming where it goes. */
  target: string;
  /** The field holding how much flows. */
  value: string;
  /** The table's first column header. Default: `source`. */
  sourceLabel?: string;
  /** The table's column naming where each flow goes. Default: `target`. */
  targetLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What a node's readout calls what flows into it. Default "In". */
  inLabel?: string;
  /** What it calls what flows out of it. Default "Out". */
  outLabel?: string;
  /**
   * The order nodes sit in, top to bottom, within each column, by name. Names
   * not listed follow, in the order the rows first name them. Default: the
   * layout orders each column so flows cross as little as it can.
   */
  nodeOrder?: readonly string[];
}

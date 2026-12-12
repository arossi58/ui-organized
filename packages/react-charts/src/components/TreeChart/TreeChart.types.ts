import type { ChartDatum, TreeOrientation } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface TreeChartProps extends ChartFrameProps {
  /**
   * One row per node, naming its parent. A row with no parent is a root;
   * more than one makes a forest. A row with no name, a name already taken,
   * a parent no row names, or a parent that loops back to it is left out of
   * the plot and the table, with the rows below it.
   */
  data: readonly ChartDatum[];
  /** The field naming each node. Names are unique. */
  index: string;
  /** The field naming each node's parent. Default `"parent"`. */
  parent?: string;
  /** A numeric field, for the readout and the table. A parent without one sums its children's. */
  value?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the readout and the table call a node's parent. Default "Parent". */
  parentLabel?: string;
  /** What they call how deep a node is, 1 for a root. Default "Level". */
  levelLabel?: string;
  /** What they call the value. Default: `value`. */
  valueLabel?: string;
  /**
   * `horizontal` (the default) runs the levels left to right, each node a dot
   * with its name beside it. `vertical` is an org chart: the levels top to
   * bottom, each node a box with its name inside.
   */
  orientation?: TreeOrientation;
}

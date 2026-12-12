import type { ChartDatum } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface TreemapChartProps extends ChartFrameProps {
  /**
   * One row per node, flat: a parent and its children are rows alike, each
   * naming its parent in the `parent` field. A row with no parent is a
   * top-level branch; a single one with children is the whole, and its
   * children are the branches.
   */
  data: readonly ChartDatum[];
  /** The field naming each node. Names are unique across the whole hierarchy. */
  index: string;
  /** The field holding each node's parent's name. Default `"parent"`. */
  parent?: string;
  /** The field holding each leaf's size. A parent without one is the sum of its children. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's parent column header. Default "Parent". */
  parentLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What they call a node's share of its parent's value. Default "Share of parent". */
  parentShareLabel?: string;
  /** What they call a node's share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each tile's name and value inside it, where they fit whole. Default true. */
  labels?: boolean;
  /**
   * A strip across the top of each parent's area with its name, its tiles
   * below, so groups under the top level read too. Off by default, when the
   * branches' colours alone group the tiles.
   */
  nested?: boolean;
  /** Top-level branches not drawn, by name. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

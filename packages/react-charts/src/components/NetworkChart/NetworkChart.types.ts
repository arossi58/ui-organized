import type { ChartDatum } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface NetworkChartProps extends ChartFrameProps {
  /**
   * One row per node. A row with no id, or an id already taken, is left out,
   * and so are its links.
   */
  data: readonly ChartDatum[];
  /**
   * One row per link, naming the nodes at its two ends by id. A link whose end
   * no node has, with the same node at both ends, or between two nodes already
   * linked, either way round, is left out.
   */
  links: readonly ChartDatum[];
  /** The node field holding each node's id, which is also its name. */
  index: string;
  /** The node field sorting nodes into groups, each its own colour and legend entry, in the order they first appear. */
  group?: string;
  /** The link field naming one end. */
  source: string;
  /** The link field naming the other end. */
  target: string;
  /** A numeric link field: a bigger value draws a wider line, and the table gives it. */
  value?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the readout and the table call a node's group. Default: `group`. */
  groupLabel?: string;
  /** What the table calls a link's value. Default: `value`. */
  valueLabel?: string;
  /** What the readout and the table call a node's link count. Default "Links". */
  linksLabel?: string;
  /** What the table calls the nodes at the other end of a node's links. Default "Linked to". */
  linkedToLabel?: string; /** Groups not drawn, with their nodes' links. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

import type {
  ChartDatum,
  ChartIndexFormat,
  ChartScatterVariant,
  ChartValueFormat,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface ScatterChartProps extends ChartFrameProps {
  /** One row per point. */
  data: readonly ChartDatum[];
  /** The field placing each point across: a number, or a `Date`. */
  x: string;
  /** The field placing each point up: a number. `valueFormat` writes it. */
  y: string;
  /**
   * The field sizing each point, which makes it a bubble chart: a bubble's
   * area, not its width, is in proportion to its value. Say what size means
   * in the description; the readout and the table give each value.
   */
  size?: string;
  /** The field sorting points into groups, each its own colour and legend entry, in the order they first appear. */
  group?: string;
  /** The field naming each point, which titles its readout and heads its row in the table. */
  index?: string;
  /** Names for the fields, on the axes, in the readout and in the table. Default: the field. */
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  groupLabel?: string;
  /** The table's first column header, with an `index`. Default: `index`. */
  indexLabel?: string;
  /** How `x` values are written: Intl number or date options, or a function. */
  xFormat?: ChartIndexFormat;
  /** How `size` values are written. */
  sizeFormat?: ChartValueFormat;
  /** Fix either end of an axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  xDomain?: [number | undefined, number | undefined];
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across both axes. Default true. */
  grid?: boolean;
  /**
   * `"points"` (the default) draws a point per row. `"hexbin"` tiles the plot
   * with hexagons coloured by how many points each holds, for more points than
   * can be read one by one, with a scale legend in place of the groups'. A
   * hexbin needs a number `x`, and leaves out `size` and `group`.
   */
  variant?: ChartScatterVariant;
  /** About how many hexagons fit across a hexbin: fewer for coarser cells. Default 20. */
  hexbinColumns?: number;
  /** What a hexbin's cells count, in the readout, the table and the scale legend. Default "Count". */
  countLabel?: string;
  /** Groups not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

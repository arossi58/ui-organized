import type { ChartDatum } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface WaffleChartProps extends ChartFrameProps {
  /** One row per part. */
  data: readonly ChartDatum[];
  /** The field naming each part. */
  index: string;
  /** The field holding each part's size. */
  value: string;
  /**
   * What the whole grid of 100 squares stands for. Default: the parts' sum.
   * Above it, the squares past the parts are left unfilled, for one share
   * against its whole: 73 of 100 members renewed. A total below the sum is
   * ignored.
   */
  total?: number;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's value column header. Default: `value`. */
  valueLabel?: string;
  /** The table's share column header. Default "Share". */
  shareLabel?: string;
  /** The part that collects everything past the seventh, when there are more than eight. Default "Other". */
  otherLabel?: string;
  /** Part names not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

import type { ChartDatum } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface DonutChartProps extends ChartFrameProps {
  /** One row per slice. */
  data: readonly ChartDatum[];
  /** The field naming each slice. */
  index: string;
  /** The field holding each slice's size. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's value column header. Default: `value`. */
  valueLabel?: string;
  /** Text in the hole: a short label, and the figure it names. */
  centerLabel?: string;
  centerValue?: string;
  /** The slice that collects everything past the seventh, when there are more than eight. Default "Other". */
  otherLabel?: string;
  /** Slice names not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

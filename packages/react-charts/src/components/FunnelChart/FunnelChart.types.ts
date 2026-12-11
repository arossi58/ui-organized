import type { ChartDatum, ChartIndexFormat, ChartOrientation } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface FunnelChartProps extends ChartFrameProps {
  /** One row per stage, in order: the first is where everyone starts. */
  data: readonly ChartDatum[];
  /** The field naming each stage. */
  index: string;
  /** The field holding how many reached each stage. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What they call the share of the stage before that reached a stage. Default "Conversion". */
  conversionLabel?: string;
  /** What they call the share of the first stage that reached it. Default "Overall". */
  overallLabel?: string;
  /** Each stage's value past its bar's end. Default true. */
  valueLabels?: boolean;
  /** The share of the stage before, in the band between each pair of stages. Default true. */
  conversionLabels?: boolean;
  /**
   * `horizontal` (the default) lists the stages down the plot, each bar
   * centred, so the whole narrows like a funnel; `vertical` runs them across.
   */
  orientation?: ChartOrientation;
  /** How stage names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
}

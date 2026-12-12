import type { ChartDatum, ChartReference, GanttDateFormat } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface GanttChartProps extends ChartFrameProps {
  /** One row per task, in the order they read down the chart. */
  data: readonly ChartDatum[];
  /** The field naming each task. */
  index: string;
  /**
   * The field holding when each task starts: a `Date`, a number of ms since
   * the epoch, or a date string. A date alone (`"2026-03-03"`) is that day's
   * local midnight.
   */
  start: string;
  /**
   * The field holding when each task ends, as `start`. A task from 3 March
   * to 7 March lasts four days; one that ends as it starts is a milestone. A
   * task missing either end, or ending before it starts, keeps its row with
   * no bar.
   */
  end: string;
  /** The field grouping the tasks: each group takes a colour and a legend entry, in the order they first appear. */
  group?: string;
  /**
   * The least height of the plot, in px. Default 240. With more tasks than
   * it holds at 32px a row, the plot grows to fit them.
   */
  height?: number;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** Names for the fields, in the readout and in the table. Default: `group`, "Start", "End" and "Duration". */
  groupLabel?: string;
  startLabel?: string;
  endLabel?: string;
  durationLabel?: string;
  /**
   * How the readout and the table write a time: Intl date options, or a
   * function of the `Date`. Default: the medium date, with the hour when any
   * task's time is not a midnight. The axis writes its ticks to their
   * interval ("Mar 3", "Mar", "2026").
   */
  dateFormat?: GanttDateFormat;
  /** Gridlines at the time axis' ticks. Default true. */
  grid?: boolean;
  /**
   * Times to read the tasks against: a "Today" line, a code-freeze band.
   * Each takes a time as `start` does, is drawn across the plot with its
   * label above it, and is listed under the table.
   */
  references?: readonly ChartReference[];
  /** Groups whose bars are not drawn; their tasks keep their rows. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

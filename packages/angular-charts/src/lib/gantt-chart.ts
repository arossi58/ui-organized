import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  ganttChartModel,
  ganttRenderer,
  type ChartDatum,
  type ChartReference,
  type GanttDateFormat,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Tasks as bars across time, a row each, from when each starts to when it
 * ends: a project plan, a release schedule. `group` colours tasks by team or
 * phase, and `references` mark times such as today. The plot grows with the
 * tasks, so every one keeps a readable row. `<figure uioGanttChart …>`.
 */
@Component({
  selector: "figure[uioGanttChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioGanttChart extends UioSeriesChartBase {
  protected readonly kind = "gantt" as const;
  protected readonly renderer = ganttRenderer;
  /** One row per task, in the order they read down the chart. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each task. */
  readonly index = input.required<string>();
  /**
   * The field holding when each task starts: a `Date`, a number of ms since
   * the epoch, or a date string. A date alone (`"2026-03-03"`) is that day's
   * local midnight.
   */
  readonly start = input.required<string>();
  /**
   * The field holding when each task ends, as `start`. A task from 3 March
   * to 7 March lasts four days; one that ends as it starts is a milestone. A
   * task missing either end, or ending before it starts, keeps its row with
   * no bar.
   */
  readonly end = input.required<string>();
  /** The field grouping the tasks: each group takes a colour and a legend entry, in the order they first appear. */
  readonly group = input<string | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** Names for the fields, in the readout and in the table. Default: `group`, "Start", "End" and "Duration". */
  readonly groupLabel = input<string | undefined>(undefined);
  readonly startLabel = input<string | undefined>(undefined);
  readonly endLabel = input<string | undefined>(undefined);
  readonly durationLabel = input<string | undefined>(undefined);
  /**
   * How the readout and the table write a time: Intl date options, or a
   * function of the `Date`. Default: the medium date, with the hour when any
   * task's time is not a midnight. The axis writes its ticks to their
   * interval ("Mar 3", "Mar", "2026").
   */
  readonly dateFormat = input<GanttDateFormat | undefined>(undefined);
  /** Gridlines at the time axis' ticks. Default true. */
  readonly grid = input<boolean | undefined>(undefined);
  /**
   * Times to read the tasks against: a "Today" line, a code-freeze band.
   * Each takes a time as `start` does, is drawn across the plot with its
   * label above it, and is listed under the table.
   */
  readonly references = input<readonly ChartReference[] | undefined>(undefined);

  protected readonly model = computed(() =>
    ganttChartModel(
      {
        data: this.data(),
        index: this.index(),
        start: this.start(),
        end: this.end(),
        group: this.group(),
        indexLabel: this.indexLabel(),
        groupLabel: this.groupLabel(),
        startLabel: this.startLabel(),
        endLabel: this.endLabel(),
        durationLabel: this.durationLabel(),
        dateFormat: this.dateFormat(),
        grid: this.grid(),
        references: this.references(),
        legend: this.legend(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        height: this.height(),
      },
      this.hidden(),
    ),
  );
}

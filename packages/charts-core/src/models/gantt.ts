/**
 * The Gantt chart's model: a plot tall enough for every task's row, a legend
 * of the groups, and a table of each task's group, start, end and duration,
 * with the references as footnotes.
 */
import { legendItems, showLegend } from "../legend.js";
import {
  ganttFootnotes,
  ganttLabels,
  ganttLayout,
  type GanttChartSpec,
} from "../renderers/gantt.js";
import { toggleHidden } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface GanttChartInput extends Omit<GanttChartSpec, "kind" | "hidden"> {
  /** The task column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

/**
 * The least a task's row takes, in px. `height` is the least the plot takes;
 * with more tasks than it holds at this, the plot grows instead of squeezing
 * the bars thin.
 */
export const GANTT_ROW_HEIGHT = 32;
/** Room below the rows for the time axis' labels. */
const AXIS_ROOM = 32;
/** Room above them for references' labels. */
const LABEL_ROW = 28;

/** The plot's height: `height`, or more, so each task gets its row. */
export function ganttHeight(
  input: Pick<GanttChartInput, "height" | "data" | "references">,
): number {
  const labels = input.references?.length ? LABEL_ROW : 0;
  return Math.max(input.height, input.data.length * GANTT_ROW_HEIGHT + AXIS_ROOM + labels);
}

export function ganttChartModel(
  input: GanttChartInput,
  hidden: readonly string[],
): ChartModel<GanttChartSpec> {
  const { data } = input;
  const height = ganttHeight(input);
  const spec: GanttChartSpec = {
    kind: "gantt",
    data,
    index: input.index,
    start: input.start,
    end: input.end,
    group: input.group,
    hidden,
    references: input.references,
    dateFormat: input.dateFormat,
    groupLabel: input.groupLabel,
    startLabel: input.startLabel,
    endLabel: input.endLabel,
    durationLabel: input.durationLabel,
    grid: input.grid,
    height,
    locale: input.locale,
    tooltip: input.tooltip,
  };
  const layout = ganttLayout(spec);
  const labels = ganttLabels(spec);
  const grouped = input.group !== undefined;
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? input.index,
    columns: [
      ...(grouped ? [{ key: "group", label: labels.group }] : []),
      { key: "start", label: labels.start },
      { key: "end", label: labels.end },
      { key: "duration", label: labels.duration },
    ],
    // A hidden group's tasks leave the table as their bars leave the plot.
    rows: layout.tasks
      .filter((t) => !t.series.hidden)
      .map((t) => ({
        key: t.key,
        header: t.name,
        cells: [
          ...(grouped ? [t.series.label] : []),
          layout.date(t.start),
          layout.date(t.end),
          layout.duration(t),
        ],
      })),
    footnotes: ganttFootnotes(input.references, layout.date),
  };
  return {
    spec,
    height,
    table,
    legendItems: showLegend(input.legend ?? "auto", layout.groups.length)
      ? legendItems(layout.groups, "gantt")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && layout.steps.length > 0,
    nextHidden(key) {
      const next = toggleHidden(layout.groups, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}

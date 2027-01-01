/**
 * Gantt charts: tasks as bars across time, a row each, from when each starts
 * to when it ends. A project plan, a release schedule, a rota.
 *
 * Each row of the data is a task, named by `index`, with its `start` and its
 * `end`: a `Date`, a number of ms since the epoch, or a date string (a date
 * alone, `2026-03-03`, is that day's local midnight). Tasks read down in the
 * data's order, as the table lists them. `end` is the moment a task ends, so
 * one from 3 March to 7 March lasts four days; a task that ends as it starts
 * is a milestone, drawn as a square on its date. A task missing either end,
 * or ending before it starts, keeps its row and draws no bar, and the table
 * writes what it lacks as "–".
 *
 * `group` colours each task by its group's palette slot, with a legend that
 * hides a group's bars. Its tasks keep their rows and the time axis keeps its
 * span, so nothing else moves. Without a group, every bar takes the first
 * slot.
 *
 * The bars are Unovis' Timeline (`custom/gantt-bars.ts`), with the task names
 * down a category axis on the left and time across. The time axis is ticked
 * at whole hours, days, weeks (Mondays), months or years (`time.ts`), never
 * at a round number of ms. `references` mark times on it: a "Today" line, a
 * code-freeze band, labelled in a row above the plot.
 *
 * The pointer reads the task whose row it is in, and the keyboard steps
 * through the drawn tasks in the data's order. A readout names the task, its
 * group, when it starts and ends, and how long it lasts.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";

import { GanttBars, type GanttBar } from "../custom/gantt-bars.js";
import { chartLocale, formatIndex, inferIndexType } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { isBand, type ChartFootnote, type PlacedReference } from "../references.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { groupKey, pointGroups, type ResolvedSeries } from "../series.js";
import { readChartTheme } from "../theme.js";
import { formatDuration, isMidnight, timeTicks, toTime } from "../time.js";
import type { ChartDatum, ChartReference } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive, muteAllBut } from "./mark-state.js";
import { referenceParts, type PlotPart } from "./reference-parts.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { categoryTicks, stackedLabelThinning } from "./category-labels.js";

/** How a time is written in the readout and the table: options, or a function of the `Date`. */
export type GanttDateFormat = Intl.DateTimeFormatOptions | ((value: Date) => string);

export interface GanttChartSpec extends ChartSpecBase {
  kind: "gantt";
  /** The field naming each task. */
  index: string;
  /** The field holding when each task starts: a `Date`, ms since the epoch, or a date string. */
  start: string;
  /** The field holding when each task ends, as `start`. */
  end: string;
  /** The field grouping the tasks: each group takes a palette colour and a legend entry. */
  group?: string;
  hidden?: readonly string[];
  /** Times marked across the plot: a line at one ("Today"), or a band between two. */
  references?: readonly ChartReference[];
  /**
   * How the readout and the table write a time. Default: the medium date
   * ("Mar 3, 2026"), with the hour when any task's time is not a midnight.
   * The axis' ticks are written to their interval ("Mar 3", "Mar", "2026").
   */
  dateFormat?: GanttDateFormat;
  /** What the readout and the table call the group, the start, the end and the duration. */
  groupLabel?: string;
  startLabel?: string;
  endLabel?: string;
  durationLabel?: string;
  /** The time axis' gridlines, one at each tick. Default true. */
  grid?: boolean;
}

/** One task, in the data's order. */
export interface GanttTask {
  /** Its row's key: `t:<place in the data>`. */
  key: string;
  row: ChartDatum;
  /** Its name, as the axis and the readout write it. */
  name: string;
  /** When it starts and ends, in ms, or null where missing. */
  start: number | null;
  end: number | null;
  /** Its group, or the one series every task is in without a `group`. */
  series: ResolvedSeries;
  /** Its bar is drawn: both ends, the end not before the start, and its group shown. */
  drawn: boolean;
}

export interface GanttLayout {
  tasks: GanttTask[];
  /** Every group, hidden ones too, in colour order. */
  groups: ResolvedSeries[];
  /** The tasks that have bars: the keyboard's steps, in the data's order. */
  steps: GanttTask[];
  /** The references with a place on the time axis, as `referenceParts` takes them. */
  placed: PlacedReference[];
  /** The time axis' span, over every task's bar, hidden groups' too, and the references; null with none. */
  domain: [number, number] | null;
  /** How a time is written in the readout and the table: "–" for a missing one. */
  date(time: number | null): string;
  /** How long a task lasts, written: "4 days". */
  duration(task: GanttTask): string;
}

const DAY = 86_400_000;

type GanttFields = Pick<
  GanttChartSpec,
  "data" | "index" | "start" | "end" | "group" | "hidden" | "references" | "dateFormat" | "locale"
>;

/** References on the time axis, as `placeReferences` places them on an index of dates. */
function placeTimes(references: readonly ChartReference[] | undefined): PlacedReference[] {
  const placed: PlacedReference[] = [];
  (references ?? []).forEach((reference, i) => {
    const base = { key: `${i}`, label: reference.label, axis: "index" as const };
    if (isBand(reference)) {
      const a = toTime(reference.from);
      const b = toTime(reference.to);
      if (a !== null && b !== null) {
        placed.push({ ...base, kind: "band", from: Math.min(a, b), to: Math.max(a, b) });
      }
    } else {
      const at = toTime(reference.value);
      if (at !== null) placed.push({ ...base, kind: "line", at });
    }
  });
  return placed;
}

/** The tasks, their groups and the time axis' span: the model's table reads the same. */
export function ganttLayout(spec: GanttFields): GanttLayout {
  const { data, locale } = spec;
  const groups = pointGroups(data, spec.group, { key: spec.index, label: spec.index }, spec.hidden);
  const byKey = new Map(groups.map((g) => [g.key, g]));
  const seriesOf = (row: ChartDatum) =>
    (spec.group === undefined ? groups[0] : byKey.get(groupKey(row, spec.group))) ?? groups[0]!;
  const nameType = inferIndexType(data, spec.index);

  const tasks: GanttTask[] = data.map((row, i) => {
    const start = toTime(row[spec.start]);
    const end = toTime(row[spec.end]);
    const series = seriesOf(row);
    return {
      key: `t:${i}`,
      row,
      name: formatIndex(row[spec.index], nameType, undefined, locale),
      start,
      end,
      series,
      drawn: start !== null && end !== null && end >= start && !series.hidden,
    };
  });

  const placed = placeTimes(spec.references);
  // Every bar's span, a hidden group's too, so hiding one moves nothing else.
  const times = tasks.flatMap((t) =>
    t.start !== null && t.end !== null && t.end >= t.start ? [t.start, t.end] : [],
  );
  times.push(...placed.flatMap((r) => (r.kind === "line" ? [r.at] : [r.from, r.to])));
  let domain: [number, number] | null = times.length
    ? [Math.min(...times), Math.max(...times)]
    : null;
  // One moment alone, a milestone, gets a day either side to sit in.
  if (domain && domain[0] === domain[1]) domain = [domain[0] - DAY, domain[1] + DAY];

  const format = spec.dateFormat;
  const hours = tasks.some(
    (t) => (t.start !== null && !isMidnight(t.start)) || (t.end !== null && !isMidnight(t.end)),
  );
  const text =
    typeof format === "function"
      ? undefined
      : new Intl.DateTimeFormat(
          chartLocale(locale),
          format ?? (hours ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }),
        );
  const date = (time: number | null) =>
    time === null
      ? "–"
      : typeof format === "function"
        ? format(new Date(time))
        : text!.format(time);

  return {
    tasks,
    groups,
    steps: tasks.filter((t) => t.drawn),
    placed,
    domain,
    date,
    duration: (t) =>
      t.start === null || t.end === null ? "–" : formatDuration(t.start, t.end, locale),
  };
}

/** The table's footnotes: each reference and the time it marks, or "–" where it has none. */
export function ganttFootnotes(
  references: readonly ChartReference[] | undefined,
  date: (time: number | null) => string,
): ChartFootnote[] {
  return (references ?? []).map((reference, i) => ({
    key: `${i}`,
    header: reference.label,
    text: isBand(reference)
      ? `${date(toTime(reference.from))}–${date(toTime(reference.to))}`
      : date(toTime(reference.value)),
  }));
}

/** What the readout and the table call each field. */
export function ganttLabels(spec: Omit<GanttChartSpec, "kind" | "data" | "height">) {
  return {
    group: spec.groupLabel ?? spec.group ?? "",
    start: spec.startLabel ?? "Start",
    end: spec.endLabel ?? "End",
    duration: spec.durationLabel ?? "Duration",
  };
}

function ganttStructure(spec: GanttChartSpec): string {
  // Each reference is a component of its own; moving one is an update, adding one a new structure.
  const placed = placeTimes(spec.references);
  const refs = placed.length
    ? `:refs${placed.map((r) => (r.kind === "band" ? "b" : "l")).join("")}`
    : "";
  return `gantt${refs}`;
}

/** Draws `gantt` specs. */
export const ganttRenderer: ChartRenderer<GanttChartSpec> = {
  structureOf: ganttStructure,
  create: createGantt,
};

/** Ticks on the time axis: as many as fit a narrow chart's labels. */
const TIME_TICKS = 6;

interface GanttBuild {
  layout: GanttLayout;
  bars: GanttBar[];
  marks: Record<string, unknown>;
  parts: PlotPart[];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  /** The groups drawn, which the legend can pick out. */
  shown: ReadonlySet<string>;
  readout(task: GanttTask): ReadoutRow[];
}

function buildGantt(element: HTMLElement, spec: GanttChartSpec): GanttBuild {
  const theme = readChartTheme(element);
  const layout = ganttLayout(spec);
  const labels = ganttLabels(spec);
  const { tasks, domain } = layout;
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const from = domain?.[0] ?? 0;

  // Every task has a row, so a task with no bar is a row with its bar hidden.
  const bars: GanttBar[] = tasks.map((t) => ({
    key: t.key,
    start: t.drawn ? t.start! : from,
    length: t.drawn ? t.end! - t.start! : 0,
    colorVar: t.series.colorVar,
    series: t.series.key,
    drawn: t.drawn,
  }));
  const x = (d: GanttBar) => d.start;

  const { bands, lines, labelRow } = referenceParts(layout.placed, {
    x: x as never,
    horizontal: false,
    theme,
    family,
    widen: 0,
  });
  const ticks = domain ? timeTicks(domain, TIME_TICKS, spec.locale) : undefined;

  const grouped = spec.group !== undefined;
  const readout = (task: GanttTask): ReadoutRow[] => {
    // The task's colour keys its first row; the rest line up beside it.
    const row = (label: string, value: string): ReadoutRow => ({
      label,
      value,
      colorVar: "transparent",
      shape: "rect",
    });
    const rows = [
      ...(grouped ? [row(labels.group, task.series.label)] : []),
      row(labels.start, layout.date(task.start)),
      row(labels.end, layout.date(task.end)),
      row(labels.duration, layout.duration(task)),
    ];
    rows[0] = { ...rows[0]!, colorVar: task.series.colorVar };
    return rows;
  };

  // Stacked category labels each name a row, so all are shown while the rows
  // have room for them (see stackedLabelThinning).
  const taskThinning = stackedLabelThinning(
    tasks.map((task) => task.name),
    (spec.height - 48 - labelRow) / Math.max(tasks.length, 1),
    theme.textSize,
    Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
    `600 ${theme.textSize}px ${family}`,
  );
  return {
    layout,
    bars,
    marks: {
      x,
      id: (d: GanttBar) => d.key,
      lineRow: (d: GanttBar) => d.key,
      lineDuration: (d: GanttBar) => d.length,
      color: (d: GanttBar) => d.colorVar,
      // Each row is the plot's height over the tasks.
      rowHeight: 0,
      alternatingRowColors: false,
      showRowLabels: false,
      // A milestone, or a task too short to see, is a square on its date.
      showEmptySegments: true,
      showEmptySegmentsCorrectPosition: true,
      lineCap: true,
      radius: theme.barRadius,
      maxWidth: CHART_MARKS.barMaxWidth,
    },
    parts: [...bands, ...lines],
    xAxis: {
      tickValues: ticks?.values ?? [],
      tickFormat: (t: number) => ticks?.format(t) ?? "",
      gridLine: spec.grid ?? true,
      tickLine: false,
      domainLine: false,
      tickTextHideOverlapping: true,
      // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
      tickTextAdaptiveSets: true,
    },
    yAxis: {
      tickValues: categoryTicks(tasks.length, taskThinning),
      tickFormat: (i: number) => tasks[Math.round(i)]?.name ?? "",
      // As on horizontal bars: a long task name wraps at a width in ems of the
      // axis labels, instead of Unovis measuring it short and cutting it off.
      tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
      gridLine: false,
      tickLine: false,
      domainLine: false,
      ...taskThinning,
    },
    container: {
      height: spec.height,
      duration: duration(),
      // A reference's label takes a row above the plot; the last tick's label
      // is centred on the plot's right edge, so room is left for its half.
      padding: {
        top: Math.max(theme.space1, labelRow),
        right: theme.space4,
        bottom: theme.space1,
        left: 0,
      },
      // Beside the task names Unovis measured; more beside long ones, which it
      // under-measures (see the bar chart's margin in xy.ts).
      margin: { top: 0, right: 0, bottom: 0, left: theme.space4 },
      // Tasks read top to bottom in the data's order, like a list.
      yDirection: "south",
      xDomain: domain ?? [0, DAY],
      yDomain: [-0.5, Math.max(tasks.length, 1) - 0.5],
    },
    tooltip: spec.tooltip ?? true,
    shown: new Set(layout.groups.filter((g) => !g.hidden).map((g) => g.key)),
    readout,
  };
}

function createGantt(element: HTMLElement, first: GanttChartSpec): ChartInstance<GanttChartSpec> {
  const doc = element.ownerDocument;
  let build = buildGantt(element, first);
  const bars = new GanttBars(build_(build.marks));
  const parts = build.parts.map((p) => p.make(build_(p.config)));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(bars), ...parts],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<GanttBar>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.bars,
    ),
  );

  // The task the keyboard or a pin is showing, which hover leaves alone, and
  // the task the pointer is reading: places in `build.layout.steps`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const steps = () => build.layout.steps;
  const readout = (i: number) => {
    const task = steps()[i]!;
    return readoutElement(doc, task.name, build.readout(task));
  };
  const barOf = (i: number) => bars.barElement(steps()[i]!.key);

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const row = bars.rowAt(event.clientX, event.clientY);
    const task = row === undefined ? undefined : build.layout.tasks[row];
    const at = task ? steps().indexOf(task) : -1;
    const next = at < 0 ? undefined : at;
    if (next === hovered) return;
    hovered = next;
    const el = next === undefined ? undefined : barOf(next);
    if (next !== undefined && el) {
      tooltip.render(readout(next));
      tooltip.placeByElement(el);
    } else {
      tooltip.hide();
    }
    markActive(element, el ?? null);
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    markActive(element, null);
  };
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerleave", onPointerLeave);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? steps().length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = barOf(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      const task = steps()[i]!;
      return readoutText(task.name, build.readout(task));
    },
    stepAt(_target, point) {
      // A click pins the task whose row the pointer is in. Read from the
      // point: a tap moves no pointer first.
      const row = point && bars.rowAt(point.clientX, point.clientY);
      const task = row == null ? undefined : build.layout.tasks[row];
      const at = task ? steps().indexOf(task) : -1;
      return at < 0 ? hovered : at;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: ganttStructure(first),
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildGantt(element, spec);
      bars.setConfig(build_(build.marks));
      build.parts.forEach((p, i) => parts[i]!.setConfig(build_(p.config)));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A task shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.bars as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}

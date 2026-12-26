/**
 * Waterfall charts: how a starting value becomes a final one, a step at a time.
 * Each change is a bar from where the running total stood to where it leaves
 * it; a total is a bar from 0 to the running total; a thin line joins each
 * bar's end to the next bar.
 *
 * The marks are our own XY component (`custom/waterfall.ts`) in one
 * XYContainer, between a category axis and a value axis, with the references
 * and the zero line every XY chart has. Steps sit evenly in the data's order.
 *
 * Increases take the first palette slot and decreases the second: a polarity,
 * shown in two hues as the palette's first pair, never the status colours.
 * Totals are in the neutral "other" grey. The direction of each bar and its
 * signed label say the same thing without colour.
 *
 * The pointer reads a whole step, wherever it is along it; the keyboard steps
 * through them in the table's order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { WaterfallSteps, type WaterfallBar, type WaterfallConnector } from "../custom/waterfall.js";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  niceValueDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { CHART_HEIGHT, CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { placeReferences, referenceValues } from "../references.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar, toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import { waterfallSteps, type WaterfallStep } from "../stats/waterfall.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartDatum,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartValueFormat,
  ChartWaterfallKind,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive, muteAllBut } from "./mark-state.js";
import { referenceParts, zeroLinePart, type PlotPart } from "./reference-parts.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks, stackedLabelThinning } from "./category-labels.js";

/** What a waterfall calls its kinds of step, in the legend, the readout and the table. */
export interface WaterfallLabels {
  increase: string;
  decrease: string;
  total: string;
}

export const WATERFALL_LABELS: WaterfallLabels = {
  increase: "Increase",
  decrease: "Decrease",
  total: "Total",
};

export interface WaterfallChartSpec extends ChartSpecBase {
  kind: "waterfall";
  /** The field each step is named by. */
  index: string;
  /** The field holding each step's change, or a total's value. */
  value: string;
  /**
   * The field that marks a total: a row where it is true draws a bar from 0.
   * With a value, a total sets the running total to it, as an opening balance
   * does; without one, it shows the sum so far.
   */
  total?: string;
  /** The kinds of step whose bars the legend hides: `increase`, `decrease`, `total`. */
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** `vertical` (the default) runs steps across and values up; `horizontal` the other way. */
  orientation?: ChartOrientation;
  /** Fix either end of the value axis; `undefined` leaves that end to the data, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. On by default. */
  grid?: boolean;
  /** Lines and bands to read the data against, each named on the plot and under the table. */
  references?: readonly ChartReference[];
  /** Each step's value past its bar's end. On by default. */
  valueLabels?: boolean;
  /** Names for the kinds of step. */
  labels?: Partial<WaterfallLabels>;
}

/** Each kind's colour: the palette's first pair for the changes, the neutral grey for totals. */
export const WATERFALL_COLORS: Record<ChartWaterfallKind, string> = {
  increase: chartColorVar(1),
  decrease: chartColorVar(2),
  total: chartColorVar("other"),
};

/** Each row's step, worked out once per data and fields: the model's table reads the same. */
export function waterfallLayout(
  data: readonly ChartDatum[],
  value: string,
  total?: string,
): ReturnType<typeof waterfallSteps> {
  return cached(data, `waterfall:${value}:${total ?? ""}`, () =>
    waterfallSteps(
      data.map((row) => ({
        value: toNumber(row[value]),
        total: total ? Boolean(row[total]) : false,
      })),
    ),
  );
}

/** A change written with its sign, "+120" or "−45"; a total as it is. */
export function signedFormat(format?: ChartValueFormat): ChartValueFormat {
  if (typeof format === "function") return (v: number) => (v > 0 ? `+${format(v)}` : format(v));
  return { ...format, signDisplay: "exceptZero" };
}

/** A step's value as the readout, the label and the table write it. */
export function stepValue(
  step: WaterfallStep,
  format: ChartValueFormat | undefined,
  locale: string | undefined,
): string {
  return formatValue(step.value, step.kind === "total" ? format : signedFormat(format), locale);
}

const isHorizontal = (spec: WaterfallChartSpec) => spec.orientation === "horizontal";

/**
 * The narrowest plot a horizontal waterfall is likely drawn in, px: what room
 * for its labels is judged against, since the plot's own width is not known
 * until it is drawn.
 */
const SMALL_PLOT_WIDTH = 240;

function waterfallStructure(spec: WaterfallChartSpec): string {
  // Each reference is a component of its own; moving one is an update, adding
  // one a new structure. The orientation changes the axes' roles.
  const refs = spec.references?.length
    ? `:refs${spec.references.map((r) => ("from" in r ? "b" : "l")).join("")}`
    : "";
  return `waterfall:${isHorizontal(spec) ? "h" : "v"}${refs}`;
}

/** Draws `waterfall` specs. */
export const waterfallRenderer: ChartRenderer<WaterfallChartSpec> = {
  structureOf: waterfallStructure,
  create: createWaterfall,
};

interface WaterfallBuild {
  /** The bars drawn: every step but those of a hidden kind. */
  bars: WaterfallBar[];
  marks: Record<string, unknown>;
  /** The reference bands, the zero line and the reference lines, in drawing order. */
  parts: PlotPart[];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  /** The kinds drawn. */
  shown: ReadonlySet<string>;
  title(row: ChartDatum): string;
  readout(position: number): ReadoutRow[];
}

function buildWaterfall(element: HTMLElement, spec: WaterfallChartSpec): WaterfallBuild {
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const horizontal = isHorizontal(spec);
  const labels = { ...WATERFALL_LABELS, ...spec.labels };
  const hidden = new Set(spec.hidden ?? []);
  const type = inferIndexType(data, spec.index);
  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const labelFont = `600 ${theme.textSize}px ${family}`;

  const { steps, extent } = waterfallLayout(spec.data, spec.value, spec.total);
  // Steps are categories in the data's order, whatever the index holds.
  const placed = placeReferences(spec.references, data, spec.index, "category");
  // The domain is every step's, shown or not, so hiding a kind moves nothing.
  const valueDomain = steps.length
    ? niceValueDomain(
        [{ v: extent[0] }, { v: extent[1] }],
        ["v"],
        { zero: true, include: referenceValues(placed) },
        spec.yDomain,
      )
    : null;
  const ticks = valueDomain ? valueTicks(valueDomain) : undefined;
  const valueTick = axisValueFormatter(
    Math.max(Math.abs(extent[0]), Math.abs(extent[1])),
    ticks ? tickPrecision(ticks, spec.valueFormat) : spec.valueFormat,
    spec.locale,
  );

  const valueLabels = spec.valueLabels ?? true;
  const bars: WaterfallBar[] = steps.flatMap((step, i) =>
    hidden.has(step.kind)
      ? []
      : [
          {
            key: `${i}`,
            position: i,
            start: step.start,
            end: step.end,
            kind: step.kind,
            colorVar: WATERFALL_COLORS[step.kind],
            label: valueLabels ? stepValue(step, spec.valueFormat, spec.locale) : undefined,
            row: data[i]!,
          },
        ],
  );
  // Between every pair of steps, at the running total the first leaves.
  const connectors: WaterfallConnector[] = steps
    .slice(0, -1)
    .map((step, i) => ({ from: i, to: i + 1, value: step.end }));
  const position = (d: WaterfallBar) => d.position;

  const { bands, lines, gutter, labelRow } = referenceParts(placed, {
    x: position as never,
    horizontal,
    theme,
    family,
    // A band on steps covers them whole: half a step either side.
    widen: 0.5,
  });

  // The room labels take past either end of the value axis: a line of text
  // upright, the widest label sideways. A label needs it only when its bar
  // ends too near that end for the label to fit inside the plot, judged on a
  // plot as small as one is likely to be; elsewhere the plot keeps its edge
  // on the axis' end, so a baseline at 0 stays under the bars.
  const room = { up: 0, down: 0 };
  const plotLength = horizontal ? SMALL_PLOT_WIDTH : (spec.height ?? CHART_HEIGHT) - 48;
  for (const bar of bars) {
    if (!bar.label || !valueDomain) continue;
    const size = horizontal ? measureTextWidth(bar.label, labelFont) : theme.textSize;
    const need = Math.ceil(size) + theme.space1;
    const up = bar.kind === "total" ? bar.end >= 0 : bar.end >= bar.start;
    const [min, max] = valueDomain;
    const slack = (Math.abs((up ? max : min) - bar.end) / (max - min || 1)) * plotLength;
    if (slack >= need) continue;
    const side = up ? "up" : "down";
    room[side] = Math.max(room[side], need);
  }
  const baseline = room.down > 0 && valueDomain?.[0] === 0;
  const zero = zeroLinePart(position as never, horizontal ? "x" : "y", valueDomain, baseline);

  // Stacked category labels each name a row, so all are shown while the rows
  // have room for them (see stackedLabelThinning).
  const indexThinning = horizontal
    ? stackedLabelThinning(
        data.map((d) => indexText(d[spec.index])),
        (spec.height - 48) / Math.max(data.length, 1),
        theme.textSize,
        Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
        `600 ${theme.textSize}px ${family}`,
      )
    : SIDE_BY_SIDE_THINNING;
  const indexAxis = {
    tickFormat: (i: number) => indexText(data[Math.round(i)]?.[spec.index]),
    tickValues: categoryTicks(data.length, indexThinning),
    // As on horizontal bars: a long name wraps at a width in ems of the axis
    // labels, instead of Unovis measuring it short and cutting it off.
    ...(horizontal
      ? { tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize) }
      : {}),
    gridLine: false,
    tickLine: false,
    // The axis line is the baseline totals stand on, as a bar chart's is,
    // unless the plot leaves room for labels below 0; the zero line is then.
    domainLine: !baseline,
    ...indexThinning,
  };
  const valueAxis = {
    tickFormat: valueTick,
    numTicks: VALUE_TICKS,
    ...(ticks ? { tickValues: ticks } : {}),
    gridLine: spec.grid ?? true,
    tickLine: false,
    domainLine: false,
  };

  const readout = (i: number): ReadoutRow[] => {
    const step = steps[i]!;
    const own: ReadoutRow = {
      label: labels[step.kind],
      value: stepValue(step, spec.valueFormat, spec.locale),
      colorVar: WATERFALL_COLORS[step.kind],
      shape: "rect",
    };
    // A change also says where it leaves the running total; a total is that.
    if (step.kind === "total") return [own];
    return [
      own,
      {
        label: labels.total,
        value: formatValue(step.end, spec.valueFormat, spec.locale),
        colorVar: "transparent",
        shape: "rect",
      },
    ];
  };

  return {
    bars,
    marks: {
      horizontal,
      connectors,
      barMaxWidth: CHART_MARKS.barMaxWidth,
      barFraction: 1 - CHART_MARKS.groupPadding,
      radius: theme.barRadius,
      labelGap: theme.space1,
      labelFont,
      labelSize: theme.textSize,
    },
    parts: [...bands, zero, ...lines],
    xAxis: horizontal ? valueAxis : indexAxis,
    yAxis: horizontal ? indexAxis : valueAxis,
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for what hangs off its edges: the labels past
      // the bars at either end, the top value label centred on the top
      // gridline, and a reference label's gutter and row.
      padding: horizontal
        ? {
            top: Math.max(theme.space1, labelRow),
            right: Math.max(theme.space4, gutter, room.up),
            bottom: theme.space1,
            left: room.down,
          }
        : {
            top: Math.max(theme.space2, labelRow, room.up),
            right: Math.max(theme.space4, gutter),
            bottom: room.down,
            left: theme.space4,
          },
      // Beside the labels Unovis measured; more beside long step names, which
      // it under-measures (see the bar chart's margin in xy.ts).
      margin: { top: 0, right: 0, bottom: 0, left: horizontal ? theme.space4 : theme.space1 },
      // Steps read top to bottom in the data's order, like a statement.
      yDirection: horizontal ? "south" : "north",
      [horizontal ? "yDomain" : "xDomain"]: [-0.5, Math.max(data.length, 1) - 0.5],
      ...(valueDomain ? { [horizontal ? "xDomain" : "yDomain"]: valueDomain } : {}),
    },
    tooltip: spec.tooltip ?? true,
    shown: new Set((["increase", "decrease", "total"] as const).filter((k) => !hidden.has(k))),
    title: (row) => indexText(row[spec.index]),
    readout,
  };
}

function createWaterfall(
  element: HTMLElement,
  first: WaterfallChartSpec,
): ChartInstance<WaterfallChartSpec> {
  const doc = element.ownerDocument;
  let build = buildWaterfall(element, first);
  const marks = new WaterfallSteps(build_(build.marks));
  const parts = build.parts.map((p) => p.make(build_(p.config)));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(marks), ...parts],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<WaterfallBar>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.bars,
    ),
  );

  // The step the keyboard or a pin is showing, which hover leaves alone, and
  // the step the pointer is reading: places in `build.bars`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => {
    const bar = build.bars[i]!;
    return readoutElement(doc, build.title(bar.row), build.readout(bar.position));
  };
  const place = (i: number | undefined) =>
    i === undefined ? undefined : marks.stepElement(build.bars[i]!.position);

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const position = marks.stepAt(event.clientX, event.clientY);
    const i = position === undefined ? -1 : build.bars.findIndex((b) => b.position === position);
    const next = i < 0 ? undefined : i;
    if (next === hovered) return;
    hovered = next;
    const el = place(next);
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
      return tooltip ? build.bars.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = place(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      const bar = build.bars[i]!;
      return readoutText(build.title(bar.row), build.readout(bar.position));
    },
    stepAt(_target, point) {
      // A click pins the step the pointer is reading, wherever along it.
      // Read from the point: a tap moves no pointer first.
      const position = point && marks.stepAt(point.clientX, point.clientY);
      const i = position == null ? -1 : build.bars.findIndex((b) => b.position === position);
      return i < 0 ? hovered : i;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: waterfallStructure(first),
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildWaterfall(element, spec);
      marks.setConfig(build_(build.marks));
      build.parts.forEach((p, i) => parts[i]!.setConfig(build_(p.config)));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A step shown before is shown again by the driver once this returns.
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

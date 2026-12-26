/**
 * Dot charts: a row per category, and a dot on the value axis for each
 * series' value in it. Lollipops put each dot on a stem from zero; dumbbells
 * join a row's dots with a bar from the least to the most.
 *
 * The marks are our own XY component (`custom/dots.ts`) in one XYContainer,
 * between a category axis and a value axis, with the references and the zero
 * line every XY chart has. Rows sit evenly in the data's order, so an index of
 * dates is written as dates but spaced as categories.
 *
 * The pointer reads a whole row, wherever it is along it: a dot is small, and
 * a row's dots are read against each other. The keyboard steps through the
 * rows in the table's order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";

import { DotRows, type DotRow } from "../custom/dots.js";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceValueDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { placeReferences, referenceValues } from "../references.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { resolveSeries, toNumber, visibleSeries } from "../series.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartDatum,
  ChartDotVariant,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartSeries,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive, muteAllBut } from "./mark-state.js";
import { referenceParts, zeroLinePart, type PlotPart } from "./reference-parts.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks, stackedLabelThinning } from "./category-labels.js";

export interface DotChartSpec extends ChartSpecBase {
  kind: "dot";
  index: string;
  series: readonly ChartSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** How each value is marked. Default `dot`. */
  variant?: ChartDotVariant;
  /** `horizontal` (the default) runs values across and rows down; `vertical` the other way. */
  orientation?: ChartOrientation;
  /** Fix either end of the value axis; `undefined` leaves that end to the data, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis, and a guide along each row of a dot plot. On by default. */
  grid?: boolean;
  /** Lines and bands to read the data against, each named on the plot and under the table. */
  references?: readonly ChartReference[];
}

const variantOf = (spec: DotChartSpec) => spec.variant ?? "dot";
const isHorizontal = (spec: DotChartSpec) => (spec.orientation ?? "horizontal") === "horizontal";

function dotStructure(spec: DotChartSpec): string {
  // Each reference is a component of its own; moving one is an update, adding
  // one a new structure. The variant and orientation change the axes' roles.
  const refs = spec.references?.length
    ? `:refs${spec.references.map((r) => ("from" in r ? "b" : "l")).join("")}`
    : "";
  return `dot:${variantOf(spec)}:${isHorizontal(spec) ? "h" : "v"}${refs}`;
}

/** Draws `dot` specs. */
export const dotRenderer: ChartRenderer<DotChartSpec> = {
  structureOf: dotStructure,
  create: createDot,
};

interface DotBuild {
  rows: DotRow[];
  marks: Record<string, unknown>;
  /** The reference bands, the zero line and the reference lines, in drawing order. */
  parts: PlotPart[];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  /** The series drawn, by key. */
  shown: ReadonlySet<string>;
  title(row: ChartDatum): string;
  readout(row: ChartDatum): ReadoutRow[];
}

function buildDot(element: HTMLElement, spec: DotChartSpec): DotBuild {
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const variant = variantOf(spec);
  const horizontal = isHorizontal(spec);
  const series = visibleSeries(resolveSeries(spec.series, spec.hidden));
  const keys = series.map((s) => s.key);
  const type = inferIndexType(data, spec.index);
  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";

  // Rows are categories in the data's order, whatever the index holds.
  const placed = placeReferences(spec.references, data, spec.index, "category");
  // A lollipop's stems grow from zero, so zero is in its domain; a dot or a
  // dumbbell is read by position alone, so its axis need not reach zero.
  const valueDomain = niceValueDomain(
    data,
    keys,
    { zero: variant === "lollipop", include: referenceValues(placed) },
    spec.yDomain,
  );
  const ticks = valueDomain ? valueTicks(valueDomain) : undefined;
  const valueTick = axisValueFormatter(
    maxAbsValue(data, keys, false),
    ticks ? tickPrecision(ticks, spec.valueFormat) : spec.valueFormat,
    spec.locale,
  );
  // A value past a fixed end of the axis is not drawn.
  const inside = (v: number) => !valueDomain || (v >= valueDomain[0] && v <= valueDomain[1]);
  const baseline = valueDomain ? Math.min(Math.max(0, valueDomain[0]), valueDomain[1]) : 0;

  const rows: DotRow[] = data.map((row, i) => ({
    key: `${i}`,
    position: i,
    row,
    values: series.flatMap((s) => {
      const value = toNumber(row[s.key]);
      return value === null || !inside(value) ? [] : [{ key: s.key, value, colorVar: s.colorVar }];
    }),
  }));
  const position = (d: DotRow) => d.position;

  const { bands, lines, gutter, labelRow } = referenceParts(placed, {
    x: position as never,
    horizontal,
    theme,
    family,
    // A band on rows covers them whole: half a step either side.
    widen: 0.5,
  });
  const zero = zeroLinePart(position as never, horizontal ? "x" : "y", valueDomain);

  const grid = spec.grid ?? true;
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
    // As on horizontal bars: a long category wraps at a width in ems of the
    // axis labels, instead of Unovis measuring it short and cutting it off.
    ...(horizontal
      ? { tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize) }
      : {}),
    // A dot plot's rows each get a guide to read across by; a lollipop's
    // baseline is the axis line, as a bar chart's is.
    gridLine: variant === "dot" && grid,
    tickLine: false,
    domainLine: variant === "lollipop",
    ...indexThinning,
  };
  const valueAxis = {
    tickFormat: valueTick,
    numTicks: VALUE_TICKS,
    ...(ticks ? { tickValues: ticks } : {}),
    gridLine: grid,
    tickLine: false,
    domainLine: false,
  };

  // A dot on either end of the value axis reaches half its width past it.
  const edge = Math.ceil(CHART_MARKS.scatterPointSize / 2) + 1;
  const readout = (row: ChartDatum): ReadoutRow[] =>
    series.map((s) => ({
      label: s.label,
      value: formatValue(toNumber(row[s.key]), s.format ?? spec.valueFormat, spec.locale),
      colorVar: s.colorVar,
      shape: "point",
    }));
  return {
    rows,
    marks: {
      variant,
      horizontal,
      slots: keys,
      baseline,
      dotSize: CHART_MARKS.scatterPointSize,
      stemWidth: CHART_MARKS.lineWidth,
      connectorWidth: CHART_MARKS.dumbbellWidth,
    },
    parts: [...bands, zero, ...lines],
    xAxis: horizontal ? valueAxis : indexAxis,
    yAxis: horizontal ? indexAxis : valueAxis,
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for what hangs off its edges: a dot on the value
      // axis' ends, the top value label centred on the top gridline, and a
      // reference label's gutter and row.
      padding: horizontal
        ? {
            top: Math.max(theme.space1, labelRow),
            right: Math.max(theme.space4, gutter, edge),
            bottom: theme.space1,
            // A lollipop's stems start on the axis line, so nothing hangs
            // past it there (as `bottom` for upright ones).
            left: variant === "lollipop" ? 0 : edge,
          }
        : {
            top: Math.max(theme.space2, labelRow, edge),
            right: Math.max(theme.space4, gutter),
            bottom: variant === "lollipop" ? 0 : edge,
            left: theme.space4,
          },
      // Beside the labels Unovis measured; more beside long category labels,
      // which it under-measures (see the bar chart's margin in xy.ts).
      margin: { top: 0, right: 0, bottom: 0, left: horizontal ? theme.space4 : theme.space1 },
      // Rows read top to bottom in the data's order, like a list.
      yDirection: horizontal ? "south" : "north",
      [horizontal ? "yDomain" : "xDomain"]: [-0.5, Math.max(data.length, 1) - 0.5],
      ...(valueDomain ? { [horizontal ? "xDomain" : "yDomain"]: valueDomain } : {}),
    },
    tooltip: spec.tooltip ?? true,
    shown: new Set(keys),
    title: (row) => indexText(row[spec.index]),
    readout,
  };
}

function createDot(element: HTMLElement, first: DotChartSpec): ChartInstance<DotChartSpec> {
  const doc = element.ownerDocument;
  let build = buildDot(element, first);
  const dots = new DotRows(build_(build.marks));
  const parts = build.parts.map((p) => p.make(build_(p.config)));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(dots), ...parts],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<DotRow>(element, { ...containerConfig(), ...FIRST_FRAME } as never, build.rows),
  );

  // The step the keyboard or a pin is showing, which hover leaves alone, and
  // the row the pointer is reading.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => {
    const row = build.rows[i]!.row;
    return readoutElement(doc, build.title(row), build.readout(row));
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const i = dots.rowAt(event.clientX, event.clientY);
    if (i === hovered) return;
    hovered = i;
    const el = i === undefined ? undefined : dots.rowElement(i);
    if (i !== undefined && el) {
      tooltip.render(readout(i));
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
      return tooltip ? build.rows.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = dots.rowElement(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      const row = build.rows[i]!.row;
      return readoutText(build.title(row), build.readout(row));
    },
    stepAt(_target, point) {
      // A click pins the row the pointer is reading, which need not be a dot.
      // Read from the point: a tap moves no pointer first.
      return point ? (dots.rowAt(point.clientX, point.clientY) ?? hovered) : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: dotStructure(first),
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildDot(element, spec);
      dots.setConfig(build_(build.marks));
      build.parts.forEach((p, i) => parts[i]!.setConfig(build_(p.config)));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A step shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.rows as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}

/**
 * Line, area and bar charts: one XYContainer with value and index axes, a
 * crosshair readout for lines and areas, and bar-by-bar readouts for bars.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Line } from "@unovis/ts/components/line";
import { Area } from "@unovis/ts/components/area";
import { GroupedBar } from "@unovis/ts/components/grouped-bar";
import { StackedBar } from "@unovis/ts/components/stacked-bar";
import { Axis } from "@unovis/ts/components/axis";
import { Crosshair } from "@unovis/ts/components/crosshair";
import { Plotband } from "@unovis/ts/components/plotband";
import { Plotline } from "@unovis/ts/components/plotline";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import type { Orientation } from "@unovis/ts/types/position";

import {
  axisValueFormatter,
  formatIndex,
  formatRange,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceDomain,
  niceValueDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import {
  LabelledGroupedBar,
  LabelledStackedBar,
  type BarValueLabels,
} from "../custom/bar-labels.js";
import { MarkedLine, type LineBand, type LineMarks } from "../custom/line-marks.js";
import { divergingSeries } from "../scales.js";
import { stackSeries } from "../stats/stack.js";
import { CHART_CLASS } from "../frame.js";
import { CHART_MARKS } from "../marks.js";
import { readChartTheme } from "../theme.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { placeReferences, referenceValues, type PlacedReference } from "../references.js";
import {
  bandsBySeries,
  chartColorVar,
  resolveSeries,
  seriesBandLabel,
  toNumber,
  visibleSeries,
  windowRows,
  type ResolvedSeries,
} from "../series.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import type {
  ChartAreaLayout,
  ChartBarLayout,
  ChartCurve,
  ChartDatum,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartSeries,
  ChartSeriesBand,
  ChartValueFormat,
} from "../types.js";
import {
  build_,
  CURVES,
  duration,
  FIRST_FRAME,
  holder,
  indexAccessor,
  part,
  type ChartSpecBase,
  type UnovisPart,
} from "./shared.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteAllBut, SERIES_KEY_ATTR } from "./mark-state.js";

export interface XYChartSpec extends ChartSpecBase {
  kind: "line" | "area" | "bar";
  index: string;
  series: readonly ChartSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  curve?: ChartCurve;
  /** A bar chart's layout, or an area chart's (`ChartBarLayout`, `ChartAreaLayout`). */
  layout?: ChartBarLayout | ChartAreaLayout;
  orientation?: ChartOrientation;
  /** A bar chart names each bar's value at its end, or each stack's total at the stack's. */
  valueLabels?: boolean;
  /** Fix either end of the value axis; `undefined` leaves that end to the data, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. On by default. */
  grid?: boolean;
  /** Lines and bands to read the data against, each named on the plot and under the table. */
  references?: readonly ChartReference[];
  /** A line chart marks every value with a dot. */
  points?: boolean;
  /** A line chart names each series, with its last value, beside its last point. */
  endLabels?: boolean;
  /** Runs the value axis downwards, so the least is at the top: a rank, 1 first. Not on horizontal bars. */
  yReverse?: boolean;
  /** Draws only the last `window` rows, so a live chart keeps a fixed span as rows arrive. */
  window?: number;
  /** A line chart's ranges around its lines, each a tint of its series' colour (`ChartSeriesBand`). */
  bands?: readonly ChartSeriesBand[];
}

function xyStructure(spec: XYChartSpec): string {
  const visible = visibleSeries(resolveSeries(spec.series, spec.hidden)).length;
  const layout = layoutOf(spec);
  const shape =
    spec.kind === "bar"
      ? `${layout}:${spec.orientation ?? "vertical"}`
      : spec.kind === "area"
        ? layout
        : "";
  // Overlapping areas draw one wash per visible series, so the count is
  // structure there; stacked ones are one component whatever the count.
  const count = layout === "overlap" ? `:${visible}` : "";
  // Each reference is a component of its own; moving one is an update, adding
  // one a new structure.
  const refs = spec.references?.length
    ? `:refs${spec.references.map((r) => ("from" in r ? "b" : "l")).join("")}`
    : "";
  return `${spec.kind}:${shape}:${inferIndexType(spec.data, spec.index)}${count}${refs}`;
}

/** Draws `line`, `area` and `bar` specs. */
export const xyRenderer: ChartRenderer<XYChartSpec> = {
  structureOf: xyStructure,
  create: createXY,
};

interface XYBuild {
  structure: string;
  data: ChartDatum[];
  /** Where a row sits on the index axis, in the axis' own units. */
  x: (d: ChartDatum) => number;
  /** A row's readout: its index, and its series' values. */
  title: (d: ChartDatum) => string;
  rows: (d: ChartDatum) => ReadoutRow[];
  /** The class on each bar group, which holds a row's bars. */
  barGroup?: string;
  /** The series drawn, by key. */
  shown: ReadonlySet<string>;
  container: Record<string, unknown>;
  /**
   * Every component inside the plot, in drawing order: the marks, then over
   * them the reference bands' tint, the zero line and the reference lines.
   */
  components: Array<{ make: (config: never) => UnovisPart; config: Record<string, unknown> }>;
  xAxis: Record<string, unknown>;
  /** None on a stream, whose baseline moves: its values read only from the readout. */
  yAxis?: Record<string, unknown>;
  crosshair?: Record<string, unknown>;
  tooltip?: Record<string, unknown>;
}

/** A layout, settled for its kind: bars and areas take their default, a line has none. */
type XYLayout = ChartBarLayout | ChartAreaLayout | "none";

function layoutOf(spec: XYChartSpec): XYLayout {
  const { layout } = spec;
  if (spec.kind === "bar") {
    return layout === "stacked" || layout === "expanded" || layout === "diverging"
      ? layout
      : "grouped";
  }
  if (spec.kind === "area") {
    return layout === "stacked" || layout === "expanded" || layout === "stream"
      ? layout
      : "overlap";
  }
  return "none";
}

/** The layouts that stack one series on another. */
const stacks = (layout: XYLayout) =>
  layout === "stacked" || layout === "expanded" || layout === "diverging" || layout === "stream";

type Accessor = (d: ChartDatum, i: number) => number | undefined;

/**
 * Where a stacking layout puts each series: the accessors Unovis stacks, in
 * stacking order (bottom first), the baseline the stack starts from, and the
 * extent the stacks reach. Unovis stacks positive values up from the baseline
 * and negative ones down, so each layout is only what it hands Unovis:
 *
 * - `stacked`: the values, from 0.
 * - `expanded`: each value as its share of the row's total (of the values'
 *   sizes, so a negative value takes its share below 0).
 * - `diverging`: the values, from a baseline that puts the first half of the
 *   series below 0, a middle series half on each side. Where each series
 *   sits is by its place among all of them, hidden ones too, so hiding one
 *   never moves the others across 0.
 * - `stream`: d3's wiggle offset, which moves the baseline to keep the bands
 *   flat, with the series that peak earliest in the middle.
 */
interface Stack {
  order: ResolvedSeries[];
  y: Accessor[];
  baseline?: Accessor;
  extent: readonly [number, number] | null;
  /** A value's share of its row, for the expanded layout's readout. */
  share?: (d: ChartDatum, value: number) => number;
}

function stackOf(
  layout: XYLayout,
  data: readonly ChartDatum[],
  series: readonly ResolvedSeries[],
  all: readonly ResolvedSeries[],
): Stack {
  const value = (d: ChartDatum, s: ChartSeries) => toNumber(d[s.key]);
  const raw =
    (s: ChartSeries): Accessor =>
    (d) =>
      value(d, s) ?? undefined;
  /** Each row's lowest and highest point, up from `base` and down from it. */
  const extentFrom = (sizes: (d: ChartDatum, s: ChartSeries) => number | null, base: Accessor) => {
    let min = Infinity;
    let max = -Infinity;
    data.forEach((d, i) => {
      let up = 0;
      let down = 0;
      for (const s of series) {
        const v = sizes(d, s);
        if (v === null) continue;
        if (v >= 0) up += v;
        else down += v;
      }
      const b = base(d, i) ?? 0;
      min = Math.min(min, b + down);
      max = Math.max(max, b + up);
    });
    return Number.isFinite(min) ? ([min, max] as const) : null;
  };

  if (layout === "stream") {
    const layout = stackSeries(
      data,
      series.map((s) => s.key),
      { offset: "wiggle", order: "insideOut" },
    );
    const order = layout.order.map((key) => series.find((s) => s.key === key)!);
    const bottom = layout.layers.find((l) => l.key === layout.order[0]);
    return {
      order,
      y: order.map(raw),
      baseline: (_, i) => bottom?.bands[i]?.[0] ?? 0,
      extent: layout.extent,
    };
  }
  if (layout === "expanded") {
    const totals = new Map(
      data.map((d) => [d, series.reduce((t, s) => t + Math.abs(value(d, s) ?? 0), 0)]),
    );
    const share = (d: ChartDatum, v: number) => {
      const total = totals.get(d) ?? 0;
      return total ? v / total : 0;
    };
    const shareOf = (d: ChartDatum, s: ChartSeries) => {
      const v = value(d, s);
      return v === null ? null : share(d, v);
    };
    return {
      order: [...series],
      y: series.map((s) => (d) => shareOf(d, s) ?? undefined),
      extent: extentFrom(shareOf, () => 0),
      share,
    };
  }
  if (layout === "diverging") {
    const middle = (all.length - 1) / 2;
    const below = (d: ChartDatum) =>
      all.reduce(
        (t, s, i) =>
          s.hidden || i > middle ? t : t + (i === middle ? 0.5 : 1) * (value(d, s) ?? 0),
        0,
      );
    const baseline: Accessor = (d) => -below(d);
    return {
      order: [...series],
      y: series.map(raw),
      baseline,
      extent: extentFrom(value, baseline),
    };
  }
  return { order: [...series], y: series.map(raw), extent: null };
}

function buildXY(element: HTMLElement, spec: XYChartSpec): XYBuild {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const data = [...windowRows(spec.data, spec.window)];
  const layout = layoutOf(spec);
  const resolved = resolveSeries(spec.series, spec.hidden);
  const all = layout === "diverging" ? divergingSeries(resolved) : resolved;
  const series = visibleSeries(all);
  const keys = series.map((s) => s.key);
  const type = inferIndexType(data, spec.index);
  const x = indexAccessor(type, spec.index, data);
  const ys = series.map((s) => (d: ChartDatum) => toNumber(d[s.key]) ?? undefined);
  const color = (_: unknown, i: number) => series[i]?.colorVar ?? chartColorVar("other");
  const horizontal = spec.kind === "bar" && spec.orientation === "horizontal";
  const stack = stacks(layout) ? stackOf(layout, data, series, all) : undefined;
  /** Solid bands, a square in the legend and the readout: bars, and stacked areas. */
  const solid = spec.kind === "bar" || (spec.kind === "area" && stack !== undefined);
  const family = doc.defaultView?.getComputedStyle(element).fontFamily ?? "sans-serif";
  const labelFont = `600 ${theme.captionSize}px ${family}`;
  // A line's ranges, one per series at most, shown and hidden with it.
  const bandOf = bandsBySeries(spec.kind === "line" ? spec.bands : undefined);
  const seriesBands = series.map((s) => bandOf.get(s.key));
  const bandBounds = (d: ChartDatum, band: ChartSeriesBand) =>
    [toNumber(d[band.lower]), toNumber(d[band.upper])] as const;
  const bandValues = seriesBands.flatMap((band) =>
    band ? data.flatMap((d) => bandBounds(d, band).filter((v): v is number => v !== null)) : [],
  );

  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const indexTick =
    type === "category"
      ? (i: number) => indexText(data[Math.round(i)]?.[spec.index])
      : type === "date"
        ? (v: number) => indexText(new Date(v))
        : (v: number) => indexText(v);

  const placed = placeReferences(spec.references, data, spec.index, type);
  // The value axis' domain. Bars and area washes grow from zero, so zero is in
  // their domain; a line's need not be. A reference on the value axis is in it
  // too, so a target above every mark is still drawn. A stream has no value
  // axis, and fills the plot; a diverging stack is even either side of zero, so
  // the two sides compare at a glance.
  let valueDomain: [number, number] | null;
  if (layout === "stream") {
    valueDomain = stack?.extent && stack.extent[1] > stack.extent[0] ? [...stack.extent] : null;
  } else if (layout === "expanded" || layout === "diverging") {
    let [min, max] = stack?.extent ?? [0, 0];
    for (const v of referenceValues(placed)) {
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
    if (layout === "diverging") max = -(min = -Math.max(Math.abs(min), Math.abs(max)));
    valueDomain = niceDomain(Math.min(min, 0), Math.max(max, 0), spec.yDomain);
  } else {
    valueDomain = niceValueDomain(
      data,
      keys,
      {
        stacked: layout === "stacked",
        zero: spec.kind !== "line",
        include: [...referenceValues(placed), ...bandValues],
      },
      spec.yDomain,
    );
  }
  // The ticks the domain was rounded to, given outright, so the gridlines are
  // the labelled ticks and nothing between them; and written with as many
  // digits as it takes to tell them apart. Shares are written as percentages,
  // and a diverging axis counts away from zero both ways.
  const ticks = valueDomain ? valueTicks(valueDomain) : undefined;
  const tickFormat: ChartValueFormat | undefined =
    layout === "expanded" ? { style: "percent" } : spec.valueFormat;
  const writeTick = axisValueFormatter(
    layout === "expanded" || layout === "diverging"
      ? Math.max(...(valueDomain ?? [0]).map(Math.abs))
      : maxAbsValue(data, keys, layout === "stacked"),
    ticks ? tickPrecision(ticks, tickFormat) : tickFormat,
    spec.locale,
  );
  const valueTick = layout === "diverging" ? (v: number) => writeTick(Math.abs(v)) : writeTick;

  const indexAxis = {
    tickFormat: indexTick,
    // Without a width Unovis caps a y axis' labels at a fifth of the chart's
    // width while it sizes the margin, then draws them at full width, so on a
    // horizontal bar chart a long category ("North America") is measured short
    // and drawn cut off. Labels wider than this wrap instead.
    // In ems of the axis labels, so a larger type scale wraps at the same word.
    ...(horizontal
      ? { tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.captionSize) }
      : {}),
    ...(type === "category" ? { tickValues: data.map((_, i) => i) } : { numTicks: 6 }),
    gridLine: false,
    tickLine: false,
    domainLine: true,
    tickTextHideOverlapping: true,
  };
  const valueAxis =
    layout === "stream"
      ? undefined
      : {
          tickFormat: valueTick,
          numTicks: VALUE_TICKS,
          gridLine: spec.grid ?? true,
          tickLine: false,
          domainLine: false,
          ...(ticks ? { tickValues: ticks } : {}),
        };

  const marks: XYBuild["components"] = [];
  // Keyed by series, so a series shown again comes back as itself, not by
  // taking over its neighbour's line, and each mark carries its series' key
  // (`unovis-series-key`), which the legend's highlight reads.
  const colorKeys = keys;
  const curveType = CURVES[spec.curve ?? "monotone"];
  const line = { x, y: ys, color, colorKeys, lineWidth: CHART_MARKS.lineWidth, curveType };
  if (spec.kind === "line") {
    const lineMarks: LineMarks = {
      keys,
      colors: series.map((s) => s.colorVar),
      points: spec.points,
      endLabels: spec.endLabels
        ? {
            name: (j) => series[j]?.label ?? "",
            value: (v, j) => formatValue(v, series[j]?.format ?? spec.valueFormat, spec.locale),
            gap: theme.space1,
            spacing: Math.ceil(theme.captionSize * 1.4),
          }
        : undefined,
      bands: seriesBands.map(
        (band): LineBand | undefined =>
          band && {
            lower: (d) => toNumber(d[band.lower]),
            upper: (d) => toNumber(d[band.upper]),
          },
      ),
    };
    marks.push({ make: (c) => part(new MarkedLine(c)), config: { ...line, marks: lineMarks } });
  } else if (spec.kind === "area" && stack) {
    // One Area holding every series, which Unovis stacks: solid bands with a
    // 2px gap in the surface colour between them (vis.css), as stacked bars
    // have. A wash would mix each band with the one behind it, and the
    // bands' edges are their own, so there is no line over them.
    marks.push({
      make: (c) => {
        const area = new Area(c) as unknown as { element: Element };
        area.element.classList.add(CHART_CLASS.solidArea);
        return part(area);
      },
      config: {
        x,
        y: stack.y,
        baseline: stack.baseline,
        color: (_: unknown, i: number) => stack.order[i]?.colorVar,
        colorKeys: stack.order.map((s) => s.key),
        opacity: 1,
        curveType,
      },
    });
  } else if (spec.kind === "area") {
    // One wash per series, each from the baseline, so they overlap rather than
    // stack: Unovis' Area stacks when given several accessors. The lines draw
    // over every wash, so each series' edge stays crisp where washes cross.
    series.forEach((s, i) => {
      marks.push({
        make: (c) => part(new Area(c)),
        config: {
          x,
          y: ys[i],
          color: () => s.colorVar,
          colorKeys: [s.key],
          opacity: CHART_MARKS.areaOpacity,
          curveType,
        },
      });
    });
    marks.push({ make: (c) => part(new Line(c)), config: line });
  } else {
    const valueLabels: BarValueLabels | undefined =
      spec.valueLabels && (layout === "grouped" || layout === "stacked")
        ? {
            text: (v, i) => formatValue(v, series[i]?.format ?? spec.valueFormat, spec.locale),
            font: labelFont,
            size: theme.captionSize,
            gap: theme.space1,
            keys: layout === "grouped" ? keys : undefined,
          }
        : undefined;
    const bar = {
      x,
      y: stack ? stack.y : ys,
      color,
      colorKeys,
      barMaxWidth: CHART_MARKS.barMaxWidth,
      roundedCorners: theme.barRadius,
      orientation: (horizontal ? "horizontal" : "vertical") as `${Orientation}`,
      valueLabels,
    };
    if (stack)
      marks.push({
        make: (c) => part(new LabelledStackedBar(c)),
        config: { ...bar, baseline: stack.baseline },
      });
    else
      marks.push({
        make: (c) => part(new LabelledGroupedBar(c)),
        config: {
          ...bar,
          groupPadding: CHART_MARKS.groupPadding,
          // GroupedBar caps groups, not bars, so the group is capped at a full
          // bar per series. Bars in a group touch, and the 2px surface stroke
          // (vis.css) draws the gap between them, as it does between stacked
          // segments.
          groupMaxWidth: CHART_MARKS.barMaxWidth * Math.max(1, series.length),
          barPadding: 0,
        },
      });
  }

  // The room value labels take past the bars' ends, on the positive side and
  // the negative one: a line of text upright, the widest label sideways.
  const room = { up: 0, down: 0 };
  if (spec.kind === "bar" && spec.valueLabels && (layout === "grouped" || layout === "stacked")) {
    const values = data.flatMap((d) => {
      const vs = series.map((s) => toNumber(d[s.key])).filter((v): v is number => v !== null);
      if (layout === "grouped") return vs.map((v, i) => [v, i] as const);
      return vs.length ? [[vs.reduce((t, v) => t + v, 0), -1] as const] : [];
    });
    for (const [v, i] of values) {
      const text = formatValue(v, series[i]?.format ?? spec.valueFormat, spec.locale);
      const size = horizontal ? measureTextWidth(text, labelFont) : theme.captionSize;
      const side = v < 0 ? "down" : "up";
      room[side] = Math.max(room[side], Math.ceil(size) + theme.space1);
    }
  }
  // The room end labels take right of the lines: the dot, a gap, the widest
  // name and value, and the halo. A reference named in the gutter moves past
  // them.
  let endRoom = 0;
  // A dot, or a label centred on a value at either end of the axis, reaches
  // past the plot's edge by half its height; the plot leaves that much room.
  const edge =
    spec.kind !== "line"
      ? 0
      : spec.endLabels
        ? Math.ceil(theme.captionSize * 0.7)
        : spec.points
          ? CHART_MARKS.pointRadius + 1
          : 0;
  if (spec.kind === "line" && spec.endLabels) {
    const nameFont = `${theme.captionSize}px ${family}`;
    for (const s of series) {
      let last: number | null = null;
      for (let i = data.length - 1; i >= 0 && last === null; i--) last = toNumber(data[i]![s.key]);
      if (last === null) continue;
      const value = formatValue(last, s.format ?? spec.valueFormat, spec.locale);
      const text =
        measureTextWidth(s.label, nameFont) + theme.space1 + measureTextWidth(value, labelFont);
      endRoom = Math.max(
        endRoom,
        Math.ceil(CHART_MARKS.pointRadius + theme.space1 + text + theme.space1),
      );
    }
  }

  const showTooltip = spec.tooltip ?? true;
  const readoutRows = (d: ChartDatum, only?: ResolvedSeries): ReadoutRow[] =>
    (only ? [only] : series).flatMap((s) => {
      const v = toNumber(d[s.key]);
      const text = formatValue(v, s.format ?? spec.valueFormat, spec.locale);
      const share =
        stack?.share && v !== null
          ? formatValue(stack.share(d, v), { style: "percent" }, spec.locale)
          : "";
      const row: ReadoutRow = {
        label: s.label,
        value: share ? `${text} (${share})` : text,
        colorVar: s.colorVar,
        shape: solid ? "rect" : "line",
      };
      // A series' range follows it, where the row has one: keyed as a span.
      const band = bandOf.get(s.key);
      const [lower, upper] = band ? bandBounds(d, band) : [null, null];
      if (!band || lower === null || upper === null) return [row];
      const span = formatRange(lower, upper, s.format ?? spec.valueFormat, spec.locale);
      return [row, { ...row, label: seriesBandLabel(band, s), value: span, shape: "rect" }];
    });

  let crosshair: XYBuild["crosshair"];
  let tooltip: XYBuild["tooltip"];
  const grouped = layout === "grouped";
  const barGroup = grouped ? GroupedBar.selectors.barGroup : StackedBar.selectors.barGroup;
  if (showTooltip && spec.kind !== "bar") {
    // The crosshair finds the x; the readout lists every series there, so the
    // pointer never has to land on a 2px line to read a value. Its own
    // accessors, so it reads the series and nothing else: given none, it takes
    // every component's, the references' and each area's wash too, and draws a
    // marker for each. On stacked bands, a marker sits on each band's top.
    crosshair = {
      template: (d: ChartDatum) => readoutElement(doc, indexText(d[spec.index]), readoutRows(d)),
      x,
      ...(stack
        ? {
            yStacked: stack.y,
            baseline: stack.baseline,
            color: (_: unknown, i: number) => stack.order[i]?.colorVar,
          }
        : { y: ys, color }),
      snapToData: true,
    };
  } else if (showTooltip) {
    const barClass = grouped ? GroupedBar.selectors.bar : StackedBar.selectors.bar;
    tooltip = {
      triggers: {
        [barClass]: (d: ChartDatum | StackedBarRecord, i: number, els: Element[]) => {
          // A stacked bar is bound to a record of its own, holding its row.
          const row = grouped ? (d as ChartDatum) : (d as StackedBarRecord).datum;
          const s = seriesOf(els[i], series);
          return s ? readoutElement(doc, indexText(row[spec.index]), readoutRows(row, s)) : null;
        },
      },
    };
  }

  const valueAxisName = horizontal ? "x" : "y";
  const indexAxisName = horizontal ? "y" : "x";
  // References sit in the plot, but their labels never sit on the data: a
  // level line's or band's label goes in a gutter on the right, an upright
  // one's in a row above the plot, both padding Unovis' scales leave empty.
  // Each is there only when a reference needs it.
  const axisOf = (r: PlacedReference) => (r.axis === "value" ? valueAxisName : indexAxisName);
  const widest = Math.max(
    0,
    ...placed
      .filter((r) => axisOf(r) === "y")
      .map((r) => measureTextWidth(r.label, `${theme.captionSize}px ${family}`)),
  );
  const gutter = widest ? Math.ceil(widest) + theme.space2 : 0;
  const labelRow = placed.some((r) => axisOf(r) === "x")
    ? Math.ceil(theme.captionSize * 1.25) + theme.space1 + theme.space2
    : 0;
  const reference = {
    x,
    excludeFromDomainCalculation: true,
    labelSize: theme.captionSize,
    labelColor: "var(--color-content-secondary)",
    labelOffsetX: theme.space1,
    labelOffsetY: theme.space1,
  };
  /** A reference's component, marked so the stylesheet can style it (vis.css). */
  const referencePart = (Kind: typeof Plotline | typeof Plotband) => (config: never) => {
    const component = new Kind(config) as unknown as { element: Element };
    component.element.classList.add(CHART_CLASS.reference);
    return part(component);
  };
  // A band on categories covers its rows' bars whole: half a step either side
  // of the first and last. A line or an area's point sits on the row itself.
  const widen = spec.kind === "bar" && type === "category" ? 0.5 : 0;
  // Drawn over the marks as a faint tint of the text colour, not under them in
  // a grey: the 2px surface-coloured gap between bars would otherwise outline
  // every bar inside the band. Over the marks, the gaps take the same tint.
  const bands = placed.flatMap((r) =>
    r.kind === "band"
      ? [
          {
            make: referencePart(Plotband),
            config: {
              ...reference,
              axis: axisOf(r),
              from: r.axis === "index" ? r.from - widen : r.from,
              to: r.axis === "index" ? r.to + widen : r.to,
              color: "var(--chart-band)",
              labelText: r.label,
              labelPosition: axisOf(r) === "y" ? "right-inside" : "top-left-inside",
            },
          },
        ]
      : [],
  );
  const lines = placed.flatMap((r) =>
    r.kind === "line"
      ? [
          {
            make: referencePart(Plotline),
            config: {
              ...reference,
              axis: axisOf(r),
              value: r.at,
              color: "var(--color-chart-axis)",
              lineWidth: 1,
              lineStyle: [4, 4],
              labelText: r.label,
              // At a level line's end, in the gutter, over the line itself: the
              // label's halo (vis.css) breaks the dashes behind it, and it ends
              // where the line does. Beside an upright line's top, in the row
              // above the plot.
              labelPosition: axisOf(r) === "y" ? "right" : "top-right",
              ...(axisOf(r) === "y" ? { labelOffsetX: endRoom } : {}),
            },
          },
        ]
      : [],
  );
  // The zero line: where the value axis runs from negative to positive, zero
  // is a solid line in the axis colour, a step stronger than the gridlines, so
  // what is above it and what is below read apart. Always a component, null
  // when the domain does not cross zero, so data that starts or stops going
  // negative moves it without a new structure.
  const zero = {
    make: (c: never) => part(new Plotline(c)),
    config: {
      x,
      excludeFromDomainCalculation: true,
      axis: valueAxisName,
      value:
        layout !== "stream" && valueDomain && valueDomain[0] < 0 && valueDomain[1] >= 0 ? 0 : null,
      color: "var(--color-chart-axis)",
      lineWidth: 1,
      lineStyle: "solid",
    },
  };
  return {
    structure: xyStructure(spec),
    data,
    x,
    title: (d) => indexText(d[spec.index]),
    rows: (d) => readoutRows(d),
    barGroup: spec.kind === "bar" ? barGroup : undefined,
    shown: new Set(series.map((s) => s.key)),
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for what hangs off its edges: the first and last
      // index labels, centred on points at the very ends, and the top value
      // label, centred on the top gridline. Without it they are cut in half.
      // A reference label's gutter and row add to it.
      // Value labels take room past the bars' ends.
      padding: horizontal
        ? {
            top: Math.max(theme.space1, labelRow),
            right: Math.max(theme.space4, gutter, room.up),
            bottom: theme.space1,
            left: room.down,
          }
        : {
            top: Math.max(theme.space2, labelRow, room.up, edge),
            right: Math.max(theme.space4, gutter + endRoom),
            bottom: Math.max(room.down, edge),
            left: theme.space4,
          },
      // Beside the labels Unovis measured, which it sets flush against the
      // plot's edge; this margin adds to its own. Horizontal bars get more:
      // Unovis' margin pass under-measures long category labels there by
      // around 15% (it allowed 60px for an "North America" that draws at 70),
      // for reasons not worth patching Unovis over. With this, and the plot
      // letting labels overflow rather than clipping them (vis.css), a label
      // up to the 160px wrap width stays whole. CHARTS.md lists it.
      margin: { top: 0, right: 0, bottom: 0, left: horizontal ? theme.space4 : theme.space1 },
      // Horizontal bars read top to bottom in data order, like a list, and a
      // reversed value axis puts its least at the top. Always given, so
      // turning `yReverse` off turns it back.
      yDirection: horizontal || spec.yReverse ? "south" : "north",
      ...(valueDomain ? { [horizontal ? "xDomain" : "yDomain"]: valueDomain } : {}),
    },
    components: [...marks, ...bands, zero, ...lines],
    xAxis: horizontal ? valueAxis! : indexAxis,
    yAxis: horizontal ? indexAxis : valueAxis,
    crosshair,
    tooltip,
  };
}

/** What Unovis binds each stacked bar to: its row, and where it sits in the stack. */
interface StackedBarRecord {
  datum: ChartDatum;
  stackIndex: number;
}

/** Which series a hovered bar belongs to, by the key Unovis put on it (`colorKeys`). */
function seriesOf(
  bar: Element | undefined,
  series: readonly ResolvedSeries[],
): ResolvedSeries | undefined {
  const key = bar?.getAttribute(SERIES_KEY_ATTR)?.replace(/^key:/, "");
  return series.find((s) => s.key === key);
}

function createXY(element: HTMLElement, first: XYChartSpec): ChartInstance<XYChartSpec> {
  const doc = element.ownerDocument;
  let build = buildXY(element, first);
  const marks = build.components.map((m) => m.make(build_(m.config)));
  const xAxis = part(new Axis(build.xAxis as never));
  const yAxis = build.yAxis ? part(new Axis(build.yAxis as never)) : undefined;

  // The step the keyboard or a pin is showing, and the row the pointer is on.
  let shown: number | undefined;
  let hovered: number | undefined;
  // A crosshair held at a step is told where with `forceShowAt`: it then
  // ignores the pointer's position, keeps its line and readout when the pointer
  // leaves, and comes back at the pointer once the option is gone.
  const crosshairConfig = () =>
    build.crosshair && {
      ...build.crosshair,
      onCrosshairMove: (x: unknown, _d: unknown, i: number | undefined) => {
        hovered = x === undefined ? undefined : i;
      },
      forceShowAt: shown === undefined ? undefined : build.x(build.data[shown]!),
    };
  const makeCrosshair = () => {
    const config = crosshairConfig();
    return config ? part(new Crosshair(config as never)) : undefined;
  };
  const makeTooltip = () => (build.tooltip ? new HeldTooltip(build.tooltip as never) : undefined);
  let crosshair = makeCrosshair();
  let tooltip = makeTooltip();
  const container = holder(
    new XYContainer<ChartDatum>(
      element,
      {
        ...build.container,
        ...FIRST_FRAME,
        components: marks,
        xAxis,
        yAxis,
        crosshair,
        tooltip,
      } as never,
      build.data,
    ),
  );

  /** A row's bar group: the `<g>` d3 bound to that row. */
  const groupOf = (row: ChartDatum) =>
    build.barGroup
      ? [...element.querySelectorAll(`.${build.barGroup}`)].find((g) => boundDatum(g) === row)
      : undefined;

  const interaction: ChartInteraction = {
    get count() {
      return build.crosshair || build.tooltip ? build.data.length : 0;
    },
    show(i) {
      const row = build.data[i]!;
      shown = i;
      if (crosshair) {
        crosshair.setConfig(crosshairConfig() as never);
        crosshair.render(0);
      } else if (tooltip) {
        const group = groupOf(row);
        if (group) tooltip.hold(readoutElement(doc, build.title(row), build.rows(row)), group);
        markActive(element, group ?? null);
      }
      return readoutText(build.title(row), build.rows(row));
    },
    stepAt(target) {
      if (build.crosshair) return hovered;
      const group =
        build.barGroup && target instanceof Element ? target.closest(`.${build.barGroup}`) : null;
      const i = group ? build.data.indexOf(boundDatum(group) as ChartDatum) : -1;
      return i < 0 ? undefined : i;
    },
    clear() {
      shown = undefined;
      if (crosshair) {
        crosshair.setConfig(crosshairConfig() as never);
        crosshair.render(0);
      }
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: build.structure,
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildXY(element, spec);
      build.components.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      xAxis.setConfig(build.xAxis as never);
      if (build.yAxis) yAxis?.setConfig(build.yAxis as never);
      // The crosshair and tooltip come and go with `tooltip`, so they are
      // rebuilt rather than reconfigured; both are cheap and stateless. A step
      // shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      crosshair?.destroy();
      tooltip?.destroy();
      crosshair = makeCrosshair();
      tooltip = makeTooltip();
      container.updateContainer(
        { ...build.container, components: marks, xAxis, yAxis, crosshair, tooltip } as never,
        true,
      );
      container.setData(build.data as never);
    },
    destroy() {
      container.destroy();
    },
  };
}

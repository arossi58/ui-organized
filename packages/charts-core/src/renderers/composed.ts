/**
 * Composed charts: bars, lines and areas over one index, each series read
 * against the value axis on the left or, in its own units, a second one on
 * the right.
 *
 * Two value axes are easy to misread, so the second one never gets its own
 * gridlines. Its ticks are chosen to fall on the first axis' gridlines
 * (`stats/aligned.ts`), its series are drawn by mapping their values into
 * the first axis' units, and `RightAxis` labels those same gridlines back in
 * the second axis' units. The readout and the table give every value as the
 * data has it.
 *
 * An axis with a bar or an area on it starts from zero, and the first axis
 * does whenever either one has: when both do, their zeros share a gridline,
 * so a bar on either axis grows from the line that means nothing. A second
 * axis of lines alone is rounded out around its data, as a line chart's is. A
 * second axis whose data goes below zero when the first's doesn't widens the
 * first below zero, in proportion, so that the zeros can still meet.
 *
 * References and the zero line are the first axis', as on any XY chart; their
 * labels sit in a gutter between the plot and the right axis.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Area } from "@unovis/ts/components/area";
import { Axis } from "@unovis/ts/components/axis";
import { Crosshair } from "@unovis/ts/components/crosshair";
import { GroupedBar } from "@unovis/ts/components/grouped-bar";
import { Line } from "@unovis/ts/components/line";

import { RightAxis, rightAxisWidth } from "../custom/right-axis.js";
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
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { resolveSeries, toNumber, type ResolvedSeries } from "../series.js";
import { alignedAxis, type AlignedAxis } from "../stats/aligned.js";
import { placeReferences, referenceValues } from "../references.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartCurve,
  ChartDatum,
  ChartIndexFormat,
  ChartReference,
  ChartSeries,
  ChartValueFormat,
} from "../types.js";
import type { ChartZoomSpec } from "../zoom/spec.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks } from "./category-labels.js";
import { muteAllBut } from "./mark-state.js";
import { referenceParts, zeroLinePart, type PlotPart } from "./reference-parts.js";
import {
  build_,
  crosshairRowAt,
  CURVES,
  duration,
  FIRST_FRAME,
  holder,
  indexAccessor,
  part,
  type ChartSpecBase,
  type UnovisPart,
} from "./shared.js";

/** How a composed chart's series is drawn. */
export type ChartComposedMark = "line" | "area" | "bar";

export interface ChartComposedSeries extends ChartSeries {
  type: ChartComposedMark;
  /**
   * The value axis it is read against: the primary one on the left (the
   * default), or the secondary one on the right, for values in other units.
   */
  axis?: "primary" | "secondary";
}

export interface ComposedChartSpec extends ChartSpecBase, ChartZoomSpec {
  kind: "composed";
  index: string;
  series: readonly ChartComposedSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  curve?: ChartCurve;
  /** Gridlines across the value axes. On by default. */
  grid?: boolean;
  /** How the secondary axis, and the readout for its series, write values. */
  secondaryValueFormat?: ChartValueFormat;
  /**
   * Fix either end of the primary value axis; `undefined` leaves that end to
   * the data, rounded out to a tick. The secondary axis follows it.
   */
  yDomain?: [number | undefined, number | undefined];
  /** Lines and bands on the primary axis or the index, each named on the plot and under the table. */
  references?: readonly ChartReference[];
}

type Series = ResolvedSeries & ChartComposedSeries;

/** A secondary axis needs a primary one beside it; with no primary series, everything is primary. */
export const isSecondary = (s: ChartComposedSeries, all: readonly ChartComposedSeries[]) =>
  s.axis === "secondary" && all.some((other) => other.axis !== "secondary");

function composedStructure(spec: ComposedChartSpec): string {
  // Bars share one component, each area is its own, lines share one, and the
  // right axis comes and goes with the secondary series: so the visible
  // series' marks, and whether two axes are drawn, are structure.
  const marks = resolveSeries(spec.series, spec.hidden)
    .filter((s) => !s.hidden)
    .map((s) => (s as Series).type[0])
    .join("");
  const axes = spec.series.some((s) => isSecondary(s, spec.series)) ? "2" : "1";
  // Each reference is a component of its own; moving one is an update.
  const refs = spec.references?.length
    ? `:refs${spec.references.map((r) => ("from" in r ? "b" : "l")).join("")}`
    : "";
  return `composed:${inferIndexType(spec.data, spec.index)}:${marks}:${axes}${refs}`;
}

/** Draws `composed` specs. */
export const composedRenderer: ChartRenderer<ComposedChartSpec> = {
  structureOf: composedStructure,
  create: createComposed,
};

/** The smallest and largest numbers the rows hold under `keys`. */
function extentOf(data: readonly ChartDatum[], keys: readonly string[]): [number, number] | null {
  let low = Infinity;
  let high = -Infinity;
  for (const row of data) {
    for (const key of keys) {
      const v = toNumber(row[key]);
      if (v === null) continue;
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  return Number.isFinite(low) ? [low, high] : null;
}

function buildComposed(element: HTMLElement, spec: ComposedChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const all = resolveSeries(spec.series, spec.hidden) as Series[];
  const secondary = (s: Series) => isSecondary(s, spec.series);
  const series = all.filter((s) => !s.hidden);
  const type = inferIndexType(data, spec.index);
  const x = indexAccessor(type, spec.index, data);

  // Each axis' domain comes from its visible series; while the legend hides
  // every one of them, from all of them, so neither axis ever empties.
  const keysOn = (second: boolean) => {
    const on = all.filter((s) => secondary(s) === second);
    const shown = on.filter((s) => !s.hidden);
    return (shown.length ? shown : on).map((s) => s.key);
  };
  // Bars and areas grow from zero, so an axis with any has zero in it. Drawn
  // on the second axis, they grow from the first axis' zero, so then both
  // axes have zero in them and their zeros share a gridline. A line is read
  // by position, so a second axis of lines alone need not reach zero.
  const filledOn = (second: boolean) =>
    all.some((s) => secondary(s) === second && s.type !== "line");
  const secondaryZero = filledOn(true);
  const filled = filledOn(false) || secondaryZero;
  const primaryKeys = keysOn(false);
  const placed = placeReferences(spec.references, data, spec.index, type);
  const include = referenceValues(placed);
  const secondaryExtent = extentOf(data, keysOn(true));
  let domain = niceValueDomain(data, primaryKeys, { zero: filled, include }, spec.yDomain);
  // A second axis can only put its zero on the first's zero gridline if the
  // first reaches as far past zero, in proportion, as it does: so a first
  // axis from 0 to 400 beside a second from -2 to 8 runs from -100.
  if (secondaryZero && domain && secondaryExtent) {
    const [p0, p1] = domain;
    const [s0, s1] = secondaryExtent;
    const reach =
      s0 < 0 && p0 >= 0
        ? s1 > 0
          ? (p1 * s0) / s1
          : -p1
        : s1 > 0 && p1 <= 0
          ? s0 < 0
            ? (p0 * s1) / s0
            : -p0
          : null;
    if (reach !== null && Number.isFinite(reach)) {
      domain = niceValueDomain(
        data,
        primaryKeys,
        { zero: true, include: [...include, reach] },
        spec.yDomain,
      );
    }
  }
  const aligned: AlignedAxis | null =
    domain && secondaryExtent
      ? alignedAxis(domain, secondaryExtent, { zero: secondaryZero })
      : null;

  /** A series' values where they are drawn: a secondary one's in the primary axis' units. */
  const drawn = (s: Series) => (d: ChartDatum) => {
    const v = toNumber(d[s.key]);
    if (v === null) return undefined;
    return aligned && secondary(s) ? aligned.toPrimary(v) : v;
  };
  const formatOf = (s: Series) =>
    s.format ?? (secondary(s) ? spec.secondaryValueFormat : spec.valueFormat);

  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const indexAxis = {
    tickFormat:
      type === "category"
        ? (i: number) => indexText(data[Math.round(i)]?.[spec.index])
        : type === "date"
          ? (v: number) => indexText(new Date(v))
          : (v: number) => indexText(v),
    ...(type === "category"
      ? { tickValues: categoryTicks(data.length, SIDE_BY_SIDE_THINNING) }
      : { numTicks: 6 }),
    gridLine: false,
    tickLine: false,
    domainLine: true,
    tickTextHideOverlapping: true,
    // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
    tickTextAdaptiveSets: true,
  };
  const ticks = domain ? valueTicks(domain) : undefined;
  const valueAxis = {
    tickFormat: axisValueFormatter(
      maxAbsValue(data, primaryKeys),
      ticks ? tickPrecision(ticks, spec.valueFormat) : spec.valueFormat,
      spec.locale,
    ),
    numTicks: VALUE_TICKS,
    ...(ticks ? { tickValues: ticks } : {}),
    gridLine: spec.grid ?? true,
    tickLine: false,
    domainLine: false,
  };

  // The right axis labels the left axis' ticks, each with the secondary value
  // that falls on it.
  const family = doc.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const {
    bands,
    lines: referenceLines,
    gutter,
    labelRow,
  } = referenceParts(placed, {
    x: x as never,
    horizontal: false,
    theme,
    family,
    // A band on categories covers bars whole: half a step past either end.
    widen: type === "category" && spec.series.some((s) => s.type === "bar") ? 0.5 : 0,
  });
  const zero = zeroLinePart(x as never, "y", domain);
  let rightAxis: Record<string, unknown> | undefined;
  let rightWidth = 0;
  if (aligned && ticks) {
    const [low, high] = aligned.domain;
    const format = axisValueFormatter(
      Math.max(Math.abs(low), Math.abs(high)),
      // Its steps can be 2.5 times a power of ten: 0.025 needs three digits.
      tickPrecision(aligned.ticks, spec.secondaryValueFormat),
      spec.locale,
    );
    const labelAt = new Map(ticks.map((t, i) => [t, format(aligned.ticks[i]!)]));
    rightAxis = {
      tickValues: ticks,
      tickFormat: (v: number) => labelAt.get(v) ?? "",
      numTicks: VALUE_TICKS,
      tickLine: false,
      domainLine: false,
    };
    // Measured at the emphasis weight the axes are drawn in (vis.css).
    rightWidth = rightAxisWidth([...labelAt.values()], `600 ${theme.textSize}px ${family}`);
  }

  // Back to front: the bars, each area's wash, then every line, an area's
  // edge included, so no wash or bar covers a line.
  const bars = series.filter((s) => s.type === "bar");
  const areas = series.filter((s) => s.type === "area");
  const lines = series.filter((s) => s.type !== "bar");
  const curveType = CURVES[spec.curve ?? "monotone"];
  const marks: Array<{ make: (config: never) => UnovisPart; config: Record<string, unknown> }> = [];
  if (bars.length) {
    marks.push({
      make: (c) => part(new GroupedBar(c)),
      config: {
        x,
        y: bars.map(drawn),
        color: (_: unknown, i: number) => bars[i]?.colorVar,
        colorKeys: bars.map((s) => s.key),
        barMaxWidth: CHART_MARKS.barMaxWidth,
        roundedCorners: theme.barRadius,
        groupPadding: CHART_MARKS.groupPadding,
        groupMaxWidth: CHART_MARKS.barMaxWidth * bars.length,
        barPadding: 0,
      },
    });
  }
  for (const s of areas) {
    marks.push({
      make: (c) => part(new Area(c)),
      config: {
        x,
        y: drawn(s),
        color: () => s.colorVar,
        colorKeys: [s.key],
        opacity: CHART_MARKS.areaOpacity,
        curveType,
      },
    });
  }
  if (lines.length) {
    marks.push({
      make: (c) => part(new Line(c)),
      config: {
        x,
        y: lines.map(drawn),
        color: (_: unknown, i: number) => lines[i]?.colorVar,
        colorKeys: lines.map((s) => s.key),
        lineWidth: CHART_MARKS.lineWidth,
        curveType,
      },
    });
  }

  const rows = (d: ChartDatum): ReadoutRow[] =>
    series.map((s) => ({
      label: s.label,
      value: formatValue(toNumber(d[s.key]), formatOf(s), spec.locale),
      colorVar: s.colorVar,
      shape: s.type === "bar" ? "rect" : "line",
    }));
  // One readout per row, at the crosshair, listing every series there. A
  // marker rides each line where it is drawn; bars need none.
  const crosshair =
    (spec.tooltip ?? true)
      ? {
          template: (d: ChartDatum) => readoutElement(doc, indexText(d[spec.index]), rows(d)),
          x,
          y: lines.map(drawn),
          color: (_: unknown, i: number) => lines[i]?.colorVar,
          snapToData: true,
        }
      : undefined;

  return {
    structure: composedStructure(spec),
    data,
    x,
    title: (d: ChartDatum) => indexText(d[spec.index]),
    rows,
    shown: new Set(series.map((s) => s.key)),
    container: {
      height: spec.height,
      duration: duration(),
      // As a line chart's: room for the first and last index labels and the
      // top value label, which hang off the plot's edges, and for the
      // references' labels.
      padding: {
        top: Math.max(theme.space2, labelRow),
        right: Math.max(theme.space4, gutter),
        bottom: 0,
        left: theme.space4,
      },
      // The right axis' labels, which the container's own margin pass does not see.
      margin: { top: 0, right: rightWidth, bottom: 0, left: theme.space1 },
      ...(domain ? { yDomain: domain } : {}),
    },
    marks,
    parts: [...bands, zero, ...referenceLines] as PlotPart[],
    xAxis: indexAxis,
    yAxis: valueAxis,
    rightAxis,
    crosshair,
  };
}

function createComposed(
  element: HTMLElement,
  first: ComposedChartSpec,
): ChartInstance<ComposedChartSpec> {
  let index = first.index;
  let build = buildComposed(element, first);
  const marks = build.marks.map((m) => m.make(build_(m.config)));
  const parts = build.parts.map((p) => p.make(build_(p.config) as never));
  const xAxis = part(new Axis(build.xAxis as never));
  const yAxis = part(new Axis(build.yAxis as never));
  // Structure says whether there is one, so it is made once or never.
  const rightAxis = build.rightAxis ? part(new RightAxis(build.rightAxis as never)) : undefined;
  // The marks first: the crosshair takes its index from the first component.
  // Then the references, over the marks, and the right axis.
  const components = () => [...marks, ...parts, ...(rightAxis ? [rightAxis] : [])];

  // The step the keyboard or a pin is showing, and the row the pointer is on;
  // a held step is drawn by the crosshair's `forceShowAt`, as on a line chart.
  let shown: number | undefined;
  let hovered: number | undefined;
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
  let crosshair = makeCrosshair();
  const container = holder(
    new XYContainer<ChartDatum>(
      element,
      {
        ...build.container,
        ...FIRST_FRAME,
        components: components(),
        xAxis,
        yAxis,
        crosshair,
      } as never,
      build.data,
    ),
  );
  const redrawCrosshair = () => {
    crosshair?.setConfig(crosshairConfig() as never);
    crosshair?.render(0);
  };

  const interaction: ChartInteraction = {
    get count() {
      return build.crosshair ? build.data.length : 0;
    },
    show(i) {
      const row = build.data[i]!;
      shown = i;
      redrawCrosshair();
      return readoutText(build.title(row), build.rows(row));
    },
    valueAt: (i) => build.data[i]?.[index],
    stepAt(_target, point) {
      const at = point ? crosshairRowAt(crosshair, build.data, build.x, point) : null;
      return at === null ? hovered : at;
    },
    clear() {
      shown = undefined;
      redrawCrosshair();
    },
  };

  return {
    structure: build.structure,
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildComposed(element, spec);
      index = spec.index;
      build.marks.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      build.parts.forEach((p, i) => parts[i]!.setConfig(build_(p.config)));
      xAxis.setConfig(build.xAxis as never);
      yAxis.setConfig(build.yAxis as never);
      if (rightAxis && build.rightAxis) rightAxis.setConfig(build.rightAxis as never);
      // Rebuilt rather than reconfigured, as on a line chart; the driver shows
      // a held step again once this returns.
      shown = undefined;
      hovered = undefined;
      crosshair?.destroy();
      crosshair = makeCrosshair();
      container.updateContainer(
        { ...build.container, components: components(), xAxis, yAxis, crosshair } as never,
        true,
      );
      container.setData(build.data as never);
    },
    destroy() {
      container.destroy();
    },
  };
}

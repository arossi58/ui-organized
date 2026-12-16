/**
 * Histogram charts: how one measure's values are spread, three ways.
 *
 * - `histogram`: the values counted into bins of one width, a bar per bin.
 *   Bins touch, as the spans they count do, parted only by the 2px surface
 *   gap. Groups stack, so a bar's height is the bin's total and each group's
 *   part keeps a baseline of its own to compare against at the bottom.
 * - `density`: each group's kernel density, a curve whose area is 1, filled
 *   and edged with a 2px line. Groups overlap, so their shapes compare
 *   whatever their sizes.
 * - `ecdf`: each group's empirical cumulative distribution, a step line from
 *   0 before the lowest value to 100% at the highest. Groups overlap, and the
 *   steps never hide each other.
 *
 * The marks are our own XY component (`custom/histogram.ts`) in one
 * XYContainer, between the value's axis across and the measure's up.
 *
 * Every variant reads the same rows, the bins: a bin's counts, the density at
 * its middle, the share at or below its upper edge. They are the table's rows
 * and the keyboard's steps, and the pointer reads the row nearest it, so the
 * readout always says what one row of the table says.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import { bisectRight } from "d3-array";

import {
  HistogramMarks,
  type HistogramRow,
  type HistogramSeriesMarks,
} from "../custom/histogram.js";
import {
  axisValueFormatter,
  formatRange,
  formatValue,
  niceDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { groupKey, pointGroups, toNumber, type ResolvedSeries } from "../series.js";
import { binValues, type Bin, type BinMethod } from "../stats/bin.js";
import { ecdf, type EcdfStep } from "../stats/ecdf.js";
import { kernelDensity, silvermanBandwidth } from "../stats/kde.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartDatum,
  ChartHistogramBins,
  ChartHistogramVariant,
  ChartValueFormat,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive, muteAllBut } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

export interface HistogramChartSpec extends ChartSpecBase {
  kind: "histogram";
  /** The field whose values are spread: a number. `valueFormat` writes them. */
  value: string;
  /** `histogram` (the default), `density` or `ecdf`. */
  variant?: ChartHistogramVariant;
  /** The field sorting values into groups, each its own colour and legend entry. */
  group?: string;
  /** Groups not drawn. The legend toggles them. */
  hidden?: readonly string[];
  /** The value's name, across the bottom and over the table's first column. Default: `value`. */
  valueLabel?: string;
  /** What is measured up the plot, and the one series' name with no group. Default: by variant. */
  measureLabel?: string;
  /** About this many bins, or `{ width }`. Default: Freedman–Diaconis, never fewer than Sturges. */
  bins?: ChartHistogramBins;
  /** The density's kernel width, in the value's units. Default: Silverman's rule, per group. */
  bandwidth?: number;
  /** Gridlines across the measure's axis. On by default. */
  grid?: boolean;
}

/** What each variant measures up the plot, unless `measureLabel` says. */
export const HISTOGRAM_LABELS: Record<ChartHistogramVariant, string> = {
  histogram: "Count",
  density: "Density",
  ecdf: "Share at or below",
};

/** How an ECDF's share is written: "42.5%". */
export const SHARE_FORMAT: ChartValueFormat = { style: "percent", maximumFractionDigits: 1 };

/** One group's values and what each variant reads from them, at every row. */
export interface HistogramGroupStats {
  key: string;
  /** Its values, ascending. */
  values: readonly number[];
  /** How many fall in each bin. */
  counts: number[];
  /** Its density across the layout's grid. */
  density: number[];
  /** Its density at each bin's middle. */
  densityAt: number[];
  /** The share of its values at or below each bin's upper edge; NaN with no values. */
  shareAt: number[];
  /** Its ECDF's steps. */
  steps: EcdfStep[];
}

export interface HistogramLayout {
  /** The bins, over every group's values, so groups share their edges. */
  bins: Bin[];
  /** Each group's numbers, in the order groups first appear. */
  groups: HistogramGroupStats[];
  /** Where the density is read, in the value's units: a quarter-bin apart. */
  grid: number[];
  /** The bars' and the ECDF's span: the first bin's lower edge to the last's upper. */
  binDomain: [number, number];
  /** The density's span: the bins', and whole bins more either side for its tails. */
  densityDomain: [number, number];
  /**
   * How a density is written: to the digit that gives the highest peak three
   * significant ones, "0.0163", so every row is written to the same place and
   * a tail too thin to matter reads "0".
   */
  densityFormat: ChartValueFormat;
}

/** Bandwidths beyond the data the density's tails reach, as `kernelDensity`'s default `cut`. */
const TAILS = 3;
/** Density points per bin. */
const GRID_PER_BIN = 4;

function binMethod(bins: ChartHistogramBins | undefined): BinMethod {
  if (typeof bins === "number") return { count: bins };
  if (bins && typeof bins === "object" && bins.width > 0) return { width: bins.width };
  return "auto";
}

/**
 * Bins, densities and shares for every group, worked out once per data and
 * options: hiding a group draws less, but moves no edge and recomputes
 * nothing. The model's table reads the same numbers.
 */
export function histogramLayout(
  data: readonly ChartDatum[],
  value: string,
  group: string | undefined,
  bins: ChartHistogramBins | undefined,
  bandwidth: number | undefined,
): HistogramLayout {
  const binsKey =
    typeof bins === "number"
      ? `n${bins}`
      : bins && typeof bins === "object"
        ? `w${bins.width}`
        : "";
  return cached(data, `histogram:${value}:${group ?? ""}:${binsKey}:${bandwidth ?? ""}`, () => {
    // Each group's values, in the order the groups first appear.
    const byGroup = new Map<string, number[]>();
    const all: number[] = [];
    for (const row of data) {
      const key = group === undefined ? value : groupKey(row, group);
      let values = byGroup.get(key);
      if (!values) byGroup.set(key, (values = []));
      const v = toNumber(row[value]);
      if (v === null) continue;
      values.push(v);
      all.push(v);
    }
    if (group === undefined && !byGroup.size) byGroup.set(value, []);
    const binned = binValues(all, { method: binMethod(bins) });
    if (!binned.length) {
      return {
        bins: [],
        groups: [...byGroup.keys()].map((key) => ({
          key,
          values: [],
          counts: [],
          density: [],
          densityAt: [],
          shareAt: [],
          steps: [],
        })),
        grid: [],
        binDomain: [0, 1],
        densityDomain: [0, 1],
        densityFormat: {},
      };
    }
    const first = binned[0]!;
    const last = binned[binned.length - 1]!;
    const width = first.x1 - first.x0;
    const edges = binned.map((b) => b.x0);
    const sortedOf = new Map(
      [...byGroup].map(([key, values]) => [key, [...values].sort((a, b) => a - b)] as const),
    );
    const widths = new Map(
      [...sortedOf].map(([key, values]) => [
        key,
        bandwidth !== undefined && bandwidth > 0 ? bandwidth : silvermanBandwidth(values),
      ]),
    );
    // The density's tails reach a few bandwidths past the data, in whole bins,
    // so the grid lands on every bin's middle.
    const reach = TAILS * Math.max(0, ...widths.values());
    const min = Math.min(...all);
    const max = Math.max(...all);
    const before = Math.max(0, Math.ceil((first.x0 - (min - reach)) / width - 1e-9));
    const after = Math.max(0, Math.ceil((max + reach - last.x1) / width - 1e-9));
    // Values that are never below 0, such as prices, get no tail below it,
    // nor values never above it one above: a curve there would claim values
    // that cannot happen.
    const start = Math.max(first.x0 - before * width, min >= 0 ? Math.min(0, first.x0) : -Infinity);
    const stop = Math.min(last.x1 + after * width, max <= 0 ? Math.max(0, last.x1) : Infinity);
    const step = width / GRID_PER_BIN;
    const points = Math.round((stop - start) / step) + 1;
    const grid = Array.from({ length: points }, (_, i) => start + i * step);
    const gridIndex = (x: number) => Math.round((x - start) / step);

    const groups = [...sortedOf].map(([key, values]): HistogramGroupStats => {
      const counts = binned.map(() => 0);
      for (const v of values) {
        const i = Math.min(binned.length - 1, Math.max(0, bisectRight(edges, v) - 1));
        counts[i]!++;
      }
      const density = values.length
        ? kernelDensity(values, { bandwidth: widths.get(key), domain: [start, stop], points }).map(
            (p) => p.density,
          )
        : grid.map(() => 0);
      return {
        key,
        values,
        counts,
        density,
        densityAt: binned.map((b) => density[gridIndex((b.x0 + b.x1) / 2)] ?? 0),
        shareAt: binned.map((b) =>
          values.length ? bisectRight(values, b.x1) / values.length : Number.NaN,
        ),
        steps: ecdf(values),
      };
    });
    const peak = Math.max(0, ...groups.flatMap((g) => g.density));
    const digits = peak > 0 ? Math.max(0, 2 - Math.floor(Math.log10(peak))) : 0;
    return {
      bins: binned,
      groups,
      grid,
      binDomain: [first.x0, last.x1],
      densityDomain: [start, stop],
      densityFormat: { maximumFractionDigits: Math.min(digits, 20) },
    };
  });
}

/**
 * The chart's series: one per group, in the order they first appear, or one
 * named for what is measured with no `group`. Coloured as any series is, by
 * its place, so hiding one never repaints the rest.
 */
export function histogramSeries(
  spec: Pick<
    HistogramChartSpec,
    "data" | "value" | "group" | "hidden" | "variant" | "measureLabel"
  >,
): ResolvedSeries[] {
  const label = spec.measureLabel ?? HISTOGRAM_LABELS[spec.variant ?? "histogram"];
  return pointGroups(spec.data, spec.group, { key: spec.value, label }, spec.hidden);
}

/** A row's name: a bin's span, its middle on a density, its upper edge on an ECDF. */
export function histogramRowHeader(
  bin: Bin,
  variant: ChartHistogramVariant,
  format: ChartValueFormat | undefined,
  locale: string | undefined,
): string {
  if (variant === "density") return formatValue((bin.x0 + bin.x1) / 2, format, locale);
  if (variant === "ecdf") return formatValue(bin.x1, format, locale);
  return formatRange(bin.x0, bin.x1, format, locale);
}

/** A group's value at a row, as the readout and the table write it. */
export function histogramCell(
  layout: HistogramLayout,
  key: string,
  index: number,
  variant: ChartHistogramVariant,
  locale: string | undefined,
): string {
  const stats = layout.groups.find((g) => g.key === key);
  if (!stats) return "–";
  if (variant === "density")
    return formatValue(stats.densityAt[index], layout.densityFormat, locale);
  if (variant === "ecdf") return formatValue(stats.shareAt[index], SHARE_FORMAT, locale);
  return formatValue(stats.counts[index], undefined, locale);
}

function histogramStructure(spec: HistogramChartSpec): string {
  // Each variant draws different marks on different axes.
  return `histogram:${spec.variant ?? "histogram"}`;
}

/** Draws `histogram` specs. */
export const histogramRenderer: ChartRenderer<HistogramChartSpec> = {
  structureOf: histogramStructure,
  create: createHistogram,
};

interface HistogramBuild {
  rows: HistogramRow[];
  marks: Record<string, unknown>;
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  /** The keys of the groups drawn. */
  shown: ReadonlySet<string>;
  title(index: number): string;
  readout(index: number): ReadoutRow[];
}

const finite = (v: number | undefined) => (v !== undefined && Number.isFinite(v) ? v : 0);

function buildHistogram(element: HTMLElement, spec: HistogramChartSpec): HistogramBuild {
  const theme = readChartTheme(element);
  const variant = spec.variant ?? "histogram";
  const layout = histogramLayout(spec.data, spec.value, spec.group, spec.bins, spec.bandwidth);
  const series = histogramSeries(spec);
  const shown = series.filter((s) => !s.hidden);
  const statsOf = new Map(layout.groups.map((g) => [g.key, g]));
  const { bins } = layout;

  const rows: HistogramRow[] = bins.map((b, i) => ({
    key: `${i}`,
    index: i,
    x0: b.x0,
    x1: b.x1,
    at: variant === "ecdf" ? b.x1 : (b.x0 + b.x1) / 2,
  }));
  const [domainStart, domainStop] = variant === "density" ? layout.densityDomain : layout.binDomain;
  const marks: HistogramSeriesMarks[] = shown.map((s) => {
    const stats = statsOf.get(s.key);
    const values =
      variant === "density"
        ? (stats?.densityAt ?? [])
        : variant === "ecdf"
          ? (stats?.shareAt ?? [])
          : (stats?.counts ?? []);
    const points: (readonly [number, number])[] | undefined =
      variant === "density"
        ? layout.grid.map((x, j) => [x, finite(stats?.density[j])] as const)
        : variant === "ecdf" && stats?.steps.length
          ? [[domainStart, 0], ...stats.steps.map((st) => [st.x, st.p] as const), [domainStop, 1]]
          : variant === "ecdf"
            ? []
            : undefined;
    return { key: s.key, colorVar: s.colorVar, values: values.map(finite), points };
  });

  // The measure's axis: counts from 0 to the tallest stack of what is shown,
  // the density from 0 to its highest peak, shares from 0 to 100%.
  let top = 0;
  if (variant === "histogram") {
    for (let i = 0; i < bins.length; i++) {
      top = Math.max(
        top,
        marks.reduce((sum, m) => sum + finite(m.values[i]), 0),
      );
    }
  } else if (variant === "density") {
    for (const m of marks) for (const p of m.points ?? []) top = Math.max(top, p[1]);
  }
  const yDomain: [number, number] =
    variant === "ecdf" ? [0, 1] : (niceDomain(0, top, [0, undefined]) ?? [0, 1]);
  // Counts are whole: no gridline between two of them.
  const yTicks = valueTicks(yDomain).filter((t) => variant !== "histogram" || Number.isInteger(t));
  const yFormat: ChartValueFormat | undefined =
    variant === "ecdf"
      ? { style: "percent" }
      : variant === "density"
        ? undefined
        : { maximumFractionDigits: 0 };
  const yTick = axisValueFormatter(yDomain[1], tickPrecision(yTicks, yFormat), spec.locale);

  const xDomain: [number, number] = [domainStart, domainStop];
  const xTicks = bins.length
    ? valueTicks(xDomain).filter((t) => t >= domainStart && t <= domainStop)
    : undefined;
  const xTick = axisValueFormatter(
    Math.max(Math.abs(domainStart), Math.abs(domainStop)),
    xTicks ? tickPrecision(xTicks, spec.valueFormat) : spec.valueFormat,
    spec.locale,
  );

  // The last tick across, centred on its place, hangs half its width past the
  // plot's right edge when it sits on it.
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const lastX = xTicks?.at(-1);
  const lastTick =
    lastX === undefined ? 0 : measureTextWidth(xTick(lastX), `600 ${theme.textSize}px ${family}`);

  const grid = spec.grid ?? true;
  const shape = variant === "histogram" ? "rect" : "line";
  const readout = (i: number): ReadoutRow[] =>
    shown.map((s) => ({
      label: s.label,
      value: histogramCell(layout, s.key, i, variant, spec.locale),
      colorVar: s.colorVar,
      shape,
    }));

  return {
    rows,
    marks: { variant, series: marks, radius: theme.barRadius, gap: 2 },
    xAxis: {
      label: spec.valueLabel ?? spec.value,
      tickFormat: xTick,
      ...(xTicks ? { tickValues: xTicks } : { numTicks: 6 }),
      gridLine: false,
      tickLine: false,
      // The baseline the bars stand on and the curves start from.
      domainLine: true,
      tickTextHideOverlapping: true,
      // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
      tickTextAdaptiveSets: true,
    },
    yAxis: {
      label: spec.measureLabel ?? HISTOGRAM_LABELS[variant],
      tickFormat: yTick,
      numTicks: VALUE_TICKS,
      tickValues: yTicks,
      gridLine: grid,
      tickLine: false,
      domainLine: false,
    },
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for the top tick label, centred on the top
      // gridline, and the last one across, centred on its tick.
      padding: {
        top: theme.space2,
        right: Math.max(theme.space4, Math.ceil(lastTick / 2) + theme.space1),
        bottom: 0,
        left: 0,
      },
      margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      yDirection: "north",
      xDomain,
      yDomain,
    },
    tooltip: spec.tooltip ?? true,
    shown: new Set(shown.map((s) => s.key)),
    title: (i) => histogramRowHeader(bins[i]!, variant, spec.valueFormat, spec.locale),
    readout,
  };
}

function createHistogram(
  element: HTMLElement,
  first: HistogramChartSpec,
): ChartInstance<HistogramChartSpec> {
  const doc = element.ownerDocument;
  const bars = (first.variant ?? "histogram") === "histogram";
  let build = buildHistogram(element, first);
  const marks = new HistogramMarks(build_(build.marks));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(marks)],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<HistogramRow>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.rows,
    ),
  );

  // The row the keyboard or a pin is showing, which hover leaves alone, and
  // the row the pointer is reading.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => readoutElement(doc, build.title(i), build.readout(i));
  /** Pick out a row: its bar, or the marker on the curves. Returns what the readout is placed by. */
  const pick = (i: number | undefined): Element | undefined => {
    if (i === undefined) {
      if (!bars) marks.hideMarker();
      markActive(element, null);
      return undefined;
    }
    if (bars) {
      const el = marks.binElement(i);
      markActive(element, el ?? null);
      return el?.querySelector(`.${HistogramMarks.selectors.anchor}`) ?? el;
    }
    const at = marks.showMarker(i);
    markActive(element, at?.marker ?? null);
    return at?.anchor;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const next = marks.rowAt(event.clientX, event.clientY);
    if (next === hovered) return;
    hovered = next;
    const el = pick(next);
    if (next !== undefined && el) {
      tooltip.render(readout(next));
      tooltip.placeByElement(el as SVGElement);
    } else {
      tooltip.hide();
    }
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    pick(undefined);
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
      const el = pick(i);
      if (el) tooltip?.hold(readout(i), el);
      return readoutText(build.title(i), build.readout(i));
    },
    stepAt(_target, point) {
      // A click pins the row the pointer is reading. Read from the point: a
      // tap moves no pointer first.
      return point ? (marks.rowAt(point.clientX, point.clientY) ?? hovered) : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure: histogramStructure(first),
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildHistogram(element, spec);
      marks.setConfig(build_(build.marks));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A row shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      pick(undefined);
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

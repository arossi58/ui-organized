/**
 * The one Unovis mount every adapter shares.
 *
 * React, Svelte, Vue and Angular each render the chart's frame (caption,
 * legend, table view) as their own markup, then hand the empty plot box to
 * `mountChart` once they are in the browser. From there this file owns
 * everything Unovis draws, so the plot is the same DOM in every library by
 * construction, not by four mappings kept in step.
 *
 * Unovis is reached through deep entry points only. Its root barrel and its
 * framework wrappers pull in the map and graph components, and with them
 * `new URL("./maplibre-gl-worker.js", import.meta.url)`, which makes every
 * consumer's build emit a 485 KB worker nobody loads; the Angular wrapper's
 * single bundle drags in another ~1.16 MB gzip of lazy chunks (CHARTS.md, "Why
 * not the official wrappers"). The smoke gate fails if either comes back.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { Line } from "@unovis/ts/components/line";
import { Area } from "@unovis/ts/components/area";
import { GroupedBar } from "@unovis/ts/components/grouped-bar";
import { StackedBar } from "@unovis/ts/components/stacked-bar";
import { Donut } from "@unovis/ts/components/donut";
import { Axis } from "@unovis/ts/components/axis";
import { Crosshair } from "@unovis/ts/components/crosshair";
import { Tooltip } from "@unovis/ts/components/tooltip";
import { clearTextMeasurementCache } from "@unovis/ts/utils/text-measure";
import type { CurveType } from "@unovis/ts/types/curve";
import type { Orientation } from "@unovis/ts/types/position";

import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceValueDomain,
  VALUE_TICKS,
} from "./format.js";
import { CHART_MARKS } from "./marks.js";
import { prefersReducedMotion } from "./motion.js";
import { readChartTheme, watchChartTheme } from "./theme.js";
import { readoutElement, type ReadoutRow } from "./readout.js";
import {
  chartColorVar,
  donutCategories,
  resolveSeries,
  toNumber,
  visibleSeries,
  type DonutCategory,
  type ResolvedSeries,
} from "./series.js";
import type {
  ChartBarLayout,
  ChartColor,
  ChartCurve,
  ChartDatum,
  ChartIndexFormat,
  ChartIndexType,
  ChartOrientation,
  ChartSeries,
  ChartSparklineVariant,
  ChartValueFormat,
  SparklineColor,
} from "./types.js";

interface ChartSpecBase {
  data: readonly ChartDatum[];
  /** Plot height in px. The frame's box already has it before this runs. */
  height: number;
  valueFormat?: ChartValueFormat;
  locale?: string;
  /** Hover readouts. They only ever repeat what the table view holds. */
  tooltip?: boolean;
}

export interface XYChartSpec extends ChartSpecBase {
  kind: "line" | "area" | "bar";
  index: string;
  series: readonly ChartSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  curve?: ChartCurve;
  layout?: ChartBarLayout;
  orientation?: ChartOrientation;
  /** Fix either end of the value axis; `undefined` leaves that end to the data, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. On by default. */
  grid?: boolean;
}

export interface DonutChartSpec extends ChartSpecBase {
  kind: "donut";
  /** The field naming each slice. */
  index: string;
  /** The field holding each slice's size. */
  value: string;
  hidden?: readonly string[];
  /** Text in the hole: a label, and the value it names. */
  centerLabel?: string;
  centerValue?: string;
  otherLabel?: string;
}

export interface SparklineSpec extends ChartSpecBase {
  kind: "sparkline";
  value: string;
  /** Optional: a numeric or date field to space points by. Without it they are evenly spaced. */
  index?: string;
  variant?: ChartSparklineVariant;
  color?: SparklineColor;
}

export type ChartSpec = XYChartSpec | DonutChartSpec | SparklineSpec;

export interface MountedChart {
  /** Redraw with new props. Animates unless motion is reduced. */
  update(spec: ChartSpec): void;
  destroy(): void;
}

/**
 * The slice of Unovis' API this file calls, written out.
 *
 * Unovis 1.8.1's declaration files import their own siblings without file
 * extensions, which `moduleResolution: "nodenext"` (this repo's, and many
 * consumers') cannot follow, so its classes reach TypeScript without the
 * members they inherit: no `setConfig`, no `destroy`. Nothing here is exported,
 * so the gap never reaches a consumer's types.
 */
interface UnovisPart {
  setConfig(config: never): void;
  destroy(): void;
}
interface UnovisContainer {
  updateContainer(config: never, preventRender?: boolean): void;
  setData(data: never, preventRender?: boolean): void;
  render(duration?: number): void;
  destroy(): void;
}
const part = (instance: unknown) => instance as UnovisPart;
const holder = (instance: unknown) => instance as UnovisContainer;

const CURVES: Record<ChartCurve, `${CurveType}`> = {
  linear: "linear",
  monotone: "monotoneX",
  step: "step",
};

/**
 * Draw `spec` into `element`, which should be the frame's plot box.
 *
 * Call it in the browser only: once a component has mounted, never during a
 * server render. Unovis imports safely in Node, but it measures and draws
 * against a real document.
 */
export function mountChart(element: HTMLElement, spec: ChartSpec): MountedChart {
  let current: Instance | null = null;
  let latest = spec;
  let destroyed = false;
  const start = () => {
    if (!destroyed && !current) current = create(element, latest);
  };
  const faces = fontsToLoad(element);
  if (faces) void faces.then(start);
  else start();
  // A theme that changes spacing, radius or type redraws the plot from scratch:
  // its radii and paddings are numbers in Unovis' config, and its label widths
  // were measured in the old type. Unovis' measurement cache is keyed by the
  // classes inside the plot, not by the theme around it, so it is cleared
  // first. A new font family is loaded before the redraw, as at mount.
  const stopWatching = watchChartTheme(element, () => {
    const redraw = () => {
      if (destroyed || !current) return;
      clearTextMeasurementCache();
      current.destroy();
      current = create(element, latest);
    };
    const pending = fontsToLoad(element);
    if (pending) void pending.then(redraw);
    else redraw();
  });
  return {
    update(next) {
      latest = next;
      if (!current) return;
      if (structureOf(next) !== current.structure) {
        current.destroy();
        current = create(element, next);
      } else {
        current.update(next);
      }
    },
    destroy() {
      destroyed = true;
      stopWatching();
      current?.destroy();
      current = null;
    },
  };
}

/**
 * The webfont faces a chart's text is drawn in, loaded before the first draw.
 *
 * Unovis sizes the axes' margins from label widths it measures, and caches the
 * measurements. A webfont loads lazily, when text first asks for it, so at mount
 * `document.fonts` can report everything loaded while the chart's own face has
 * never been requested: the labels are measured in the fallback face, the real
 * one arrives a moment later and draws wider, and the margin stays as measured.
 * That shifted a stacked bar chart's plot by 6px from one run to the next.
 * Asking for the faces first makes the measurement the real face's every time.
 *
 * Returns null when there is nothing to wait for: no font API (jsdom, old
 * browsers) or every face already loaded, so a chart on a warm page draws in
 * the same tick it mounts.
 */
function fontsToLoad(element: HTMLElement): Promise<unknown> | null {
  const fonts = element.ownerDocument.fonts as FontFaceSet | undefined;
  const view = element.ownerDocument.defaultView;
  if (!fonts?.load || !view) return null;
  const family = view.getComputedStyle(element).fontFamily;
  if (!family) return null;
  // The weights chart text uses: tick and legend labels, the readout's values,
  // the donut's centre figure. The size only selects the face; any will do.
  const wanted = ["400", "500", "600"].map((weight) => `${weight} 12px ${family}`);
  if (fonts.status !== "loading" && wanted.every((font) => fonts.check(font))) return null;
  return Promise.all(wanted.map((font) => fonts.load(font).catch(() => []))).then(() => fonts.ready);
}

interface Instance {
  structure: string;
  update(spec: ChartSpec): void;
  destroy(): void;
}

/**
 * The parts of a spec that decide which Unovis components exist. Anything else
 * changes in place, through `setConfig`, so data and colour changes animate
 * instead of redrawing from nothing.
 */
function structureOf(spec: ChartSpec): string {
  if (spec.kind === "donut") return "donut";
  if (spec.kind === "sparkline")
    return `sparkline:${spec.variant ?? "line"}:${spec.index ? "x" : "i"}`;
  const visible = visibleSeries(resolveSeries(spec.series, spec.hidden)).length;
  const shape =
    spec.kind === "bar" ? `${spec.layout ?? "grouped"}:${spec.orientation ?? "vertical"}` : "";
  // Area draws one wash per visible series, so the count is structure there.
  const count = spec.kind === "area" ? `:${visible}` : "";
  return `${spec.kind}:${shape}:${inferIndexType(spec.data, spec.index)}${count}`;
}

function create(element: HTMLElement, spec: ChartSpec): Instance {
  if (spec.kind === "donut") return createDonut(element, spec);
  if (spec.kind === "sparkline") return createSparkline(element, spec);
  return createXY(element, spec);
}

const duration = () => (prefersReducedMotion() ? 0 : CHART_MARKS.duration);

/**
 * The first frame is drawn at once; only updates animate.
 *
 * A chart mounts straight after hydration, where its box has sat empty at its
 * final height. Growing the bars in from zero there reads as the page still
 * loading, and it is also invisible to every "wait for animations" check (d3
 * transitions are not Web Animations), so a screenshot or an axe run could
 * catch it mid-way. Data changes after that still move, unless motion is
 * reduced.
 */
const FIRST_FRAME = { duration: 0 };

// ─── Line, area, bar ─────────────────────────────────────────────────────────

/** How each row is placed along the index: by position for categories, by value otherwise. */
function indexAccessor(type: ChartIndexType, index: string, data: readonly ChartDatum[]) {
  if (type === "category") {
    const positions = new Map(data.map((row, i) => [row, i]));
    return (d: ChartDatum) => positions.get(d) ?? 0;
  }
  if (type === "date") return (d: ChartDatum) => (d[index] as Date).getTime();
  return (d: ChartDatum) => d[index] as number;
}

interface XYBuild {
  structure: string;
  data: ChartDatum[];
  container: Record<string, unknown>;
  marks: Array<{ make: (config: never) => UnovisPart; config: Record<string, unknown> }>;
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  crosshair?: Record<string, unknown>;
  tooltip?: Record<string, unknown>;
}

function buildXY(element: HTMLElement, spec: XYChartSpec): XYBuild {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const series = visibleSeries(resolveSeries(spec.series, spec.hidden));
  const type = inferIndexType(data, spec.index);
  const x = indexAccessor(type, spec.index, data);
  const ys = series.map((s) => (d: ChartDatum) => toNumber(d[s.key]) ?? undefined);
  const color = (_: unknown, i: number) => series[i]?.colorVar ?? chartColorVar("other");
  const horizontal = spec.kind === "bar" && spec.orientation === "horizontal";
  const stacked = spec.kind === "bar" && spec.layout === "stacked";

  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const indexTick =
    type === "category"
      ? (i: number) => indexText(data[Math.round(i)]?.[spec.index])
      : type === "date"
        ? (v: number) => indexText(new Date(v))
        : (v: number) => indexText(v);
  const valueTick = axisValueFormatter(
    maxAbsValue(
      data,
      series.map((s) => s.key),
      stacked,
    ),
    spec.valueFormat,
    spec.locale,
  );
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
  const valueAxis = {
    tickFormat: valueTick,
    numTicks: VALUE_TICKS,
    gridLine: spec.grid ?? true,
    tickLine: false,
    domainLine: false,
  };

  const marks: XYBuild["marks"] = [];
  const line = {
    x,
    y: ys,
    color,
    lineWidth: CHART_MARKS.lineWidth,
    curveType: CURVES[spec.curve ?? "monotone"],
  };
  if (spec.kind === "line") {
    marks.push({ make: (c) => part(new Line(c)), config: line });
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
          opacity: CHART_MARKS.areaOpacity,
          curveType: CURVES[spec.curve ?? "monotone"],
        },
      });
    });
    marks.push({ make: (c) => part(new Line(c)), config: line });
  } else {
    const bar = {
      x,
      y: ys,
      color,
      barMaxWidth: CHART_MARKS.barMaxWidth,
      roundedCorners: theme.barRadius,
      orientation: (horizontal ? "horizontal" : "vertical") as `${Orientation}`,
    };
    if (stacked) marks.push({ make: (c) => part(new StackedBar(c)), config: bar });
    else
      marks.push({
        make: (c) => part(new GroupedBar(c)),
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

  const showTooltip = spec.tooltip ?? true;
  const readoutRows = (d: ChartDatum, only?: ResolvedSeries): ReadoutRow[] =>
    (only ? [only] : series).map((s) => ({
      label: s.label,
      value: formatValue(toNumber(d[s.key]), s.format ?? spec.valueFormat, spec.locale),
      colorVar: s.colorVar,
      shape: spec.kind === "bar" ? "rect" : "line",
    }));

  let crosshair: XYBuild["crosshair"];
  let tooltip: XYBuild["tooltip"];
  if (showTooltip && spec.kind !== "bar") {
    // The crosshair finds the x; the readout lists every series there, so the
    // pointer never has to land on a 2px line to read a value.
    crosshair = {
      template: (d: ChartDatum) => readoutElement(doc, indexText(d[spec.index]), readoutRows(d)),
      color,
      snapToData: true,
    };
  } else if (showTooltip) {
    const barClass = stacked ? StackedBar.selectors.bar : GroupedBar.selectors.bar;
    tooltip = {
      triggers: {
        [barClass]: (d: ChartDatum, i: number, els: Element[]) => {
          const s = series[seriesIndexOf(els[i])];
          return s ? readoutElement(doc, indexText(d[spec.index]), readoutRows(d, s)) : null;
        },
      },
    };
  }

  // Bars and area washes grow from zero, so zero is in their domain; a line's
  // need not be. A horizontal bar chart's value axis is x.
  const valueDomain = niceValueDomain(
    data,
    series.map((s) => s.key),
    { stacked, zero: spec.kind !== "line" },
    spec.yDomain,
  );
  return {
    structure: structureOf(spec),
    data,
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for what hangs off its edges: the first and last
      // index labels, centred on points at the very ends, and the top value
      // label, centred on the top gridline. Without it they are cut in half.
      padding: horizontal
        ? { top: theme.space1, right: theme.space4, bottom: theme.space1, left: 0 }
        : { top: theme.space2, right: theme.space4, bottom: 0, left: theme.space4 },
      // Beside the labels Unovis measured, which it sets flush against the
      // plot's edge; this margin adds to its own. Horizontal bars get more:
      // Unovis' margin pass under-measures long category labels there by
      // around 15% (it allowed 60px for an "North America" that draws at 70),
      // for reasons not worth patching Unovis over. With this, and the plot
      // letting labels overflow rather than clipping them (vis.css), a label
      // up to the 160px wrap width stays whole. CHARTS.md lists it.
      margin: { top: 0, right: 0, bottom: 0, left: horizontal ? theme.space4 : theme.space1 },
      // Horizontal bars read top to bottom in data order, like a list.
      ...(horizontal ? { yDirection: "south" } : {}),
      ...(valueDomain ? { [horizontal ? "xDomain" : "yDomain"]: valueDomain } : {}),
    },
    marks,
    xAxis: horizontal ? valueAxis : indexAxis,
    yAxis: horizontal ? indexAxis : valueAxis,
    crosshair,
    tooltip,
  };
}

/** Which series a hovered bar belongs to: its place among its group's bars, which Unovis draws in series order. */
function seriesIndexOf(bar: Element | undefined): number {
  if (!bar?.parentElement) return 0;
  const siblings = Array.from(bar.parentElement.children).filter(
    (el) => el.tagName === bar.tagName,
  );
  return Math.max(0, siblings.indexOf(bar));
}

function createXY(element: HTMLElement, first: XYChartSpec): Instance {
  let build = buildXY(element, first);
  const marks = build.marks.map((m) => m.make(build_(m.config)));
  const xAxis = part(new Axis(build.xAxis as never));
  const yAxis = part(new Axis(build.yAxis as never));
  let crosshair = build.crosshair ? part(new Crosshair(build.crosshair as never)) : undefined;
  let tooltip = build.tooltip ? part(new Tooltip(build.tooltip as never)) : undefined;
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
  return {
    structure: build.structure,
    update(spec) {
      build = buildXY(element, spec as XYChartSpec);
      build.marks.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      xAxis.setConfig(build.xAxis as never);
      yAxis.setConfig(build.yAxis as never);
      // The crosshair and tooltip come and go with `tooltip`, so they are
      // rebuilt rather than reconfigured; both are cheap and stateless.
      crosshair?.destroy();
      tooltip?.destroy();
      crosshair = build.crosshair ? part(new Crosshair(build.crosshair as never)) : undefined;
      tooltip = build.tooltip ? part(new Tooltip(build.tooltip as never)) : undefined;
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

/** Unovis' constructor and `setConfig` take the same object; this only narrows the type. */
const build_ = (config: Record<string, unknown>) => config as never;

// ─── Donut ───────────────────────────────────────────────────────────────────

function buildDonut(element: HTMLElement, spec: DonutChartSpec) {
  const doc = element.ownerDocument;
  const categories = donutCategories(
    spec.data,
    spec.index,
    spec.value,
    spec.hidden,
    spec.otherLabel,
  );
  const total = categories.filter((c) => !c.hidden).reduce((sum, c) => sum + c.value, 0);
  const share = new Intl.NumberFormat(spec.locale, { style: "percent", maximumFractionDigits: 1 });
  const donut = {
    // A hidden slice is drawn at zero rather than dropped, so every other
    // slice keeps its datum, and therefore its colour.
    value: (c: DonutCategory) => (c.hidden ? 0 : c.value),
    color: (c: DonutCategory) => c.colorVar,
    id: (c: DonutCategory) => c.key,
    arcWidth: CHART_MARKS.donutArcWidth,
    padAngle: CHART_MARKS.donutPadAngle,
    cornerRadius: readChartTheme(element).donutRadius,
    showEmptySegments: false,
    centralLabel: spec.centerValue,
    centralSubLabel: spec.centerLabel,
  };
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          triggers: {
            [Donut.selectors.segment]: (d: { data: DonutCategory }) => {
              const c = d.data;
              const value = formatValue(c.value, spec.valueFormat, spec.locale);
              return readoutElement(doc, null, [
                {
                  label: total ? `${c.label}, ${share.format(c.value / total)}` : c.label,
                  value,
                  colorVar: c.colorVar,
                  shape: "rect",
                },
              ]);
            },
          },
        }
      : undefined;
  return { categories, donut, tooltip };
}

function createDonut(element: HTMLElement, first: DonutChartSpec): Instance {
  let built = buildDonut(element, first);
  const donut = part(new Donut<DonutCategory>(built.donut as never));
  let tooltip = built.tooltip ? part(new Tooltip(built.tooltip as never)) : undefined;
  const container = holder(
    new SingleContainer<DonutCategory[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: donut, tooltip } as never,
      built.categories,
    ),
  );
  return {
    structure: "donut",
    update(spec) {
      built = buildDonut(element, spec as DonutChartSpec);
      donut.setConfig(built.donut as never);
      tooltip?.destroy();
      tooltip = built.tooltip ? part(new Tooltip(built.tooltip as never)) : undefined;
      container.updateContainer(
        { height: spec.height, duration: duration(), component: donut, tooltip } as never,
        true,
      );
      container.setData(built.categories as never);
    },
    destroy() {
      container.destroy();
    },
  };
}

// ─── Sparkline ───────────────────────────────────────────────────────────────

function buildSparkline(spec: SparklineSpec) {
  const data = [...spec.data];
  const type = spec.index ? inferIndexType(data, spec.index) : "category";
  const x =
    spec.index && type !== "category"
      ? indexAccessor(type, spec.index, data)
      : indexAccessor("category", "", data);
  const y = (d: ChartDatum) => toNumber(d[spec.value]) ?? undefined;
  // The brand colour goes through a custom property sparkline.css declares, so
  // the token contract names it.
  const colorVar =
    spec.color === "brand" ? "var(--chart-brand-color)" : chartColorVar(spec.color ?? 1);
  const marks: Array<{ make: (c: never) => UnovisPart; config: Record<string, unknown> }> = [];
  if ((spec.variant ?? "line") === "area") {
    marks.push({
      make: (c) => part(new Area(c)),
      config: {
        x,
        y,
        color: () => colorVar,
        opacity: CHART_MARKS.areaOpacity,
        curveType: "monotoneX",
      },
    });
  }
  marks.push({
    make: (c) => part(new Line(c)),
    config: {
      x,
      y,
      color: () => colorVar,
      lineWidth: CHART_MARKS.lineWidth,
      curveType: "monotoneX",
    },
  });
  return {
    data,
    marks,
    // Room for half a stroke on every side, so the line's peaks are not clipped.
    container: {
      height: spec.height,
      duration: duration(),
      margin: { top: 2, right: 2, bottom: 2, left: 2 },
    },
  };
}

function createSparkline(element: HTMLElement, first: SparklineSpec): Instance {
  let built = buildSparkline(first);
  const marks = built.marks.map((m) => m.make(build_(m.config)));
  const container = holder(
    new XYContainer<ChartDatum>(
      element,
      { ...built.container, ...FIRST_FRAME, components: marks } as never,
      built.data,
    ),
  );
  return {
    structure: structureOf(first),
    update(spec) {
      built = buildSparkline(spec as SparklineSpec);
      built.marks.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      container.updateContainer({ ...built.container, components: marks } as never, true);
      container.setData(built.data as never);
    },
    destroy() {
      container.destroy();
    },
  };
}

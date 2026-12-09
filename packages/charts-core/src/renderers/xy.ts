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
import type { Orientation } from "@unovis/ts/types/position";

import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceValueDomain,
  VALUE_TICKS,
} from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readChartTheme } from "../theme.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import {
  chartColorVar,
  resolveSeries,
  toNumber,
  visibleSeries,
  type ResolvedSeries,
} from "../series.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import type {
  ChartBarLayout,
  ChartCurve,
  ChartDatum,
  ChartIndexFormat,
  ChartOrientation,
  ChartSeries,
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
import { boundDatum, HeldTooltip, markActive } from "./held-tooltip.js";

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

function xyStructure(spec: XYChartSpec): string {
  const visible = visibleSeries(resolveSeries(spec.series, spec.hidden)).length;
  const shape =
    spec.kind === "bar" ? `${spec.layout ?? "grouped"}:${spec.orientation ?? "vertical"}` : "";
  // Area draws one wash per visible series, so the count is structure there.
  const count = spec.kind === "area" ? `:${visible}` : "";
  return `${spec.kind}:${shape}:${inferIndexType(spec.data, spec.index)}${count}`;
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
  const barGroup = stacked ? StackedBar.selectors.barGroup : GroupedBar.selectors.barGroup;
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
    structure: xyStructure(spec),
    data,
    x,
    title: (d) => indexText(d[spec.index]),
    rows: (d) => readoutRows(d),
    barGroup: spec.kind === "bar" ? barGroup : undefined,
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

function createXY(element: HTMLElement, first: XYChartSpec): ChartInstance<XYChartSpec> {
  const doc = element.ownerDocument;
  let build = buildXY(element, first);
  const marks = build.marks.map((m) => m.make(build_(m.config)));
  const xAxis = part(new Axis(build.xAxis as never));
  const yAxis = part(new Axis(build.yAxis as never));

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
    update(spec) {
      build = buildXY(element, spec);
      build.marks.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      xAxis.setConfig(build.xAxis as never);
      yAxis.setConfig(build.yAxis as never);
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

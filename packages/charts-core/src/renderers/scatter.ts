/**
 * Scatter charts: a point per row, placed by two of its fields, sized by a
 * third for a bubble chart, and coloured by its group.
 *
 * Unovis' Scatter draws the points in one XYContainer, between two value
 * axes that each name their field. What is ours is the readout: points are
 * small and often close, so the pointer reads the nearest one within reach
 * rather than only the one exactly under it, and the keyboard steps through
 * them in the table's order.
 *
 * `variant="hexbin"` counts the points into hexagons instead (hexbin.ts).
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";
import { Plotline } from "@unovis/ts/components/plotline";
import { Scatter } from "@unovis/ts/components/scatter";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import {
  axisValueFormatter,
  formatIndex,
  niceDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { CHART_CLASS } from "../frame.js";
import { CHART_MARKS } from "../marks.js";
import { scatterFields, type ScatterFields } from "../models/scatter.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { toNumber } from "../series.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartDatum,
  ChartIndexFormat,
  ChartScatterVariant,
  ChartValueFormat,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { createHexbin, hexbinOn } from "./hexbin.js";
import { boundDatum, markActive } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

export interface ScatterChartSpec extends ChartSpecBase {
  kind: "scatter";
  /** The field placing each point across: a number or a `Date`. */
  x: string;
  /** The field placing each point up: a number. */
  y: string;
  /** The field sizing each point, for a bubble chart: a bubble's area is in proportion to it. */
  size?: string;
  /** The field sorting points into groups, each its own colour and legend entry. */
  group?: string;
  /** The field naming each point, for its readout and its row in the table. */
  index?: string;
  /** Groups not drawn. The legend toggles them. */
  hidden?: readonly string[];
  /** Each field's name, on its axis, in the readout and in the table. Default: the field. */
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  groupLabel?: string;
  /** How `x` values are written: Intl number or date options, or a function. `valueFormat` writes `y`. */
  xFormat?: ChartIndexFormat;
  /** How `size` values are written. */
  sizeFormat?: ChartValueFormat;
  /** Fix either end of an axis; `undefined` leaves that end to the data, rounded out to a tick. */
  xDomain?: [number | undefined, number | undefined];
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across both axes. On by default. */
  grid?: boolean;
  /**
   * `points` (the default) or `hexbin`: hexagons coloured by how many points
   * each holds, for a number `x`. A hexbin leaves out `size` and `group`.
   */
  variant?: ChartScatterVariant;
  /** About how many hexagons fit across a hexbin. Default: 20. */
  hexbinColumns?: number;
  /** What a hexbin's cells count, in the readout, the table and the scale legend. Default: "Count". */
  countLabel?: string;
}

/** One drawn point: its row, where it sits, and its step among the rows the keyboard reaches. */
interface ScatterPoint {
  row: ChartDatum;
  /** Unovis' join key: the row's place in the data, so a point stays itself across updates. */
  key: string;
  x: number;
  y: number;
  diameter: number;
  colorVar: string;
  /** Its place among the steps, or -1 for a point outside fixed domains, which is not drawn. */
  step: number;
}

function scatterStructure(spec: ScatterChartSpec): string {
  // The axes' scales follow what `x` holds, and a hexbin draws other marks;
  // everything else is config.
  return hexbinOn(spec) ? "scatter:hexbin" : `scatter:${scatterFields(spec).xType}`;
}

/** Draws `scatter` specs. */
export const scatterRenderer: ChartRenderer<ScatterChartSpec> = {
  structureOf: scatterStructure,
  create: (element, spec) =>
    hexbinOn(spec)
      ? createHexbin(element, spec, scatterStructure(spec))
      : createScatter(element, spec),
};

/**
 * Unovis' Scatter, with its points kept in drawing order. On an update d3
 * appends a point that joins after the ones already drawn, so a bubble that
 * comes back would cover a smaller one; ordering after each draw puts every
 * point back in the order it was given, largest first.
 */
class OrderedScatter extends Scatter<ScatterPoint> {
  override _render(customDuration?: number): void {
    super._render(customDuration);
    (this as unknown as { _points?: { order(): void } })._points?.order();
  }
}

/** A domain from the extent of `values`, rounded out to ticks unless `round` is off, with `fixed` ends kept. */
function domainOf(
  values: readonly number[],
  fixed: readonly [number | undefined, number | undefined] | undefined,
  round: boolean,
): [number, number] | null {
  if (!values.length) return null;
  let min = Math.min(...values);
  let max = Math.max(...values);
  // One value, or all the same: a unit either side, so the point sits mid-axis.
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const ends = fixed ?? [undefined, undefined];
  if (!round) {
    const start = ends[0] ?? min;
    const stop = ends[1] ?? max;
    return stop > start ? [start, stop] : null;
  }
  return niceDomain(min, max, ends);
}

interface ScatterBuild {
  fields: ScatterFields;
  /** Drawn points, in drawing order: bubbles largest first, so a small one is never hidden under a large. */
  drawn: ScatterPoint[];
  /** The points the keyboard steps through, in the table's order. */
  steps: ScatterPoint[];
  scatter: Record<string, unknown>;
  zero: { x: Record<string, unknown>; y: Record<string, unknown> };
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  title(row: ChartDatum): string | null;
  rows(row: ChartDatum): ReadoutRow[];
}

function buildScatter(element: HTMLElement, spec: ScatterChartSpec): ScatterBuild {
  const theme = readChartTheme(element);
  const fields = scatterFields(spec);
  const { xType } = fields;
  // Categories sit at whole positions, one per distinct value, in first-seen order.
  const categories = new Map<string, number>();
  if (xType === "category") {
    for (const row of spec.data) {
      const value = row[spec.x];
      if (value !== null && value !== undefined && !categories.has(String(value)))
        categories.set(String(value), categories.size);
    }
  }
  const xOf = (row: ChartDatum): number | null => {
    const value = row[spec.x];
    if (xType === "date") return value instanceof Date ? value.getTime() : null;
    if (xType === "category")
      return value === null || value === undefined ? null : (categories.get(String(value)) ?? null);
    return toNumber(value);
  };

  // A bubble's area is in proportion to its value, against the largest in the
  // data, hidden groups too, so hiding a group never resizes the rest.
  const sizeOf = (row: ChartDatum) => (spec.size === undefined ? null : toNumber(row[spec.size]));
  const largest = Math.max(0, ...spec.data.map((row) => sizeOf(row) ?? 0));
  const diameterOf = (row: ChartDatum) => {
    if (spec.size === undefined) return CHART_MARKS.scatterPointSize;
    const value = sizeOf(row);
    if (value === null || value <= 0 || largest <= 0) return CHART_MARKS.bubbleMinSize;
    return Math.max(
      CHART_MARKS.bubbleMinSize,
      CHART_MARKS.bubbleMaxSize * Math.sqrt(value / largest),
    );
  };

  const points: ScatterPoint[] = [];
  spec.data.forEach((row, i) => {
    if (!fields.shown(row)) return;
    const x = xOf(row);
    const y = toNumber(row[spec.y]);
    if (x === null || y === null) return;
    const colorVar = fields.groupOf(row).colorVar;
    points.push({ row, key: `${i}`, x, y, diameter: diameterOf(row), colorVar, step: -1 });
  });

  const xDomain =
    xType === "category"
      ? categories.size
        ? ([-0.5, categories.size - 0.5] as [number, number])
        : null
      : domainOf(
          points.map((p) => p.x),
          spec.xDomain,
          xType === "number",
        );
  const yDomain = domainOf(
    points.map((p) => p.y),
    spec.yDomain,
    true,
  );
  // A point outside a fixed domain is not drawn, so the keyboard skips it.
  const inside = (p: ScatterPoint) =>
    (!xDomain || (p.x >= xDomain[0] && p.x <= xDomain[1])) &&
    (!yDomain || (p.y >= yDomain[0] && p.y <= yDomain[1]));
  const steps = points.filter(inside);
  steps.forEach((p, i) => (p.step = i));
  const drawn =
    spec.size === undefined ? steps : [...steps].sort((a, b) => b.diameter - a.diameter);

  const grid = spec.grid ?? true;
  const xTicks = xType === "number" && xDomain ? valueTicks(xDomain) : undefined;
  const yTicks = yDomain ? valueTicks(yDomain) : undefined;
  const span = (d: [number, number] | null) => (d ? Math.max(Math.abs(d[0]), Math.abs(d[1])) : 0);
  const xNumberFormat = spec.xFormat as ChartValueFormat | undefined;
  const xTick =
    xType === "date"
      ? (v: number) => formatIndex(new Date(v), "date", spec.xFormat, spec.locale)
      : xType === "category"
        ? (v: number) => [...categories.keys()][Math.round(v)] ?? ""
        : axisValueFormatter(
            span(xDomain),
            xTicks ? tickPrecision(xTicks, xNumberFormat) : xNumberFormat,
            spec.locale,
          );
  const yTick = axisValueFormatter(
    span(yDomain),
    yTicks ? tickPrecision(yTicks, spec.valueFormat) : spec.valueFormat,
    spec.locale,
  );

  // The last tick across, centred on the plot's right edge, hangs half its
  // width past it.
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const lastX = xType === "category" ? categories.size - 1 : (xTicks?.at(-1) ?? xDomain?.[1]);
  const lastTick =
    lastX === undefined ? 0 : measureTextWidth(xTick(lastX), `600 ${theme.textSize}px ${family}`);

  // Where an axis runs from negative to positive, zero is a solid line in the
  // axis colour, as on the other charts. Always a component, null when the
  // domain does not cross zero.
  const crosses = (d: [number, number] | null) => (d && d[0] < 0 && d[1] >= 0 ? 0 : null);
  const zeroLine = (axis: "x" | "y", value: number | null) => ({
    x: (p: ScatterPoint) => p.x,
    excludeFromDomainCalculation: true,
    axis,
    value,
    color: "var(--color-chart-axis)",
    lineWidth: 1,
    lineStyle: "solid",
  });

  const title = (row: ChartDatum) =>
    fields.name?.(row) ?? (spec.group !== undefined ? fields.groupOf(row).label : null);
  const rows = (row: ChartDatum): ReadoutRow[] => {
    const colorVar = fields.groupOf(row).colorVar;
    const read = (field: { label: string; text(row: ChartDatum): string }): ReadoutRow => ({
      label: field.label,
      value: field.text(row),
      colorVar,
      shape: "point",
    });
    const out = [read(fields.x), read(fields.y)];
    if (fields.size) out.push(read(fields.size));
    // A named point's group is a row of its own; an unnamed one's is the title.
    if (fields.group && fields.name) out.push(read(fields.group));
    return out;
  };

  return {
    fields,
    drawn,
    steps,
    scatter: {
      x: (p: ScatterPoint) => p.x,
      y: (p: ScatterPoint) => p.y,
      id: (p: ScatterPoint) => p.key,
      color: (p: ScatterPoint) => p.colorVar,
      size: (p: ScatterPoint) => p.diameter,
      // The 2px ring in the surface colour a line's points wear, so a point
      // stays whole where it overlaps another.
      strokeColor: "var(--chart-surface)",
      strokeWidth: 2,
    },
    zero: {
      x: zeroLine("x", xType === "number" ? crosses(xDomain) : null),
      y: zeroLine("y", crosses(yDomain)),
    },
    xAxis: {
      label: fields.x.label,
      tickFormat: xTick,
      ...(xType === "category"
        ? { tickValues: [...categories.values()] }
        : xTicks
          ? { tickValues: xTicks }
          : { numTicks: 6 }),
      gridLine: grid,
      tickLine: false,
      domainLine: true,
      tickTextHideOverlapping: true,
      // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
      tickTextAdaptiveSets: true,
    },
    yAxis: {
      label: fields.y.label,
      tickFormat: yTick,
      numTicks: VALUE_TICKS,
      ...(yTicks ? { tickValues: yTicks } : {}),
      gridLine: grid,
      tickLine: false,
      domainLine: false,
    },
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for the top tick label, centred on the top
      // gridline, and the last one across, centred on its tick. Points at the
      // edges need none: Unovis keeps each whole by its size (`bleed`).
      padding: {
        top: theme.space2,
        right: Math.max(theme.space4, Math.ceil(lastTick / 2) + theme.space1),
        bottom: 0,
        left: 0,
      },
      margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      yDirection: "north",
      ...(xDomain ? { xDomain } : {}),
      ...(yDomain ? { yDomain } : {}),
    },
    tooltip: spec.tooltip ?? true,
    title,
    rows,
  };
}

/** The scatter's own scales and group, as Unovis' XYComponentCore keeps them. */
interface ScatterScales {
  xScale(value: number): number;
  yScale(value: number): number;
  g: { node(): SVGGElement | null };
}

function createScatter(
  element: HTMLElement,
  first: ScatterChartSpec,
): ChartInstance<ScatterChartSpec> {
  const doc = element.ownerDocument;
  let build = buildScatter(element, first);
  const scatter = new OrderedScatter(build_(build.scatter));
  const zeroX = part(new Plotline(build_(build.zero.x)));
  const zeroY = part(new Plotline(build_(build.zero.y)));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new XYContainer<ScatterPoint>(
      element,
      {
        ...build.container,
        ...FIRST_FRAME,
        components: [part(scatter), zeroX, zeroY],
        xAxis,
        yAxis,
        tooltip,
      } as never,
      build.drawn,
    ),
  );

  const pointSelector = `.${Scatter.selectors.point}`;
  const pointEls = () => [...element.querySelectorAll(pointSelector)];
  /** A point's drawn group, found by the row d3 bound to it. */
  const elementOf = (point: ScatterPoint) =>
    pointEls().find((el) => (boundDatum(el) as ScatterPoint | undefined)?.row === point.row);

  // The step the keyboard or a pin is showing, which hover leaves alone, and
  // the point the pointer is reading.
  let shown: number | undefined;
  let hovered: ScatterPoint | undefined;
  // The point picked out is lifted over its neighbours, and put back after.
  let lowered: (() => void) | undefined;
  const pick = (el: Element | undefined) => {
    lowered?.();
    lowered = undefined;
    markActive(element, el ?? null);
    const parent = el?.parentNode;
    if (!el || !parent) return;
    const next = el.nextSibling;
    parent.appendChild(el);
    lowered = () => {
      if (el.parentNode === parent && next?.parentNode === parent) parent.insertBefore(el, next);
    };
  };
  const readout = (point: ScatterPoint) =>
    readoutElement(doc, build.title(point.row), build.rows(point.row));

  /** The point the pointer reads: the topmost it is over, else the nearest within reach. */
  const nearest = (clientX: number, clientY: number): ScatterPoint | undefined => {
    const { xScale, yScale, g } = scatter as unknown as ScatterScales;
    const ctm = g.node()?.getScreenCTM();
    if (!ctm) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    let over: ScatterPoint | undefined;
    let near: ScatterPoint | undefined;
    let nearDistance: number = CHART_MARKS.pointHitRadius;
    for (const p of build.drawn) {
      const edge = Math.hypot(xScale(p.x) - at.x, yScale(p.y) - at.y) - p.diameter / 2;
      // Later points are drawn over earlier ones, so the last one under the
      // pointer is the one the reader sees.
      if (edge <= 0) over = p;
      else if (edge < nearDistance) {
        near = p;
        nearDistance = edge;
      }
    }
    return over ?? near;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const point = nearest(event.clientX, event.clientY);
    if (point === hovered) return;
    hovered = point;
    const el = point && elementOf(point);
    if (point && el) {
      tooltip.render(readout(point));
      tooltip.placeByElement(el as SVGElement);
    } else {
      tooltip.hide();
    }
    pick(el);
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
      return tooltip ? build.steps.length : 0;
    },
    show(i) {
      const point = build.steps[i]!;
      shown = i;
      hovered = undefined;
      const el = elementOf(point);
      if (el) tooltip?.hold(readout(point), el);
      pick(el);
      return readoutText(build.title(point.row), build.rows(point.row));
    },
    stepAt(_target, point) {
      // A click pins what the pointer is reading, which need not be under it.
      // Read from the point: a tap moves no pointer first.
      return ((point && nearest(point.clientX, point.clientY)) ?? hovered)?.step;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure: scatterStructure(first),
    interaction,
    highlight(key) {
      // Every point outside the group whose legend entry is picked steps
      // back; a hidden group, or none, sets none back.
      const group = key === null ? undefined : build.fields.groups.find((g) => g.key === key);
      const keep = group && !group.hidden ? group : undefined;
      for (const el of pointEls()) {
        const point = boundDatum(el) as ScatterPoint | undefined;
        el.classList.toggle(
          CHART_CLASS.mutedMark,
          keep !== undefined && point !== undefined && build.fields.groupOf(point.row) !== keep,
        );
      }
    },
    update(spec) {
      build = buildScatter(element, spec);
      scatter.setConfig(build_(build.scatter));
      zeroX.setConfig(build_(build.zero.x));
      zeroY.setConfig(build_(build.zero.y));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A step shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      lowered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        {
          ...build.container,
          components: [part(scatter), zeroX, zeroY],
          xAxis,
          yAxis,
          tooltip,
        } as never,
        true,
      );
      container.setData(build.drawn as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}

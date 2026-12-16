/**
 * A scatter's hexbin variant: hexagons tiling the plot, each coloured by how
 * many points fall in it, for more points than can be read one by one.
 *
 * The hexagons are tiled in the axes' units rather than in pixels, so the
 * table, which is built before anything is laid out, lists the same cells the
 * plot draws at any size. They are regular on a plot about 2.5 times as wide
 * as it is tall, the shape a chart in a card usually has, and stretch with any
 * other. `hexbinColumns` sets how many fit across.
 *
 * Every cell's colour is a step of the sequential scale, in equal bins from
 * the fewest points a cell holds to the most, and the frame's scale legend
 * shows the same steps (scales.ts), so marks and legend never disagree. The
 * keyboard steps through the cells in the table's order: row by row from the
 * top, left to right.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { HexagonMarks, type HexagonCell } from "../custom/hexagons.js";
import {
  axisValueFormatter,
  formatRange,
  formatValue,
  inferIndexType,
  niceDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction } from "../renderer.js";
import { scaleColorVar, scaleDomain } from "../scales.js";
import { toNumber } from "../series.js";
import { hexbin } from "../stats/hexbin.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type { ChartValueFormat } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive } from "./mark-state.js";
import type { ScatterChartSpec } from "./scatter.js";
import { build_, duration, FIRST_FRAME, holder, part } from "./shared.js";

/** How many hexagons fit across, unless `hexbinColumns` says. */
export const HEXBIN_COLUMNS = 20;
/** What a cell counts, unless `countLabel` says. */
export const HEXBIN_COUNT_LABEL = "Count";
/** The plot shape the hexagons are regular on: this wide for each unit of height. */
const ASPECT = 2.5;
/** The tiling's own units: the plot as this many across, and as many up as ASPECT gives. */
const WIDTH = 1000;
const HEIGHT = WIDTH / ASPECT;

/** One cell with points in it, in the axes' units. */
export interface HexbinCell {
  /** Its place in the tiling, as `column,row`. */
  key: string;
  /** Its centre. */
  x: number;
  y: number;
  /** Its extent across and up, kept inside the plot. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Its six corners, clockwise from the top. */
  corners: [number, number][];
  /** How many points fall in it. */
  count: number;
}

export interface HexbinLayout {
  /** The plot's domains, as the points' scatter would have them; null with no points. */
  xDomain: [number, number] | null;
  yDomain: [number, number] | null;
  /** Each cell with points in it, row by row from the top, left to right. */
  cells: HexbinCell[];
  /** The fewest points a cell holds, and the most: the colour scale's domain. */
  countDomain: [number, number];
  /** Fraction digits that tell one cell's edges from the next, across and up. */
  xDigits: number;
  yDigits: number;
}

/**
 * Whether a scatter spec draws hexagons: it asks to, and its `x` holds numbers,
 * or nothing yet, so an empty hexbin is still one.
 */
export function hexbinOn(spec: Pick<ScatterChartSpec, "variant" | "data" | "x">): boolean {
  if (spec.variant !== "hexbin") return false;
  const empty = spec.data.every((row) => row[spec.x] === null || row[spec.x] === undefined);
  return empty || inferIndexType(spec.data, spec.x) === "number";
}

/** The digits that keep two values `step` apart distinct, whole or in tenths and below. */
function digitsFor(step: number): number {
  if (!(step > 0) || !Number.isFinite(step)) return 0;
  return Math.min(6, Math.max(0, -Math.floor(Math.log10(step))));
}

/** A domain from the extent of `values`, rounded out to ticks, with `fixed` ends kept. */
function domainOf(
  values: readonly number[],
  fixed: readonly [number | undefined, number | undefined] | undefined,
): [number, number] | null {
  if (!values.length) return null;
  let min = Math.min(...values);
  let max = Math.max(...values);
  // All the same: a unit either side, as the scatter does.
  if (min === max) {
    min -= 1;
    max += 1;
  }
  return niceDomain(min, max, fixed);
}

/**
 * The cells, worked out once per data and options: a hexagon wherever points
 * fall, in the domains the scatter would draw them on.
 */
export function hexbinLayout(
  spec: Pick<ScatterChartSpec, "data" | "x" | "y" | "xDomain" | "yDomain" | "hexbinColumns">,
): HexbinLayout {
  const columns = Math.max(1, Math.round(spec.hexbinColumns ?? HEXBIN_COLUMNS));
  const key = [
    "hexbin",
    spec.x,
    spec.y,
    columns,
    spec.xDomain?.join(",") ?? "",
    spec.yDomain?.join(",") ?? "",
  ].join(":");
  return cached(spec.data, key, () => {
    const all: [number, number][] = [];
    for (const row of spec.data) {
      const x = toNumber(row[spec.x]);
      const y = toNumber(row[spec.y]);
      if (x !== null && y !== null) all.push([x, y]);
    }
    const xDomain = domainOf(
      all.map((p) => p[0]),
      spec.xDomain,
    );
    const yDomain = domainOf(
      all.map((p) => p[1]),
      spec.yDomain,
    );
    if (!xDomain || !yDomain) {
      return { xDomain, yDomain, cells: [], countDomain: [0, 0], xDigits: 0, yDigits: 0 };
    }
    const [x0, x1] = xDomain;
    const [y0, y1] = yDomain;
    // Into the tiling's units, y down from the top, and back.
    const toX = (v: number) => ((v - x0) / (x1 - x0)) * WIDTH;
    const toY = (v: number) => ((y1 - v) / (y1 - y0)) * HEIGHT;
    const fromX = (u: number) => x0 + (u / WIDTH) * (x1 - x0);
    const fromY = (u: number) => y1 - (u / HEIGHT) * (y1 - y0);
    // A point outside a fixed domain is not counted, as the scatter draws none.
    const inside = all.filter(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
    const across = WIDTH / columns;
    const radius = across / Math.sqrt(3);
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const cells = hexbin(
      inside.map(([x, y]) => [toX(x), toY(y)] as const),
      radius,
    ).map((bin): HexbinCell => {
      const corners = Array.from({ length: 6 }, (_, i): [number, number] => {
        const angle = (i * Math.PI) / 3;
        return [fromX(bin.x + Math.sin(angle) * radius), fromY(bin.y - Math.cos(angle) * radius)];
      });
      return {
        key: `${Math.round((bin.x / across) * 2)},${Math.round(bin.y / (radius * 1.5))}`,
        x: fromX(bin.x),
        y: fromY(bin.y),
        x0: clamp(fromX(bin.x - across / 2), x0, x1),
        x1: clamp(fromX(bin.x + across / 2), x0, x1),
        y0: clamp(fromY(bin.y + radius), y0, y1),
        y1: clamp(fromY(bin.y - radius), y0, y1),
        corners,
        count: bin.count,
      };
    });
    return {
      xDomain,
      yDomain,
      cells,
      countDomain: scaleDomain(
        "sequential",
        cells.map((c) => c.count),
      ),
      xDigits: digitsFor((x1 - x0) / columns),
      yDigits: digitsFor(((y1 - y0) * radius) / HEIGHT),
    };
  });
}

/** `format`, written to `digits` places unless it says otherwise. */
function rangeFormat(
  format: ChartValueFormat | undefined,
  digits: number,
): ChartValueFormat | undefined {
  if (typeof format === "function" || format?.maximumFractionDigits !== undefined) return format;
  const places = format?.style === "percent" ? Math.max(0, digits - 2) : digits;
  return { ...format, minimumFractionDigits: 0, maximumFractionDigits: places };
}

/** How a cell reads: its extent across and up, and its count, the same in the readout and the table. */
export interface HexbinTexts {
  xLabel: string;
  yLabel: string;
  countLabel: string;
  x(cell: HexbinCell): string;
  y(cell: HexbinCell): string;
  count(cell: HexbinCell): string;
}

export function hexbinTexts(
  spec: Omit<ScatterChartSpec, "kind">,
  layout: HexbinLayout,
): HexbinTexts {
  const xFormat = rangeFormat(spec.xFormat as ChartValueFormat | undefined, layout.xDigits);
  const yFormat = rangeFormat(spec.valueFormat, layout.yDigits);
  return {
    xLabel: spec.xLabel ?? spec.x,
    yLabel: spec.yLabel ?? spec.y,
    countLabel: spec.countLabel ?? HEXBIN_COUNT_LABEL,
    x: (cell) => formatRange(cell.x0, cell.x1, xFormat, spec.locale),
    y: (cell) => formatRange(cell.y0, cell.y1, yFormat, spec.locale),
    count: (cell) => formatValue(cell.count, undefined, spec.locale),
  };
}

interface HexbinBuild {
  layout: HexbinLayout;
  cells: HexagonCell[];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  title(i: number): string;
  rows(i: number): ReadoutRow[];
}

function buildHexbin(element: HTMLElement, spec: ScatterChartSpec): HexbinBuild {
  const theme = readChartTheme(element);
  const layout = hexbinLayout(spec);
  const texts = hexbinTexts(spec, layout);
  const { xDomain, yDomain } = layout;
  const cells: HexagonCell[] = layout.cells.map((cell, index) => ({
    key: cell.key,
    index,
    corners: cell.corners,
    colorVar: scaleColorVar("sequential", cell.count, layout.countDomain),
  }));

  const grid = spec.grid ?? true;
  const xTicks = xDomain ? valueTicks(xDomain) : undefined;
  const yTicks = yDomain ? valueTicks(yDomain) : undefined;
  const span = (d: [number, number] | null) => (d ? Math.max(Math.abs(d[0]), Math.abs(d[1])) : 0);
  const xNumberFormat = spec.xFormat as ChartValueFormat | undefined;
  const xTick = axisValueFormatter(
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
  const lastX = xTicks?.at(-1) ?? xDomain?.[1];
  const lastTick =
    lastX === undefined ? 0 : measureTextWidth(xTick(lastX), `600 ${theme.textSize}px ${family}`);

  return {
    layout,
    cells,
    xAxis: {
      label: texts.xLabel,
      tickFormat: xTick,
      ...(xTicks ? { tickValues: xTicks } : { numTicks: 6 }),
      gridLine: grid,
      tickLine: false,
      domainLine: true,
      tickTextHideOverlapping: true,
      // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
      tickTextAdaptiveSets: true,
    },
    yAxis: {
      label: texts.yLabel,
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
      // gridline, and the last one across, centred on its tick, as the
      // scatter leaves. The hexagons at the edges are clipped there.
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
    title: (i) => {
      const cell = layout.cells[i]!;
      return `${texts.xLabel}: ${texts.x(cell)}, ${texts.yLabel}: ${texts.y(cell)}`;
    },
    rows: (i) => [
      {
        label: texts.countLabel,
        value: texts.count(layout.cells[i]!),
        colorVar: cells[i]!.colorVar,
        shape: "rect",
      },
    ],
  };
}

/** Draws a hexbin scatter: `scatterRenderer` hands a spec here when `hexbinOn` says so. */
export function createHexbin(
  element: HTMLElement,
  first: ScatterChartSpec,
  structure: string,
): ChartInstance<ScatterChartSpec> {
  const doc = element.ownerDocument;
  let build = buildHexbin(element, first);
  const marks = new HexagonMarks();
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new XYContainer<HexagonCell>(
      element,
      {
        ...build.container,
        ...FIRST_FRAME,
        components: [part(marks)],
        xAxis,
        yAxis,
        tooltip,
      } as never,
      build.cells,
    ),
  );

  // The cell the keyboard or a pin is showing, which hover leaves alone, and
  // the cell the pointer is reading.
  let shown: number | undefined;
  let hovered: number | undefined;
  // The hexagon picked out is lifted over its neighbours, so its ring shows
  // whole, and put back after.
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
  const readout = (i: number) => readoutElement(doc, build.title(i), build.rows(i));

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const i = marks.cellAt(event.clientX, event.clientY);
    if (i === hovered) return;
    hovered = i;
    const el = i === undefined ? undefined : marks.hexagonElement(i);
    if (i !== undefined && el) {
      tooltip.render(readout(i));
      tooltip.placeByElement(el);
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
      return tooltip ? build.cells.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = marks.hexagonElement(i);
      if (el) tooltip?.hold(readout(i), el);
      pick(el);
      return readoutText(build.title(i), build.rows(i));
    },
    stepAt(_target, point) {
      // Read from the point: a tap moves no pointer first.
      return point ? (marks.cellAt(point.clientX, point.clientY) ?? hovered) : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure,
    interaction,
    // A hexbin has no groups to pick out.
    highlight() {},
    update(spec) {
      build = buildHexbin(element, spec);
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A step shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      lowered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { ...build.container, components: [part(marks)], xAxis, yAxis, tooltip } as never,
        true,
      );
      container.setData(build.cells as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}

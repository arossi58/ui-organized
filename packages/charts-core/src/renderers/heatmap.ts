/**
 * Heatmaps: a value for each pair of two categories, as a grid of cells
 * coloured by the value. Sessions by weekday and hour, change by region and
 * month.
 *
 * Each row of the data is one cell: its column (`x`), its row (`y`) and its
 * value. Columns and rows take the order their names first appear in. A pair
 * with no row, or a row with no number, is a missing cell, drawn empty and
 * written "–" in the table, never coloured as if it were low.
 *
 * Colour is graded, never categorical: the sequential scale's 7 steps from
 * the least value to the most, or with `colorScale: "diverging"` the 9 steps
 * of the diverging scale either side of 0, for signed values. Equal bins, so
 * the frame's scale legend reads the same steps (`scaleLegend`).
 *
 * The marks are our own grid (`custom/cells.ts`) in one XYContainer, with the
 * column names on the x axis and the row names down the y axis. The pointer
 * reads the cell under it; the keyboard steps through every cell, row by
 * row, as the table lists them.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";

import { GridCells, type GridCell } from "../custom/cells.js";
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { scaleColorVar, scaleDomain, scaleStep, type ChartScaleKind } from "../scales.js";
import { toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type { ChartDatum, ChartIndexFormat } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks, stackedLabelThinning } from "./category-labels.js";

export interface HeatmapChartSpec extends ChartSpecBase {
  kind: "heatmap";
  /** The field naming each cell's column. */
  x: string;
  /** The field naming each cell's row. */
  y: string;
  /** The field holding each cell's value. */
  value: string;
  /** What the readout calls the value. Default: `value`. */
  valueLabel?: string;
  /** How column names are written. */
  xFormat?: ChartIndexFormat;
  /** How row names are written. */
  yFormat?: ChartIndexFormat;
  /** `sequential` (the default) for amounts; `diverging` either side of 0, for signed values. */
  colorScale?: ChartScaleKind;
  /** Each cell's value written in it, where it fits. Off by default. */
  valueLabels?: boolean;
}

/** A column or row of the grid: the name it is keyed by, as the data holds it. */
export interface HeatmapAxisEntry {
  key: string;
  value: unknown;
}

/** One cell of the grid, row by row. */
export interface HeatmapCellValues {
  column: number;
  row: number;
  /** Its value, or null where it is missing. */
  value: number | null;
}

export interface HeatmapLayout {
  columns: HeatmapAxisEntry[];
  rows: HeatmapAxisEntry[];
  /** Every cell, row by row and across each: the table's order and the keyboard's. */
  cells: HeatmapCellValues[];
  /** The colour scale's domain over every value. */
  domain: [number, number];
}

/** What a name is keyed by: a date by its time, anything else by its text. */
const nameKey = (value: unknown) =>
  value instanceof Date ? `d:${value.getTime()}` : `${typeof value}:${String(value)}`;

/** The grid, worked out once per data and fields: the model's table reads the same. */
export function heatmapLayout(
  data: readonly ChartDatum[],
  x: string,
  y: string,
  value: string,
  scale: ChartScaleKind = "sequential",
): HeatmapLayout {
  return cached(data, `heatmap:${x}:${y}:${value}:${scale}`, () => {
    const columns: HeatmapAxisEntry[] = [];
    const rows: HeatmapAxisEntry[] = [];
    const columnOf = new Map<string, number>();
    const rowOf = new Map<string, number>();
    const at = new Map<string, number | null>();
    for (const datum of data) {
      const cx = datum[x];
      const cy = datum[y];
      if (cx === null || cx === undefined || cy === null || cy === undefined) continue;
      const kx = nameKey(cx);
      const ky = nameKey(cy);
      if (!columnOf.has(kx)) columnOf.set(kx, columns.push({ key: kx, value: cx }) - 1);
      if (!rowOf.has(ky)) rowOf.set(ky, rows.push({ key: ky, value: cy }) - 1);
      // The first row for a pair is its value; a repeat is ignored.
      const pair = `${rowOf.get(ky)}:${columnOf.get(kx)}`;
      if (!at.has(pair)) at.set(pair, toNumber(datum[value]));
    }
    const cells: HeatmapCellValues[] = [];
    const values: number[] = [];
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < columns.length; c++) {
        const v = at.get(`${r}:${c}`) ?? null;
        if (v !== null) values.push(v);
        cells.push({ column: c, row: r, value: v });
      }
    }
    return { columns, rows, cells, domain: scaleDomain(scale, values) };
  });
}

/**
 * Whether a cell's label is on a strong fill: one of the sequential scale's
 * top 3 steps, or the diverging scale's outer 2 at either end. Those take the
 * inverse text colour; the rest, nearer the surface, take the body's.
 */
function strong(scale: ChartScaleKind, step: number): boolean {
  return scale === "sequential" ? step >= 5 : step <= 2 || step >= 8;
}

function heatmapStructure(): string {
  return "heatmap";
}

/** Draws `heatmap` specs. */
export const heatmapRenderer: ChartRenderer<HeatmapChartSpec> = {
  structureOf: heatmapStructure,
  create: createHeatmap,
};

interface HeatmapBuild {
  cells: GridCell[];
  marks: Record<string, unknown>;
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  title(i: number): string;
  readout(i: number): ReadoutRow[];
}

function buildHeatmap(element: HTMLElement, spec: HeatmapChartSpec): HeatmapBuild {
  const theme = readChartTheme(element);
  const scale = spec.colorScale ?? "sequential";
  const layout = heatmapLayout(spec.data, spec.x, spec.y, spec.value, scale);
  const xType = inferIndexType(spec.data, spec.x);
  const yType = inferIndexType(spec.data, spec.y);
  const columnText = (c: number) =>
    formatIndex(layout.columns[c]?.value, xType, spec.xFormat, spec.locale);
  const rowText = (r: number) =>
    formatIndex(layout.rows[r]?.value, yType, spec.yFormat, spec.locale);
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";

  const cells: GridCell[] = layout.cells.map((cell) => {
    const drawn: GridCell = {
      key: `${cell.row}:${cell.column}`,
      column: cell.column,
      row: cell.row,
    };
    if (cell.value === null) return drawn;
    const step = scaleStep(scale, cell.value, layout.domain);
    drawn.colorVar = scaleColorVar(scale, cell.value, layout.domain);
    if (spec.valueLabels) {
      drawn.label = formatValue(cell.value, spec.valueFormat, spec.locale);
      drawn.inverse = strong(scale, step);
    }
    return drawn;
  });

  // Stacked category labels each name a row, so all are shown while the rows
  // have room for them (see stackedLabelThinning).
  const rowThinning = stackedLabelThinning(
    layout.rows.map((_, r) => rowText(r)),
    (spec.height - 48) / Math.max(layout.rows.length, 1),
    theme.textSize,
    Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
    `600 ${theme.textSize}px ${family}`,
  );
  const category = {
    gridLine: false,
    tickLine: false,
    domainLine: false,
  };
  return {
    cells,
    marks: {
      gap: 2,
      // A cell is small, so it takes the small radius a donut slice does.
      radius: theme.donutRadius,
      labelFont: `500 ${theme.textSize}px ${family}`,
      labelSize: theme.textSize,
    },
    xAxis: {
      ...category,
      ...SIDE_BY_SIDE_THINNING,
      tickFormat: (i: number) => columnText(Math.round(i)),
      tickValues: categoryTicks(layout.columns.length, SIDE_BY_SIDE_THINNING),
    },
    yAxis: {
      ...category,
      ...rowThinning,
      tickFormat: (i: number) => rowText(Math.round(i)),
      tickValues: categoryTicks(layout.rows.length, rowThinning),
      // As on horizontal bars: a long row name wraps at a width in ems of the
      // axis labels, instead of Unovis measuring it short and cutting it off.
      tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
    },
    container: {
      height: spec.height,
      duration: duration(),
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      // Rows read down in the data's order, as the table lists them.
      yDirection: "south",
      xDomain: [-0.5, Math.max(layout.columns.length, 1) - 0.5],
      yDomain: [-0.5, Math.max(layout.rows.length, 1) - 0.5],
    },
    tooltip: spec.tooltip ?? true,
    title: (i) => {
      const cell = layout.cells[i]!;
      return `${rowText(cell.row)}, ${columnText(cell.column)}`;
    },
    readout: (i) => {
      const cell = layout.cells[i]!;
      return [
        {
          label: spec.valueLabel ?? spec.value,
          value: formatValue(cell.value, spec.valueFormat, spec.locale),
          colorVar: cells[i]!.colorVar ?? "transparent",
          shape: "rect",
        },
      ];
    },
  };
}

function createHeatmap(
  element: HTMLElement,
  first: HeatmapChartSpec,
): ChartInstance<HeatmapChartSpec> {
  const doc = element.ownerDocument;
  let build = buildHeatmap(element, first);
  const marks = new GridCells(build_(build.marks));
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
    new XYContainer<GridCell>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.cells,
    ),
  );

  // The cell the keyboard or a pin is showing, which hover leaves alone, and
  // the cell the pointer is reading: places in `build.cells`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => readoutElement(doc, build.title(i), build.readout(i));

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const next = marks.cellAt(event.clientX, event.clientY);
    if (next === hovered) return;
    hovered = next;
    const el = next === undefined ? undefined : marks.cellElement(next);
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
      return tooltip ? build.cells.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = marks.cellElement(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      return readoutText(build.title(i), build.readout(i));
    },
    stepAt(_target, point) {
      // A click pins the cell the pointer is reading. Read from the point: a
      // tap moves no pointer first.
      return point ? (marks.cellAt(point.clientX, point.clientY) ?? hovered) : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: heatmapStructure(),
    interaction,
    // No series: the scale legend takes no pointer.
    highlight() {},
    update(spec) {
      build = buildHeatmap(element, spec);
      marks.setConfig(build_(build.marks));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A cell shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.cells as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}

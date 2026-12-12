/**
 * A grid of cells, drawn as a Unovis XY component of our own: a heatmap's
 * matrix, a waffle's hundred squares.
 *
 * Each cell sits at a whole column and row, so the container's domains run
 * from -0.5 to the count less a half, and a cell fills its column and row
 * less the 2px gap that parts it from its neighbours, as bars are parted. A
 * cell with no colour is a missing value: an outline in the gridline grey, so
 * it reads as empty rather than as low.
 *
 * Unovis' own Heatmap fills a GitHub-style calendar from a flat list and
 * draws its own labels, left-aligned to the cells; a chart's matrix wants
 * centred axis labels, value labels in the cells and a pointer that finds the
 * cell under it, so the grid is drawn here, on the container's scales, with
 * the axes the other charts use.
 *
 * `square` keeps cells square, as many as the smaller of the two steps
 * allows, and centres the grid in the plot: a waffle's grid has no axes to
 * line up with, and its cells are counted, so they must all be the same.
 *
 * The renderer gives the container both domains outright, so nothing here
 * takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";

/** One cell of the grid. */
export interface GridCell {
  /** Unovis' join key, so a cell stays itself across updates. */
  key: string;
  /** Its place across, from 0 at the left. */
  column: number;
  /** Its place down, from 0 at the top. */
  row: number;
  /** Its fill, or none for a missing value, drawn as an empty outline. */
  colorVar?: string;
  /** The text written in it, where it fits, or none. */
  label?: string;
  /** The label is on a strong fill, so it takes the inverse text colour. */
  inverse?: boolean;
  /** The series the cell belongs to, which the legend sets the others back by. */
  group?: string;
}

export interface GridCellsConfigInterface extends Partial<XYComponentConfigInterface<GridCell>> {
  /** The surface left between neighbouring cells, in px. */
  gap?: number;
  /** A cell's corners, in px. */
  radius?: number;
  /** Square cells, the grid centred in the plot. */
  square?: boolean;
  /** The labels' type, for measuring: `500 10px Inter`. */
  labelFont?: string;
  /** Their size in px: a label's height. */
  labelSize?: number;
  /** A class each cell takes besides `chart__cell`, for a chart's own rules. */
  cellClass?: string;
}

export const GridCellsDefaultConfig: GridCellsConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.column,
  y: (d) => d.row,
  excludeFromDomainCalculation: true,
  gap: 2,
  radius: 2,
  square: false,
  labelFont: "500 10px sans-serif",
  labelSize: 10,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  cell: "chart__cell",
  fill: "chart__cell-fill",
  empty: "chart__cell-fill--empty",
  label: "chart__cell-label",
  inverse: "chart__cell-label--inverse",
} as const;

const round = (v: number) => Math.round(v * 100) / 100;

/** Where the grid's cells are: each one's centre and their shared size, in px. */
interface GridGeometry {
  columns: number;
  rows: number;
  /** A column's and a row's step, centre to centre. */
  stepX: number;
  stepY: number;
  centreX(column: number): number;
  centreY(row: number): number;
}

export class GridCells extends XYComponentCore<GridCell, GridCellsConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = GridCellsDefaultConfig as never;

  constructor(config?: GridCellsConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // The grid fills the plot to its edges; a stroke on an edge cell would be clipped.
    this.clippable = false;
  }

  private geometry(): GridGeometry {
    const cells: GridCell[] = this.datamodel.data ?? [];
    const columns = Math.max(1, ...cells.map((d) => d.column + 1));
    const rows = Math.max(1, ...cells.map((d) => d.row + 1));
    const x = this.xScale;
    const y = this.yScale;
    let stepX = Math.abs(x(1) - x(0));
    let stepY = Math.abs(y(1) - y(0));
    if (!this.config.square) {
      return { columns, rows, stepX, stepY, centreX: (c) => x(c), centreY: (r) => y(r) };
    }
    const step = Math.min(stepX, stepY);
    stepX = stepY = step;
    const midX = (x(0) + x(columns - 1)) / 2;
    const midY = (y(0) + y(rows - 1)) / 2;
    const dirX = Math.sign(x(1) - x(0)) || 1;
    const dirY = Math.sign(y(1) - y(0)) || 1;
    return {
      columns,
      rows,
      stepX,
      stepY,
      centreX: (c) => midX + dirX * (c - (columns - 1) / 2) * step,
      centreY: (r) => midY + dirY * (r - (rows - 1) / 2) * step,
    };
  }

  /** A cell's rect: its step less the gap, an empty one a half-pixel in, so its outline stays inside. */
  private rect(d: GridCell, g: GridGeometry) {
    const { gap = 2 } = this.config;
    const inset = d.colorVar ? 0 : 0.5;
    const width = Math.max(0, g.stepX - gap - inset * 2);
    const height = Math.max(0, g.stepY - gap - inset * 2);
    return {
      x: round(g.centreX(d.column) - width / 2),
      y: round(g.centreY(d.row) - height / 2),
      width: round(width),
      height: round(height),
    };
  }

  /** Whether a cell's label fits inside it, with room either side. */
  private fits(d: GridCell, g: GridGeometry): boolean {
    if (!d.label) return false;
    const { gap = 2, labelFont = "", labelSize = 10 } = this.config;
    const room = 4;
    return (
      measureTextWidth(d.label, labelFont) + room <= g.stepX - gap &&
      labelSize + room <= g.stepY - gap
    );
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { radius = 2 } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const cells: GridCell[] = this.datamodel.data ?? [];
    const g = this.geometry();

    const groups = this.g
      .selectAll<SVGGElement, GridCell>(`.${S.cell}`)
      .data(cells, (d) => d.key)
      .join(
        (enter) => {
          const group = enter.append("g").attr("class", S.cell);
          // Set once, as a cell enters, so a redraw keeps what the driver marked.
          if (this.config.cellClass) group.classed(this.config.cellClass, true);
          group
            .append("rect")
            .attr("class", S.fill)
            .each((d, i, nodes) => {
              const r = this.rect(d, g);
              for (const [k, v] of Object.entries(r)) nodes[i]!.setAttribute(k, `${v}`);
            })
            .attr("opacity", 0);
          return group;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      // Row by row, in the order the keyboard steps them.
      .order()
      .attr(SERIES_KEY_ATTR, (d) => (d.group === undefined ? null : `key:${d.group}`));

    const rects = groups
      .select<SVGRectElement>(`.${S.fill}`)
      .classed(S.empty, (d) => !d.colorVar)
      .attr("fill", (d) => d.colorVar ?? null)
      .attr("rx", (d) => {
        const r = this.rect(d, g);
        return round(Math.max(0, Math.min(radius, r.width / 2, r.height / 2)));
      });
    smartTransition(rects, duration)
      .attr("x", (d) => this.rect(d, g).x)
      .attr("y", (d) => this.rect(d, g).y)
      .attr("width", (d) => this.rect(d, g).width)
      .attr("height", (d) => this.rect(d, g).height)
      .attr("opacity", 1);

    const labels = groups
      .selectAll<SVGTextElement, GridCell>(`.${S.label}`)
      .data(
        (d) => (this.fits(d, g) ? [d] : []),
        (d) => d.key,
      )
      .join(
        (enter) =>
          enter
            .append("text")
            .attr("class", S.label)
            .attr("x", (d) => round(g.centreX(d.column)))
            .attr("y", (d) => round(g.centreY(d.row))),
        (update) => update,
        (exit) => exit.remove(),
      )
      .classed(S.inverse, (d) => d.inverse === true)
      .text((d) => d.label ?? "")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central");
    smartTransition(labels, duration)
      .attr("x", (d) => round(g.centreX(d.column)))
      .attr("y", (d) => round(g.centreY(d.row)));
  }

  /** The place in the data of the cell under a point on screen, or undefined off the grid. */
  cellAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const cells: GridCell[] = this.datamodel.data ?? [];
    if (!ctm || !cells.length) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const g = this.geometry();
    if (!(g.stepX > 0 && g.stepY > 0)) return undefined;
    // A cell's centre is a whole step from the first's, so the nearest is the
    // rounded count of steps; past half a step beyond the grid, there is none.
    const column = Math.round((at.x - g.centreX(0)) / (g.centreX(1) - g.centreX(0)));
    const row = Math.round((at.y - g.centreY(0)) / (g.centreY(1) - g.centreY(0)));
    if (!(column >= 0 && column < g.columns && row >= 0 && row < g.rows)) return undefined;
    const i = cells.findIndex((d) => d.column === column && d.row === row);
    return i < 0 ? undefined : i;
  }

  /** A cell's drawn group, by its place in the data. */
  cellElement(i: number): SVGGElement | undefined {
    const cell = (this.datamodel.data ?? [])[i];
    if (!cell) return undefined;
    return (
      this.g
        .selectAll<SVGGElement, GridCell>(`.${S.cell}`)
        .filter((d) => d.key === cell.key)
        .node() ?? undefined
    );
  }

  /** Every drawn cell of a group, for a waffle's category. */
  groupElements(group: string): SVGGElement[] {
    return this.g
      .selectAll<SVGGElement, GridCell>(`.${S.cell}`)
      .filter((d) => d.group === group)
      .nodes();
  }
}

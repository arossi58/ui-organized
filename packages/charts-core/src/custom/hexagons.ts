/**
 * A hexbin scatter's marks, drawn as a Unovis XY component of our own: a
 * hexagon per cell that holds any points, filled by its count.
 *
 * The cells are tiled in the axes' units (renderers/hexbin.ts), so the table
 * lists the same hexagons whatever the plot's size. Each is drawn here from
 * its six corners through the scales, with a 2px stroke in the surface colour
 * that parts it from its neighbours, as stacked bars are parted.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them. A
 * hexagon on the plot's edge runs past it, and is clipped there.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";

/** One cell: a hexagon with points in it, in the axes' units. */
export interface HexagonCell {
  /** Unovis' join key: the cell's place in the tiling, so a hexagon stays itself across updates. */
  key: string;
  /** Its place among the cells, in table order. */
  index: number;
  /** Its six corners, clockwise from the top. */
  corners: readonly (readonly [number, number])[];
  /** Its fill: a `seqColorVar` step. */
  colorVar: string;
}

export interface HexagonMarksConfigInterface extends Partial<
  XYComponentConfigInterface<HexagonCell>
> {}

export const HexagonMarksDefaultConfig: HexagonMarksConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.corners[0]?.[0] ?? 0,
  y: (d) => d.corners[0]?.[1] ?? 0,
  excludeFromDomainCalculation: true,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = { hexagon: "chart__hexagon" } as const;

const round = (v: number) => Math.round(v * 100) / 100;

export class HexagonMarks extends XYComponentCore<HexagonCell, HexagonMarksConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = HexagonMarksDefaultConfig as never;

  constructor(config?: HexagonMarksConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
  }

  /** A cell's outline in px. */
  private path(cell: HexagonCell): string {
    const points = cell.corners.map(
      ([x, y]) => `${round(this.xScale(x))},${round(this.yScale(y))}`,
    );
    return `M${points.join("L")}Z`;
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const duration = customDuration ?? this.config.duration ?? 0;
    const cells: HexagonCell[] = this.datamodel.data ?? [];
    const hexagons = this.g
      .selectAll<SVGPathElement, HexagonCell>(`.${S.hexagon}`)
      .data(cells, (d) => d.key)
      .join(
        (enter) =>
          enter
            .append("path")
            .attr("class", S.hexagon)
            .attr("d", (d) => this.path(d))
            .attr("fill", (d) => d.colorVar),
        (update) => update,
        (exit) => exit.remove(),
      )
      .order();
    smartTransition(hexagons, duration)
      .attr("d", (d) => this.path(d))
      .attr("fill", (d) => d.colorVar);
  }

  /** The hexagon drawn for the cell at `index` in table order. */
  hexagonElement(index: number): SVGPathElement | undefined {
    return (
      this.g
        .selectAll<SVGPathElement, HexagonCell>(`.${S.hexagon}`)
        .filter((d) => d.index === index)
        .node() ?? undefined
    );
  }

  /** The cell under a viewport point, by its index, if a hexagon is drawn there. */
  cellAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    if (!ctm) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const cells: HexagonCell[] = this.datamodel.data ?? [];
    for (const cell of cells) {
      // Even-odd: a ray to the right crosses the outline an odd number of times.
      let inside = false;
      const n = cell.corners.length;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = this.xScale(cell.corners[i]![0]);
        const yi = this.yScale(cell.corners[i]![1]);
        const xj = this.xScale(cell.corners[j]![0]);
        const yj = this.yScale(cell.corners[j]![1]);
        if (yi > at.y !== yj > at.y && at.x < ((xj - xi) * (at.y - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      if (inside) return cell.index;
    }
    return undefined;
  }
}

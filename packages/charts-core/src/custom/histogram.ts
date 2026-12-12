/**
 * A histogram chart's marks, drawn as a Unovis XY component of our own: the
 * bins' bars, the density curves or the ECDF's steps, and the marker a
 * readout on a curve points at.
 *
 * Unovis' bars are placed at an index and sized from the room between rows,
 * and a histogram's span each bin's own edges, touching their neighbours with
 * only the 2px surface gap between. Its areas and lines would draw the
 * curves, but the readout's marker and the bars must share one geometry with
 * them, so all three are drawn here.
 *
 * Each row of the table is a bin. On bars, a bin's group is what a step from
 * the keyboard picks out and the readout is placed by; on a curve, the marker
 * is drawn at the row's x, a hairline and a dot on each curve. Each series'
 * marks carry its key (`unovis-series-key`), so the legend's highlight sets
 * back the others.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { interpolatePath } from "@unovis/ts/utils/interpolate-path";
import { area, curveMonotoneX, curveStepAfter, line } from "d3-shape";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartHistogramVariant } from "../types.js";

/** One row of the table: a bin, and where its readout sits along x. */
export interface HistogramRow {
  /** Unovis' join key: the bin's place, so a bar stays itself across updates. */
  key: string;
  /** Its place among the rows. */
  index: number;
  /** The bin's edges, in the value's units. */
  x0: number;
  x1: number;
  /** Where a readout on a curve reads it: the bin's middle, or its upper edge for an ECDF. */
  at: number;
}

/** A shown series' marks. */
export interface HistogramSeriesMarks {
  key: string;
  colorVar: string;
  /** Its value at each row: a bin's count, or the curve's height at the row's `at`. */
  values: readonly number[];
  /** A curve's points, in the axes' units; none for bars. */
  points?: readonly (readonly [number, number])[];
}

export interface HistogramMarksConfigInterface extends Partial<
  XYComponentConfigInterface<HistogramRow>
> {
  variant?: ChartHistogramVariant;
  /** The shown series, in stacking and drawing order. */
  series?: readonly HistogramSeriesMarks[];
  /** A bar's rounded top corners, in px. */
  radius?: number;
  /** The surface left between neighbouring bars and stacked segments, in px. */
  gap?: number;
}

export const HistogramMarksDefaultConfig: HistogramMarksConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.at,
  y: () => 0,
  excludeFromDomainCalculation: true,
  variant: "histogram",
  series: [],
  radius: 4,
  gap: 2,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  bin: "chart__histogram-bin",
  bar: "chart__histogram-bar",
  anchor: "chart__histogram-anchor",
  areas: "chart__histogram-areas",
  area: "chart__histogram-area",
  lines: "chart__histogram-lines",
  line: "chart__histogram-line",
  marker: "chart__histogram-marker",
  hairline: "chart__histogram-hairline",
  dot: "chart__histogram-dot",
} as const;

/** One series' part of a bin's bar. */
interface Segment {
  key: string;
  colorVar: string;
  /** Where it starts and ends, in counts. */
  from: number;
  to: number;
  /** Something is stacked above it, or below it: a gap parts them. */
  above: boolean;
  below: boolean;
}

const round = (v: number) => Math.round(v * 100) / 100;
/** A dot on a curve: 8px across, as a line's points are (CHART_MARKS.pointRadius). */
const DOT_RADIUS = 4;

export class HistogramMarks extends XYComponentCore<HistogramRow, HistogramMarksConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = HistogramMarksDefaultConfig as never;
  /** The row the marker is drawn at, kept so a redraw at a new size moves it. */
  private markerRow: number | undefined;

  constructor(config?: HistogramMarksConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // A curve at the top of the value axis, an ECDF's 100%, and the marker's
    // dots on it, would lose half their width to the plot's edge.
    this.clippable = false;
  }

  /** Each bin's segments, bottom up: a shown series with values in it. */
  private segments(row: HistogramRow): Segment[] {
    const { series = [] } = this.config;
    const out: Segment[] = [];
    let sum = 0;
    for (const s of series) {
      const count = s.values[row.index] ?? 0;
      if (!(count > 0)) continue;
      out.push({
        key: s.key,
        colorVar: s.colorVar,
        from: sum,
        to: sum + count,
        above: false,
        below: out.length > 0,
      });
      sum += count;
    }
    out.forEach((seg, i) => (seg.above = i < out.length - 1));
    return out;
  }

  /** A bin's left and right edges in px, half the gap in from each. */
  private span(row: HistogramRow): [number, number] {
    const { gap = 2 } = this.config;
    const a = this.xScale(row.x0);
    const b = this.xScale(row.x1);
    const left = Math.min(a, b);
    const right = Math.max(a, b);
    // A bin too narrow to spare the gap keeps its width.
    const inset = right - left > gap * 2 ? gap / 2 : 0;
    return [left + inset, right - inset];
  }

  /**
   * A segment's outline: square at the bottom, rounded at the top when it is
   * the top of its bar. One shape of path whatever the corners, so a bar
   * animates from one to another.
   */
  private barPath(row: HistogramRow, seg: Segment, to = seg.to): string {
    const { radius = 4, gap = 2 } = this.config;
    const [left, right] = this.span(row);
    let bottom = this.yScale(seg.from);
    let top = this.yScale(to);
    if (seg.below) bottom -= gap / 2;
    if (seg.above) top += gap / 2;
    if (top > bottom) top = bottom;
    const r = seg.above ? 0 : Math.max(0, Math.min(radius, (right - left) / 2, bottom - top));
    const [l, rt, t, b, rr] = [left, right, top, bottom, r].map(round) as [
      number,
      number,
      number,
      number,
      number,
    ];
    return (
      `M${l},${b}V${round(t + rr)}A${rr},${rr},0,0,1,${round(l + rr)},${t}` +
      `H${round(rt - rr)}A${rr},${rr},0,0,1,${rt},${round(t + rr)}V${b}Z`
    );
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const duration = customDuration ?? this.config.duration ?? 0;
    const { variant = "histogram" } = this.config;
    if (variant === "histogram") {
      this.g.selectAll(`.${S.areas}, .${S.lines}, .${S.marker}`).remove();
      this.drawBars(duration);
    } else {
      this.g.selectAll(`.${S.bin}`).remove();
      this.drawCurves(duration);
      if (this.markerRow !== undefined) this.showMarker(this.markerRow);
    }
  }

  private drawBars(duration: number): void {
    const rows: HistogramRow[] = this.datamodel.data ?? [];
    const groups = this.g
      .selectAll<SVGGElement, HistogramRow>(`.${S.bin}`)
      .data(rows, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.bin);
          g.append("rect").attr("class", S.anchor);
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .order();

    // What the readout is placed by: the whole bar, or the bin's foot when
    // nothing shown falls in it.
    groups.select<SVGRectElement>(`.${S.anchor}`).each((row, i, nodes) => {
      const [left, right] = this.span(row);
      const segs = this.segments(row);
      const total = segs.at(-1)?.to ?? 0;
      const top = this.yScale(total);
      const bottom = this.yScale(0);
      const el = nodes[i]!;
      el.setAttribute("x", `${round(left)}`);
      el.setAttribute("width", `${round(Math.max(0, right - left))}`);
      el.setAttribute("y", `${round(Math.min(top, bottom))}`);
      el.setAttribute("height", `${round(Math.abs(bottom - top))}`);
    });

    const bars = groups
      .selectAll<SVGPathElement, Segment & { row: HistogramRow }>(`.${S.bar}`)
      .data(
        (row) => this.segments(row).map((seg) => ({ ...seg, row })),
        (d) => d.key,
      )
      .join(
        (enter) =>
          enter
            .append("path")
            .attr("class", S.bar)
            // A new segment grows up from where it starts.
            .attr("d", (d) => this.barPath(d.row, d, d.from)),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr("fill", (d) => d.colorVar)
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`)
      .order();
    smartTransition(bars, duration).attr("d", (d) => this.barPath(d.row, d));
  }

  private drawCurves(duration: number): void {
    const { variant, series = [] } = this.config;
    const x = (p: readonly [number, number]) => round(this.xScale(p[0]));
    const y = (p: readonly [number, number]) => round(this.yScale(p[1]));
    const base = round(this.yScale(0));
    const empty = "M0,0";
    const fill =
      variant === "density"
        ? area<readonly [number, number]>().x(x).y0(base).y1(y).curve(curveMonotoneX)
        : null;
    const stroke = line<readonly [number, number]>()
      .x(x)
      .y(y)
      .curve(variant === "ecdf" ? curveStepAfter : curveMonotoneX);

    const layer = (name: string) =>
      this.g.selectAll<SVGGElement, null>(`g.${name}`).data([null]).join("g").attr("class", name);
    // Every fill under every line, so no curve is hidden under another's fill.
    const areas = layer(S.areas);
    const lines = layer(S.lines);
    areas.lower();

    const draw = (
      parent: typeof areas,
      cls: string,
      shape: (points: readonly (readonly [number, number])[]) => string | null,
    ) => {
      const paths = parent
        .selectAll<SVGPathElement, HistogramSeriesMarks>(`.${cls}`)
        .data(series, (s) => s.key)
        .join(
          (enter) => enter.append("path").attr("class", cls),
          (update) => update,
          (exit) => exit.remove(),
        )
        .attr(SERIES_KEY_ATTR, (s) => `key:${s.key}`)
        .attr(cls === S.area ? "fill" : "stroke", (s) => s.colorVar)
        .order();
      if (duration > 0) {
        paths
          .transition()
          .duration(duration)
          .attrTween("d", function (s) {
            const previous = this.getAttribute("d") ?? empty;
            const next = shape(s.points ?? []) ?? empty;
            return interpolatePath(previous, next);
          });
      } else {
        paths.attr("d", (s) => shape(s.points ?? []) ?? empty);
      }
    };
    if (fill) draw(areas, S.area, fill);
    else areas.selectAll(`.${S.area}`).remove();
    draw(lines, S.line, stroke);
  }

  /** The row nearest a point on screen along x, within one bin of it; none past the ends. */
  rowAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const rows: HistogramRow[] = this.datamodel.data ?? [];
    if (!ctm || !rows.length) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const value = Number(this.xScale.invert(at.x));
    const { variant } = this.config;
    if (variant === "histogram") {
      const first = rows[0]!;
      const last = rows[rows.length - 1]!;
      if (value < first.x0 || value > last.x1) return undefined;
      const hit = rows.find((r, i) => value < r.x1 || i === rows.length - 1);
      return hit?.index;
    }
    let best: HistogramRow | undefined;
    for (const r of rows) {
      if (!best || Math.abs(r.at - value) < Math.abs(best.at - value)) best = r;
    }
    if (!best) return undefined;
    // Past a bin's width beyond the first or last row, there is none.
    return Math.abs(best.at - value) <= best.x1 - best.x0 ? best.index : undefined;
  }

  /** A bin's drawn group, by its row. */
  binElement(index: number): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, HistogramRow>(`.${S.bin}`)
        .filter((d) => d.index === index)
        .node() ?? undefined
    );
  }

  /**
   * Draw the marker at a row: a hairline up the plot at its x and a dot on
   * each curve. Returns the marker, and its highest dot, which the readout is
   * placed by.
   */
  showMarker(index: number): { marker: SVGGElement; anchor: SVGElement } | undefined {
    const rows: HistogramRow[] = this.datamodel.data ?? [];
    const row = rows.find((r) => r.index === index);
    const { series = [] } = this.config;
    if (!row) return undefined;
    this.markerRow = index;
    const x = round(this.xScale(row.at));
    const [top, bottom] = [this.yScale.range()[0]!, this.yScale.range()[1]!].sort((a, b) => a - b);
    const marker = this.g
      .selectAll<SVGGElement, null>(`g.${S.marker}`)
      .data([null])
      .join((enter) => {
        const g = enter.append("g").attr("class", S.marker);
        g.append("line").attr("class", S.hairline);
        return g;
      })
      .raise();
    marker
      .select(`.${S.hairline}`)
      .attr("x1", x)
      .attr("x2", x)
      .attr("y1", round(top!))
      .attr("y2", round(bottom!));
    const points = series.map((s) => {
      const v = s.values[index];
      return { s, y: round(this.yScale(Number.isFinite(v) ? v! : 0)) };
    });
    const dots = marker
      .selectAll<SVGCircleElement, (typeof points)[number]>(`.${S.dot}`)
      .data(points, (d) => d.s.key)
      .join("circle")
      .attr("class", S.dot)
      .attr("cx", x)
      .attr("cy", (d) => d.y)
      .attr("r", DOT_RADIUS)
      .attr("fill", (d) => d.s.colorVar);
    // The highest dot: the least y on screen. With no curve shown, the hairline.
    let anchor: SVGElement = marker.select<SVGLineElement>(`.${S.hairline}`).node()!;
    let least = Infinity;
    dots.each((d, i, nodes) => {
      if (d.y < least) {
        least = d.y;
        anchor = nodes[i]!;
      }
    });
    return { marker: marker.node()!, anchor };
  }

  hideMarker(): void {
    this.markerRow = undefined;
    this.g.selectAll(`g.${S.marker}`).remove();
  }
}

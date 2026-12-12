/**
 * A marimekko's cells, drawn as a Unovis XY component of our own: a column
 * per row, as wide as its share of the whole, cut into a cell per series, as
 * tall as its share of the column.
 *
 * Unovis' stacked bars are one width, set by the band they sit in, so a
 * column's width can't carry a value of its own. The renderer gives the
 * container both domains outright, 0 to 1 each way, and every cell's edges as
 * shares, so nothing here takes part in them.
 *
 * Each cell is one group, with `unovis-series-key` naming its series, so the
 * legend's isolate and a step's highlight are classes on it. Cells keep 2px of
 * surface between them, as stacked bars do, and a cell's share of its column
 * is written in it where it fits whole.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartDatum } from "../types.js";

/** One cell: a series' part of a column. */
export interface MarimekkoSegment {
  /** Unovis' join key, and what a step finds the cell by: `<column>:<series key>`. */
  key: string;
  /** The series' key, which the legend picks it out by. */
  series: string;
  colorVar: string;
  /** Its edges, as shares of the plot: across from the left, up from the foot. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** What is written in it where it fits: its share of its column. */
  label?: string;
  row: ChartDatum;
}

export interface MarimekkoSegmentsConfigInterface extends Partial<
  XYComponentConfigInterface<MarimekkoSegment>
> {
  /** The surface between neighbouring cells, in px. */
  gap?: number;
  /** A cell's corners, in px. */
  radius?: number;
  /** The room between a cell's edges and its label, in px. */
  padding?: number;
  /** The label's type, for measuring: `600 10px Inter`. */
  labelFont?: string;
  /** Its size in px: a line's height. */
  labelSize?: number;
}

export const MarimekkoSegmentsDefaultConfig: MarimekkoSegmentsConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.x0,
  y: (d) => d.y1,
  excludeFromDomainCalculation: true,
  gap: 2,
  radius: 2,
  padding: 4,
  labelFont: "600 10px sans-serif",
  labelSize: 10,
};

/**
 * The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed.
 * Exported apart from the class: a renderer that read them off the class at
 * its top level would keep the class in every bundle, used or not.
 */
export const MARIMEKKO_SELECTORS = {
  segment: "chart__marimekko-segment",
  cell: "chart__marimekko-cell",
  label: "chart__marimekko-label",
} as const;
const S = MARIMEKKO_SELECTORS;

/** A cell's rect in px, inside its gaps. */
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const round = (v: number) => Math.round(v * 100) / 100;

export class MarimekkoSegments extends XYComponentCore<
  MarimekkoSegment,
  MarimekkoSegmentsConfigInterface
> {
  static selectors = S;
  protected override _defaultConfig = MarimekkoSegmentsDefaultConfig as never;

  constructor(config?: MarimekkoSegmentsConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
  }

  /** A cell's rect: its edges on the scales, each pulled in by half the gap. */
  private rect(d: MarimekkoSegment): Rect {
    const half = (this.config.gap ?? 2) / 2;
    const left = this.xScale(d.x0);
    const right = this.xScale(d.x1);
    // Values run up, so the top of a cell is its larger share and smaller px.
    const top = this.yScale(d.y1);
    const bottom = this.yScale(d.y0);
    return {
      x: round(left + half),
      y: round(top + half),
      width: round(Math.max(0, right - left - half * 2)),
      height: round(Math.max(0, bottom - top - half * 2)),
    };
  }

  /** Whether a cell's label fits inside it, `padding` in from every edge. */
  private fits(d: MarimekkoSegment, r: Rect): boolean {
    const { padding = 4, labelFont = "", labelSize = 10 } = this.config;
    if (!d.label) return false;
    const width = measureTextWidth(d.label, labelFont);
    return width + padding * 2 <= r.width && labelSize + padding * 2 <= r.height;
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { radius = 2 } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const segments: MarimekkoSegment[] = this.datamodel.data ?? [];
    const rects = new Map(segments.map((d) => [d.key, this.rect(d)] as const));
    const rectOf = (d: MarimekkoSegment) => rects.get(d.key)!;

    const groups = this.g
      .selectAll<SVGGElement, MarimekkoSegment>(`.${S.segment}`)
      .data(segments, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.segment);
          // A new cell fades in where it lands.
          g.append("rect")
            .attr("class", S.cell)
            .each((d, i, nodes) => {
              for (const [k, v] of Object.entries(rectOf(d))) nodes[i]!.setAttribute(k, `${v}`);
            })
            .style("opacity", 0);
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.series}`)
      // Column by column, each bottom to top, whatever order they joined in.
      .order();

    const cells = groups
      .select<SVGRectElement>(`.${S.cell}`)
      .attr("fill", (d) => d.colorVar)
      .attr("rx", (d) => {
        const r = rectOf(d);
        return round(Math.max(0, Math.min(radius, r.width / 2, r.height / 2)));
      });
    smartTransition(cells, duration)
      .attr("x", (d) => rectOf(d).x)
      .attr("y", (d) => rectOf(d).y)
      .attr("width", (d) => rectOf(d).width)
      .attr("height", (d) => rectOf(d).height)
      .style("opacity", 1);

    // Each cell's share where it fits whole, at its centre.
    const centre = (d: MarimekkoSegment) => {
      const r = rectOf(d);
      return { x: round(r.x + r.width / 2), y: round(r.y + r.height / 2) };
    };
    const labels = groups
      .selectAll<SVGTextElement, MarimekkoSegment>(`.${S.label}`)
      .data(
        (d) => (this.fits(d, rectOf(d)) ? [d] : []),
        (d) => d.key,
      )
      .join((enter) =>
        enter
          .append("text")
          .attr("class", S.label)
          .attr("x", (d) => centre(d).x)
          .attr("y", (d) => centre(d).y)
          .style("opacity", 0),
      )
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .text((d) => d.label ?? "");
    smartTransition(labels, duration)
      .attr("x", (d) => centre(d).x)
      .attr("y", (d) => centre(d).y)
      .style("opacity", 1);
  }

  /** A cell's group, by its key. */
  segmentElement(key: string): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, MarimekkoSegment>(`.${S.segment}`)
        .filter((d) => d.key === key)
        .node() ?? undefined
    );
  }
}

/**
 * A radar, drawn as a Unovis component of our own.
 *
 * Unovis has no radar. Rather than a second SVG system beside it, `Radar`
 * subclasses `ComponentCore`, the base every Unovis component extends. A
 * SingleContainer then sizes and resizes it, its Tooltip reads it out through
 * a trigger class, and destroying the container destroys it, exactly as with
 * a Donut. Only the drawing is ours.
 *
 * Each category is a spoke, clockwise from the top. Each series is a closed
 * polygon through its values: a 2px line in its colour over a wash, as an
 * area chart draws it. Rings fall on the value axis' ticks, so a radar reads
 * at the values a line chart of the same data would label.
 *
 * Over everything lies one sector per category, the wedge of plot nearest its
 * spoke. That is what the pointer and the keyboard step through: a sector is
 * the radar's step, as a slice is a donut's, and it holds that category's
 * points, which show only while it is the one picked out.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";

/** One spoke: a category, by its place in the data. */
export interface RadarSpoke {
  index: number;
  label: string;
}

/** One polygon. */
export interface RadarSeries {
  key: string;
  colorVar: string;
  /** One value per spoke, in the spokes' order. A missing value draws at the centre. */
  values: readonly (number | null)[];
}

export interface RadarConfigInterface extends ComponentConfigInterface {
  /** The series drawn, in order: a later polygon lies over an earlier one. */
  series?: readonly RadarSeries[];
  /** The value at the outer ring. The centre is 0. */
  max?: number;
  /** Values that get a ring and a label, up to `max`. */
  ticks?: readonly number[];
  tickFormat?: (value: number) => string;
  /** The spoke labels' font, as canvas takes it, for measuring them. */
  labelFont?: string;
  /** The labels' size in px, for the room above and below the rim. */
  labelSize?: number;
  /** Space between the outer ring and the spoke labels, in px. */
  gap?: number;
  /** A point's radius, in px, while its sector is picked out. */
  pointRadius?: number;
}

export const RadarDefaultConfig: RadarConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  series: [],
  max: 1,
  ticks: [],
  tickFormat: String,
  labelFont: "10px sans-serif",
  labelSize: 10,
  gap: 8,
  pointRadius: 4,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  root: "chart__radar",
  grid: "chart__radar-grid",
  ring: "chart__radar-ring",
  spoke: "chart__radar-spoke",
  tick: "chart__radar-tick",
  label: "chart__radar-label",
  areas: "chart__radar-areas",
  area: "chart__radar-area",
  ticks: "chart__radar-ticks",
  sectors: "chart__radar-sectors",
  sector: "chart__radar-sector",
  hit: "chart__radar-hit",
  point: "chart__radar-point",
  /** Where a held readout is placed: the sector's outermost value. */
  anchor: "chart__radar-anchor",
} as const;

type Point = readonly [number, number];

export class Radar extends ComponentCore<RadarSpoke[], RadarConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = RadarDefaultConfig;

  private readonly gridGroup;
  private readonly areaGroup;
  private readonly tickGroup;
  private readonly sectorGroup;

  constructor(config?: RadarConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // Back to front: the grid, the polygons, the rings' values (over the
    // polygons, so a wash or a line never hides one), then the sectors the
    // pointer finds.
    this.gridGroup = this.g.append("g").attr("class", S.grid);
    this.areaGroup = this.g.append("g").attr("class", S.areas);
    this.tickGroup = this.g.append("g").attr("class", S.ticks);
    this.sectorGroup = this.g.append("g").attr("class", S.sectors);
  }

  /** The outer ring's radius and the centre, for the size the container gave. */
  private layout(spokes: readonly RadarSpoke[]) {
    const { labelFont, labelSize = 10, gap = 8 } = this.config;
    const cx = this._width / 2;
    const cy = this._height / 2;
    const widest = Math.max(0, ...spokes.map((s) => measureTextWidth(s.label, labelFont!)));
    // Labels sit beyond the rim: the widest beside it, a line's height above
    // and below.
    const radius = Math.max(0, Math.min(cx - widest - gap, cy - labelSize * 1.25 - gap));
    return { cx, cy, radius };
  }

  override _render(duration = this.config.duration): void {
    super._render(duration);
    const { series = [], max = 1, ticks = [], tickFormat = String, gap = 8 } = this.config;
    const spokes: RadarSpoke[] = this.datamodel.data ?? [];
    const n = spokes.length;
    const { cx, cy, radius } = this.layout(spokes);
    const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
    const at = (i: number, r: number): Point => [
      cx + r * Math.cos(angle(i)),
      cy + r * Math.sin(angle(i)),
    ];
    const scale = (v: number | null) => (max > 0 ? (Math.max(0, v ?? 0) / max) * radius : 0);
    const polygon = (radii: readonly number[]) =>
      radii.length ? `M${radii.map((r, i) => at(i, r).map(round).join(",")).join("L")}Z` : "";

    // The grid: a ring at every tick above 0 and a spoke per category.
    const rings = ticks.filter((t) => t > 0 && t <= max);
    this.gridGroup
      .selectAll<SVGPathElement, number>(`.${S.ring}`)
      .data(rings, (t) => String(t))
      .join("path")
      .attr("class", S.ring)
      .attr("d", (t) => polygon(spokes.map(() => scale(t))));
    this.gridGroup
      .selectAll<SVGLineElement, RadarSpoke>(`.${S.spoke}`)
      .data(spokes, (s) => s.label)
      .join("line")
      .attr("class", S.spoke)
      .attr("x1", cx)
      .attr("y1", cy)
      .attr("x2", (s) => round(at(s.index, radius)[0]))
      .attr("y2", (s) => round(at(s.index, radius)[1]));
    this.gridGroup
      .selectAll<SVGTextElement, RadarSpoke>(`.${S.label}`)
      .data(spokes, (s) => s.label)
      .join("text")
      .attr("class", S.label)
      .attr("x", (s) => round(at(s.index, radius + gap)[0]))
      .attr("y", (s) => round(at(s.index, radius + gap)[1]))
      // Anchored away from the centre: a label left of it ends at its spoke,
      // one right of it starts there, one above or below centres on it.
      .attr("text-anchor", (s) => {
        const x = Math.cos(angle(s.index));
        return x > 0.1 ? "start" : x < -0.1 ? "end" : "middle";
      })
      .attr("dy", (s) => {
        const y = Math.sin(angle(s.index));
        return y < -0.1 ? "0em" : y > 0.1 ? "0.71em" : "0.32em";
      })
      .text((s) => s.label);

    // The polygons. A new one grows from the centre.
    const areas = this.areaGroup
      .selectAll<SVGPathElement, RadarSeries>(`.${S.area}`)
      .data(series, (d) => d.key)
      .join((enter) =>
        enter
          .append("path")
          .attr("class", S.area)
          .attr("d", polygon(spokes.map(() => 0))),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`)
      .style("fill", (d) => d.colorVar)
      .style("stroke", (d) => d.colorVar);
    smartTransition(areas, duration).attr("d", (d) =>
      polygon(spokes.map((s) => scale(d.values[s.index] ?? null))),
    );

    // Each ring's value, beside the top spoke, hanging just inside its ring:
    // the outer ring's then stays clear of the top spoke's label.
    this.tickGroup
      .selectAll<SVGTextElement, number>(`.${S.tick}`)
      .data(rings, (t) => String(t))
      .join("text")
      .attr("class", S.tick)
      .attr("x", round(cx + gap / 2))
      .attr("y", (t) => round(cy - scale(t) + TICK_DROP))
      .attr("dy", "0.71em")
      .text((t) => tickFormat(t));

    // The sectors: each spoke's wedge, holding its points and the anchor a
    // held readout is placed by.
    const reach = radius + gap;
    const half = Math.PI / Math.max(n, 1);
    const sectors = this.sectorGroup
      .selectAll<SVGGElement, RadarSpoke>(`.${S.sector}`)
      .data(spokes, (s) => s.label)
      .join((enter) => {
        const g = enter.append("g").attr("class", S.sector);
        g.append("path").attr("class", S.hit);
        g.append("circle").attr("class", S.anchor).attr("r", 0);
        return g;
      });
    sectors.select<SVGPathElement>(`.${S.hit}`).attr("d", (s) => {
      const a0 = angle(s.index) - half;
      const a1 = angle(s.index) + half;
      const [x0, y0] = [cx + reach * Math.cos(a0), cy + reach * Math.sin(a0)];
      const [x1, y1] = [cx + reach * Math.cos(a1), cy + reach * Math.sin(a1)];
      const large = a1 - a0 > Math.PI ? 1 : 0;
      return `M${round(cx)},${round(cy)}L${round(x0)},${round(y0)}A${round(reach)},${round(reach)} 0 ${large} 1 ${round(x1)},${round(y1)}Z`;
    });
    sectors
      .select<SVGCircleElement>(`.${S.anchor}`)
      .attr("cx", (s) => round(at(s.index, outermost(s))[0]))
      .attr("cy", (s) => round(at(s.index, outermost(s))[1]));
    function outermost(s: RadarSpoke) {
      return Math.max(0, ...series.map((d) => scale(d.values[s.index] ?? null)));
    }
    sectors
      .selectAll<SVGCircleElement, { series: RadarSeries; spoke: RadarSpoke }>(`.${S.point}`)
      .data(
        (s) => series.map((d) => ({ series: d, spoke: s })),
        (p) => p.series.key,
      )
      .join("circle")
      .attr("class", S.point)
      .attr(SERIES_KEY_ATTR, (p) => `key:${p.series.key}`)
      .attr("r", this.config.pointRadius ?? 4)
      .attr("cx", (p) => round(at(p.spoke.index, scale(p.series.values[p.spoke.index] ?? null))[0]))
      .attr("cy", (p) => round(at(p.spoke.index, scale(p.series.values[p.spoke.index] ?? null))[1]))
      .style("fill", (p) => p.series.colorVar);
  }
}

const round = (v: number) => Math.round(v * 100) / 100;

/** How far below its ring a ring's value hangs, in px. */
const TICK_DROP = 2;

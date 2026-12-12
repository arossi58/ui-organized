/**
 * A radial chart, drawn as a Unovis component of our own: values round a
 * clock face.
 *
 * Each row is a spoke, clockwise from twelve o'clock, as the hours of a day or
 * the months of a year run round a dial; its value lies along it. A row's
 * series are bars side by side in its wedge, growing out from a small hole,
 * or each series is a line (or a line over a wash) closed round the dial.
 * Rings fall on the value axis' ticks, and names sit beyond the rim, thinned
 * to every second or third where they would crowd.
 *
 * Over everything lies one sector per row, as on the radar (`radar.ts`, whose
 * geometry this shares through `polar.ts`): the wedge the pointer and the
 * keyboard step through. A bar chart's bars are drawn inside their row's
 * sector, so the row a step picks out keeps its colour while the others step
 * back; a line chart's sector holds the row's points instead, shown while it
 * is picked out.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import { arc, curveLinearClosed, lineRadial } from "d3-shape";

import type { ChartRadialVariant } from "../types.js";
import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import {
  d3Angle,
  polarLayout,
  polarPoint,
  rimAnchor,
  rimDy,
  round,
  spokeAngle,
  TICK_DROP,
  wedgePath,
  type PolarSpoke,
} from "./polar.js";

/** One row round the dial: a spoke, by its place in the data. */
export type RadialSpoke = PolarSpoke;

/** One series. */
export interface RadialSeries {
  key: string;
  colorVar: string;
  /** One value per row, in the rows' order. A missing value draws no bar, and a line through 0. */
  values: readonly (number | null)[];
}

export interface RadialConfigInterface extends ComponentConfigInterface {
  /** The series drawn, in order. */
  series?: readonly RadialSeries[];
  /** Bars side by side in each row's wedge, a line round the dial, or a line over a wash. */
  variant?: ChartRadialVariant;
  /** The value at the rim. 0 is at the centre, or at the hole's edge for bars. */
  max?: number;
  /** Values that get a ring and a label, up to `max`. */
  ticks?: readonly number[];
  tickFormat?: (value: number) => string;
  /** The row names' font, as canvas takes it, for measuring them. */
  labelFont?: string;
  /** The names' size in px, for the room above and below the rim. */
  labelSize?: number;
  /** Space between the rim and the row names, in px. */
  gap?: number;
  /** A point's radius, in px, while its row is picked out. */
  pointRadius?: number;
  /** The share of a row's wedge its bars take; the rest parts them from the next row's. */
  barFraction?: number;
  /** A bar's corners, in px. */
  radius?: number;
  /** The surface between two bars side by side, in px. */
  barGap?: number;
  /** The hole bars grow out from, as a share of the rim's radius. */
  hole?: number;
}

export const RadialDefaultConfig: RadialConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  series: [],
  variant: "bar",
  max: 1,
  ticks: [],
  tickFormat: String,
  labelFont: "10px sans-serif",
  labelSize: 10,
  gap: 8,
  pointRadius: 4,
  barFraction: 0.8,
  radius: 2,
  barGap: 2,
  hole: 0.2,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  root: "chart__radial",
  grid: "chart__radial-grid",
  ring: "chart__radial-ring",
  spoke: "chart__radial-spoke",
  tick: "chart__radial-tick",
  label: "chart__radial-label",
  lines: "chart__radial-lines",
  line: "chart__radial-line",
  /** A line over a wash (`variant: "area"`). */
  area: "chart__radial-line--area",
  ticks: "chart__radial-ticks",
  sectors: "chart__radial-sectors",
  sector: "chart__radial-sector",
  bar: "chart__radial-bar",
  hit: "chart__radial-hit",
  point: "chart__radial-point",
  /** Where a held readout is placed: the row's outermost value. */
  anchor: "chart__radial-anchor",
} as const;

interface RadialBar {
  series: RadialSeries;
  spoke: RadialSpoke;
  a0: number;
  a1: number;
}

export class Radial extends ComponentCore<RadialSpoke[], RadialConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = RadialDefaultConfig;

  private readonly gridGroup;
  private readonly lineGroup;
  private readonly sectorGroup;
  private readonly tickGroup;

  constructor(config?: RadialConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // Back to front: the grid, the lines, the sectors (holding a bar chart's
    // bars), then the rings' values over all of them.
    this.gridGroup = this.g.append("g").attr("class", S.grid);
    this.lineGroup = this.g.append("g").attr("class", S.lines);
    this.sectorGroup = this.g.append("g").attr("class", S.sectors);
    this.tickGroup = this.g.append("g").attr("class", S.ticks);
  }

  override _render(duration = this.config.duration): void {
    super._render(duration);
    const {
      series = [],
      variant = "bar",
      max = 1,
      ticks = [],
      tickFormat = String,
      labelFont = "10px sans-serif",
      labelSize = 10,
      gap = 8,
      barFraction = 0.8,
      barGap = 2,
    } = this.config;
    const bars = variant === "bar";
    const spokes: RadialSpoke[] = this.datamodel.data ?? [];
    const n = spokes.length;
    const names = spokes.map((s) => s.label);
    const { cx, cy, radius } = polarLayout(this._width, this._height, names, {
      font: labelFont,
      size: labelSize,
      gap,
    });
    const angle = (i: number) => spokeAngle(i, n);
    const half = Math.PI / Math.max(n, 1);
    // Bars grow out from a hole, so the narrow ends of a full dial's wedges
    // still have room; a line's 0 is the centre.
    const inner = bars ? radius * (this.config.hole ?? 0.2) : 0;
    const scale = (v: number | null) =>
      max > 0 ? inner + (Math.max(0, v ?? 0) / max) * (radius - inner) : inner;

    // The grid: a ring at every tick above 0 (and the hole's edge, where bars
    // stand), a spoke per row from there to the rim.
    const rings = ticks.filter((t) => t > 0 && t <= max);
    const circles = bars && inner > 0 ? [0, ...rings] : rings;
    this.gridGroup
      .selectAll<SVGCircleElement, number>(`.${S.ring}`)
      .data(circles, (t) => String(t))
      .join("circle")
      .attr("class", S.ring)
      .attr("cx", round(cx))
      .attr("cy", round(cy))
      .attr("r", (t) => round(scale(t)));
    this.gridGroup
      .selectAll<SVGLineElement, RadialSpoke>(`.${S.spoke}`)
      .data(spokes, (s) => String(s.index))
      .join("line")
      .attr("class", S.spoke)
      .attr("x1", (s) => round(polarPoint(cx, cy, inner, angle(s.index))[0]))
      .attr("y1", (s) => round(polarPoint(cx, cy, inner, angle(s.index))[1]))
      .attr("x2", (s) => round(polarPoint(cx, cy, radius, angle(s.index))[0]))
      .attr("y2", (s) => round(polarPoint(cx, cy, radius, angle(s.index))[1]));

    // Names beyond the rim, every `step`th where all of them would crowd: the
    // room each has round the rim against the widest, with a gap between.
    const widest = Math.max(0, ...names.map((name) => measureTextWidth(name, labelFont)));
    const room = (2 * Math.PI * (radius + gap)) / Math.max(n, 1);
    const step = Math.max(1, Math.ceil((widest + gap) / Math.max(room, 1)));
    const named = spokes.filter((s) => s.index % step === 0);
    this.gridGroup
      .selectAll<SVGTextElement, RadialSpoke>(`.${S.label}`)
      .data(named, (s) => String(s.index))
      .join("text")
      .attr("class", S.label)
      .attr("x", (s) => round(polarPoint(cx, cy, radius + gap, angle(s.index))[0]))
      .attr("y", (s) => round(polarPoint(cx, cy, radius + gap, angle(s.index))[1]))
      .attr("text-anchor", (s) => rimAnchor(angle(s.index)))
      .attr("dy", (s) => rimDy(angle(s.index)))
      .text((s) => s.label);

    // Lines round the dial, closed from the last row back to the first. A new
    // one grows from the centre.
    const line = lineRadial<number | null>()
      .angle((_, i) => d3Angle(angle(i)))
      .radius((v) => scale(v))
      .curve(curveLinearClosed);
    const zero = spokes.map(() => 0);
    const lines = this.lineGroup
      .selectAll<SVGPathElement, RadialSeries>(`.${S.line}`)
      .data(bars ? [] : series, (d) => d.key)
      .join((enter) =>
        enter
          .append("path")
          .attr("class", S.line)
          .attr("transform", `translate(${round(cx)},${round(cy)})`)
          .attr("d", line(zero) ?? ""),
      )
      .classed(S.area, variant === "area")
      .attr("transform", `translate(${round(cx)},${round(cy)})`)
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`)
      .style("fill", (d) => d.colorVar)
      .style("stroke", (d) => d.colorVar);
    smartTransition(lines, duration).attr(
      "d",
      (d) => line(spokes.map((s) => d.values[s.index] ?? null)) ?? "",
    );

    // The sectors: each row's wedge, holding its bars or its points, and the
    // anchor a held readout is placed by.
    const reach = radius + gap;
    const sectors = this.sectorGroup
      .selectAll<SVGGElement, RadialSpoke>(`.${S.sector}`)
      .data(spokes, (s) => String(s.index))
      .join((enter) => {
        const g = enter.append("g").attr("class", S.sector);
        g.append("path").attr("class", S.hit);
        g.append("circle").attr("class", S.anchor).attr("r", 0);
        return g;
      });

    // A row's bars share its wedge, less the gap to the next row's; d3 keeps
    // the gap between two bars side by side the same width all the way out.
    const shape = arc<RadialBar & { outer: number }>()
      .innerRadius(inner)
      .outerRadius((b) => b.outer)
      .startAngle((b) => d3Angle(b.a0))
      .endAngle((b) => d3Angle(b.a1))
      .padRadius(radius)
      .padAngle(series.length > 1 && radius > 0 ? barGap / radius : 0)
      .cornerRadius(this.config.radius ?? 2);
    const barsOf = (s: RadialSpoke): RadialBar[] => {
      if (!bars) return [];
      const width = (2 * half * barFraction) / Math.max(series.length, 1);
      const start = angle(s.index) - half * barFraction;
      return series.map((d, j) => ({
        series: d,
        spoke: s,
        a0: start + j * width,
        a1: start + (j + 1) * width,
      }));
    };
    const rects = sectors
      .selectAll<SVGPathElement, RadialBar>(`.${S.bar}`)
      .data(barsOf, (b) => b.series.key)
      .join((enter) =>
        enter
          .insert("path", `.${S.hit}`)
          .attr("class", S.bar)
          .attr("d", (b) => shape({ ...b, outer: inner }) ?? ""),
      )
      // d3's arcs are drawn round the origin, so each is moved to the centre.
      .attr("transform", `translate(${round(cx)},${round(cy)})`)
      .attr(SERIES_KEY_ATTR, (b) => `key:${b.series.key}`)
      .style("fill", (b) => b.series.colorVar);
    smartTransition(rects, duration).attr(
      "d",
      (b) => shape({ ...b, outer: scale(b.series.values[b.spoke.index] ?? null) }) ?? "",
    );

    sectors
      .select<SVGPathElement>(`.${S.hit}`)
      .attr("d", (s) => wedgePath(cx, cy, reach, angle(s.index) - half, angle(s.index) + half));
    const outermost = (s: RadialSpoke) =>
      Math.max(inner, ...series.map((d) => scale(d.values[s.index] ?? null)));
    sectors
      .select<SVGCircleElement>(`.${S.anchor}`)
      .attr("cx", (s) => round(polarPoint(cx, cy, outermost(s), angle(s.index))[0]))
      .attr("cy", (s) => round(polarPoint(cx, cy, outermost(s), angle(s.index))[1]));
    sectors
      .selectAll<SVGCircleElement, { series: RadialSeries; spoke: RadialSpoke }>(`.${S.point}`)
      .data(
        (s) => (bars ? [] : series.map((d) => ({ series: d, spoke: s }))),
        (p) => p.series.key,
      )
      .join("circle")
      .attr("class", S.point)
      .attr(SERIES_KEY_ATTR, (p) => `key:${p.series.key}`)
      .attr("r", this.config.pointRadius ?? 4)
      .attr("cx", (p) => {
        const r = scale(p.series.values[p.spoke.index] ?? null);
        return round(polarPoint(cx, cy, r, angle(p.spoke.index))[0]);
      })
      .attr("cy", (p) => {
        const r = scale(p.series.values[p.spoke.index] ?? null);
        return round(polarPoint(cx, cy, r, angle(p.spoke.index))[1]);
      })
      .style("fill", (p) => p.series.colorVar);

    // Each ring's value, beside the top spoke, hanging just inside its ring:
    // every ring's where they have room, else every second or more, counted
    // in from the rim, so the rim's value is always written.
    const between = rings.length > 1 ? scale(rings[1]!) - scale(rings[0]!) : Infinity;
    const every = Math.max(1, Math.ceil((labelSize + TICK_DROP * 2) / Math.max(between, 1)));
    const written = rings.filter((_, i) => (rings.length - 1 - i) % every === 0);
    this.tickGroup
      .selectAll<SVGTextElement, number>(`.${S.tick}`)
      .data(written, (t) => String(t))
      .join("text")
      .attr("class", S.tick)
      .attr("x", round(cx + gap / 2))
      .attr("y", (t) => round(cy - scale(t) + TICK_DROP))
      .attr("dy", "0.71em")
      .text((t) => tickFormat(t));
  }
}

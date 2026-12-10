/**
 * Lines that carry more than the line: a range around a series as a tint
 * under it, a dot at every value, and each series named at its last value.
 *
 * All three are drawn by the line component itself, after Unovis draws the
 * lines, from the same scales, accessors and curve, so they move with the
 * lines and a hidden series takes them away with it. Each carries its series'
 * key (`unovis-series-key`), so the legend's highlight sets them back with
 * their line.
 *
 * - **Bands** sit under every line, a tint of their series' colour. A row
 *   missing either bound has none: d3's `defined` leaves a gap, where Unovis'
 *   Area would have drawn the band down to zero and back.
 * - **Points** are 8px dots in the series' colour inside a 2px ring in the
 *   surface colour (vis.css), so they stay apart where lines cross.
 * - **End labels** name each series and its last value beside its last
 *   point, in the text colours, never the series': the dot beside the text
 *   says which line it is. Labels that would overlap are moved apart around
 *   where they want to be, never left out, since each names a whole line.
 */
import { Line } from "@unovis/ts/components/line";
import { Curve } from "@unovis/ts/types/curve";
import { smartTransition } from "@unovis/ts/utils/d3";
import { getNumber } from "@unovis/ts/utils/data";
import { interpolatePath } from "@unovis/ts/utils/interpolate-path";
import { area, type CurveFactory } from "d3-shape";

import { CHART_MARKS } from "../marks.js";
import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartDatum } from "../types.js";

/** What the line draws beside its lines, under `marks` in its config. */
export interface LineMarks {
  /** Each accessor's series key and colour, in the accessors' order. */
  keys: readonly string[];
  colors: readonly string[];
  /** A dot at every value. */
  points?: boolean;
  /** Each series named, with its last value, beside its last point. */
  endLabels?: LineEndLabels;
  /** A range around each series' line, in the accessors' order; `undefined` where a series has none. */
  bands?: readonly (LineBand | undefined)[];
}

export interface LineEndLabels {
  name: (series: number) => string;
  value: (value: number, series: number) => string;
  /** The space between a line's last point and its label, and between the name and the value, in px. */
  gap: number;
  /** The least distance between two labels' centres, in px: a line of text. */
  spacing: number;
}

export interface LineBand {
  lower: (d: ChartDatum) => number | null;
  upper: (d: ChartDatum) => number | null;
}

export const LINE_MARK_CLASS = {
  band: "chart__series-band",
  points: "chart__points",
  seriesPoints: "chart__series-points",
  point: "chart__point",
  endLabels: "chart__end-labels",
  endLabel: "chart__end-label",
  endDot: "chart__end-dot",
  endName: "chart__end-label-name",
  endValue: "chart__end-label-value",
} as const;

/** What the line's own drawing leaves on it, private or loosely typed in Unovis' typings. */
interface LineInternals {
  xScale: (v: number) => number;
  yScale: ((v: number) => number) & { range(): number[] };
  datamodel: { data: ChartDatum[] };
  config: {
    x: unknown;
    y: unknown;
    curveType: keyof typeof Curve;
    duration: number;
    marks?: LineMarks;
  };
}

/** The group the line draws in. */
type Layer = Line<ChartDatum>["g"];

/** An accessor's number for a row; NaN where it has none. */
function numberOf(d: ChartDatum, accessor: unknown, i: number): number {
  const v = getNumber(d, accessor as never, i);
  return v === null || v === undefined ? NaN : v;
}

/**
 * Where labels wanting to sit at `wanted` go, at least `spacing` apart and
 * inside `[min, max]`: labels that would overlap are gathered into a run,
 * centred on where its labels want to be, and runs that then meet are
 * gathered again. Returned in `wanted`'s order. Labels that cannot all fit
 * run past `max`; each one names a line, so none is left out.
 */
export function spreadLabels(
  wanted: readonly number[],
  spacing: number,
  min: number,
  max: number,
): number[] {
  const order = wanted.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  type Run = { members: typeof order; top: number };
  const place = (members: typeof order): number => {
    const mean = members.reduce((t, m) => t + m.y, 0) / members.length;
    const span = (members.length - 1) * spacing;
    return Math.max(min, Math.min(mean - span / 2, max - span));
  };
  const runs: Run[] = [];
  for (const member of order) {
    let run: Run = { members: [member], top: place([member]) };
    while (runs.length) {
      const last = runs[runs.length - 1]!;
      if (last.top + last.members.length * spacing <= run.top) break;
      runs.pop();
      const members = [...last.members, ...run.members];
      run = { members, top: place(members) };
    }
    runs.push(run);
  }
  const placed = new Array<number>(wanted.length);
  for (const run of runs) run.members.forEach((m, k) => (placed[m.i] = run.top + k * spacing));
  return placed;
}

interface BandItem {
  key: string;
  color: string;
  points: Array<{ x: number; y0: number; y1: number; defined: boolean }>;
}

interface PointItem {
  key: string;
  color: string;
  dots: Array<{ i: number; x: number; y: number }>;
}

interface EndItem {
  key: string;
  color: string;
  name: string;
  value: string;
  x: number;
  /** The last point's height, and the label's, which spreading may move. */
  y: number;
  labelY: number;
}

/** A line chart's lines, with their bands, points and end labels. */
export class MarkedLine extends Line<ChartDatum> {
  override _render(customDuration?: number): void {
    super._render(customDuration);
    const self = this as unknown as LineInternals;
    const marks = self.config.marks;
    const duration = typeof customDuration === "number" ? customDuration : self.config.duration;
    const data = self.datamodel.data;
    const accessors = Array.isArray(self.config.y) ? self.config.y : [self.config.y];
    const xs = data.map((d, i) => self.xScale(numberOf(d, self.config.x, i)));
    const keyOf = (j: number) => marks?.keys[j] ?? String(j);
    const colorOf = (j: number) => marks?.colors[j] ?? "";

    const bands: BandItem[] = [];
    const points: PointItem[] = [];
    const ends: EndItem[] = [];
    accessors.forEach((accessor, j) => {
      const values = data.map((d, i) => numberOf(d, accessor, i));
      const band = marks?.bands?.[j];
      if (band) {
        bands.push({
          key: keyOf(j),
          color: colorOf(j),
          points: data.map((d, i) => {
            const lower = band.lower(d);
            const upper = band.upper(d);
            const defined = Number.isFinite(lower) && Number.isFinite(upper);
            return {
              x: xs[i]!,
              y0: defined ? self.yScale(lower!) : 0,
              y1: defined ? self.yScale(upper!) : 0,
              defined,
            };
          }),
        });
      }
      const dots = values.flatMap((v, i) =>
        Number.isFinite(v) ? [{ i, x: xs[i]!, y: self.yScale(v) }] : [],
      );
      if (marks?.points) points.push({ key: keyOf(j), color: colorOf(j), dots });
      const last = dots[dots.length - 1];
      if (marks?.endLabels && last) {
        ends.push({
          key: keyOf(j),
          color: colorOf(j),
          name: marks.endLabels.name(j),
          value: marks.endLabels.value(values[last.i]!, j),
          x: last.x,
          y: last.y,
          labelY: last.y,
        });
      }
    });

    if (marks?.endLabels && ends.length) {
      const range = self.yScale.range();
      const at = spreadLabels(
        ends.map((e) => e.y),
        marks.endLabels.spacing,
        Math.min(...range),
        Math.max(...range),
      );
      ends.forEach((e, k) => (e.labelY = at[k]!));
    }

    drawBands(this.g, bands, self.config.curveType, duration);
    drawPoints(this.g, points, duration);
    drawEndLabels(this.g, ends, marks, duration);
  }
}

function drawBands(
  g: Layer,
  items: readonly BandItem[],
  curveType: keyof typeof Curve,
  duration: number,
) {
  const shape = area<BandItem["points"][number]>()
    .x((p) => p.x)
    .y0((p) => p.y0)
    .y1((p) => p.y1)
    .defined((p) => p.defined)
    // Only the curves a chart offers (ChartCurve), every one of which can draw an area.
    .curve(Curve[curveType] as CurveFactory);
  const empty = "M0,0";
  // Under every line, whatever entered since.
  const layer = g
    .selectAll<SVGGElement, null>(`g.${LINE_MARK_CLASS.band}s`)
    .data([null])
    .join("g")
    .attr("class", `${LINE_MARK_CLASS.band}s`)
    .lower();
  const paths = layer
    .selectAll<SVGPathElement, BandItem>(`path.${LINE_MARK_CLASS.band}`)
    .data(items, (d) => d.key);
  const entered = paths
    .enter()
    .append("path")
    .attr("class", LINE_MARK_CLASS.band)
    .attr("d", (d) => shape(d.points) ?? empty)
    .style("opacity", 0);
  const merged = entered.merge(paths);
  merged.attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`).style("fill", (d) => d.color);
  if (duration) {
    // Tweened point by point, as Unovis tweens a line, but only a band with
    // no gap: across a gap the two paths' segments no longer match up. One
    // transition for both, since a second would cancel the first.
    merged
      .transition()
      .duration(duration)
      .style("opacity", CHART_MARKS.bandOpacity)
      .attrTween("d", function (d) {
        const previous = this.getAttribute("d") ?? empty;
        const next = shape(d.points) ?? empty;
        return d.points.every((p) => p.defined) ? interpolatePath(previous, next) : () => next;
      });
  } else {
    merged.style("opacity", CHART_MARKS.bandOpacity).attr("d", (d) => shape(d.points) ?? empty);
  }
  paths.exit().remove();
}

function drawPoints(g: Layer, items: readonly PointItem[], duration: number) {
  const layer = g
    .selectAll<SVGGElement, null>(`g.${LINE_MARK_CLASS.points}`)
    .data([null])
    .join("g")
    .attr("class", LINE_MARK_CLASS.points)
    .raise();
  const groups = layer
    .selectAll<SVGGElement, PointItem>(`g.${LINE_MARK_CLASS.seriesPoints}`)
    .data(items, (d) => d.key)
    .join("g")
    .attr("class", LINE_MARK_CLASS.seriesPoints)
    .attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`)
    .style("fill", (d) => d.color);
  // By position, as Unovis tweens a line's points, so a dot stays on its line
  // while the line moves.
  const dots = groups
    .selectAll<SVGCircleElement, PointItem["dots"][number]>(`circle.${LINE_MARK_CLASS.point}`)
    .data(
      (d) => d.dots,
      (d) => String(d.i),
    );
  const entered = dots
    .enter()
    .append("circle")
    .attr("class", LINE_MARK_CLASS.point)
    .attr("r", CHART_MARKS.pointRadius)
    .attr("cx", (d) => d.x)
    .attr("cy", (d) => d.y)
    .style("opacity", 0);
  smartTransition(entered.merge(dots), duration)
    .attr("cx", (d) => d.x)
    .attr("cy", (d) => d.y)
    .style("opacity", 1);
  dots.exit().remove();
}

function drawEndLabels(
  g: Layer,
  items: readonly EndItem[],
  marks: LineMarks | undefined,
  duration: number,
) {
  const gap = marks?.endLabels?.gap ?? 0;
  const layer = g
    .selectAll<SVGGElement, null>(`g.${LINE_MARK_CLASS.endLabels}`)
    .data([null])
    .join("g")
    .attr("class", LINE_MARK_CLASS.endLabels)
    .raise();
  const labels = layer
    .selectAll<SVGGElement, EndItem>(`g.${LINE_MARK_CLASS.endLabel}`)
    .data(items, (d) => d.key);
  const entered = labels
    .enter()
    .append("g")
    .attr("class", LINE_MARK_CLASS.endLabel)
    .style("opacity", 0);
  // The dot marks the line's end; with `points` on, the last point already does.
  entered
    .append("circle")
    .attr("class", LINE_MARK_CLASS.endDot)
    .attr("r", CHART_MARKS.pointRadius)
    .attr("cx", (d) => d.x)
    .attr("cy", (d) => d.y);
  const text = entered
    .append("text")
    .attr("x", (d) => d.x + CHART_MARKS.pointRadius + gap)
    .attr("y", (d) => d.labelY)
    .attr("dominant-baseline", "central");
  text.append("tspan").attr("class", LINE_MARK_CLASS.endName);
  text.append("tspan").attr("class", LINE_MARK_CLASS.endValue).attr("dx", gap);

  const merged = entered.merge(labels);
  merged.attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`);
  merged
    .select<SVGCircleElement>(`circle.${LINE_MARK_CLASS.endDot}`)
    .style("fill", (d) => d.color)
    .style("display", () => (marks?.points ? "none" : null));
  merged.select(`tspan.${LINE_MARK_CLASS.endName}`).text((d) => d.name);
  merged.select(`tspan.${LINE_MARK_CLASS.endValue}`).text((d) => d.value);
  smartTransition(merged, duration).style("opacity", 1);
  smartTransition(merged.select<SVGCircleElement>("circle"), duration)
    .attr("cx", (d) => d.x)
    .attr("cy", (d) => d.y);
  smartTransition(merged.select<SVGTextElement>("text"), duration)
    .attr("x", (d) => d.x + CHART_MARKS.pointRadius + gap)
    .attr("y", (d) => d.labelY);
  labels.exit().remove();
}

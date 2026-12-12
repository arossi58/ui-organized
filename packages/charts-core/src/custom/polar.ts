/**
 * The geometry the polar charts share: the radar (`radar.ts`) and the radial
 * chart (`radial.ts`).
 *
 * Each row of a polar chart is a spoke, clockwise from twelve o'clock, and its
 * value lies along it, 0 at the centre (or at the rim of a hole) and the outer
 * ring's value at the rim. The row's sector, the wedge of plot nearest its
 * spoke, is what the pointer and the keyboard step through: a sector is a
 * polar chart's step, as a slice is a donut's. Names sit beyond the rim,
 * anchored away from the centre.
 *
 * Angles here are SVG's: 0 points right and they grow clockwise, because y
 * runs down. d3-shape's arcs count from twelve o'clock instead; `d3Angle`
 * converts.
 */
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

export type PolarPoint = readonly [number, number];

/** A row of a polar chart: a spoke, by its place in the data, and its name. */
export interface PolarSpoke {
  index: number;
  label: string;
}

/** The angle of spoke `i` of `n`, clockwise from twelve o'clock. */
export const spokeAngle = (i: number, n: number) =>
  -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);

/** The same angle as d3-shape counts it: from twelve o'clock, clockwise. */
export const d3Angle = (angle: number) => angle + Math.PI / 2;

/** The point `r` from the centre along `angle`. */
export const polarPoint = (cx: number, cy: number, r: number, angle: number): PolarPoint => [
  cx + r * Math.cos(angle),
  cy + r * Math.sin(angle),
];

export const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Where the rim lies, for the size the container gave: as large as the plot
 * allows with the names beyond it, the widest beside it and a line's height
 * above and below.
 */
export function polarLayout(
  width: number,
  height: number,
  labels: readonly string[],
  { font, size, gap }: { font: string; size: number; gap: number },
) {
  const cx = width / 2;
  const cy = height / 2;
  const widest = Math.max(0, ...labels.map((label) => measureTextWidth(label, font)));
  const radius = Math.max(0, Math.min(cx - widest - gap, cy - size * 1.25 - gap));
  return { cx, cy, radius };
}

/**
 * The wedge from the centre out to `reach` between two angles: a sector's hit
 * area, which takes the pointer anywhere along its spoke.
 */
export function wedgePath(cx: number, cy: number, reach: number, a0: number, a1: number): string {
  const [x0, y0] = polarPoint(cx, cy, reach, a0);
  const [x1, y1] = polarPoint(cx, cy, reach, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${round(cx)},${round(cy)}L${round(x0)},${round(y0)}A${round(reach)},${round(reach)} 0 ${large} 1 ${round(x1)},${round(y1)}Z`;
}

/** How a name beyond the rim is anchored: one left of the centre ends at its spoke, one right of it starts there, one above or below centres on it. */
export function rimAnchor(angle: number): "start" | "middle" | "end" {
  const x = Math.cos(angle);
  return x > 0.1 ? "start" : x < -0.1 ? "end" : "middle";
}

/** And how it sits on its line: one above the centre rests on it, one below hangs from it. */
export function rimDy(angle: number): string {
  const y = Math.sin(angle);
  return y < -0.1 ? "0em" : y > 0.1 ? "0.71em" : "0.32em";
}

/** How far below its ring a ring's value hangs, in px. */
export const TICK_DROP = 2;

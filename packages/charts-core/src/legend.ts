import type { DonutCategory, ResolvedSeries } from "./series.js";
import type { ChartKind, ChartLegendShape } from "./types.js";

/**
 * One legend entry. The key mirrors the mark: a short line for a line or an
 * area's edge, a square for a bar or a donut slice, a dot for a point, so the
 * legend reads as the chart does.
 */
export interface ChartLegendItem {
  key: string;
  label: string;
  colorVar: string;
  shape: ChartLegendShape;
  hidden: boolean;
  /** True for the one visible entry left, which a click will not hide. */
  locked: boolean;
}

/**
 * Whether a legend shows.
 *
 * `"auto"` shows one for two or more series and none for one. A lone series is
 * named by the chart's label, and a legend with one swatch only restates it.
 */
export function showLegend(legend: boolean | "auto" | undefined, count: number): boolean {
  if (legend === true) return count > 0;
  if (legend === false) return false;
  return count >= 2;
}

/** Each kind's legend key. A kind not listed here is keyed with a line. */
const KEY_SHAPE: Partial<Record<ChartKind, ChartLegendShape>> = {
  bar: "rect",
  candlestick: "rect",
  donut: "rect",
  dot: "point",
  funnel: "rect",
  histogram: "rect",
  network: "point",
  sankey: "rect",
  gantt: "rect",
  heatmap: "rect",
  marimekko: "rect",
  scatter: "point",
  tree: "point",
  waffle: "rect",
  sunburst: "rect",
  treemap: "rect",
  waterfall: "rect",
};

/**
 * The legend's entries, keyed as `kind` draws its marks, or with `shape` where
 * a layout draws them otherwise (a stacked area is a solid band, so a square).
 */
export function legendItems(
  entries: readonly (ResolvedSeries | DonutCategory)[],
  kind: ChartKind,
  shape: ChartLegendShape = KEY_SHAPE[kind] ?? "line",
): ChartLegendItem[] {
  const visible = entries.filter((e) => !e.hidden).length;
  return entries.map((e) => ({
    key: e.key,
    label: e.label,
    colorVar: e.colorVar,
    shape,
    hidden: e.hidden,
    locked: !e.hidden && visible <= 1,
  }));
}

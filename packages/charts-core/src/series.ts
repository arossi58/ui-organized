import type {
  ChartColor,
  ChartDatum,
  ChartPalette,
  ChartSeries,
  ChartSeriesBand,
} from "./types.js";

/** How many categorical slots the palette has. A fifteenth series folds into "other". */
export const CHART_SLOTS = 14;

/**
 * How many shades the brand palette has. A fifth series and on take the
 * categorical palette from slot 2, so a branded chart has as many colours as
 * a categorical one.
 */
export const BRAND_SLOTS = 4;

/**
 * How many colours a donut or waffle draws its parts in before it folds the
 * rest into Other: the brand palette's four shades, so a branded donut stays in
 * the brand, or the categorical palette's fourteen.
 */
export function paletteSlots(palette: ChartPalette | undefined): number {
  return palette === "brand" ? BRAND_SLOTS : CHART_SLOTS;
}

/**
 * How many slices a donut keeps before the smallest fold into Other. Fewer than
 * the palette: a ring of many thin slices is hard to compare, and the palette's
 * donut checks (slot 1 against each slot a donut's last slice can be) cover
 * these eight.
 */
export const DONUT_SLOTS = 8;

/** A series with its colour settled and its visibility known. */
export interface ResolvedSeries extends ChartSeries {
  color: ChartColor;
  /** `var(--color-chart-N)`, ready for a mark's fill or stroke. */
  colorVar: string;
  hidden: boolean;
}

/** The CSS colour for a slot. Marks resolve it, so a theme change repaints with no re-render. */
export function chartColorVar(color: ChartColor): string {
  return `var(--color-chart-${color})`;
}

let warnedAboutSlots = false;

/**
 * Give every series its colour, by its place in the list.
 *
 * The colour follows the series, never its rank among the visible ones: hiding
 * the second series leaves the third its own colour, so a reader who has
 * learnt "orange is refunds" is never lied to by a filter. An explicit `color`
 * wins, for a series that must keep its colour across charts with different
 * sets.
 *
 * Past the fourteenth, series take the "other" grey rather than a generated
 * hue, which could not pass the palette's checks. A chart with that many series
 * is usually better as small multiples, so development builds say so once.
 */
export function resolveSeries(
  series: readonly ChartSeries[],
  hidden: readonly string[] = [],
): ResolvedSeries[] {
  if (series.length > CHART_SLOTS && !warnedAboutSlots && isDevelopment()) {
    warnedAboutSlots = true;
    console.warn(
      `@ui-organized/charts: ${series.length} series, but the palette has ${CHART_SLOTS} colours. ` +
        `Series past the ${CHART_SLOTS}th are drawn in the "other" grey; consider small multiples instead.`,
    );
  }
  return series.map((s, i) => {
    const color: ChartColor = s.color ?? (i < CHART_SLOTS ? ((i + 1) as ChartColor) : "other");
    return { ...s, color, colorVar: chartColorVar(color), hidden: hidden.includes(s.key) };
  });
}

export function visibleSeries(resolved: readonly ResolvedSeries[]): ResolvedSeries[] {
  return resolved.filter((s) => !s.hidden);
}

/** Each series' band, by its key: the first given for it. */
export function bandsBySeries(
  bands: readonly ChartSeriesBand[] | undefined,
): Map<string, ChartSeriesBand> {
  const out = new Map<string, ChartSeriesBand>();
  for (const band of bands ?? []) if (!out.has(band.series)) out.set(band.series, band);
  return out;
}

/** A band's name in the readout and the table: its own label, or "<series> range". */
export function seriesBandLabel(band: ChartSeriesBand, series: ChartSeries): string {
  return band.label ?? `${series.label} range`;
}

/**
 * The rows a chart with a `window` draws: the last `window` of them, so a
 * live chart keeps a fixed span as rows arrive. Every row without one, or with
 * one that is not a positive whole number.
 */
export function windowRows(data: readonly ChartDatum[], window?: number): readonly ChartDatum[] {
  return window !== undefined && Number.isInteger(window) && window > 0 && data.length > window
    ? data.slice(-window)
    : data;
}

/**
 * The hidden list after a legend click on `key`.
 *
 * It never hides the last visible series: an empty plot looks broken rather
 * than filtered, and there would be nothing left to click back from.
 */
export function toggleHidden(
  series: readonly ChartSeries[],
  hidden: readonly string[],
  key: string,
): string[] {
  if (hidden.includes(key)) return hidden.filter((k) => k !== key);
  const visible = series.filter((s) => !hidden.includes(s.key));
  if (visible.length <= 1) return [...hidden];
  return [...hidden, key];
}

/** The label a folded slice or row takes, unless the adapter passes its own. */
export const OTHER_LABEL = "Other";

/**
 * A donut's categories, folded to the palette.
 *
 * Each row is one category. Up to `DONUT_SLOTS` (eight) keep their own slot, in
 * data order, or as many as the palette has (`slots`) when that is fewer: four
 * in the brand palette. Past that, the smallest are summed into one "Other"
 * slice in the "other" grey, so the donut never cycles a colour or invents a
 * hue. The order a reader sees is the data's own: sort the data first if size
 * order is what you want.
 */
export interface DonutCategory {
  key: string;
  label: string;
  value: number;
  color: ChartColor;
  colorVar: string;
  hidden: boolean;
}

export function donutCategories(
  data: readonly ChartDatum[],
  index: string,
  value: string,
  hidden: readonly string[] = [],
  otherLabel = OTHER_LABEL,
  slots = CHART_SLOTS,
): DonutCategory[] {
  const rows = data.map((row) => ({
    key: String(row[index]),
    label: String(row[index]),
    value: toNumber(row[value]) ?? 0,
  }));
  const limit = Math.min(DONUT_SLOTS, slots);
  const keep = rows.length > limit ? limit - 1 : limit;
  let kept = rows;
  let folded = 0;
  if (rows.length > limit) {
    const bySize = [...rows].sort((a, b) => b.value - a.value);
    const keepKeys = new Set(bySize.slice(0, keep).map((r) => r.key));
    kept = rows.filter((r) => keepKeys.has(r.key));
    folded = rows.filter((r) => !keepKeys.has(r.key)).reduce((sum, r) => sum + r.value, 0);
  }
  const out: DonutCategory[] = kept.map((r, i) => {
    const color = (i + 1) as ChartColor;
    return { ...r, color, colorVar: chartColorVar(color), hidden: hidden.includes(r.key) };
  });
  if (rows.length > limit) {
    out.push({
      key: "__other",
      label: otherLabel,
      value: folded,
      color: "other",
      colorVar: chartColorVar("other"),
      hidden: hidden.includes("__other"),
    });
  }
  return out;
}

/**
 * The series of a chart whose rows are points, such as a scatter: one per
 * value of the `group` field, named by it, in the order they first appear,
 * each with its colour settled as `resolveSeries` settles any series'. With
 * no `group`, every point is in `single`.
 *
 * A row's group is its field's value as text, so `2024` and `"2024"` are the
 * same group; a row with none is in a group of its own, named "–".
 */
export function pointGroups(
  data: readonly ChartDatum[],
  group: string | undefined,
  single: ChartSeries,
  hidden: readonly string[] = [],
): ResolvedSeries[] {
  if (group === undefined) return resolveSeries([single], hidden);
  const seen = new Map<string, ChartSeries>();
  for (const row of data) {
    const key = groupKey(row, group);
    if (!seen.has(key)) seen.set(key, { key, label: key || "–" });
  }
  return resolveSeries([...seen.values()], hidden);
}

/** A row's group, as `pointGroups` keys it. */
export function groupKey(row: ChartDatum, group: string): string {
  const value = row[group];
  return value === null || value === undefined ? "" : String(value);
}

/** A row field as a finite number, or null for a gap. */
export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function isDevelopment(): boolean {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return g.process?.env?.NODE_ENV !== "production";
}

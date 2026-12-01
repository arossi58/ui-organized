import { formatIndex, formatValue, inferIndexType } from "./format.js";
import { toNumber, type DonutCategory, type ResolvedSeries } from "./series.js";
import type { ChartDatum, ChartIndexFormat, ChartValueFormat } from "./types.js";

/**
 * The table view: the same data as the plot, as a real `<table>`.
 *
 * It is always in the document, visually hidden while the plot shows, because
 * the plot is drawn as an `aria-hidden` SVG after mount and is never the
 * accessible version. A screen reader gets the caption and this table; a sighted
 * reader can switch to it with the view toggle. Every value a tooltip shows is
 * here too, so the hover layer never gates a number.
 *
 * Every adapter renders this model as markup, the same markup, so the parity
 * gate can compare it.
 */
export interface ChartTableModel {
  /** The first column's header, naming the index. */
  indexLabel: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<{ key: string; header: string; cells: string[] }>;
}

export interface ChartTableOptions {
  indexLabel: string;
  valueFormat?: ChartValueFormat;
  indexFormat?: ChartIndexFormat;
  locale?: string;
}

/** One row per datum, one column per visible series. Hidden series leave the table as they leave the plot. */
export function chartTable(
  data: readonly ChartDatum[],
  index: string,
  series: readonly ResolvedSeries[],
  options: ChartTableOptions,
): ChartTableModel {
  const type = inferIndexType(data, index);
  const shown = series.filter((s) => !s.hidden);
  return {
    indexLabel: options.indexLabel,
    columns: shown.map((s) => ({ key: s.key, label: s.label })),
    rows: data.map((row, i) => ({
      key: `${i}`,
      header: formatIndex(row[index], type, options.indexFormat, options.locale),
      cells: shown.map((s) =>
        formatValue(toNumber(row[s.key]), s.format ?? options.valueFormat, options.locale),
      ),
    })),
  };
}

/** A donut's table: one row per category, with its value and its share of the visible total. */
export function donutTable(
  categories: readonly DonutCategory[],
  options: ChartTableOptions & { valueLabel: string; shareLabel?: string },
): ChartTableModel {
  const shown = categories.filter((c) => !c.hidden);
  const total = shown.reduce((sum, c) => sum + c.value, 0);
  const share = new Intl.NumberFormat(options.locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  return {
    indexLabel: options.indexLabel,
    columns: [
      { key: "value", label: options.valueLabel },
      { key: "share", label: options.shareLabel ?? "Share" },
    ],
    rows: shown.map((c) => ({
      key: c.key,
      header: c.label,
      cells: [
        formatValue(c.value, options.valueFormat, options.locale),
        total ? share.format(c.value / total) : "–",
      ],
    })),
  };
}

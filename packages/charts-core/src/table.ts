import { chartLocale, formatIndex, formatRange, formatValue, inferIndexType } from "./format.js";
import { referenceFootnotes, type ChartFootnote } from "./references.js";
import {
  bandsBySeries,
  seriesBandLabel,
  toNumber,
  type DonutCategory,
  type ResolvedSeries,
} from "./series.js";
import type {
  ChartDatum,
  ChartIndexFormat,
  ChartReference,
  ChartSeriesBand,
  ChartValueFormat,
} from "./types.js";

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
  /**
   * Lines under the rows, in a `<tfoot>`: each reference the plot draws, as its
   * label and where it sits ("Target", "150"). Absent or empty, no `<tfoot>`.
   */
  footnotes?: ChartFootnote[];
}

export interface ChartTableOptions {
  indexLabel: string;
  valueFormat?: ChartValueFormat;
  indexFormat?: ChartIndexFormat;
  locale?: string;
  /** The chart's references, listed as footnotes. */
  references?: readonly ChartReference[];
  /** Ranges around series, each a column after its series' ("80% interval": "12–18"). */
  bands?: readonly ChartSeriesBand[];
}

/**
 * One row per datum, one column per visible series, and one after a series
 * for its band. Hidden series leave the table as they leave the plot, their
 * bands with them.
 */
export function chartTable(
  data: readonly ChartDatum[],
  index: string,
  series: readonly ResolvedSeries[],
  options: ChartTableOptions,
): ChartTableModel {
  const type = inferIndexType(data, index);
  const shown = series.filter((s) => !s.hidden);
  const bands = bandsBySeries(options.bands);
  return {
    indexLabel: options.indexLabel,
    columns: shown.flatMap((s) => {
      const band = bands.get(s.key);
      const column = { key: s.key, label: s.label };
      return band ? [column, { key: `${s.key}:band`, label: seriesBandLabel(band, s) }] : [column];
    }),
    rows: data.map((row, i) => ({
      key: `${i}`,
      header: formatIndex(row[index], type, options.indexFormat, options.locale),
      cells: shown.flatMap((s) => {
        const format = s.format ?? options.valueFormat;
        const cell = formatValue(toNumber(row[s.key]), format, options.locale);
        const band = bands.get(s.key);
        if (!band) return [cell];
        const span = formatRange(
          toNumber(row[band.lower]),
          toNumber(row[band.upper]),
          format,
          options.locale,
        );
        return [cell, span];
      }),
    })),
    footnotes: referenceFootnotes(options.references, { ...options, type }),
  };
}

/** A donut's table: one row per category, with its value and its share of the visible total. */
export function donutTable(
  categories: readonly DonutCategory[],
  options: ChartTableOptions & { valueLabel: string; shareLabel?: string },
): ChartTableModel {
  const shown = categories.filter((c) => !c.hidden);
  const total = shown.reduce((sum, c) => sum + c.value, 0);
  const share = new Intl.NumberFormat(chartLocale(options.locale), {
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

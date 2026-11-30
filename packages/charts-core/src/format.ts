import type { ChartDatum, ChartIndexFormat, ChartIndexType, ChartValueFormat } from "./types.js";

/**
 * What the index holds, read from the data rather than declared: numbers and
 * dates get a continuous axis, anything else is a category placed by position.
 *
 * A string that merely parses as a date (`"Q1"` does in some engines) stays a
 * category. Only real `Date` objects count as dates, and only real numbers count
 * as numbers, so the axis never changes kind because of how a label happens to
 * read.
 */
export function inferIndexType(data: readonly ChartDatum[], index: string): ChartIndexType {
  const values = data.map((row) => row[index]).filter((v) => v !== null && v !== undefined);
  if (values.length === 0) return "category";
  if (values.every((v) => v instanceof Date)) return "date";
  if (values.every((v) => typeof v === "number" && Number.isFinite(v))) return "number";
  return "category";
}

/** A value as text, through the series' format, then the chart's, then grouping. */
export function formatValue(
  value: number | null | undefined,
  format?: ChartValueFormat,
  locale?: string,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  if (typeof format === "function") return format(value);
  return new Intl.NumberFormat(locale, format).format(value);
}

/** An index value as text: a tick, a table row header, a readout title. */
export function formatIndex(
  value: unknown,
  type: ChartIndexType,
  format?: ChartIndexFormat,
  locale?: string,
): string {
  if (value === null || value === undefined) return "";
  if (typeof format === "function") return format(value);
  if (type === "date" && value instanceof Date) {
    return new Intl.DateTimeFormat(
      locale,
      (format as Intl.DateTimeFormatOptions) ?? { dateStyle: "medium" },
    ).format(value);
  }
  if (type === "number" && typeof value === "number") {
    return new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions).format(value);
  }
  return String(value);
}

/**
 * The value axis' tick text.
 *
 * In full under 10,000 (0 / 2,500 / 5,000) and compact once the axis reaches it
 * (0 / 10K / 20K), one style for the whole axis, so a reader never sees "8,000"
 * beside "12K". A chart `valueFormat` with options is honoured but made compact
 * on a large axis; a function is used as given.
 */
export function axisValueFormatter(
  maxAbs: number,
  format?: ChartValueFormat,
  locale?: string,
): (value: number) => string {
  if (typeof format === "function") return format;
  const compact = maxAbs >= 10_000;
  const options: Intl.NumberFormatOptions = compact
    ? { notation: "compact", maximumFractionDigits: 1, ...format }
    : { maximumFractionDigits: 2, ...format };
  const nf = new Intl.NumberFormat(locale, options);
  return (value) => nf.format(value);
}

/** The largest absolute value any visible series reaches, for choosing the axis style. */
export function maxAbsValue(
  data: readonly ChartDatum[],
  keys: readonly string[],
  stacked = false,
): number {
  let max = 0;
  for (const row of data) {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      for (const key of keys) {
        const v = Number(row[key]);
        if (!Number.isFinite(v)) continue;
        if (v >= 0) pos += v;
        else neg += v;
      }
      max = Math.max(max, pos, -neg);
    } else {
      for (const key of keys) {
        const v = Math.abs(Number(row[key]));
        if (Number.isFinite(v)) max = Math.max(max, v);
      }
    }
  }
  return max;
}

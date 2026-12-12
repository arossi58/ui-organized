/**
 * The table of a distribution chart: a row per group, and its summary across,
 * as the plot draws it: how many values, the least, the quartiles and the
 * median, the most, and how many lie past the whiskers.
 *
 * The readout gives the same cells, so a step from the keyboard says what the
 * table's row says.
 */
import { formatValue } from "../format.js";
import type { BoxSummary } from "../stats/quantile.js";
import type { ChartTableModel } from "../table.js";
import type { ChartValueFormat } from "../types.js";

/** What the summary's columns are called, in the table and in the readout. */
export interface DistributionLabels {
  /** How many values a group has. */
  count: string;
  min: string;
  /** The first quartile. */
  q1: string;
  median: string;
  /** The third quartile. */
  q3: string;
  max: string;
  /** How many values lie past the whiskers. */
  outliers: string;
}

export const DISTRIBUTION_LABELS: DistributionLabels = {
  count: "Count",
  min: "Min",
  q1: "Q1",
  median: "Median",
  q3: "Q3",
  max: "Max",
  outliers: "Outliers",
};

/** The summary's columns, in order. */
export const DISTRIBUTION_COLUMNS = [
  "count",
  "min",
  "q1",
  "median",
  "q3",
  "max",
  "outliers",
] as const satisfies readonly (keyof DistributionLabels)[];

/**
 * A group's summary as text, one cell per column: values in the chart's
 * format, counts as whole numbers. A group with no values counts 0 and has
 * no other number.
 */
export function distributionCells(
  summary: BoxSummary | null,
  valueFormat: ChartValueFormat | undefined,
  locale: string | undefined,
): string[] {
  const value = (v: number | undefined) => formatValue(v, valueFormat, locale);
  const count = (n: number) => formatValue(n, undefined, locale);
  if (!summary) return [count(0), "–", "–", "–", "–", "–", count(0)];
  return [
    count(summary.count),
    value(summary.min),
    value(summary.q1),
    value(summary.median),
    value(summary.q3),
    value(summary.max),
    count(summary.outliers.length),
  ];
}

export interface DistributionTableGroup {
  key: string;
  /** The row's header: the group's name, as the axis writes it. */
  header: string;
  summary: BoxSummary | null;
}

export interface DistributionTableOptions {
  /** The first column's header. */
  indexLabel: string;
  labels: DistributionLabels;
  valueFormat?: ChartValueFormat;
  locale?: string;
}

export function distributionTable(
  groups: readonly DistributionTableGroup[],
  { indexLabel, labels, valueFormat, locale }: DistributionTableOptions,
): ChartTableModel {
  return {
    indexLabel,
    columns: DISTRIBUTION_COLUMNS.map((key) => ({ key, label: labels[key] })),
    rows: groups.map((group) => ({
      key: group.key,
      header: group.header,
      cells: distributionCells(group.summary, valueFormat, locale),
    })),
  };
}

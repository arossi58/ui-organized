/**
 * The table of a marimekko: one row per cell shown, column by column, each
 * column's cells in the series' order, with the cell's value and its shares
 * of its column and of the whole.
 *
 * A value is written as the chart counts it: a missing or negative one as 0.
 */
import { formatValue } from "../format.js";
import type { MarimekkoItem } from "../renderers/marimekko.js";
import type { ChartTableModel } from "../table.js";
import type { ChartValueFormat } from "../types.js";
import { shareText } from "./hierarchy.js";

export interface MarimekkoTableOptions {
  /** The first column's header, naming the columns. */
  indexLabel: string;
  seriesLabel: string;
  valueLabel: string;
  columnShareLabel: string;
  totalShareLabel: string;
  valueFormat?: ChartValueFormat;
  locale?: string;
}

export function marimekkoTable(
  items: readonly MarimekkoItem[],
  options: MarimekkoTableOptions,
): ChartTableModel {
  const { valueFormat, locale } = options;
  return {
    indexLabel: options.indexLabel,
    columns: [
      { key: "series", label: options.seriesLabel },
      { key: "value", label: options.valueLabel },
      { key: "columnShare", label: options.columnShareLabel },
      { key: "totalShare", label: options.totalShareLabel },
    ],
    rows: items.map((item) => ({
      key: item.key,
      header: item.name,
      cells: [
        item.seriesOf.label,
        formatValue(item.value, valueFormat, locale),
        shareText(item.columnShare, locale),
        shareText(item.totalShare, locale),
      ],
    })),
  };
}

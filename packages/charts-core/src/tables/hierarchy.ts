/**
 * The table of a hierarchy chart (treemap, sunburst): one row per node shown,
 * each parent before its children, named, with its parent, its value, and its
 * shares of its parent and of the whole.
 *
 * Names are unique across a hierarchy (`hierarchyOf`), so a row's name with
 * its parent's places it: the table holds the whole tree a flat list can.
 */
import { formatValue } from "../format.js";
import type { ChartTableModel } from "../table.js";
import type { ChartValueFormat } from "../types.js";

/** How the shares are written: "40%", "12.5%". */
export const SHARE_FORMAT: ChartValueFormat = { style: "percent", maximumFractionDigits: 1 };

/** A share as the table and readout write it: "–" where there is none. */
export function shareText(share: number | null, locale: string | undefined): string {
  return formatValue(share, SHARE_FORMAT, locale);
}

/** One row: a node, as `hierarchyView` works it out. */
export interface HierarchyTableRow {
  name: string;
  /** Its parent's name, or null for a root. */
  parent: string | null;
  value: number;
  /** Its share of its parent's value, or null where it has none. */
  parentShare: number | null;
  /** Its share of the whole shown. */
  totalShare: number | null;
}

export interface HierarchyTableOptions {
  /** The first column's header, naming the nodes. */
  indexLabel: string;
  parentLabel: string;
  valueLabel: string;
  parentShareLabel: string;
  totalShareLabel: string;
  valueFormat?: ChartValueFormat;
  locale?: string;
}

export function hierarchyTable(
  rows: readonly HierarchyTableRow[],
  options: HierarchyTableOptions,
): ChartTableModel {
  const { valueFormat, locale } = options;
  return {
    indexLabel: options.indexLabel,
    columns: [
      { key: "parent", label: options.parentLabel },
      { key: "value", label: options.valueLabel },
      { key: "parentShare", label: options.parentShareLabel },
      { key: "totalShare", label: options.totalShareLabel },
    ],
    rows: rows.map((row) => ({
      key: row.name,
      header: row.name,
      cells: [
        row.parent ?? "–",
        formatValue(row.value, valueFormat, locale),
        shareText(row.parentShare, locale),
        shareText(row.totalShare, locale),
      ],
    })),
  };
}

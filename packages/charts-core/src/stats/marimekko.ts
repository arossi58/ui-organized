/**
 * A marimekko's layout: each column as wide as its share of the whole, and
 * each of its cells as tall as its share of the column, so a cell's area is
 * its share of the whole.
 *
 * Both run from 0 to 1. Columns sit left to right in the data's order and a
 * column's cells bottom to top in the series' order, as a stacked bar's do. A
 * missing or negative value counts as 0: a share of a whole has no negative
 * part.
 */

import { round } from "../format.js";

export interface MarimekkoColumn {
  /** The sum of its cells. */
  total: number;
  /** Its edges along the plot, as shares of the whole. */
  x0: number;
  x1: number;
  /** Its share of the whole, or null when the whole is nothing. */
  share: number | null;
}

export interface MarimekkoCell {
  /** Its column's place in the data, and its series' place among those given. */
  column: number;
  series: number;
  value: number;
  /** Its column's edges. */
  x0: number;
  x1: number;
  /** Its edges up the column, as shares of the column. */
  y0: number;
  y1: number;
  /** Its share of its column, or null when the column is nothing. */
  columnShare: number | null;
  /** Its share of the whole, or null when the whole is nothing. */
  totalShare: number | null;
}

export interface MarimekkoLayout {
  columns: MarimekkoColumn[];
  /** Every cell, column by column, each column's bottom to top. */
  cells: MarimekkoCell[];
  /** The sum of every cell. */
  total: number;
}

/** What a value counts as: itself if it is a positive number, otherwise 0. */
const part = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;

/** Lays out `values[column][series]`. */
export function marimekkoLayout(
  values: readonly (readonly (number | null | undefined)[])[],
): MarimekkoLayout {
  const parts = values.map((row) => row.map(part));
  const totals = parts.map((row) => row.reduce((sum, v) => sum + v, 0));
  const total = totals.reduce((sum, v) => sum + v, 0);
  const columns: MarimekkoColumn[] = [];
  const cells: MarimekkoCell[] = [];
  let x = 0;
  parts.forEach((row, column) => {
    const own = totals[column]!;
    const x0 = x;
    // The last column ends at 1 exactly, whatever the sum's rounding left.
    x = column === parts.length - 1 && total > 0 ? 1 : total > 0 ? round(x + own / total) : 0;
    const x1 = x;
    columns.push({ total: own, x0, x1, share: total > 0 ? own / total : null });
    let y = 0;
    row.forEach((value, series) => {
      const y0 = y;
      y = own > 0 ? round(y + value / own) : 0;
      cells.push({
        column,
        series,
        value,
        x0,
        x1,
        y0,
        y1: y,
        columnShare: own > 0 ? value / own : null,
        totalShare: total > 0 ? value / total : null,
      });
    });
  });
  return { columns, cells, total };
}

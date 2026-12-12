/**
 * The table of a chart whose rows are points: one row per point, headed by
 * whatever names it, and a column per field the plot draws it by.
 *
 * Unlike `chartTable`, whose columns are series read off one index, a point's
 * fields are each written their own way (a date across, a sum of money up, a
 * count as its size), so each column brings its own cell text.
 */
import type { ChartTableModel } from "../table.js";
import type { ChartDatum } from "../types.js";

export interface PointsTableColumn {
  key: string;
  label: string;
  /** The row's value in this column, written as the readout writes it. */
  cell: (row: ChartDatum) => string;
}

export interface PointsTableOptions {
  /** The first column's header. */
  indexLabel: string;
  /** Each row's header: the point's name, or the field that places it when it has none. */
  header: (row: ChartDatum) => string;
  columns: readonly PointsTableColumn[];
}

/**
 * A field the plot draws by twice (a bubble sized by the value it is placed
 * up by) is still one field, so it gets one column: the first. Two columns
 * with one key would also collide in every library's keyed table rows.
 */
export function pointsTable(
  rows: readonly ChartDatum[],
  { indexLabel, header, columns: requested }: PointsTableOptions,
): ChartTableModel {
  const columns = requested.filter(
    (column, i) => requested.findIndex((other) => other.key === column.key) === i,
  );
  return {
    indexLabel,
    columns: columns.map(({ key, label }) => ({ key, label })),
    rows: rows.map((row, i) => ({
      key: `${i}`,
      header: header(row),
      cells: columns.map((column) => column.cell(row)),
    })),
  };
}

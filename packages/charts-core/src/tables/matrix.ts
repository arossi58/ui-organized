/**
 * The table of a chart whose values sit in a grid: a row per row of the grid,
 * a column per column, each cell its value, and "–" where one is missing, as
 * a heatmap draws an empty cell.
 */
import type { ChartTableModel } from "../table.js";

export interface MatrixTableOptions {
  /** The first column's header, naming what the rows are. */
  indexLabel: string;
  /** Each row's header. */
  rows: readonly string[];
  /** Each column's header. */
  columns: readonly string[];
  /** The text in a cell: its value, written as the readout writes it. */
  cell: (row: number, column: number) => string;
}

export function matrixTable({
  indexLabel,
  rows,
  columns,
  cell,
}: MatrixTableOptions): ChartTableModel {
  return {
    indexLabel,
    columns: columns.map((label, c) => ({ key: `${c}`, label })),
    rows: rows.map((header, r) => ({
      key: `${r}`,
      header,
      cells: columns.map((_, c) => cell(r, c)),
    })),
  };
}

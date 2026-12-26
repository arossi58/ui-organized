import type { ReactNode } from "react";
import type {
  GridCursor,
  TableEditContext,
  TableInstance,
  TableRowModel,
} from "@ui-organized/table-core";
import type { RowData, TableCellInstance, TableHeaderInstance } from "@ui-organized/table-core";

export interface TableProps {
  children?: ReactNode;
  className?: string;
}

export interface TableViewportProps {
  children?: ReactNode;
  className?: string;
  /** Caps the scroll height. Without a cap nothing scrolls and nothing virtualizes. */
  maxHeight?: number | string;
}

export interface TableHeaderProps {
  className?: string;
}

export interface TableHeadCellProps<T extends RowData> {
  header: TableHeaderInstance<T>;
  /** Index among visible columns — the `aria-colindex` and the cursor column. */
  index: number;
}

export interface TableBodyProps {
  children?: ReactNode;
}

export interface TableFooterProps {
  children?: ReactNode;
  className?: string;
}

/**
 * Everything the row needs, passed rather than read from context.
 *
 * That is what makes `React.memo` on this component worth anything: a row that
 * reads context re-renders whenever any table state changes, which is exactly
 * the case memoizing was supposed to avoid.
 */
export interface TableRowProps<T extends RowData> {
  row: TableRowModel<T>;
  /** Index within the current page — the cursor's row coordinate. */
  index: number;
  /** Index within the whole dataset — what `aria-rowindex` reports. */
  absoluteIndex: number;
  selected: boolean;
  /** Row selection is enabled at all — gates `aria-selected`. */
  selectable: boolean;
  editing: boolean;
  /** Cursor column when the cursor is on this row, else null. */
  focusedCol: number | null;
  /** Non-null only for the row that has a cell open for editing. */
  editContext: TableEditContext<T> | null;
  interactive: boolean;
  clickable: boolean;
  /**
   * The visible column ids in order. The row never reads it: it is there so the
   * row memo re-renders when the columns change and the row does not.
   */
  columnLayout?: string;
  /**
   * The column definitions, by identity. Also never read: a rebuilt column (new
   * cell metrics, a consumer's new `cell` renderer) changes every row's cells
   * without changing any row, and a row that kept its old cells would keep
   * rendering the old definitions.
   */
  columnDefs?: readonly unknown[];
  primaryColumnId: string | undefined;
  table: TableInstance<T>;
  onFocusCell: (cursor: GridCursor) => void;
  /** Row activation — opens the detail sheet, or calls `onRowClick`. */
  onActivate?: (row: TableRowModel<T>) => void;
  onStartEdit?: (row: TableRowModel<T>, columnId: string) => void;
  /** The virtualizer's measurement hook. */
  measureElement?: (element: HTMLElement | null) => void;
}

export interface TableCellProps<T extends RowData> {
  cell: TableCellInstance<T>;
  row: TableRowModel<T>;
  /** Index among visible columns. */
  index: number;
  /** The row's index within the current page — half of the cursor coordinate. */
  rowIndex: number;
  /** This is the identifying column, so the cell is a `<th scope="row">`. */
  primary: boolean;
  focused: boolean;
  interactive: boolean;
  /** The row's open editor, if it has one. Only one cell per row can be open. */
  editContext: TableEditContext<T> | null;
  table: TableInstance<T>;
  onFocusCell: (cursor: GridCursor) => void;
  onStartEdit?: (row: TableRowModel<T>, columnId: string) => void;
}

import { useRef } from "react";
import { Checkbox } from "@ui-organized/react";
import {
  ACTIONS_COLUMN_ID,
  SELECTION_COLUMN_ID,
  headerToggleTarget,
  type RowData,
} from "@ui-organized/table-core";
import { TableRowActions } from "../components/TableRowActions/index.js";
import { useTableContext } from "./TableContext.js";
import type { CellContext } from "@tanstack/react-table";
import type { UioTableFeatures } from "@ui-organized/table-core";
import type { TableColumn } from "./types.js";

type SystemCellProps = CellContext<UioTableFeatures, RowData, unknown>;

/**
 * The two columns the table adds for itself.
 *
 * They are built here rather than in the hook because their cells render real
 * components — `Checkbox`, `Menu` — and the hook has to stay a hook. Each cell
 * reads the table from context, which is available because cells render inside
 * the provider.
 */

function SelectAllCell() {
  const { selection, label } = useTableContext();
  return (
    <span className="data-table__select-hit">
      <Checkbox
        checked={selection.header.checked}
        indeterminate={selection.header.indeterminate}
        // What the box shows decides the click, not the box's own next state:
        // a mixed box clicks through to checked, and from mixed the user is
        // reaching for "none". See `headerToggleTarget`.
        onCheckedChange={() => selection.togglePage(headerToggleTarget(selection.header))}
        // "shown", not "on this page": when the table is virtualized the
        // checkbox governs the rendered window rather than a page, and the
        // selection footer's "Select N hidden rows" is the way to reach the rest.
        aria-label={`Select the rows shown in ${label}`}
      />
    </span>
  );
}

/**
 * Shift-click range selection, given a `Checkbox` with a closed prop API — no
 * `ref`, no `onClick`, no `data-*` passthrough.
 *
 * The wrapper records `shiftKey` from the pointer/keyboard event that *precedes*
 * the change, which `onCheckedChange` then reads. It needs no change to
 * `@ui-organized/react`, which is the point: widening a component's API to serve
 * one consumer is how a design system's props turn into a junk drawer.
 */
function SelectCell({ rowId, rowLabel }: { rowId: string; rowLabel: string }) {
  const { selection } = useTableContext();
  const shift = useRef(false);

  return (
    <span
      className="data-table__select-hit"
      onMouseDownCapture={(event) => {
        shift.current = event.shiftKey;
      }}
      onKeyDownCapture={(event) => {
        shift.current = event.shiftKey;
      }}
    >
      <Checkbox
        checked={selection.isSelected(rowId)}
        onCheckedChange={(checked) => {
          selection.toggle(rowId, checked, shift.current);
          shift.current = false;
        }}
        aria-label={rowLabel}
      />
    </span>
  );
}

/**
 * The renderers are module-level on purpose (#270, #280).
 *
 * TanStack's `flexRender` renders a function `cell` or `header` as a
 * component, and React compares component types by identity. These columns are
 * rebuilt whenever `allColumns` is (new cell metrics after the first
 * measurement, a new `rowActions` array), and an inline arrow would be a new
 * type each time: the next render of a row replaced its checkbox and actions
 * button with fresh elements, dropping focus, and swallowing a click whose
 * press and release fell either side of it. One function for the life of the
 * module is one component type.
 */
function SelectAllHeader() {
  return <SelectAllCell />;
}

function SelectionCellRenderer({ row, table }: SystemCellProps) {
  // The identifying column's value is the only thing that makes one row's
  // checkbox distinguishable from another's in a screen reader's forms list.
  const primary = table.getAllLeafColumns().find((column) => column.columnDef.meta?.primary)?.id;
  const name = primary ? String(row.getValue(primary) ?? row.id) : row.id;
  return <SelectCell rowId={row.id} rowLabel={`Select ${name}`} />;
}

function ActionsHeader() {
  return <span className="data-table__sr-only">Actions</span>;
}

function ActionsCellRenderer({ row }: SystemCellProps) {
  return <TableRowActions row={row.original} />;
}

export function selectionColumn<T extends RowData>(): TableColumn<T> {
  return {
    id: SELECTION_COLUMN_ID,
    header: SelectAllHeader,
    // One renderer serves every row type: it reads nothing typed by `T`.
    cell: SelectionCellRenderer as unknown as TableColumn<T>["cell"],
    size: 48,
    minSize: 48,
    maxSize: 48,
    enableSorting: false,
    enableResizing: false,
    enableHiding: false,
    meta: { align: "center", hideFromViewOptions: true },
  };
}

export function actionsColumn<T extends RowData>(): TableColumn<T> {
  return {
    id: ACTIONS_COLUMN_ID,
    header: ActionsHeader,
    cell: ActionsCellRenderer as unknown as TableColumn<T>["cell"],
    size: 56,
    minSize: 56,
    maxSize: 56,
    enableSorting: false,
    enableResizing: false,
    enableHiding: false,
    meta: { align: "end", sticky: "right", hideFromViewOptions: true },
  };
}

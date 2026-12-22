/**
 * `@ui-organized/angular-table` — the Angular data table.
 *
 * Three layers, the same three the React, Vue and Svelte packages ship: the
 * `createDataTable` factory, the styled parts, and a batteries-included
 * `<uio-data-table>`. The behaviour underneath all of them is
 * `@ui-organized/table-core`, shared verbatim — same class names, same
 * stylesheet, same token contract, no fork of the logic.
 */

// ── Layer 1: headless ───────────────────────────────────────────────────────
export { createDataTable } from "./lib/core/create-data-table.js";
export { trackStore } from "./lib/core/track-store.js";
export { createDeferred } from "./lib/core/create-deferred.js";
export {
  UIO_DATA_TABLE,
  provideDataTable,
  injectDataTable,
  injectOptionalDataTable,
} from "./lib/core/table-context.js";
export { selectionColumn, actionsColumn } from "./lib/core/system-columns.js";
export { UioTableProps, applyElementProps } from "./lib/core/element-props.js";
export { UioTableElementRef } from "./lib/core/element-ref.js";
export { UioTableSelectAllCell, UioTableSelectCell } from "./lib/core/select-cells.js";
export { UioTableActionsHeader } from "./lib/core/actions-header.js";

export type {
  AngularNode,
  BulkAction,
  DataTableApi,
  DetailApi,
  DetailConfig,
  EditApi,
  EmptyStateConfig,
  FilterableField,
  FiltersApi,
  FocusApi,
  HorizontalScrollApi,
  RenderRow,
  RowAction,
  SelectionApi,
  TableAction,
  TableColumn,
  TableEditRenderer,
  TableFilterInput,
  UseDataTableOptions,
  VirtualApi,
} from "./lib/core/types.js";

// ── Layer 2: parts ──────────────────────────────────────────────────────────
export {
  UioTable,
  UioTableViewport,
  UioTableHeader,
  UioTableBody,
  UioTableFooter,
  hasColumnFooters,
} from "./lib/components/table.js";
export { UioTableHeadCell, UioTableResizeHandle } from "./lib/components/table-head-cell.js";
export { UioTableRow, UioTableCell } from "./lib/components/table-row.js";
export { UioTableEmpty, UioTableLoading, UioTableError } from "./lib/components/table-states.js";
export { UioTableToolbar } from "./lib/components/table-toolbar.js";
/**
 * The toolbar's controls, for a toolbar of your own. Each is written on an
 * `<ng-container>` (`<ng-container uioTableSortMenu />`) and renders exactly
 * what React's does, with no host element: see `lib/core/render-in-place.ts`.
 */
export {
  UioTableSearch,
  UioTableScrollButtons,
  UioTableActions,
  UioTableSortMenu,
  UioTableExportMenu,
} from "./lib/components/table-controls.js";
export { UioTableViewOptions } from "./lib/components/table-view-options.js";
export {
  UioTableFilters,
  UioTableFilterAdd,
  UioTableFilterChip,
  UioTableFilterEditor,
  UioTableFilterValueEditor,
  focusAfterRemoval,
} from "./lib/components/table-filters.js";
export { UioTablePagination } from "./lib/components/table-pagination.js";
export { UioTableSelectionBar } from "./lib/components/table-selection-bar.js";
export { UioTableReorderToggle } from "./lib/components/table-reorder-toggle.js";
export { UioTableSelectionFooter } from "./lib/components/table-selection-footer.js";
export { UioTableSubBar } from "./lib/components/table-sub-bar.js";
export { UioTableRowActions } from "./lib/components/table-row-actions.js";
export { UioTableCards, UioTableCard } from "./lib/components/table-cards.js";
export { UioTableDetailSheet } from "./lib/components/table-detail-sheet.js";
/**
 * Card mode's sort and filter sheets, and the button that opens each. Angular's
 * `UioTableSheetButton` takes the sheet it opens (`[sheet]`), where React's is
 * wrapped in the sheet's trigger.
 */
export {
  UioTableSheetButton,
  UioTableSortSheet,
  UioTableFilterSheet,
  UioTableFilterSheetCondition,
  UioTableSheetSection,
} from "./lib/components/table-sheets.js";

// ── Layer 3: the wrapper ────────────────────────────────────────────────────
export { UioDataTable } from "./lib/data-table.js";

// Re-exported so a consumer needs one import for the whole table, not two.
export type {
  DataTableQuery,
  SelectionMode,
  TableDateDef,
  ReorderSetting,
  TableDateSetting,
  TableFilterCondition,
  TableFilterType,
  TableMode,
  TableRowModel,
  TableRowScope,
  TableSize,
  TableVariant,
  ResponsiveConfig,
  VirtualConfig,
} from "@ui-organized/table-core";

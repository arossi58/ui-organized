import { Component, computed } from "@angular/core";
import { UioButton, UioDivider } from "@ui-organized/angular";
import { injectDataTable } from "../core/table-context.js";
import {
  UioTableActions,
  UioTableExportMenu,
  UioTableScrollButtons,
  UioTableSearch,
  UioTableSortMenu,
} from "./table-controls.js";
import { UioTableFilterAdd } from "./table-filters.js";
import { UioTableReorderToggle } from "./table-reorder-toggle.js";
import { UioTableSelectionBar } from "./table-selection-bar.js";
import { UioTableFilterSheet, UioTableSortSheet } from "./table-sheets.js";
import { UioTableViewOptions } from "./table-view-options.js";

/**
 * The row above the table: search, filters, and the controls that change what
 * the table shows rather than what it contains.
 *
 * Not a `UioToolbar` — that is a `role="toolbar"` with roving focus, which is
 * right for a cluster of icon buttons and wrong for a row containing a text
 * input.
 *
 * Composed from the same parts a custom toolbar is (`./table-controls.ts`,
 * `./table-view-options.ts`, `UioTableFilterAdd`), each written on an
 * `<ng-container>` so that it renders exactly what React's does and no host
 * element of its own. They were inline here until 6.4.1, and so could not be
 * reordered or used on their own (issue #215).
 */
@Component({
  selector: "div[uioTableToolbar]",
  standalone: true,
  imports: [
    UioButton,
    UioDivider,
    UioTableActions,
    UioTableExportMenu,
    UioTableFilterAdd,
    UioTableFilterSheet,
    UioTableReorderToggle,
    UioTableScrollButtons,
    UioTableSearch,
    UioTableSelectionBar,
    UioTableSortMenu,
    UioTableSortSheet,
    UioTableViewOptions,
  ],
  host: { class: "data-table__toolbar" },
  template: `
    @if (searchable()) {
      <ng-container uioTableSearch />
    }

    <!--
      Beside the search, before the spacer, so it is the spacer that gives up
      the room: the controls on the right stay where they are as it comes and
      goes.
    -->
    <ng-container uioTableScrollButtons />
    <div class="data-table__toolbar-spacer"></div>

    <!--
      While rows are selected, the bulk actions take the place of the table's
      own controls. What to do with the selection is the decision in front of
      the user; clearing it brings the controls back.
    -->
    @if (hasSelection()) {
      <div uioTableSelectionBar></div>
      <!-- Stays: "Download selected rows" and "Copy selection" are actions on
           the selection, and live nowhere else. -->
      @if (exportable()) {
        <ng-container uioTableExportMenu />
      }
    } @else {
      <ng-container uioTableActions />
      <!--
        Only when there is something on both sides of it. A rule with nothing to
        its left is a rule separating the toolbar from its own edge.
      -->
      @if (actions().length > 0) {
        <div uioDivider orientation="vertical" class="data-table__toolbar-divider"></div>
      }

      <!--
        Card mode trades the two menus for labelled buttons that open a bottom
        sheet each, with what is applied counted on the button: there are no
        column headers to sort from and no room for a row of chips above the
        cards.
      -->
      @if (cards()) {
        @if (sortMenu()) {
          <div uioTableSortSheet></div>
        }
        @if (filterable()) {
          <div uioTableFilterSheet></div>
        }
      } @else {
        <!--
          Sorting from the header rather than from a column. The column headers
          already sort, so in table mode this is a convenience — in **card mode it is
          the only sort control there is**, and a table that silently loses the
          ability to sort at 640px is a table that is broken on phones.
        -->
        @if (sortMenu()) {
          <ng-container uioTableSortMenu />
        }
        @if (filterable()) {
          <ng-container uioTableFilterAdd iconOnly />
        }
      }

      @if (exportable()) {
        <ng-container uioTableExportMenu />
      }
      @if (hideable()) {
        <ng-container uioTableViewOptions />
      }

      <!--
        Reorder mode, for reorderable: "toggle". Card mode has no headers to
        move, so it never offers it.
      -->
      @if (reorderToggle()) {
        <button
          uioButton
          uioTableReorderToggle
          #reorder="uioTableReorderToggle"
          [intent]="reorder.active() ? 'primary' : 'secondary'"
          [size]="table.size()"
        >
          {{ reorder.text() }}
        </button>
      }
    }
  `,
})
export class UioTableToolbar {
  protected readonly table = injectDataTable();

  protected readonly searchable = computed(() => this.table.options.searchable ?? true);
  protected readonly hideable = computed(() => this.table.options.hideableColumns ?? false);
  protected readonly exportable = computed(() => this.table.options.exportable ?? false);
  protected readonly filterable = computed(() => this.table.options.filterable ?? true);
  protected readonly actions = computed(() => this.table.options.actions ?? []);
  protected readonly cards = computed(() => this.table.mode() === "cards");
  protected readonly hasSelection = computed(() => this.table.selection.count() > 0);
  protected readonly reorderToggle = computed(
    () => this.table.reorder.mode() === "toggle" && !this.cards(),
  );
  protected readonly sortMenu = computed(
    () =>
      (this.table.options.sortMenu ?? true) &&
      (this.table.options.sortable ?? true) &&
      this.table.table.getAllLeafColumns().some((column) => column.getCanSort()),
  );
}

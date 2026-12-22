import {
  Component,
  Directive,
  ViewChild,
  computed,
  inject,
  input,
  type TemplateRef,
} from "@angular/core";
import {
  UioButton,
  UioMenu,
  UioMenuGroup,
  UioMenuGroupLabel,
  UioMenuItem,
  UioMenuRadioGroup,
  UioMenuRadioItem,
  UioMenuSeparator,
  UioMenuTrigger,
  UioSearchInput,
  internalGlyph as glyph,
  type IconName,
} from "@ui-organized/angular";
import { injectDataTable } from "../core/table-context.js";
import { TABLE_PART, renderInPlace, type InPlaceView } from "../core/render-in-place.js";
import type { TableAction } from "../core/types.js";

/**
 * The toolbar's controls, one part each: what React, Vue and Svelte export as
 * `TableSearch`, `TableScrollButtons`, `TableActions`, `TableSortMenu` and
 * `TableExportMenu`. `UioTableToolbar` is composed from them; a custom toolbar
 * composes them too, in any order, with anything of its own between them:
 *
 *   <div class="data-table__toolbar">
 *     <ng-container uioTableSearch placeholder="Find a member" />
 *     <div class="data-table__toolbar-spacer"></div>
 *     <ng-container uioTableSortMenu />
 *     <ng-container uioTableExportMenu />
 *   </div>
 *
 * Each is written on an `<ng-container>` and renders exactly the elements it
 * does in the other three libraries, with no host element: see
 * `../core/render-in-place.ts`. Their inputs are React's props, less
 * `className`, which has no element to go on.
 *
 * Each part's markup is the companion `…View` component's template, which is
 * internal: the directive is the API.
 */

// ─── Search ──────────────────────────────────────────────────────────────────

@Component({
  standalone: true,
  imports: [UioSearchInput],
  template: `
    <ng-template #view>
      <div
        uioSearchInput
        class="data-table__search"
        [size]="table.size()"
        [value]="table.search()"
        [placeholder]="part.placeholder()"
        [aria-label]="part.label() ?? 'Search ' + table.label()"
        (valueChange)="table.setSearch($event)"
      ></div>
    </ng-template>
  `,
})
class UioTableSearchView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly part = inject(TABLE_PART) as UioTableSearch;
  protected readonly table = injectDataTable();
}

/** The global search: one field that filters every searchable column. */
@Directive({ selector: "ng-container[uioTableSearch]", standalone: true })
export class UioTableSearch {
  readonly placeholder = input("Search");
  /** The field's accessible name. Defaults to "Search" and the table's label. */
  readonly label = input<string | undefined>(undefined);

  constructor() {
    renderInPlace(this, UioTableSearchView);
  }
}

// ─── Scroll buttons ──────────────────────────────────────────────────────────

@Component({
  standalone: true,
  imports: [UioButton],
  template: `
    <ng-template #view>
      <!--
        Left and right, for a table wider than its viewport. The scrollbar is the
        primary affordance; this is the *visible* one. Hidden rather than disabled
        when everything fits: a pair of permanently dead buttons in every toolbar
        is worse noise than no buttons at all. Always rendered and hidden, rather
        than removed, so it can animate out as well as in (toolbar.css).
      -->
      <div class="data-table__scroll-buttons" [hidden]="!scroll().overflowing">
        <button
          uioButton
          intent="secondary"
          [size]="table.size()"
          [icon]="glyph('chevron-left')"
          [attr.aria-label]="part.leftLabel()"
          [disabled]="!scroll().canScrollLeft"
          (click)="table.scroll.by(-1)"
        ></button>
        <button
          uioButton
          intent="secondary"
          [size]="table.size()"
          [icon]="glyph('chevron-right')"
          [attr.aria-label]="part.rightLabel()"
          [disabled]="!scroll().canScrollRight"
          (click)="table.scroll.by(1)"
        ></button>
      </div>
    </ng-template>
  `,
})
class UioTableScrollButtonsView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly glyph = glyph;
  protected readonly part = inject(TABLE_PART) as UioTableScrollButtons;
  protected readonly table = injectDataTable();
  protected readonly scroll = computed(() => this.table.scroll.state());
}

/**
 * Left and right, while the viewport is hiding columns off either edge. Always
 * rendered, and `hidden` while everything fits.
 */
@Directive({ selector: "ng-container[uioTableScrollButtons]", standalone: true })
export class UioTableScrollButtons {
  readonly leftLabel = input("Scroll left");
  readonly rightLabel = input("Scroll right");

  constructor() {
    renderInPlace(this, UioTableScrollButtonsView);
  }
}

// ─── Actions ─────────────────────────────────────────────────────────────────

@Component({
  standalone: true,
  imports: [UioButton],
  template: `
    <ng-template #view>
      @if (items().length > 0) {
        <div class="data-table__toolbar-actions">
          @for (action of items(); track action.id) {
            <button
              uioButton
              [intent]="action.intent ?? 'tertiary'"
              [size]="table.size()"
              [icon]="iconOf(action)"
              [disabled]="!!action.disabled"
              [attr.aria-label]="isIconOnly(action) ? action.label : null"
              (click)="action.onRun()"
            >
              @if (!isIconOnly(action)) {
                {{ action.label }}
              }
            </button>
          }
        </div>
      }
    </ng-template>
  `,
})
class UioTableActionsView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly part = inject(TABLE_PART) as UioTableActions;
  protected readonly table = injectDataTable();
  protected readonly items = computed(
    () => this.part.actions() ?? this.table.options.actions ?? [],
  );

  protected iconOf(action: TableAction): IconName | undefined {
    return action.icon;
  }
  // An icon-only button drops its visible label but keeps its accessible one —
  // the label is the whole name either way.
  protected isIconOnly(action: TableAction): boolean {
    return action.iconOnly === true && action.icon !== undefined;
  }
}

/**
 * The developer's own header buttons: the table's `actions`, or these. Real
 * buttons rather than an overflow menu, because these are the actions a page
 * is *for*: a primary action hidden behind a menu is a primary action nobody
 * finds. Renders nothing when there are none.
 */
@Directive({ selector: "ng-container[uioTableActions]", standalone: true })
export class UioTableActions {
  /** Overrides the table's own `actions`. */
  readonly actions = input<TableAction[] | undefined>(undefined);

  constructor() {
    renderInPlace(this, UioTableActionsView);
  }
}

// ─── Sort menu ───────────────────────────────────────────────────────────────

@Component({
  standalone: true,
  imports: [
    UioButton,
    UioMenu,
    UioMenuTrigger,
    UioMenuGroup,
    UioMenuGroupLabel,
    UioMenuItem,
    UioMenuRadioGroup,
    UioMenuRadioItem,
    UioMenuSeparator,
  ],
  template: `
    <ng-template #view>
      @if (columns().length > 0) {
        <button
          uioButton
          uioMenuTrigger
          [menu]="sortMenuSurface"
          intent="secondary"
          [size]="table.size()"
          [icon]="sortIcon()"
          [attr.aria-label]="part.label()"
        ></button>
        <uio-menu #sortMenuSurface="uioMenu" align="end" class="data-table__sort-menu">
          <div uioMenuGroup>
            <div uioMenuGroupLabel>Sort by</div>
            <div
              uioMenuRadioGroup
              [value]="activeSortId()"
              (valueChange)="$event !== null && chooseColumn($event)"
            >
              @for (column of columns(); track column.id) {
                <div uioMenuRadioItem [value]="column.id">{{ headerOf(column) }}</div>
              }
            </div>
          </div>
          <div uioMenuSeparator></div>
          <div uioMenuGroup>
            <div uioMenuGroupLabel>Direction</div>
            <div
              uioMenuRadioGroup
              [value]="sortDirection()"
              (valueChange)="$event !== null && chooseDirection($event)"
            >
              <!--
                Disabled rather than hidden: the choice is always part of the
                menu's shape, and a menu that changes length as you use it is
                harder to aim at the second time.
              -->
              <div uioMenuRadioItem value="asc" [disabled]="!activeSortId()">Ascending</div>
              <div uioMenuRadioItem value="desc" [disabled]="!activeSortId()">Descending</div>
            </div>
          </div>
          @if (activeSortId()) {
            <div uioMenuSeparator></div>
            <div uioMenuItem value="clear-sorting" (select)="table.table.setSorting([])">
              Clear sorting
            </div>
          }
        </uio-menu>
      }
    </ng-template>
  `,
})
class UioTableSortMenuView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly part = inject(TABLE_PART) as UioTableSortMenu;
  protected readonly table = injectDataTable();

  protected readonly columns = computed(() =>
    this.table.table.getAllLeafColumns().filter((column) => column.getCanSort()),
  );
  private readonly activeSort = computed(() => this.table.state().sorting?.[0]);
  protected readonly activeSortId = computed(() => this.activeSort()?.id ?? "");
  protected readonly sortDirection = computed(() => (this.activeSort()?.desc ? "desc" : "asc"));
  protected readonly sortIcon = computed(() =>
    glyph(this.activeSortId() ? (this.activeSort()?.desc ? "sort-desc" : "sort-asc") : "sort"),
  );

  protected headerOf(column: { id: string; columnDef: { header?: unknown } }): string {
    return typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;
  }
  protected chooseColumn(id: string): void {
    this.table.table.setSorting(id ? [{ id, desc: this.sortDirection() === "desc" }] : []);
  }
  protected chooseDirection(next: string): void {
    const id = this.activeSortId();
    if (id) this.table.table.setSorting([{ id, desc: next === "desc" }]);
  }
}

/**
 * Sorting from the header rather than from a column. The column headers
 * already sort, so in table mode this is a convenience. One column at a time:
 * multi-column sort stays where it is cheap, shift-clicking headers. Renders
 * nothing when no column can sort.
 */
@Directive({ selector: "ng-container[uioTableSortMenu]", standalone: true })
export class UioTableSortMenu {
  /** The button's accessible name, which also names the menu it opens. */
  readonly label = input("Sort");

  constructor() {
    renderInPlace(this, UioTableSortMenuView);
  }
}

// ─── Export menu ─────────────────────────────────────────────────────────────

@Component({
  standalone: true,
  imports: [UioButton, UioMenu, UioMenuTrigger, UioMenuItem, UioMenuSeparator],
  template: `
    <ng-template #view>
      <!--
        Export scopes are separate items rather than one button, because "download"
        means three different things depending on what is filtered and what is
        ticked — and silently picking one is how an export loses rows.
      -->
      <button
        uioButton
        uioMenuTrigger
        [menu]="exportSurface"
        intent="secondary"
        [size]="table.size()"
        [icon]="glyph('download')"
        [attr.aria-label]="part.label()"
      ></button>
      <uio-menu #exportSurface="uioMenu" align="end" (select)="runExport($event)">
        <div uioMenuItem value="csv-view" [icon]="glyph('download')">Download this view (CSV)</div>
        <div
          uioMenuItem
          value="csv-selected"
          [icon]="glyph('download')"
          [disabled]="!hasSelection()"
        >
          Download selected rows (CSV)
        </div>
        <div uioMenuItem value="csv-all" [icon]="glyph('download')">Download all rows (CSV)</div>
        <div uioMenuSeparator></div>
        <div uioMenuItem value="copy" [icon]="glyph('copy')" [disabled]="!hasSelection()">
          Copy selection to clipboard
        </div>
      </uio-menu>
    </ng-template>
  `,
})
class UioTableExportMenuView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly glyph = glyph;
  protected readonly part = inject(TABLE_PART) as UioTableExportMenu;
  protected readonly table = injectDataTable();
  protected readonly hasSelection = computed(() => this.table.selection.count() > 0);

  /**
   * The items report through `UioMenu (select)`, not their own: `UioMenuItem`
   * has no `select` output, so `(select)` on an item binds a DOM event that
   * never fires.
   */
  protected runExport(value: string) {
    if (value === "copy") void this.table.copySelection("selected");
    else if (value === "csv-view") this.table.exportCsv("view");
    else if (value === "csv-selected") this.table.exportCsv("selected");
    else if (value === "csv-all") this.table.exportCsv("all");
  }
}

/**
 * Download this view, the selected rows or every row as CSV, or copy the
 * selection. The two selection items stay disabled until rows are selected.
 */
@Directive({ selector: "ng-container[uioTableExportMenu]", standalone: true })
export class UioTableExportMenu {
  /** The button's accessible name, which also names the menu it opens. */
  readonly label = input("Export");

  constructor() {
    renderInPlace(this, UioTableExportMenuView);
  }
}

import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioButton,
  UioCheckbox,
  UioDivider,
  UioInput,
  UioMenu,
  UioMenuGroup,
  UioMenuGroupLabel,
  UioMenuItem,
  UioMenuRadioGroup,
  UioMenuRadioItem,
  UioMenuSeparator,
  UioMenuTrigger,
  UioSearchInput,
  nextMachineId,
} from "@ui-organized/angular";
import {
  SETTINGS_MOVE_HINT,
  columnSettingsItems,
  currentColumnOrder,
  dropColumn,
  focusSettings,
  focusSettingsGrip,
  measureColumnFit,
  parseSettingsWidth,
  reorderModeOf,
  resetColumnSettings,
  settingsAnnouncementText,
  settingsFitWidth,
  settingsMovable,
  settingsMoveLabel,
  settingsTriggerOf,
  settingsWidthLabels,
  settingsWidthStep,
  startSettingsDrag,
  stepColumn,
  trackSettingsInset,
  type ColumnSettingsItem,
  type SettingsAnnouncement,
} from "@ui-organized/table-core";
import { injectDataTable } from "../core/table-context.js";
import { UioTableReorderToggle } from "./table-reorder-toggle.js";
import { UioTableSelectionBar } from "./table-selection-bar.js";
import { UioTableFilterSheet, UioTableSortSheet } from "./table-sheets.js";
import type { TableAction } from "../core/types.js";
import { internalGlyph as glyph } from "@ui-organized/angular";
import type { IconName } from "@ui-organized/angular";

/**
 * The row above the table: search, filters, and the controls that change what
 * the table shows rather than what it contains.
 *
 * Not a `UioToolbar` — that is a `role="toolbar"` with roving focus, which is
 * right for a cluster of icon buttons and wrong for a row containing a text
 * input.
 *
 * ── Why the controls are inline rather than six exported parts ──────────────
 *
 * React, Vue and Svelte export `TableSearch`, `TableSortMenu`, `TableViewOptions`,
 * `TableExportMenu`, `TableActions` and `TableScrollButtons` separately, and each
 * renders exactly the element it is — a fragment, in effect. **An Angular
 * component always has a host element**, so each of those would put a node in
 * the DOM that the other three do not render, and every parity case would differ.
 *
 * A directive on the caller's element is the usual escape, and it does not work
 * here: these parts configure themselves *from the table* rather than from
 * bindings, so a host directive would need the caller to bind what the part
 * already knows.
 *
 * So Angular's layer 2 is one part coarser here. The toolbar is still a part —
 * `<div uioTableToolbar>` — and everything it composes is still core's decision;
 * what a consumer loses is the ability to reorder the six controls, which the
 * other three allow. Recorded rather than hidden.
 */
@Component({
  selector: "div[uioTableToolbar]",
  standalone: true,
  imports: [
    UioButton,
    UioCheckbox,
    UioDivider,
    UioInput,
    UioMenu,
    UioMenuTrigger,
    UioMenuGroup,
    UioMenuGroupLabel,
    UioMenuItem,
    UioMenuRadioGroup,
    UioMenuRadioItem,
    UioMenuSeparator,
    UioSearchInput,
    UioTableSelectionBar,
    UioTableReorderToggle,
    UioTableSortSheet,
    UioTableFilterSheet,
    NgTemplateOutlet,
  ],
  host: { class: "data-table__toolbar" },
  template: `
    @if (searchable()) {
      <div
        uioSearchInput
        class="data-table__search"
        [size]="table.size()"
        [value]="table.search()"
        placeholder="Search"
        [aria-label]="searchLabel()"
        (valueChange)="table.setSearch($event)"
      ></div>
    }

    <!--
      Left and right, for a table wider than its viewport. The scrollbar is the
      primary affordance; this is the *visible* one. Hidden rather than disabled
      when everything fits: a pair of permanently dead buttons in every toolbar
      is worse noise than no buttons at all. Always rendered and hidden, rather
      than removed, so it can animate out as well as in (toolbar.css).

      Beside the search, before the spacer, so it is the spacer that gives up
      the room: the controls on the right stay where they are as it comes and
      goes.
    -->
    <div class="data-table__scroll-buttons" [hidden]="!scroll().overflowing">
      <button
        uioButton
        intent="secondary"
        [size]="table.size()"
        [icon]="glyph('chevron-left')"
        aria-label="Scroll left"
        [disabled]="!scroll().canScrollLeft"
        (click)="table.scroll.by(-1)"
      ></button>
      <button
        uioButton
        intent="secondary"
        [size]="table.size()"
        [icon]="glyph('chevron-right')"
        aria-label="Scroll right"
        [disabled]="!scroll().canScrollRight"
        (click)="table.scroll.by(1)"
      ></button>
    </div>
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
      <ng-container [ngTemplateOutlet]="exportMenu" />
    } @else {
      <!--
        The developer's own header buttons. Real buttons rather than an overflow
        menu, because these are the actions a page is *for*: a primary action
        hidden behind a menu is a primary action nobody finds.
      -->
      @if (actions().length > 0) {
        <div class="data-table__toolbar-actions">
          @for (action of actions(); track action.id) {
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
        <!--
          Only when there is something on both sides of it. A rule with nothing to
          its left is a rule separating the toolbar from its own edge.
        -->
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
          <button
            uioButton
            uioMenuTrigger
            [menu]="sortMenuSurface"
            intent="secondary"
            [size]="table.size()"
            [icon]="sortIcon()"
            aria-label="Sort"
          ></button>
          <uio-menu #sortMenuSurface="uioMenu" align="end" class="data-table__sort-menu">
            <div uioMenuGroup>
              <div uioMenuGroupLabel>Sort by</div>
              <div
                uioMenuRadioGroup
                [value]="activeSortId()"
                (valueChange)="$event !== null && chooseColumn($event)"
              >
                @for (column of sortableColumns(); track column.id) {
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

        @if (filterable() && filterFields().length > 0) {
          <!--
            aria-label on the trigger also names the menu it opens: the machine
            points the menu's aria-labelledby at its trigger, which wins over any
            aria-label on the content. So the button's name has to be the menu's name
            too — "Add filter", not "Filter".

            A field that already carries conditions stays in the list — several
            conditions on one column is the point — with a count so it is obvious
            this adds another rather than replacing.
          -->
          <button
            uioButton
            uioMenuTrigger
            [menu]="filterSurface"
            intent="secondary"
            [size]="table.size()"
            [icon]="glyph('filter')"
            aria-label="Add filter"
          ></button>
          <uio-menu
            #filterSurface="uioMenu"
            align="end"
            class="data-table__filter-picker"
            (select)="table.filters.add($event)"
          >
            @for (field of filterFields(); track field.columnId) {
              <div uioMenuItem [value]="field.columnId">
                {{ field.count > 0 ? field.label + " (" + field.count + ")" : field.label }}
              </div>
            }
          </uio-menu>
        }
      }

      <ng-container [ngTemplateOutlet]="exportMenu" />

      <!--
        The settings button, and the drawer it opens: every column the user can
        show or hide, in on-screen order, with a grip to reorder it when the table
        is reorderable, and − / a typed width / + / Auto when it is resizable.
        The drawer opens inside the table, over its body (settings.css); it is
        non-modal, every change applies as it is made, Save only closes (as its
        close button, Escape and this button do), and Reset puts visibility,
        order and widths back to the table's own. Every grip is also a button Up and Down move —
        a drag-only affordance fails the a11y gate. In card mode it is
        visibility only.
      -->
      @if (hasSettings()) {
        <button
          uioButton
          [intent]="settingsOpen() ? 'primary' : 'secondary'"
          [size]="table.size()"
          [icon]="glyph('settings')"
          aria-label="Columns"
          aria-haspopup="dialog"
          [attr.aria-expanded]="settingsOpen()"
          [attr.aria-controls]="settingsId"
          (click)="toggleSettings()"
        ></button>
        <div
          [id]="settingsId"
          class="data-table__settings"
          role="dialog"
          aria-modal="false"
          [attr.aria-labelledby]="settingsId + '-title'"
          tabindex="-1"
          [hidden]="!settingsOpen()"
          (keydown)="onSettingsKey($event)"
        >
          <button
            uioButton
            intent="ghost"
            size="md"
            class="data-table__settings-close"
            [icon]="glyph('close')"
            aria-label="Close columns"
            (click)="closeSettings()"
          ></button>

          <div class="data-table__settings-body">
            <span [id]="settingsId + '-title'" class="data-table__settings-title">Columns</span>

            <ul
              class="data-table__settings-list"
              [attr.data-reorderable]="settingsReorderable() || null"
            >
              @for (item of settingsItems(); track item.id) {
                <li
                  class="data-table__settings-item"
                  [attr.data-column-id]="item.id"
                  [attr.data-pinned]="item.pinned || null"
                >
                  <div class="data-table__settings-main">
                    @if (item.canMove) {
                      <button
                        uioButton
                        intent="ghost"
                        size="sm"
                        class="data-table__settings-grip"
                        [icon]="glyph('grip')"
                        [attr.aria-label]="moveLabel(item.label)"
                        [attr.aria-describedby]="settingsId + '-hint'"
                        (keydown)="onGripKey($event, item)"
                        (pointerdown)="onGripDown($event, item)"
                      ></button>
                    }
                    <label
                      uioCheckbox
                      class="data-table__settings-check"
                      [label]="item.label"
                      [checked]="item.visible"
                      (checkedChange)="setVisible(item, $event)"
                    ></label>
                    @if (item.pinned && settingsReorderable()) {
                      <span class="data-table__settings-note">Pinned</span>
                    }
                  </div>
                  @if (item.canResize) {
                    <div
                      class="data-table__settings-width"
                      role="group"
                      [attr.aria-label]="widthLabels(item.label).group"
                    >
                      <button
                        uioButton
                        intent="ghost"
                        size="sm"
                        [icon]="glyph('minus')"
                        [attr.aria-label]="widthLabels(item.label).narrower"
                        [disabled]="item.width <= item.min"
                        (click)="stepWidth(item, -1)"
                      ></button>
                      <div
                        uioInput
                        size="sm"
                        class="data-table__settings-input"
                        [aria-label]="widthLabels(item.label).input"
                        inputMode="numeric"
                        autocomplete="off"
                        [value]="'' + item.width"
                        (change)="commitWidth(item, $event)"
                        (keydown)="onWidthKey($event, item)"
                      ></div>
                      <button
                        uioButton
                        intent="ghost"
                        size="sm"
                        [icon]="glyph('plus')"
                        [attr.aria-label]="widthLabels(item.label).wider"
                        [disabled]="item.width >= item.max"
                        (click)="stepWidth(item, 1)"
                      ></button>
                      <button
                        uioButton
                        intent="ghost"
                        size="sm"
                        [attr.aria-label]="widthLabels(item.label).fit"
                        [disabled]="!item.visible"
                        (click)="fitWidth(item)"
                      >
                        Auto
                      </button>
                    </div>
                  }
                </li>
              }
            </ul>
          </div>

          <div class="data-table__settings-footer">
            <button
              uioButton
              intent="secondary"
              size="md"
              class="data-table__settings-action"
              (click)="resetSettings()"
            >
              Reset
            </button>
            <button
              uioButton
              intent="primary"
              size="md"
              class="data-table__settings-action"
              (click)="closeSettings()"
            >
              Save
            </button>
          </div>

          <span [id]="settingsId + '-hint'" class="data-table__sr-only">{{ moveHint }}</span>
          <span class="data-table__sr-only" role="status" aria-live="polite">{{
            settingsStatus()
          }}</span>
        </div>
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

    <!--
      Rendered from both branches above: while rows are selected the export
      menu stays beside the bulk actions, because two of its items act on the
      selection and live nowhere else.
    -->
    <ng-template #exportMenu>
      <!--
        Export scopes are separate items rather than one button, because "download"
        means three different things depending on what is filtered and what is
        ticked — and silently picking one is how an export loses rows.
      -->
      @if (exportable()) {
        <button
          uioButton
          uioMenuTrigger
          [menu]="exportSurface"
          intent="secondary"
          [size]="table.size()"
          [icon]="glyph('download')"
          aria-label="Export"
        ></button>
        <uio-menu #exportSurface="uioMenu" align="end" (select)="runExport($event)">
          <div uioMenuItem value="csv-view" [icon]="glyph('download')">
            Download this view (CSV)
          </div>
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
      }
    </ng-template>
  `,
})
export class UioTableToolbar {
  protected readonly glyph = glyph;
  protected readonly table = injectDataTable();

  protected readonly searchable = computed(() => this.table.options.searchable ?? true);
  protected readonly hideable = computed(() => this.table.options.hideableColumns ?? false);
  protected readonly exportable = computed(() => this.table.options.exportable ?? false);
  protected readonly filterable = computed(() => this.table.options.filterable ?? true);
  protected readonly actions = computed(() => this.table.options.actions ?? []);
  protected readonly scroll = computed(() => this.table.scroll.state());
  protected readonly cards = computed(() => this.table.mode() === "cards");
  protected readonly hasSelection = computed(() => this.table.selection.count() > 0);
  protected readonly reorderToggle = computed(
    () => this.table.reorder.mode() === "toggle" && !this.cards(),
  );
  /**
   * The export menu's items report through `UioMenu (select)`, not their own:
   * `UioMenuItem` has no `select` output, so `(select)` on an item binds a DOM
   * event that never fires.
   */
  protected runExport(value: string) {
    if (value === "copy") void this.table.copySelection("selected");
    else if (value === "csv-view") this.table.exportCsv("view");
    else if (value === "csv-selected") this.table.exportCsv("selected");
    else if (value === "csv-all") this.table.exportCsv("all");
  }

  protected readonly searchLabel = computed(() => `Search ${this.table.label()}`);
  protected readonly filterFields = computed(() => this.table.filters.fields());

  protected readonly sortableColumns = computed(() =>
    this.table.table.getAllLeafColumns().filter((column) => column.getCanSort()),
  );
  // ── Column settings drawer ────────────────────────────────────────────────
  private readonly injector = inject(Injector);
  // Found under the host rather than through `viewChild`: the drawer is this
  // component's own markup, and a signal query is invisible to the JIT-compiled
  // specs, which have no build step to register it.
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private panelElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(":scope > .data-table__settings");
  }
  private listElement(): HTMLElement | null {
    return this.panelElement()?.querySelector<HTMLElement>(".data-table__settings-list") ?? null;
  }
  protected readonly settingsId = `${nextMachineId()}settings`;
  protected readonly moveHint = SETTINGS_MOVE_HINT;
  protected readonly settingsOpen = signal(false);
  private readonly announcement = signal<SettingsAnnouncement>(null);
  private cancelDrag: (() => void) | null = null;

  protected readonly settingsReorderable = computed(
    () => reorderModeOf(this.table.options.reorderable) !== "off" && !this.cards(),
  );
  protected readonly settingsResizable = computed(
    () => (this.table.options.resizable ?? false) && !this.cards(),
  );
  protected readonly settingsItems = computed(() =>
    columnSettingsItems(this.table.table, this.orderNow(), {
      reorderable: this.settingsReorderable(),
      resizable: this.settingsResizable(),
      cards: this.cards(),
    }),
  );
  protected readonly hasSettings = computed(
    () => this.hideable() && this.settingsItems().length > 0,
  );
  private readonly settingsMovable = computed(() => settingsMovable(this.settingsItems()));
  protected readonly settingsStatus = computed(() =>
    settingsAnnouncementText(this.settingsItems(), this.announcement()),
  );

  constructor() {
    // With the button, not with the drawer, so an opening drawer's first frame
    // is already over the table's body.
    // The drawer mounts with `settingsItems` turning non-empty, so that is what
    // re-runs this — after the render that put it in the DOM.
    effect((onCleanup) => {
      if (!this.hasSettings()) return;
      let stop = () => {};
      this.afterRender(() => {
        const panel = this.panelElement();
        if (panel) stop = trackSettingsInset(panel);
      });
      onCleanup(() => stop());
    });
    inject(DestroyRef).onDestroy(() => this.cancelDrag?.());
  }

  private orderNow(): string[] {
    return currentColumnOrder(
      this.table.state().columnOrder ?? [],
      this.table.table.getAllLeafColumns().map((column) => column.id),
    );
  }
  private afterRender(run: () => void): void {
    afterNextRender(run, { injector: this.injector });
  }
  protected toggleSettings(): void {
    const opening = !this.settingsOpen();
    this.settingsOpen.set(opening);
    // Guarded: a drawer closed again before the next render keeps its focus
    // where the close put it, on this button.
    if (opening) this.afterRender(() => this.focusOpenedSettings(performance.now() + 1000));
  }
  /**
   * Move focus into the drawer that just opened, and check it arrived.
   *
   * In CI the drawer opened and focus stayed on the Columns button: on a busy
   * runner the render that drops `hidden` can land frames after this first
   * attempt, and a hidden drawer takes no focus. A count of frames was not
   * enough (three missed), so a miss tries again each frame for up to a
   * second. Only while the drawer is open, and only until focus is inside it,
   * so it never takes focus back from anywhere the reader has since moved it
   * in the drawer.
   */
  private focusOpenedSettings(until: number): void {
    if (!this.settingsOpen()) return;
    const panel = this.panelElement();
    const doc = panel?.ownerDocument ?? document;
    if (panel?.contains(doc.activeElement)) return;
    if (panel && !panel.hidden) focusSettings(panel);
    if (panel?.contains(doc.activeElement) || performance.now() > until) return;
    doc.defaultView?.requestAnimationFrame(() => this.focusOpenedSettings(until));
  }
  protected closeSettings(): void {
    this.settingsOpen.set(false);
    settingsTriggerOf(this.panelElement())?.focus();
  }
  protected onSettingsKey(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    this.closeSettings();
  }
  protected setVisible(item: ColumnSettingsItem, visible: boolean): void {
    this.table.table.getColumn(item.id)?.toggleVisibility(visible);
  }
  protected onGripKey(event: KeyboardEvent, item: ColumnSettingsItem): void {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const order = this.orderNow();
    const next = stepColumn(
      order,
      item.id,
      event.key === "ArrowUp" ? -1 : 1,
      this.settingsMovable(),
    );
    if (next.every((columnId, index) => columnId === order[index])) return;
    this.table.table.setColumnOrder(next);
    this.announcement.set({ kind: "move", id: item.id });
    // Moving a focused element drops its focus; put it back on the grip.
    this.afterRender(() => focusSettingsGrip(this.panelElement(), item.id));
  }
  protected onGripDown(event: PointerEvent, item: ColumnSettingsItem): void {
    const list = this.listElement();
    if (!list) return;
    this.cancelDrag?.();
    this.cancelDrag = startSettingsDrag(event, {
      handle: event.currentTarget as HTMLElement,
      list,
      sourceId: item.id,
      canDrop: this.settingsMovable(),
      onDrop: (target, side) => {
        this.table.table.setColumnOrder(dropColumn(this.orderNow(), item.id, target, side));
        this.announcement.set({ kind: "move", id: item.id });
      },
    });
  }
  private setWidth(item: ColumnSettingsItem, width: number): void {
    this.table.table.setColumnSizing((old) => ({ ...old, [item.id]: width }));
    this.announcement.set({ kind: "width", id: item.id });
  }
  protected stepWidth(item: ColumnSettingsItem, direction: -1 | 1): void {
    this.setWidth(item, settingsWidthStep(item, direction));
  }
  protected fitWidth(item: ColumnSettingsItem): void {
    const root = this.panelElement()?.closest(".data-table");
    const measured = root ? measureColumnFit(root, item.id) : null;
    if (measured !== null) this.setWidth(item, settingsFitWidth(measured, item));
  }
  protected moveLabel(label: string): string {
    return settingsMoveLabel(label);
  }
  protected widthLabels(label: string) {
    return settingsWidthLabels(label);
  }
  // Commits on Enter or on `change` (blur), never per keystroke. Whatever the
  // outcome, the field then shows the width the column really has — clamped,
  // or put back when the text was not a number.
  protected commitWidth(item: ColumnSettingsItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const width = parseSettingsWidth(input.value, item);
    if (width !== null && width !== item.width) this.setWidth(item, width);
    input.value = String(width ?? item.width);
  }
  protected onWidthKey(event: KeyboardEvent, item: ColumnSettingsItem): void {
    if (event.key !== "Enter") return;
    event.preventDefault();
    this.commitWidth(item, event);
  }
  protected resetSettings(): void {
    resetColumnSettings(this.table.table, this.table.options.defaultColumnVisibility);
    this.announcement.set({ kind: "reset" });
  }
  protected readonly sortMenu = computed(
    () =>
      (this.table.options.sortMenu ?? true) &&
      (this.table.options.sortable ?? true) &&
      this.sortableColumns().length > 0,
  );

  private readonly activeSort = computed(() => this.table.state().sorting?.[0]);
  protected readonly activeSortId = computed(() => this.activeSort()?.id ?? "");
  protected readonly sortDirection = computed(() => (this.activeSort()?.desc ? "desc" : "asc"));
  protected readonly sortIcon = computed(() =>
    glyph(this.activeSortId() ? (this.activeSort()?.desc ? "sort-desc" : "sort-asc") : "sort"),
  );

  protected iconOf(action: TableAction): IconName | undefined {
    return action.icon;
  }
  // An icon-only button drops its visible label but keeps its accessible one —
  // the label is the whole name either way.
  protected isIconOnly(action: TableAction): boolean {
    return action.iconOnly === true && action.icon !== undefined;
  }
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

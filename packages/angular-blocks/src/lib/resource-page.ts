import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import {
  UioAlertDialog,
  UioAlertDialogDescription,
  UioAlertDialogFooter,
  UioAlertDialogTitle,
  UioButton,
  UioPageHeader,
  UioPageHeaderActions,
  UioPageHeaderTabs,
  UioSearchInput,
  UioSheet,
  UioSheetDescription,
  UioSheetFooter,
  UioSheetTitle,
  UioTabs,
  type TabItem,
} from "@ui-organized/angular";
import {
  RESOURCE_PAGE_LABELS,
  blockResourceBulkStyles,
  blockResourcePageStyles,
  blockRestoreFocus,
  resolveResourcePanel,
  resolveResourceView,
  resourceBulkActive,
  resourceFocusFallback,
  resourcePageBody,
  resourceSelectedLabel,
  resourceViewTabId,
  resourceViewTabValue,
  returnBlockFocus,
  type BlockPadding,
  type BlockResourcePageState,
  type BlockResourcePanel,
  type BlockResourceViewData,
  type BlockWidth,
} from "@ui-organized/blocks-core";
import { holdFilterValue } from "./block-filter";
import { BlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  ResourcePageEdit,
  ResourcePageRemove,
  ResourcePageSearch,
} from "./types";

/** ResourcePage's actions: "New invoice" beside the title. */
@Directive({ selector: "[uioResourcePageActions]", standalone: true })
export class UioResourcePageActions {}

/** Beside the search box: filters, a sort, a column picker. */
@Directive({ selector: "[uioResourcePageToolbar]", standalone: true })
export class UioResourcePageToolbar {}

/** The page's own table or list. */
@Directive({ selector: "[uioResourcePageTable]", standalone: true })
export class UioResourcePageTable {}

/** Under the table: pagination, or a count. */
@Directive({ selector: "[uioResourcePageFooter]", standalone: true })
export class UioResourcePageFooter {}

/** In the bulk bar while records are selected: what can be done to them all. */
@Directive({ selector: "[uioResourcePageBulkActions]", standalone: true })
export class UioResourcePageBulkActions {}

/** In the table's place while `state` is `loading`. Without it the table stays. */
@Directive({ selector: "[uioResourcePageLoading]", standalone: true })
export class UioResourcePageLoading {}

/** In the table's place while `state` is `empty`. Without it the table stays. */
@Directive({ selector: "[uioResourcePageEmpty]", standalone: true })
export class UioResourcePageEmpty {}

/** In the table's place while `state` is `error`. Without it the table stays. */
@Directive({ selector: "[uioResourcePageError]", standalone: true })
export class UioResourcePageError {}

/** The edit sheet's body: the page's own form. */
@Directive({ selector: "[uioResourcePageEditContent]", standalone: true })
export class UioResourcePageEditContent {}

/**
 * A page that lists one kind of record: its heading, saved views, a search
 * box and tools, the page's own table, a bar for what is selected, and the
 * two panels a row opens, a sheet to edit and a dialog to confirm a delete.
 *
 * The block owns no data and no table. The page puts its own in the table
 * slot and shares the state: `view`, `query` and `panel` in, `(viewChange)`,
 * `(queryChange)` and `(panelChange)` out, or `[(view)]`, `[(query)]` and
 * `[(panel)]`. Unbound, the block keeps each itself. `state` says what the
 * table region shows; a state without its slot leaves the table in place.
 *
 * Neither panel has a trigger of its own: the page's row buttons set `panel`,
 * and when a panel closes the block puts focus back on whatever had it as the
 * panel opened. A panel is rendered only while open, and never on a server.
 * Saving doesn't close the sheet (`(editSubmit)`: the page closes it once its
 * save has worked); confirming a delete does (`(removeConfirm)`).
 *
 * The section has no name of its own: the heading is the page's, and the
 * named landmark is the table's region (`tableLabel`, or the title).
 *
 * ```html
 * <section
 *   uioResourcePage
 *   title="Invoices"
 *   [views]="views"
 *   [search]="{ placeholder: 'Search invoices' }"
 *   [(view)]="view"
 *   [(query)]="query"
 *   [(panel)]="panel"
 *   [edit]="{ title: 'Edit invoice', submitLabel: 'Save', cancelLabel: 'Cancel' }"
 *   (editSubmit)="save()"
 * >
 *   <button uioButton uioResourcePageActions>New invoice</button>
 *   <div uioResourcePageTable>…</div>
 *   <form uioResourcePageEditContent>…</form>
 * </section>
 * ```
 */
@Component({
  selector: "[uioResourcePage]",
  standalone: true,
  imports: [
    UioAlertDialog,
    UioAlertDialogDescription,
    UioAlertDialogFooter,
    UioAlertDialogTitle,
    UioButton,
    UioPageHeader,
    UioPageHeaderActions,
    UioPageHeaderTabs,
    UioSearchInput,
    UioSheet,
    UioSheetDescription,
    UioSheetFooter,
    UioSheetTitle,
    UioTabs,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-resource-page__layout">
        <div class="block-resource-page__header">
          <div
            uioPageHeader
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
          >
            @if (actions()) {
              <div uioPageHeaderActions><ng-content select="[uioResourcePageActions]" /></div>
            }
            @if (tabs().length > 0) {
              <div uioPageHeaderTabs>
                <!--
                  The views choose what the page's table shows: tabs with no
                  panels of their own, in a group that names them.
                -->
                <div
                  class="block-resource-page__views"
                  role="group"
                  [attr.aria-label]="viewsLabel()"
                >
                  <div
                    uioTabs
                    [tabs]="tabs()"
                    [value]="tabValue()"
                    (valueChange)="$event !== undefined && chooseView($event)"
                  ></div>
                </div>
              </div>
            }
          </div>
        </div>
        @if (search() != null || toolbar()) {
          <div class="block-resource-page__toolbar">
            @if (search(); as box) {
              <div class="block-resource-page__search">
                <div
                  uioSearchInput
                  [aria-label]="box.label ?? labels.search"
                  [placeholder]="box.placeholder"
                  [value]="searched()"
                  (valueChange)="changeQuery($event)"
                ></div>
              </div>
            }
            @if (toolbar()) {
              <div class="block-resource-page__tools">
                <ng-content select="[uioResourcePageToolbar]" />
              </div>
            }
          </div>
        }
        <section
          class="block-resource-page__region"
          [attr.aria-label]="tableLabel() ?? title()"
          [attr.aria-busy]="state() === 'loading' ? 'true' : null"
        >
          @if (selectedCount() !== undefined) {
            <div [class]="bulkClass()" (focusin)="noteBarFocus($event)">
              <p
                class="block-resource-page__count text-emphasis-body-medium"
                role="status"
                [textContent]="countText()"
              ></p>
              @if (active() && bulkActions()) {
                <div class="block-resource-page__bulk-actions">
                  <ng-content select="[uioResourcePageBulkActions]" />
                </div>
              }
              @if (active() && clearSelectionLabel() != null) {
                <button
                  uioButton
                  class="block-resource-page__clear"
                  [intent]="'ghost'"
                  [size]="'sm'"
                  (click)="bulkClear.emit()"
                >
                  {{ clearSelectionLabel() }}
                </button>
              }
            </div>
          }
          @switch (body()) {
            @case ("loading") {
              <div class="block-resource-page__state block-resource-page__state--loading">
                <ng-content select="[uioResourcePageLoading]" />
              </div>
            }
            @case ("empty") {
              <div class="block-resource-page__state block-resource-page__state--empty">
                <ng-content select="[uioResourcePageEmpty]" />
              </div>
            }
            @case ("error") {
              <div class="block-resource-page__state block-resource-page__state--error">
                <ng-content select="[uioResourcePageError]" />
              </div>
            }
            @default {
              <div class="block-resource-page__table">
                <ng-content select="[uioResourcePageTable]" />
              </div>
            }
          }
          @if (footer()) {
            <div class="block-resource-page__footer">
              <ng-content select="[uioResourcePageFooter]" />
            </div>
          }
        </section>
      </div>
    </div>
    <!-- Only once mounted, and only while open: a closed panel is not in the document. -->
    @if (mounted() && open() === "edit" && edit(); as form) {
      <uio-sheet
        side="end"
        size="md"
        controlled
        [open]="true"
        [panelClass]="'block-resource-page__sheet'"
        (closeRequest)="close()"
      >
        <div class="block-resource-page__sheet-head">
          <h2 uioSheetTitle>{{ form.title }}</h2>
          @if (form.description != null) {
            <div uioSheetDescription>{{ form.description }}</div>
          }
        </div>
        <div class="block-resource-page__sheet-body">
          <ng-content select="[uioResourcePageEditContent]" />
        </div>
        <div uioSheetFooter>
          <button uioButton [intent]="'secondary'" (click)="close()">{{ form.cancelLabel }}</button>
          <button
            uioButton
            [intent]="'primary'"
            [loading]="form.submitting ?? false"
            (click)="submitEdit()"
          >
            {{ form.submitLabel }}
          </button>
        </div>
      </uio-sheet>
    }
    @if (mounted() && open() === "delete" && remove(); as question) {
      <uio-alert-dialog
        controlled
        [open]="true"
        panelClass="block-resource-page__confirm"
        (closeRequest)="close()"
      >
        <h2 uioAlertDialogTitle>{{ question.title }}</h2>
        <div uioAlertDialogDescription>{{ question.description }}</div>
        <div uioAlertDialogFooter>
          <button uioButton [intent]="'secondary'" (click)="close()">
            {{ question.cancelLabel }}
          </button>
          <button
            uioButton
            [intent]="'destructive'"
            [loading]="question.confirming ?? false"
            (click)="confirmRemove()"
          >
            {{ question.confirmLabel }}
          </button>
        </div>
      </uio-alert-dialog>
    }
  `,
  host: {
    "[attr.title]": "null",
  },
})
export class UioResourcePage extends BlockSection {
  /** The page's title, an `<h1>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The saved views of the list, a tab for each. None draws no tabs. */
  readonly views = input<readonly BlockResourceViewData[] | undefined>(undefined);
  /**
   * The chosen view's id. Unbound, the block keeps it, starting from
   * `defaultView`; bound, it is yours, and `[(view)]` keeps the two together.
   * An id no view has counts as the first view's.
   */
  readonly view = input<string | undefined>(undefined);
  /** The view chosen at first while `view` is unset. Defaults to the first view. */
  readonly defaultView = input<string | undefined>(undefined);
  /** The views' accessible name. Defaults to "Views". */
  readonly viewsLabel = input<string>(RESOURCE_PAGE_LABELS.views);
  /** Shows a search box over the table. The page narrows its own list by the text. */
  readonly search = input<ResourcePageSearch | undefined>(undefined);
  /**
   * The search text. Unbound, the block keeps it, starting from
   * `defaultQuery`; bound, it is yours, and `[(query)]` keeps the two together.
   */
  readonly query = input<string | undefined>(undefined);
  /** The search text at first while `query` is unset. Defaults to empty. */
  readonly defaultQuery = input("");
  /** The table region's accessible name. Defaults to the title. */
  readonly tableLabel = input<string | undefined>(undefined);
  /**
   * How many records are selected. Given, even as 0, the bulk bar's live
   * region is there, so the first selection is announced; the bar shows only
   * for a count over 0.
   */
  readonly selectedCount = input<number | undefined>(undefined);
  /** The count in words. `{count}` is the number. Defaults to "Selected: {count}". */
  readonly selectedLabel = input<string>(RESOURCE_PAGE_LABELS.selected);
  /** The clear button's text, such as "Clear selection". Without it there is no button. */
  readonly clearSelectionLabel = input<string | undefined>(undefined);
  /**
   * What the table region shows: `ready`, `loading`, `empty` or `error`. A
   * state without its slot leaves the table in place. Defaults to `ready`.
   */
  readonly state = input<BlockResourcePageState>("ready");
  /**
   * The open panel: `none`, `edit` or `delete`. Unbound, the block keeps it,
   * starting from `defaultPanel`; bound, it is yours, and `[(panel)]` keeps
   * the two together. A panel asked for without its `edit` or `remove` stays
   * closed.
   */
  readonly panel = input<BlockResourcePanel | undefined>(undefined);
  /** The panel open at first while `panel` is unset. Defaults to `none`. */
  readonly defaultPanel = input<BlockResourcePanel>("none");
  /** The edit sheet's text and state. Its body is the edit-content slot. Without it there is no sheet. */
  readonly edit = input<ResourcePageEdit | undefined>(undefined);
  /** The delete dialog's text and state. Without it there is no dialog. */
  readonly remove = input<ResourcePageRemove | undefined>(undefined);
  /** The space above and below. Defaults to `none`: the page's shell has its own. */
  override readonly padding = input<BlockPadding>("none");
  /** The widest the inner column gets. Defaults to `full`. */
  override readonly width = input<BlockWidth>("full");

  /** Another view was chosen: its id. */
  readonly viewChange = output<string>();
  /** The search text changed, the clear button's press included. */
  readonly queryChange = output<string>();
  /** The bulk bar's clear button was pressed. */
  readonly bulkClear = output<void>();
  /** A panel opened or closed: the panel now open, or `none`. */
  readonly panelChange = output<BlockResourcePanel>();
  /** The sheet's submit button was pressed. The sheet stays open: close it once the save has worked. */
  readonly editSubmit = output<void>();
  /** The dialog's confirm button was pressed. The dialog then closes. */
  readonly removeConfirm = output<void>();

  protected readonly actions = contentChild(UioResourcePageActions);
  protected readonly toolbar = contentChild(UioResourcePageToolbar);
  protected readonly footer = contentChild(UioResourcePageFooter);
  protected readonly bulkActions = contentChild(UioResourcePageBulkActions);
  private readonly loadingSlot = contentChild(UioResourcePageLoading);
  private readonly emptySlot = contentChild(UioResourcePageEmpty);
  private readonly errorSlot = contentChild(UioResourcePageError);
  private readonly tabsControl = viewChild(UioTabs);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly labels = RESOURCE_PAGE_LABELS;

  private readonly ownView = signal<string | undefined>(undefined);
  private readonly chosen = computed(() =>
    resolveResourceView(this.views(), this.view() ?? this.ownView() ?? this.defaultView()),
  );
  /** Every tab's panel is empty: the block owns no list, and the stylesheet hides the panels. */
  protected readonly tabs = computed<TabItem[]>(() =>
    (this.views() ?? []).map((entry, index) => ({
      value: String(index),
      label: entry.label,
      count: entry.count,
    })),
  );
  protected readonly tabValue = computed(() =>
    resourceViewTabValue(this.views() ?? [], this.chosen()),
  );

  private readonly ownQuery = signal<string | undefined>(undefined);
  protected readonly searched = computed(
    () => this.query() ?? this.ownQuery() ?? this.defaultQuery(),
  );

  private readonly ownPanel = signal<BlockResourcePanel | undefined>(undefined);
  protected readonly open = computed(() =>
    resolveResourcePanel(this.panel() ?? this.ownPanel() ?? this.defaultPanel(), {
      edit: this.edit() != null,
      remove: this.remove() != null,
    }),
  );
  /**
   * A dialog can't trap focus or hide the page behind it in server markup, so
   * a panel that starts open waits for the page to load.
   */
  protected readonly mounted = signal(false);

  protected readonly active = computed(() => resourceBulkActive(this.selectedCount()));
  protected readonly bulkClass = computed(() => blockResourceBulkStyles({ active: this.active() }));
  protected readonly countText = computed(() =>
    this.active() ? resourceSelectedLabel(this.selectedLabel(), this.selectedCount()!) : "",
  );
  protected readonly body = computed(() =>
    resourcePageBody(this.state(), {
      loading: this.loadingSlot() != null,
      empty: this.emptySlot() != null,
      error: this.errorSlot() != null,
    }),
  );

  /** The panel last seen open, to tell an opening from a closing. */
  private seen: BlockResourcePanel | undefined;
  /** What had focus as a panel opened: the page's own button. */
  private opener: HTMLElement | null = null;
  private cancelFocus: (() => void) | undefined;
  /** What last had focus in the bulk bar. */
  private barFocus: HTMLElement | null = null;

  constructor() {
    super();
    afterNextRender(() => this.mounted.set(true));
    holdFilterValue(this.tabsControl, this.tabValue);

    // The block has no trigger of its own, so it keeps what had focus as a
    // panel opened, before the panel takes it, and hands focus back once the
    // panel has closed and let go of it. An opener the page has taken away
    // meanwhile (the delete button of the row it has just deleted) hands it
    // to the table instead.
    effect(() => {
      const open = this.open();
      untracked(() => {
        const seen = this.seen;
        this.seen = open;
        if (seen === undefined || seen === open) return;
        if (seen === "none") {
          this.opener = this.hostElement.ownerDocument.activeElement as HTMLElement | null;
        }
        if (open !== "none") return;
        const opener = this.opener;
        if (opener == null) return;
        this.cancelFocus?.();
        this.cancelFocus = returnBlockFocus(
          () => (opener.isConnected ? opener : resourceFocusFallback(this.hostElement)),
          [opener],
        );
      });
    });
    inject(DestroyRef).onDestroy(() => this.cancelFocus?.());

    // The bulk bar's buttons go once nothing is selected, the page's own and
    // the clear button, and focus with them when one had it: it goes to the
    // table.
    afterRenderEffect(() => {
      if (this.active()) return;
      untracked(() => {
        const last = this.barFocus;
        this.barFocus = null;
        if (last != null && !last.isConnected) {
          blockRestoreFocus(resourceFocusFallback(this.hostElement));
        }
      });
    });
  }

  protected noteBarFocus(event: FocusEvent): void {
    this.barFocus = event.target as HTMLElement;
  }

  protected chooseView(value: string | number): void {
    const views = this.views();
    if (!views) return;
    const next = resourceViewTabId(views, value);
    if (next == null || next === this.chosen()) return;
    if (this.view() === undefined) this.ownView.set(next);
    this.viewChange.emit(next);
  }

  protected changeQuery(next: string): void {
    if (next === this.searched()) return;
    if (this.query() === undefined) this.ownQuery.set(next);
    this.queryChange.emit(next);
  }

  private changePanel(next: BlockResourcePanel): void {
    if (next === this.open()) return;
    if (this.panel() === undefined) this.ownPanel.set(next);
    this.panelChange.emit(next);
  }

  protected close(): void {
    this.changePanel("none");
  }

  /** The Button swallows a press while busy, but this listener shares its element. */
  protected submitEdit(): void {
    if (!this.edit()?.submitting) this.editSubmit.emit();
  }

  protected confirmRemove(): void {
    if (this.remove()?.confirming) return;
    this.removeConfirm.emit();
    this.close();
  }

  protected override blockClass(): string {
    return blockResourcePageStyles({ state: this.state() });
  }
}

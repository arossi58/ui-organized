import {
  Component,
  DestroyRef,
  Directive,
  Injector,
  ViewChild,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  type TemplateRef,
} from "@angular/core";
import {
  UioButton,
  UioCheckbox,
  UioInput,
  internalGlyph as glyph,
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
import {
  InPlaceNodes,
  TABLE_PART,
  renderInPlace,
  type InPlaceView,
} from "../core/render-in-place.js";

/**
 * The settings button, and the drawer it opens: every column the user can
 * show or hide, in on-screen order, with a grip to reorder it when the table
 * is reorderable, and − / a typed width / + / Auto when it is resizable.
 * The drawer opens inside the table, over its body (settings.css); it is
 * non-modal, every change applies as it is made, Save only closes (as its
 * close button, Escape and the button do), and Reset puts visibility, order and
 * widths back to the table's own. Every grip is also a button Up and Down move —
 * a drag-only affordance fails the a11y gate. In card mode it is visibility only.
 */
@Component({
  standalone: true,
  imports: [UioButton, UioCheckbox, UioInput],
  template: `
    <ng-template #view>
      @if (hasSettings()) {
        <button
          uioButton
          [intent]="settingsOpen() ? 'primary' : 'secondary'"
          [size]="table.size()"
          [icon]="glyph('settings')"
          [attr.aria-label]="part.label()"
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
            [attr.aria-label]="'Close ' + part.label().toLowerCase()"
            (click)="closeSettings()"
          ></button>

          <div class="data-table__settings-body">
            <span [id]="settingsId + '-title'" class="data-table__settings-title">{{
              part.label()
            }}</span>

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
    </ng-template>
  `,
})
class UioTableViewOptionsView implements InPlaceView {
  @ViewChild("view", { static: true }) template!: TemplateRef<unknown>;
  protected readonly glyph = glyph;
  protected readonly part = inject(TABLE_PART) as UioTableViewOptions;
  protected readonly table = injectDataTable();
  private readonly cards = computed(() => this.table.mode() === "cards");

  private readonly injector = inject(Injector);
  // Found among the part's own elements rather than through `viewChild`: a
  // signal query is invisible to the JIT-compiled specs, which have no build
  // step to register it, and the part has no host element to query under.
  private readonly nodes = inject(InPlaceNodes);
  private panelElement(): HTMLElement | null {
    return (
      this.nodes.elements().find((element) => element.classList.contains("data-table__settings")) ??
      null
    );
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
  protected readonly hasSettings = computed(() => this.settingsItems().length > 0);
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
}

/**
 * Which columns show, and in what order and at what width: the Columns button
 * and its drawer. React, Vue and Svelte's `TableViewOptions`. Renders nothing
 * when no column can be hidden.
 */
@Directive({ selector: "ng-container[uioTableViewOptions]", standalone: true })
export class UioTableViewOptions {
  /** The button's accessible name and the drawer's title. */
  readonly label = input("Columns");

  constructor() {
    renderInPlace(this, UioTableViewOptionsView);
  }
}

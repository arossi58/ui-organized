import { Component, signal } from "@angular/core";
import {
  UioResourcePage,
  UioResourcePageActions,
  UioResourcePageBulkActions,
  UioResourcePageEditContent,
  UioResourcePageEmpty,
  UioResourcePageError,
  UioResourcePageFooter,
  UioResourcePageLoading,
  UioResourcePageTable,
  UioResourcePageToolbar,
} from "@ui-organized/angular-blocks";
import { RESOURCE_PAGE_LABELS, type BlockResourcePanel } from "@ui-organized/blocks-core";
// The search's icons resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `toolbar`, `table`, `footer`, `bulkActions`, `loading`,
 * `empty`, `error`, `editContent`): see block-slots.ts. `opener` is the
 * fixture's (blockResourcePage.ts): with it the fixture holds `panel`, writes
 * back what `(panelChange)` sends, and passes as the actions the button that
 * opens the panel. `rows` is the fixture's too: it holds `panel` the same
 * way, passes the rows as the table, and takes the row a confirmed delete was
 * opened from out. `view`, `query` and `panel` are otherwise bound one way
 * where a case sets them.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioResourcePage,
    UioResourcePageActions,
    UioResourcePageBulkActions,
    UioResourcePageEditContent,
    UioResourcePageEmpty,
    UioResourcePageError,
    UioResourcePageFooter,
    UioResourcePageLoading,
    UioResourcePageTable,
    UioResourcePageToolbar,
  ],
  template: `
    <section
      uioResourcePage
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [views]="p['views']"
      [view]="p['view']"
      [defaultView]="p['defaultView']"
      [viewsLabel]="p['viewsLabel'] ?? labels.views"
      [search]="p['search']"
      [query]="p['query']"
      [defaultQuery]="p['defaultQuery'] ?? ''"
      [tableLabel]="p['tableLabel']"
      [selectedCount]="p['selectedCount']"
      [selectedLabel]="p['selectedLabel'] ?? labels.selected"
      [clearSelectionLabel]="p['clearSelectionLabel']"
      [state]="p['state'] ?? 'ready'"
      [panel]="holds ? panel() : p['panel']"
      [defaultPanel]="p['defaultPanel'] ?? 'none'"
      [edit]="p['edit']"
      [remove]="p['remove']"
      [padding]="p['padding'] ?? 'none'"
      [width]="p['width'] ?? 'full'"
      [tone]="p['tone'] ?? 'default'"
      (panelChange)="holds && panel.set($event)"
      (removeConfirm)="deleted()"
    >
      @if (opener) {
        <button
          uioResourcePageActions
          type="button"
          class="parity-opener"
          (click)="panel.set(opener)"
        >
          Open
        </button>
      } @else if (s["actions"] != null) {
        <div uioResourcePageActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["toolbar"] != null) {
        <div uioResourcePageToolbar class="parity-slot" data-slot="toolbar">
          {{ s["toolbar"] }}
        </div>
      }
      @if (rows) {
        <div uioResourcePageTable class="parity-rows">
          @for (id of shown(); track id) {
            <button
              type="button"
              class="parity-row"
              [attr.name]="'delete-' + id"
              (click)="openDelete(id)"
            >
              Delete {{ id }}
            </button>
          }
        </div>
      } @else if (s["table"] != null) {
        <div uioResourcePageTable class="parity-slot" data-slot="table">{{ s["table"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioResourcePageFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
      @if (s["bulkActions"] != null) {
        <div uioResourcePageBulkActions class="parity-slot" data-slot="bulkActions">
          {{ s["bulkActions"] }}
        </div>
      }
      @if (s["loading"] != null) {
        <div uioResourcePageLoading class="parity-slot" data-slot="loading">
          {{ s["loading"] }}
        </div>
      }
      @if (s["empty"] != null) {
        <div uioResourcePageEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
      }
      @if (s["error"] != null) {
        <div uioResourcePageError class="parity-slot" data-slot="error">{{ s["error"] }}</div>
      }
      @if (s["editContent"] != null) {
        <div uioResourcePageEditContent class="parity-slot" data-slot="editContent">
          {{ s["editContent"] }}
        </div>
      }
    </section>
  `,
})
export class ResourcePageFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = RESOURCE_PAGE_LABELS;
  protected readonly opener = this.p["opener"] as "edit" | "delete" | undefined;
  protected readonly rows = this.p["rows"] as string[] | undefined;
  protected readonly holds = this.opener != null || this.rows != null;
  protected readonly panel = signal<BlockResourcePanel>("none");
  /** With `rows`, the rows the page still has, and the one a delete was opened from. */
  protected readonly shown = signal<string[]>(this.rows ?? []);
  private pending: string | null = null;

  protected openDelete(id: string): void {
    this.pending = id;
    this.panel.set("delete");
  }

  protected deleted(): void {
    if (this.rows) this.shown.update((now) => now.filter((id) => id !== this.pending));
  }
}

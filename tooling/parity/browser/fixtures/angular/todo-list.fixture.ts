import { Component, signal } from "@angular/core";
import {
  UioTodoList,
  UioTodoListActions,
  UioTodoListEmpty,
  UioTodoListEmptyFiltered,
  type TodoListCheckedChange,
  type TodoListItem,
} from "@ui-organized/angular-blocks";
import { TODO_LIST_LABELS } from "@ui-organized/blocks-core";
// The remove button's trash glyph and the checkbox's check resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `empty`, `emptyFiltered`): see block-slots.ts. Two props
 * are the fixture's (blockTodoList.ts): `held` plays the caller, holding
 * `items` and `statusLabel` and answering the four outputs, and draws the
 * remove buttons; `removable` draws them with nothing answering. `as` is the
 * host element (its one case has no slots). `aria-label` goes on the host,
 * where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioTodoList, UioTodoListActions, UioTodoListEmpty, UioTodoListEmptyFiltered],
  template: `
    @if (p["as"] === "div") {
      <div
        uioTodoList
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [description]="p['description']"
        [items]="items()"
        [statusLabel]="statusLabel()"
      ></div>
    } @else {
      <section
        uioTodoList
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [description]="p['description']"
        [items]="items()"
        [add]="p['add']"
        [removable]="!!(p['held'] || p['removable'])"
        [removeLabel]="p['removeLabel'] ?? labels.remove"
        [filter]="p['filter']"
        [defaultFilter]="p['defaultFilter'] ?? 'all'"
        [filterLabels]="p['filterLabels']"
        [filterLabel]="p['filterLabel'] ?? labels.filter"
        [remainingLabel]="p['remainingLabel']"
        [clearCompletedLabel]="p['clearCompletedLabel']"
        [statusLabel]="statusLabel()"
        (itemCheckedChange)="check($event)"
        (itemAdd)="add($event)"
        (itemRemove)="remove($event)"
        (clearCompleted)="clear()"
      >
        @if (s["actions"] != null) {
          <div uioTodoListActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
        }
        @if (s["empty"] != null) {
          <div uioTodoListEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
        }
        @if (s["emptyFiltered"] != null) {
          <div uioTodoListEmptyFiltered class="parity-slot" data-slot="emptyFiltered">
            {{ s["emptyFiltered"] }}
          </div>
        }
      </section>
    }
  `,
})
export class TodoListFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = TODO_LIST_LABELS;

  protected readonly items = signal<TodoListItem[]>(this.p["items"]);
  protected readonly statusLabel = signal<string | undefined>(this.p["statusLabel"]);

  protected check({ id, completed }: TodoListCheckedChange): void {
    if (!this.p["held"]) return;
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, completed } : item)),
    );
    this.statusLabel.set(`${id}: ${completed ? "done" : "not done"}`);
  }

  protected add(label: string): void {
    if (!this.p["held"]) return;
    const count = this.items().length;
    this.items.update((items) => [...items, { id: `new-${count}`, label }]);
    this.statusLabel.set(`${label} added`);
  }

  protected remove(id: string): void {
    if (!this.p["held"]) return;
    this.items.update((items) => items.filter((item) => item.id !== id));
    this.statusLabel.set(`${id} removed`);
  }

  protected clear(): void {
    if (!this.p["held"]) return;
    this.items.update((items) => items.filter((item) => !item.completed));
    this.statusLabel.set("Cleared");
  }
}

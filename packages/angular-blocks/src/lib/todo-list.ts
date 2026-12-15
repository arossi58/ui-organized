import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import {
  UioButton,
  UioCheckbox,
  UioInput,
  UioSegmentedControl,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  TODO_FILTERS,
  TODO_LIST_LABELS,
  blockTodoListStyles,
  filterTodoItems,
  formatTodoRemaining,
  formatTodoRemove,
  nextTodoFocus,
  todoFilter,
  todoHasCompleted,
  todoLabel,
  todoRemaining,
} from "@ui-organized/blocks-core";
import { blockAnnouncement } from "./block-announce";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  TodoListAdd,
  TodoListCheckedChange,
  TodoListFilter,
  TodoListItem,
} from "./types";

/** TodoList's actions, beside the title: a sort, a menu. */
@Directive({ selector: "[uioTodoListActions]", standalone: true })
export class UioTodoListActions {}

/** What stands in for the tasks while there are none at all. */
@Directive({ selector: "[uioTodoListEmpty]", standalone: true })
export class UioTodoListEmpty {}

/** What stands in for the tasks while there are some, but none under the filter. */
@Directive({ selector: "[uioTodoListEmptyFiltered]", standalone: true })
export class UioTodoListEmptyFiltered {}

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A task, with what its template needs worked out once. */
interface TaskEntry {
  item: TodoListItem;
  removeLabel: string;
}

/**
 * A list of tasks: tick one off, add one, filter them, and clear the done
 * ones.
 *
 * The list is controlled and holds no tasks. Ticking, adding, removing and
 * clearing are reported for you to make (`(itemCheckedChange)`, `(itemAdd)`,
 * `(itemRemove)`, `(clearCompleted)`); the filter is the list's own view of
 * your tasks, yours when you bind `filter`. Remove buttons are drawn with
 * `removable`. When a task leaves the view (removed, cleared, or ticked under
 * a filter that hides it), focus moves to the next task, the one before when
 * it was the last, or the empty state. `statusLabel`, your words for what just
 * changed, is said in a live region whenever it changes, never on load.
 *
 * ```html
 * <section
 *   uioTodoList
 *   title="Today"
 *   [items]="items()"
 *   [add]="{ label: 'New task', submitLabel: 'Add' }"
 *   removable
 *   (itemCheckedChange)="tick($event)"
 *   (itemAdd)="add($event)"
 *   (itemRemove)="remove($event)"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioTodoList]",
  standalone: true,
  imports: [UioButton, UioCheckbox, UioInput, UioSegmentedControl],
  template: `
    <div class="block-todo-list__header">
      <div class="block-todo-list__heading">
        @switch (headingLevel()) {
          @case (1) {
            <h1 [id]="titleId" [class]="titleClass">{{ title() }}</h1>
          }
          @case (3) {
            <h3 [id]="titleId" [class]="titleClass">{{ title() }}</h3>
          }
          @case (4) {
            <h4 [id]="titleId" [class]="titleClass">{{ title() }}</h4>
          }
          @case (5) {
            <h5 [id]="titleId" [class]="titleClass">{{ title() }}</h5>
          }
          @case (6) {
            <h6 [id]="titleId" [class]="titleClass">{{ title() }}</h6>
          }
          @default {
            <h2 [id]="titleId" [class]="titleClass">{{ title() }}</h2>
          }
        }
        @if (description() != null) {
          <p class="block-todo-list__description text-default-body-medium">
            {{ description() }}
          </p>
        }
      </div>
      @if (actions()) {
        <div class="block-todo-list__actions">
          <ng-content select="[uioTodoListActions]" />
        </div>
      }
    </div>
    @if (add(); as words) {
      <form class="block-todo-list__add" novalidate (submit)="submit($event)">
        <div class="block-todo-list__field">
          <div
            uioInput
            [aria-label]="words.label"
            [placeholder]="words.placeholder"
            [autocomplete]="'off'"
            [value]="draft()"
            (valueChange)="draft.set($event)"
          ></div>
        </div>
        <button uioButton [type]="'submit'" [intent]="'secondary'">{{ words.submitLabel }}</button>
      </form>
    }
    @if (filterItems(); as segments) {
      <div class="block-todo-list__filter">
        <div
          uioSegmentedControl
          [size]="'sm'"
          [aria-label]="filterLabel()"
          [items]="segments"
          [value]="chosen()"
          (valueChange)="$event !== undefined && choose($event)"
        ></div>
      </div>
    }
    <div #list class="block-todo-list__list">
      @if (entries().length > 0) {
        <ul class="block-todo-list__items">
          @for (entry of entries(); track entry.item.id) {
            <li
              class="block-todo-list__item"
              [attr.data-todo-id]="entry.item.id"
              [attr.data-completed]="entry.item.completed ? '' : null"
            >
              <div class="block-todo-list__text">
                <label
                  uioCheckbox
                  [label]="entry.item.label"
                  [checked]="!!entry.item.completed"
                  [disabled]="entry.item.disabled ?? false"
                  (checkedChange)="check(entry.item.id, $event)"
                ></label>
                @if (entry.item.description != null) {
                  <p class="block-todo-list__description text-default-body-small">
                    {{ entry.item.description }}
                  </p>
                }
              </div>
              @if (removable()) {
                <button
                  uioButton
                  [intent]="'ghost'"
                  [size]="'sm'"
                  [icon]="trash"
                  [attr.aria-label]="entry.removeLabel"
                  [disabled]="entry.item.disabled ?? false"
                  class="block-todo-list__remove"
                  (click)="remove(entry.item.id)"
                ></button>
              }
            </li>
          }
        </ul>
      } @else {
        <div #emptyRegion class="block-todo-list__empty" tabindex="-1">
          @if (items().length === 0) {
            <ng-content select="[uioTodoListEmpty]" />
          } @else {
            <ng-content select="[uioTodoListEmptyFiltered]" />
          }
        </div>
      }
    </div>
    @if (remainingLabel() != null || showsClear()) {
      <div class="block-todo-list__footer">
        @if (remainingLabel() != null) {
          <p class="block-todo-list__remaining text-default-body-small">{{ remaining() }}</p>
        }
        @if (showsClear()) {
          <button
            uioButton
            [intent]="'ghost'"
            [size]="'sm'"
            class="block-todo-list__clear"
            (click)="clear()"
          >
            {{ clearCompletedLabel() }}
          </button>
        }
      </div>
    }
    <p class="block-todo-list__status" role="status">{{ announcement() }}</p>
  `,
  host: {
    "[class]": "hostClass",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioTodoList {
  /** The list's title. */
  readonly title = input.required<string>();
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** A line under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The tasks, in order. Yours: the list changes none of them itself. */
  readonly items = input.required<readonly TodoListItem[]>();
  /** The add form's words: the field's name and placeholder, the button's text. None draws no form. */
  readonly add = input<TodoListAdd | undefined>(undefined);
  /** Whether each task has a remove button, which `(itemRemove)` answers. */
  readonly removable = input(false, { transform: booleanAttribute });
  /** A remove button's name. `{label}` is the task's. Defaults to "Remove {label}". */
  readonly removeLabel = input<string>(TODO_LIST_LABELS.remove);
  /**
   * The filter chosen. Bound, it is yours, and moves when you move it;
   * unbound, the list keeps it, starting from `defaultFilter`.
   */
  readonly filter = input<TodoListFilter | undefined>(undefined);
  /** The filter chosen at first while `filter` is unset. Defaults to `all`. */
  readonly defaultFilter = input<TodoListFilter>("all");
  /** The filter's words for all, active and completed. None draws no filter. */
  readonly filterLabels = input<Record<TodoListFilter, string> | undefined>(undefined);
  /** The filter's accessible name. Defaults to "Show". */
  readonly filterLabel = input<string>(TODO_LIST_LABELS.filter);
  /** How many are left, under the list. `{count}` is the number. */
  readonly remainingLabel = input<string | undefined>(undefined);
  /** The clear button's text, shown while a task is done. Without it there is no button. */
  readonly clearCompletedLabel = input<string | undefined>(undefined);
  /**
   * What just changed, in your words, such as "Book the room added". Said in
   * the live region whenever it changes, never on the first render.
   */
  readonly statusLabel = input<string | undefined>(undefined);

  /** A task was ticked or unticked: its id, and whether it is now done. */
  readonly itemCheckedChange = output<TodoListCheckedChange>();
  /** A task was added: its trimmed text. */
  readonly itemAdd = output<string>();
  /** A task's remove button was pressed: its id. */
  readonly itemRemove = output<string>();
  /** A filter was chosen. Not emitted when the chosen filter is picked again. */
  readonly filterChange = output<TodoListFilter>();
  /** The clear button was pressed. */
  readonly clearCompleted = output<void>();

  protected readonly actions = contentChild(UioTodoListActions);
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  private readonly emptyRegion = viewChild<ElementRef<HTMLElement>>("emptyRegion");
  private readonly segmented = viewChild(UioSegmentedControl);
  private readonly field = viewChild(UioInput, { read: ElementRef });
  private readonly checkboxes = viewChildren(UioCheckbox);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-todo-list__title text-strong-heading-small";
  protected readonly hostClass = blockTodoListStyles();
  protected readonly trash = glyph("trash");

  /** The new task's text, which the field holds until it is added. */
  protected readonly draft = signal("");
  private readonly ownFilter = signal<TodoListFilter | undefined>(undefined);
  protected readonly chosen = computed(() =>
    todoFilter(this.filter() ?? this.ownFilter() ?? this.defaultFilter()),
  );
  private readonly shown = computed(() => filterTodoItems(this.items(), this.chosen()));
  protected readonly entries = computed<TaskEntry[]>(() => {
    const template = this.removeLabel();
    return this.shown().map((item) => ({
      item,
      removeLabel: formatTodoRemove(template, item.label),
    }));
  });
  protected readonly filterItems = computed(() => {
    const labels = this.filterLabels();
    return labels ? TODO_FILTERS.map((value) => ({ value, label: labels[value] })) : undefined;
  });
  protected readonly showsClear = computed(
    () => this.clearCompletedLabel() != null && todoHasCompleted(this.items()),
  );
  protected readonly remaining = computed(() =>
    formatTodoRemaining(this.remainingLabel() ?? "", todoRemaining(this.items())),
  );
  /** Said after a change, never on the first render. */
  protected readonly announcement = blockAnnouncement(
    () => this.statusLabel(),
    () => this.statusLabel() ?? "",
  );

  /**
   * Where focus goes once tasks have left the view: decided when the reader
   * acts, while the tasks around them are still known, and carried out once
   * your items no longer show them.
   */
  private pending: { drawn: string[]; gone: string[] } | null = null;

  constructor() {
    afterRenderEffect(() => {
      const visible = new Set(this.shown().map((item) => item.id));
      untracked(() => {
        const move = this.pending;
        if (move == null) return;
        this.pending = null;
        if (move.gone.some((id) => visible.has(id))) return;
        const next = nextTodoFocus(
          move.drawn.map((id) => ({ id })),
          move.gone,
        );
        // The row named, or failing that (a disabled task has nothing to
        // focus) the nearest one after it, then before it.
        const rows = [
          ...(this.list()?.nativeElement.querySelectorAll<HTMLElement>("[data-todo-id]") ?? []),
        ];
        const at = rows.findIndex((row) => row.dataset["todoId"] === next);
        const order = at === -1 ? [] : [...rows.slice(at), ...rows.slice(0, at).reverse()];
        const target = order
          .map(
            (row) =>
              row.querySelector<HTMLElement>(".block-todo-list__remove:not([disabled])") ??
              row.querySelector<HTMLElement>("input:not([disabled])"),
          )
          .find((el) => el != null);
        if (target != null) {
          target.focus();
          return;
        }
        const region = this.emptyRegion()?.nativeElement;
        (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
      });
    });
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected choose(value: string): void {
    const next = todoFilter(value);
    if (next !== this.chosen()) {
      if (this.filter() === undefined) this.ownFilter.set(next);
      this.filterChange.emit(next);
    }
    // The SegmentedControl has moved itself. Where the filter is yours and
    // didn't follow, put it back on the chosen one once it has drawn the press.
    afterNextRender(
      () => {
        const control = this.segmented();
        if (control && control.value() !== this.chosen()) control.value.set(this.chosen());
      },
      { injector: this.injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    // Refused or not, focus goes back to the field: the next keystroke is for it.
    this.field()?.nativeElement.querySelector("input")?.focus();
    const label = todoLabel(this.draft());
    if (label == null) return;
    this.itemAdd.emit(label);
    this.draft.set("");
  }

  protected check(id: string, completed: boolean): void {
    // Ticked under a filter that hides it, the task leaves the view.
    if (this.chosen() !== "all") this.leaving([id]);
    this.itemCheckedChange.emit({ id, completed });
    // A Checkbox keeps what was clicked: where your task didn't follow, put
    // the box back on it.
    afterNextRender(
      () => {
        const shown = this.shown();
        this.checkboxes().forEach((box, index) => {
          const want = !!shown[index]?.completed;
          if (box.checked() !== want) box.checked.set(want);
        });
      },
      { injector: this.injector },
    );
  }

  protected remove(id: string): void {
    this.leaving([id]);
    this.itemRemove.emit(id);
  }

  protected clear(): void {
    this.leaving(
      this.shown()
        .filter((item) => item.completed)
        .map((item) => item.id),
    );
    this.clearCompleted.emit();
  }

  private leaving(gone: string[]): void {
    this.pending = { drawn: this.shown().map((item) => item.id), gone };
  }
}

import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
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
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAvatarGroup,
  UioButton,
  UioCard,
  UioMenu,
  UioMenuItem,
  UioMenuSeparator,
  UioMenuTrigger,
  UioTag,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  KANBAN_BOARD_LABELS,
  blockHeadingLevelBelow,
  blockKanbanBoardStyles,
  blockLabel,
  formatKanbanMoved,
  kanbanColumnCount,
  kanbanDropBefore,
  kanbanDropIndex,
  kanbanMove,
  kanbanMoveTargetLabel,
  kanbanMoveTargets,
  type BlockKanbanMoveTarget,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  KanbanBoardCard,
  KanbanBoardCardContext,
  KanbanBoardColumn,
  KanbanBoardColumnContext,
  KanbanBoardMove,
} from "./types";

/** KanbanBoard's actions, beside the title: "New card". */
@Directive({ selector: "[uioKanbanBoardActions]", standalone: true })
export class UioKanbanBoardActions {}

/**
 * Drawn in every column that has no cards, such as "No cards": a template,
 * because one element can't be in more than one column. `let-column` is the
 * column.
 */
@Directive({ selector: "ng-template[uioKanbanBoardEmptyColumn]", standalone: true })
export class UioKanbanBoardEmptyColumn {
  readonly template = inject<TemplateRef<KanbanBoardColumnContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioKanbanBoardEmptyColumn,
    context: unknown,
  ): context is KanbanBoardColumnContext {
    return true;
  }
}

/**
 * More on each card, under its tags: a checklist's progress, a link count.
 * `let-card` is the card, `let-column="column"` its column. Given, it is drawn
 * in a `block-kanban-board__card-content` on every card, empty where the
 * template renders nothing (the stylesheet hides it).
 */
@Directive({ selector: "ng-template[uioKanbanBoardCardContent]", standalone: true })
export class UioKanbanBoardCardContent {
  readonly template = inject<TemplateRef<KanbanBoardCardContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioKanbanBoardCardContent,
    context: unknown,
  ): context is KanbanBoardCardContext {
    return true;
  }
}

/** At the end of each column's header, such as "Add a card". `let-column` is the column. */
@Directive({ selector: "ng-template[uioKanbanBoardColumnActions]", standalone: true })
export class UioKanbanBoardColumnActions {
  readonly template = inject<TemplateRef<KanbanBoardColumnContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioKanbanBoardColumnActions,
    context: unknown,
  ): context is KanbanBoardColumnContext {
    return true;
  }
}

/** Under each column's cards, such as "3 this week". `let-column` is the column. */
@Directive({ selector: "ng-template[uioKanbanBoardColumnFooter]", standalone: true })
export class UioKanbanBoardColumnFooter {
  readonly template = inject<TemplateRef<KanbanBoardColumnContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioKanbanBoardColumnFooter,
    context: unknown,
  ): context is KanbanBoardColumnContext {
    return true;
  }
}

/** Where a dragged card would land: before the card at `before` in `columnId`. */
interface Drop {
  columnId: string;
  before: number;
}

/** A Move menu item: its value (`up`, `down`, `column:<id>`), its words and its target. */
interface MoveItem {
  value: string;
  label: string;
  target: BlockKanbanMoveTarget;
}

/** A card, with what the template needs worked out once. */
interface CardEntry {
  card: KanbanBoardCard;
  link: BlockLinkEntry | undefined;
  moveLabel: string;
  within: MoveItem[];
  across: MoveItem[];
  avatars: { name: string; src: string | undefined }[];
  context: KanbanBoardCardContext;
}

/** A column, with what the template needs worked out once. */
interface ColumnEntry {
  column: KanbanBoardColumn;
  titleId: string;
  countId: string;
  count: { text: string; label: string; overLimit: boolean };
  cards: CardEntry[];
  context: KanbanBoardColumnContext;
}

/**
 * A board of columns, each a list of cards that can be moved between and
 * within columns: from a "Move" menu on each card (the keyboard and
 * screen-reader way, and the only one on touch), or by dragging a card with a
 * mouse.
 *
 * The board is controlled and holds no cards. Both ways emit one
 * `(cardMove)`, and nothing moves until you pass the new `columns` (blocks-core's
 * `kanbanMove(columns, …).columns` makes them). Once you do, a polite live
 * region says where the card went, and focus is on the moved card's Move
 * button.
 *
 * A card's title is a link when it has an `href`, a button when the board is
 * `activatable` (listen to `(cardActivate)`), and text otherwise. Angular can't
 * tell whether an output is listened to, so `activatable` says it, as the
 * library Alert's `dismissible` does.
 *
 * ```html
 * <section uioKanbanBoard title="Launch" [columns]="columns()"
 *   (cardMove)="columns.set(kanbanMove(columns(), $event.cardId, $event.toColumnId, $event.toIndex)!.columns)">
 * </section>
 * ```
 */
@Component({
  selector: "[uioKanbanBoard]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    UioAvatarGroup,
    UioBlockLinkButton,
    UioButton,
    UioCard,
    UioMenu,
    UioMenuItem,
    UioMenuSeparator,
    UioMenuTrigger,
    UioTag,
  ],
  template: `
    <div class="block-kanban-board__header">
      <div class="block-kanban-board__heading">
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
          <p class="block-kanban-board__description text-default-body-medium">
            {{ description() }}
          </p>
        }
      </div>
      @if (actions()) {
        <div class="block-kanban-board__actions">
          <ng-content select="[uioKanbanBoardActions]" />
        </div>
      }
    </div>
    <ul #board class="block-kanban-board__columns">
      @for (entry of columnEntries(); track entry.column.id) {
        <li class="block-kanban-board__lane" [attr.data-column-id]="entry.column.id">
          <section
            class="block-kanban-board__column"
            [attr.aria-labelledby]="entry.titleId + ' ' + entry.countId"
            [attr.data-over-limit]="entry.count.overLimit ? '' : null"
            [attr.data-drop-target]="drop()?.columnId === entry.column.id ? '' : null"
            (dragover)="onDragOver($event, entry.column)"
            (dragleave)="onDragLeave($event, entry.column)"
            (drop)="onDrop($event, entry.column)"
          >
            <div class="block-kanban-board__column-header">
              @switch (columnLevel()) {
                @case (1) {
                  <h1 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h1>
                }
                @case (2) {
                  <h2 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h2>
                }
                @case (4) {
                  <h4 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h4>
                }
                @case (5) {
                  <h5 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h5>
                }
                @case (6) {
                  <h6 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h6>
                }
                @default {
                  <h3 [id]="entry.titleId" [class]="columnTitleClass">{{ entry.column.title }}</h3>
                }
              }
              <span
                uioTag
                [size]="'sm'"
                [shape]="'pill'"
                [appearance]="'subtle'"
                [variant]="entry.count.overLimit ? 'caution' : 'neutral'"
                aria-hidden="true"
                class="block-kanban-board__count"
                >{{ entry.count.text }}</span
              >
              <span [id]="entry.countId" class="block-kanban-board__hidden">{{
                entry.count.label
              }}</span>
              @if (columnActions(); as slot) {
                <div class="block-kanban-board__column-actions">
                  <ng-container
                    [ngTemplateOutlet]="slot.template"
                    [ngTemplateOutletContext]="entry.context"
                  />
                </div>
              }
            </div>
            <div
              class="block-kanban-board__body"
              [attr.data-drop-end]="dropEnd(entry.column) ? '' : null"
            >
              @if (entry.cards.length > 0) {
                <ol class="block-kanban-board__cards">
                  @for (item of entry.cards; track item.card.id; let index = $index) {
                    <li
                      class="block-kanban-board__item"
                      [attr.data-kanban-card]="item.card.id"
                      [attr.draggable]="canDrag() ? 'true' : null"
                      [attr.data-dragging]="dragging() === item.card.id ? '' : null"
                      [attr.data-drop-before]="
                        drop()?.columnId === entry.column.id && drop()?.before === index ? '' : null
                      "
                      (dragstart)="onDragStart($event, item.card.id)"
                      (dragend)="endDrag()"
                    >
                      <div uioCard [padding]="'sm'" class="block-kanban-board__card">
                        <div class="block-kanban-board__card-header">
                          @switch (cardLevel()) {
                            @case (1) {
                              <h1 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h1>
                            }
                            @case (2) {
                              <h2 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h2>
                            }
                            @case (3) {
                              <h3 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h3>
                            }
                            @case (5) {
                              <h5 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h5>
                            }
                            @case (6) {
                              <h6 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h6>
                            }
                            @default {
                              <h4 [class]="cardTitleClass">
                                <ng-container
                                  [ngTemplateOutlet]="cardTitle"
                                  [ngTemplateOutletContext]="{ $implicit: item }"
                                />
                              </h4>
                            }
                          }
                          @if (item.within.length + item.across.length > 0) {
                            <button
                              uioButton
                              uioMenuTrigger
                              [menu]="moveMenu"
                              [intent]="'ghost'"
                              [size]="'sm'"
                              [icon]="grip"
                              [attr.aria-label]="item.moveLabel"
                              [attr.aria-describedby]="dragWords() ? dragId : null"
                              class="block-kanban-board__move"
                              [attr.data-kanban-move]="item.card.id"
                            ></button>
                            <uio-menu
                              #moveMenu="uioMenu"
                              lazy
                              [align]="'end'"
                              (select)="chooseMove(item, $event)"
                            >
                              @if (moveMenu.open()) {
                                @for (move of item.within; track move.value) {
                                  <div uioMenuItem [value]="move.value">{{ move.label }}</div>
                                }
                                @if (item.within.length > 0 && item.across.length > 0) {
                                  <div uioMenuSeparator></div>
                                }
                                @for (move of item.across; track move.value) {
                                  <div uioMenuItem [value]="move.value">{{ move.label }}</div>
                                }
                              }
                            </uio-menu>
                          }
                        </div>
                        @if (item.card.description != null) {
                          <p class="block-kanban-board__card-description text-default-body-small">
                            {{ item.card.description }}
                          </p>
                        }
                        @if ((item.card.tags ?? []).length > 0) {
                          <ul class="block-kanban-board__tags">
                            @for (tag of item.card.tags; track tag.id ?? tag.label + $index) {
                              <li>
                                <span
                                  uioTag
                                  [size]="'sm'"
                                  [appearance]="'subtle'"
                                  [variant]="tag.tone ?? 'neutral'"
                                  >{{ tag.label }}</span
                                >
                              </li>
                            }
                          </ul>
                        }
                        @if (cardContent(); as slot) {
                          <div class="block-kanban-board__card-content">
                            <ng-container
                              [ngTemplateOutlet]="slot.template"
                              [ngTemplateOutletContext]="item.context"
                            />
                          </div>
                        }
                        @if (item.card.meta != null || item.avatars.length > 0) {
                          <div class="block-kanban-board__card-footer">
                            @if (item.card.meta != null) {
                              <p class="block-kanban-board__meta text-default-body-small">
                                {{ item.card.meta }}
                              </p>
                            }
                            @if (item.avatars.length > 0) {
                              <div
                                uioAvatarGroup
                                [size]="'xs'"
                                [max]="3"
                                [items]="item.avatars"
                              ></div>
                            }
                          </div>
                        }
                      </div>
                    </li>
                  }
                </ol>
              } @else {
                <div class="block-kanban-board__empty text-default-body-small">
                  @if (emptyColumn(); as slot) {
                    <ng-container
                      [ngTemplateOutlet]="slot.template"
                      [ngTemplateOutletContext]="entry.context"
                    />
                  }
                </div>
              }
            </div>
            @if (columnFooter(); as slot) {
              <div class="block-kanban-board__column-footer">
                <ng-container
                  [ngTemplateOutlet]="slot.template"
                  [ngTemplateOutletContext]="entry.context"
                />
              </div>
            }
          </section>
        </li>
      }
    </ul>
    @if (dragWords()) {
      <p [id]="dragId" class="block-kanban-board__hidden">{{ dragLabel() }}</p>
    }
    <p class="block-kanban-board__status" role="status">{{ announcement() }}</p>

    <!-- A card's title: a link, a button, or its text. -->
    <ng-template #cardTitle let-item>
      @if (item.link; as link) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: link.link }"
          [ngTemplateOutletInjector]="link.injector"
        />
      } @else if (activatable()) {
        <button
          uioButton
          [intent]="'link-neutral'"
          class="block-kanban-board__card-link"
          (click)="cardActivate.emit(item.card.id)"
        >
          {{ item.card.title }}
        </button>
      } @else {
        {{ item.card.title }}
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioKanbanBoard {
  /** The board's title, an `<h2>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** The title's heading level; each column's title is one below it, each card's one below that. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** A line under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The columns, each with its cards in order. The board never changes them: answer `(cardMove)`. */
  readonly columns = input.required<readonly KanbanBoardColumn[]>();
  /**
   * Whether a card without an `href` has a button for a title, which emits
   * `(cardActivate)`. Defaults to false: the title is text.
   */
  readonly activatable = input(false, { transform: booleanAttribute });
  /** Names a card's Move button. `{title}` is the card's title. Defaults to "Move {title}". */
  readonly moveLabel = input<string>(KANBAN_BOARD_LABELS.move);
  /** A Move menu item for another column. `{column}` is its title. Defaults to "Move to {column}". */
  readonly moveToLabel = input<string>(KANBAN_BOARD_LABELS.moveTo);
  /** The Move menu item one place up. Defaults to "Move up". */
  readonly moveUpLabel = input<string>(KANBAN_BOARD_LABELS.moveUp);
  /** The Move menu item one place down. Defaults to "Move down". */
  readonly moveDownLabel = input<string>(KANBAN_BOARD_LABELS.moveDown);
  /** A column's count in words, read with its title. `{count}` is the count as drawn. Defaults to "Cards: {count}". */
  readonly cardCountLabel = input<string>(KANBAN_BOARD_LABELS.cardCount);
  /** A column's count with a limit, as drawn. `{count}` and `{limit}`. Defaults to "{count} of {limit}". */
  readonly limitLabel = input<string>(KANBAN_BOARD_LABELS.limit);
  /**
   * Said once a move has landed in your columns: `{title}`, `{column}`,
   * `{position}` and `{count}`. Defaults to "{title} moved to {column},
   * position {position} of {count}".
   */
  readonly movedLabel = input<string>(KANBAN_BOARD_LABELS.moved);
  /** Words that describe each Move button while cards can be dragged, such as "Or drag the card". */
  readonly dragLabel = input<string | undefined>(undefined);
  /** Whether a card can be dragged with a mouse. Defaults to true. */
  readonly draggable = input(true, { transform: booleanAttribute });
  /** No Move menus and nothing draggable. Defaults to false. */
  readonly readOnly = input(false, { transform: booleanAttribute });

  /** A card was moved, from its Move menu or by a drop: apply it to `columns`. */
  readonly cardMove = output<KanbanBoardMove>();
  /** An `activatable` card's title, or a card's link, was pressed: the card's id. */
  readonly cardActivate = output<string>();

  protected readonly actions = contentChild(UioKanbanBoardActions);
  protected readonly emptyColumn = contentChild(UioKanbanBoardEmptyColumn);
  protected readonly cardContent = contentChild(UioKanbanBoardCardContent);
  protected readonly columnActions = contentChild(UioKanbanBoardColumnActions);
  protected readonly columnFooter = contentChild(UioKanbanBoardColumnFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly board = viewChild.required<ElementRef<HTMLUListElement>>("board");

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly base = `block:${nextMachineId()}:`;
  protected readonly titleId = `${this.base}title`;
  protected readonly dragId = `${this.base}drag`;
  protected readonly titleClass = "block-kanban-board__title text-strong-heading-small";
  protected readonly columnTitleClass = "block-kanban-board__column-title text-strong-body-medium";
  protected readonly cardTitleClass = "block-kanban-board__card-title text-emphasis-body-medium";
  protected readonly grip = glyph("grip");

  protected readonly canDrag = computed(() => this.draggable() && !this.readOnly());
  protected readonly dragWords = computed(() => this.canDrag() && this.dragLabel() != null);
  protected readonly columnLevel = computed(() => blockHeadingLevelBelow(this.headingLevel()));
  protected readonly cardLevel = computed(() => blockHeadingLevelBelow(this.columnLevel()));
  protected readonly hostClass = computed(() =>
    blockKanbanBoardStyles({ readOnly: this.readOnly() }),
  );

  /** Each column and its cards; a card's link is kept by the card's id, as it is tracked. */
  protected readonly columnEntries = blockLinkList<ColumnEntry[]>(this.injector, (entry) => {
    const columns = this.columns();
    const readOnly = this.readOnly();
    const activatable = this.activatable();
    const labels = {
      moveToLabel: this.moveToLabel(),
      moveUpLabel: this.moveUpLabel(),
      moveDownLabel: this.moveDownLabel(),
    };
    const moveLabel = this.moveLabel();
    const countLabels = { cardCountLabel: this.cardCountLabel(), limitLabel: this.limitLabel() };
    return columns.map((column, columnIndex) => ({
      column,
      titleId: `${this.base}c${columnIndex}`,
      countId: `${this.base}n${columnIndex}`,
      count: kanbanColumnCount(column, countLabels),
      context: { $implicit: column },
      cards: column.cards.map((card) => {
        const targets = readOnly ? [] : kanbanMoveTargets(columns, card.id);
        const items = targets.map((target) => ({
          value: target.kind === "column" ? `column:${target.columnId}` : target.kind,
          label: kanbanMoveTargetLabel(target, labels),
          target,
        }));
        const activate = activatable ? () => this.cardActivate.emit(card.id) : undefined;
        return {
          card,
          link:
            card.href != null
              ? entry(
                  card.id,
                  { label: card.title, href: card.href, onClick: activate },
                  { className: "block-kanban-board__card-link" },
                )
              : undefined,
          moveLabel: blockLabel(moveLabel, { title: card.title }),
          within: items.filter((item) => item.target.kind !== "column"),
          across: items.filter((item) => item.target.kind === "column"),
          avatars: (card.assignees ?? []).map((person) => ({
            name: person.name,
            src: person.avatar,
          })),
          context: { $implicit: card, column },
        };
      }),
    }));
  });

  /** What the live region says: empty until a move has landed. */
  protected readonly announcement = signal("");
  /** A move waiting for the caller's columns. */
  private pending: { cardId: string; toColumnId: string } | null = null;

  protected readonly dragging = signal<string | null>(null);
  protected readonly drop = signal<Drop | null>(null);

  constructor() {
    // Once the caller's columns have the card where it was sent, it is
    // announced, and focus goes to its Move button wherever it now is.
    afterRenderEffect(() => {
      const columns = this.columns();
      const movedLabel = this.movedLabel();
      untracked(() => {
        const move = this.pending;
        if (move == null) return;
        this.pending = null;
        const landed = columns
          .find((column) => column.id === move.toColumnId)
          ?.cards.some((card) => card.id === move.cardId);
        if (!landed) return;
        this.announcement.set(formatKanbanMoved(movedLabel, columns, move.cardId) ?? "");
        const button = [
          ...this.board().nativeElement.querySelectorAll<HTMLElement>("[data-kanban-move]"),
        ].find((el) => el.dataset["kanbanMove"] === move.cardId);
        button?.focus();
      });
    });
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected chooseMove(item: CardEntry, value: string): void {
    const move = [...item.within, ...item.across].find((entry) => entry.value === value);
    if (move) this.moveTo(item.card.id, move.target.columnId, move.target.toIndex);
  }

  private moveTo(cardId: string, toColumnId: string, toIndex: number): void {
    const result = kanbanMove(this.columns(), cardId, toColumnId, toIndex);
    if (result == null) return;
    this.pending = { cardId: result.move.cardId, toColumnId: result.move.toColumnId };
    this.cardMove.emit(result.move);
  }

  // ── Dragging ──

  protected dropEnd(column: KanbanBoardColumn): boolean {
    const target = this.drop();
    return (
      target != null &&
      target.columnId === column.id &&
      column.cards.length > 0 &&
      target.before >= column.cards.length
    );
  }

  protected onDragStart(event: DragEvent, cardId: string): void {
    if (!this.canDrag()) return;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", cardId);
    }
    this.dragging.set(cardId);
  }

  protected endDrag(): void {
    if (!this.canDrag()) return;
    this.dragging.set(null);
    this.drop.set(null);
  }

  /** The drop a pointer over `column` makes, or null when it would leave the card where it is. */
  private dropAt(event: DragEvent, column: KanbanBoardColumn): Drop | null {
    const dragging = this.dragging();
    if (dragging == null) return null;
    const section = event.currentTarget as HTMLElement;
    const middles = [...section.querySelectorAll<HTMLElement>("[data-kanban-card]")].map((item) => {
      const box = item.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    const before = kanbanDropBefore(middles, event.clientY);
    const columns = this.columns();
    const toIndex = kanbanDropIndex(columns, dragging, column.id, before);
    return kanbanMove(columns, dragging, column.id, toIndex)
      ? { columnId: column.id, before }
      : null;
  }

  protected onDragOver(event: DragEvent, column: KanbanBoardColumn): void {
    if (!this.canDrag() || this.dragging() == null) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    const next = this.dropAt(event, column);
    const now = this.drop();
    if (next?.columnId !== now?.columnId || next?.before !== now?.before) this.drop.set(next);
  }

  protected onDragLeave(event: DragEvent, column: KanbanBoardColumn): void {
    if (!this.canDrag()) return;
    const section = event.currentTarget as HTMLElement;
    if (section.contains(event.relatedTarget as Node | null)) return;
    if (this.drop()?.columnId === column.id) this.drop.set(null);
  }

  protected onDrop(event: DragEvent, column: KanbanBoardColumn): void {
    const cardId = this.dragging();
    if (!this.canDrag() || cardId == null) return;
    event.preventDefault();
    const at = this.dropAt(event, column);
    this.endDrag();
    if (at != null) {
      this.moveTo(cardId, column.id, kanbanDropIndex(this.columns(), cardId, column.id, at.before));
    }
  }
}

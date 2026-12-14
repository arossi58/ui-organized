/**
 * KanbanBoard: columns of cards, moved between and within columns from a
 * "Move" menu on each card or by dragging.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/kanban-board.css`.
 *
 * The board is controlled: it never reorders its own copy of the columns.
 * Both ways of moving a card report the same `BlockKanbanMove`, made here by
 * `kanbanMove`, and what is drawn changes only when the caller passes the new
 * columns back (which `kanbanMove` also returns, for a caller that wants them).
 */
import { cva, type VariantProps } from "class-variance-authority";
import { formatCartLabel } from "./cart.js";
import type { BlockKanbanCardData, BlockKanbanColumnData, BlockKanbanMove } from "./collab.js";

/**
 * A KanbanBoard's root: whether cards can be moved at all (`readOnly` draws
 * no Move menus and nothing is draggable).
 *
 * Not a section band, so it carries no section classes.
 */
export const blockKanbanBoardStyles = cva("block-kanban-board", {
  variants: {
    readOnly: { true: "block-kanban-board--read-only", false: "" },
  },
  defaultVariants: { readOnly: false },
});

export type BlockKanbanBoardVariants = VariantProps<typeof blockKanbanBoardStyles>;

/** The English defaults of a KanbanBoard's screen-reader strings. */
export const KANBAN_BOARD_LABELS = {
  /** Names a card's Move menu button. `{title}` is the card's title. */
  move: "Move {title}",
  /** A Move menu item for another column. `{column}` is that column's title. */
  moveTo: "Move to {column}",
  /** The Move menu item that moves a card one place up its column. */
  moveUp: "Move up",
  /** The Move menu item that moves a card one place down its column. */
  moveDown: "Move down",
  /** A column's count in words, read with its title. `{count}` is the count as drawn. */
  cardCount: "Cards: {count}",
  /** A column's count when it has a limit, as drawn. `{count}` and `{limit}` are numbers. */
  limit: "{count} of {limit}",
  /**
   * Announced after a move, once the caller's columns have it.
   * `{title}`, `{column}`, `{position}` (from 1) and `{count}` (the column's cards).
   */
  moved: "{title} moved to {column}, position {position} of {count}",
} as const;

/** Where a card is: its column, that column's place on the board, and its own place in the column. */
export interface BlockKanbanCardLocation {
  column: BlockKanbanColumnData;
  columnIndex: number;
  card: BlockKanbanCardData;
  index: number;
}

/** Find a card by id, or `null` when no column holds it. */
export function kanbanFindCard(
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
): BlockKanbanCardLocation | null {
  for (let columnIndex = 0; columnIndex < columns.length; columnIndex++) {
    const column = columns[columnIndex]!;
    const index = column.cards.findIndex((card) => card.id === cardId);
    if (index !== -1) return { column, columnIndex, card: column.cards[index]!, index };
  }
  return null;
}

/**
 * Move a card: the move to report, and the columns as they are after it (new
 * arrays for the two columns it touches; every other column and card as
 * given).
 *
 * `toIndex` is the card's place in `toColumnId` after the move, clamped to the
 * places there are. `null` when the card or the column doesn't exist, or the
 * card would end where it is.
 */
export function kanbanMove(
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
  toColumnId: string,
  toIndex: number,
): { move: BlockKanbanMove; columns: BlockKanbanColumnData[] } | null {
  const from = kanbanFindCard(columns, cardId);
  const toColumnIndex = columns.findIndex((column) => column.id === toColumnId);
  if (from == null || toColumnIndex === -1) return null;

  const same = from.columnIndex === toColumnIndex;
  // The places the destination has once the card has left its own column.
  const room = columns[toColumnIndex]!.cards.length - (same ? 1 : 0);
  const index = Math.max(0, Math.min(Number.isFinite(toIndex) ? Math.trunc(toIndex) : room, room));
  if (same && index === from.index) return null;

  const next = columns.slice();
  const without = from.column.cards.filter((card) => card.id !== cardId);
  next[from.columnIndex] = { ...from.column, cards: without };
  const target = next[toColumnIndex]!;
  const cards = same ? without.slice() : target.cards.slice();
  cards.splice(index, 0, from.card);
  next[toColumnIndex] = { ...target, cards };

  return {
    move: { cardId, fromColumnId: from.column.id, toColumnId, toIndex: index },
    columns: next,
  };
}

/**
 * The `toIndex` for a card dropped before the card at `beforeIndex` of
 * `toColumnId` as it is drawn now (its length for the end). Within the card's
 * own column, a place below it counts one less once it has left.
 */
export function kanbanDropIndex(
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
  toColumnId: string,
  beforeIndex: number,
): number {
  const from = kanbanFindCard(columns, cardId);
  if (from != null && from.column.id === toColumnId && beforeIndex > from.index) {
    return beforeIndex - 1;
  }
  return beforeIndex;
}

/** One entry of a card's Move menu. */
export type BlockKanbanMoveTarget =
  | { kind: "up" | "down"; columnId: string; toIndex: number }
  | { kind: "column"; columnId: string; title: string; toIndex: number };

/**
 * What a card's Move menu offers, in order: Move up (unless it is first),
 * Move down (unless it is last), then every other column, where the card goes
 * to the end. Empty for a card no column holds.
 */
export function kanbanMoveTargets(
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
): BlockKanbanMoveTarget[] {
  const from = kanbanFindCard(columns, cardId);
  if (from == null) return [];
  const targets: BlockKanbanMoveTarget[] = [];
  if (from.index > 0)
    targets.push({ kind: "up", columnId: from.column.id, toIndex: from.index - 1 });
  if (from.index < from.column.cards.length - 1) {
    targets.push({ kind: "down", columnId: from.column.id, toIndex: from.index + 1 });
  }
  for (const column of columns) {
    if (column.id === from.column.id) continue;
    targets.push({
      kind: "column",
      columnId: column.id,
      title: column.title,
      toIndex: column.cards.length,
    });
  }
  return targets;
}

/** A card's place in its column, from 1, with the column's count. `null` when no column holds it. */
export function kanbanCardPosition(
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
): { columnId: string; column: string; position: number; count: number } | null {
  const at = kanbanFindCard(columns, cardId);
  if (at == null) return null;
  return {
    columnId: at.column.id,
    column: at.column.title,
    position: at.index + 1,
    count: at.column.cards.length,
  };
}

/** Whether a column holds more cards than its `limit`. Never without one. */
export function kanbanOverLimit(column: Pick<BlockKanbanColumnData, "cards" | "limit">): boolean {
  return column.limit != null && column.cards.length > column.limit;
}

/**
 * A column's count as drawn, and the same in words: the number alone, or
 * `limitLabel` with `{count}` and `{limit}` when the column has a limit; the
 * words are `cardCountLabel` with `{count}` the drawn count.
 */
export function kanbanColumnCount(
  column: Pick<BlockKanbanColumnData, "cards" | "limit">,
  labels: { cardCountLabel?: string; limitLabel?: string } = {},
): { text: string; label: string; overLimit: boolean } {
  const count = column.cards.length;
  const text =
    column.limit != null
      ? formatCartLabel(labels.limitLabel ?? KANBAN_BOARD_LABELS.limit, {
          count,
          limit: column.limit,
        })
      : String(count);
  return {
    text,
    label: formatCartLabel(labels.cardCountLabel ?? KANBAN_BOARD_LABELS.cardCount, { count: text }),
    overLimit: kanbanOverLimit(column),
  };
}

/**
 * What is announced once a moved card is where the columns say: `template`
 * with the card's `{title}`, its `{column}`, its `{position}` there (from 1)
 * and that column's `{count}`. `null` when no column holds the card.
 */
export function formatKanbanMoved(
  template: string,
  columns: readonly BlockKanbanColumnData[],
  cardId: string,
): string | null {
  const at = kanbanFindCard(columns, cardId);
  if (at == null) return null;
  return formatCartLabel(template, {
    title: at.card.title,
    column: at.column.title,
    position: at.index + 1,
    count: at.column.cards.length,
  });
}

/** A Move menu item's text: Move up, Move down, or `moveToLabel` with the column's title. */
export function kanbanMoveTargetLabel(
  target: BlockKanbanMoveTarget,
  labels: { moveToLabel?: string; moveUpLabel?: string; moveDownLabel?: string } = {},
): string {
  if (target.kind !== "column") {
    return target.kind === "up"
      ? (labels.moveUpLabel ?? KANBAN_BOARD_LABELS.moveUp)
      : (labels.moveDownLabel ?? KANBAN_BOARD_LABELS.moveDown);
  }
  return formatCartLabel(labels.moveToLabel ?? KANBAN_BOARD_LABELS.moveTo, {
    column: target.title,
  });
}

/**
 * Where a dragged card would land in a column, from the pointer: before the
 * first card whose middle is below `y`, or at the end. `middles` are the
 * drawn cards' vertical middles, top to bottom.
 */
export function kanbanDropBefore(middles: readonly number[], y: number): number {
  const index = middles.findIndex((middle) => y < middle);
  return index === -1 ? middles.length : index;
}

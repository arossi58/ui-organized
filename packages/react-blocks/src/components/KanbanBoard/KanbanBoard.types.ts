import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockKanbanTagData,
} from "@ui-organized/blocks-core";
import type { RenderLink } from "../../types.js";

/** One card on a KanbanBoard: blocks-core's shape, with every text field a string. */
export type KanbanBoardCard = BlockKanbanCardData;

/** A short label on a card. Give it an `id` when two of a card's tags could share a label. */
export type KanbanBoardTag = BlockKanbanTagData;

/** One column of a KanbanBoard, with its cards in order. */
export type KanbanBoardColumn = BlockKanbanColumnData;

/** What a KanbanBoard reports when a card is moved. */
export type KanbanBoardMove = BlockKanbanMove;

export interface KanbanBoardProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "draggable"> {
  /** The board's name, as a heading at `headingLevel`. It also names the board, unless `aria-label` or `aria-labelledby` does. */
  title: ReactNode;
  /** The title's heading level. Columns are a level below it, and cards a level below them. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons at the end of the header, such as a filter or "New card". */
  actions?: ReactNode;
  /**
   * The columns and their cards, in order. The board never reorders its own
   * copy: a move is reported through `onCardMove`, and drawn once these change.
   */
  columns: KanbanBoardColumn[];
  /**
   * Runs when the reader moves a card, from its Move menu or by dragging it.
   * Apply it to your columns, with blocks-core's `kanbanMove(columns,
   * move.cardId, move.toColumnId, move.toIndex).columns` if you like.
   */
  onCardMove?: (move: KanbanBoardMove) => void;
  /** Makes a card's title a button that reports the card's id. A card with an `href` is a link, and reports it too. */
  onCardActivate?: (id: string) => void;
  /** Extra content inside a card, under its tags: a checklist's progress, an image. */
  cardContent?: (card: KanbanBoardCard, column: KanbanBoardColumn) => ReactNode;
  /** Buttons at the end of a column's header, such as "Add a card". */
  columnActions?: (column: KanbanBoardColumn) => ReactNode;
  /** Under a column's cards, such as an "Add a card" button. */
  columnFooter?: (column: KanbanBoardColumn) => ReactNode;
  /** What a column with no cards shows. Its dashed box is drawn either way, as the place to drop a card. */
  emptyColumn?: ReactNode;
  /** Names a card's Move menu button. `{title}` is the card's title. Defaults to "Move {title}". */
  moveLabel?: string;
  /** A Move menu item for another column. `{column}` is its title. Defaults to "Move to {column}". */
  moveToLabel?: string;
  /** Defaults to "Move up". */
  moveUpLabel?: string;
  /** Defaults to "Move down". */
  moveDownLabel?: string;
  /** A column's count in words, read with its title. `{count}` is the count as drawn. Defaults to "Cards: {count}". */
  cardCountLabel?: string;
  /** A column's count when it has a `limit`, as drawn. Defaults to "{count} of {limit}". */
  limitLabel?: string;
  /**
   * Announced once a moved card is where the columns say. `{title}`,
   * `{column}`, `{position}` and `{count}`. Defaults to "{title} moved to
   * {column}, position {position} of {count}".
   */
  movedLabel?: string;
  /** Describes each Move button while cards can be dragged, such as "Or drag the card to another column". */
  dragLabel?: string;
  /** Lets cards be dragged with a mouse. The Move menu is there either way. Defaults to true. */
  draggable?: boolean;
  /** Draws no Move menus, and nothing can be dragged. Defaults to false. */
  readOnly?: boolean;
  /** How a card's `href` is rendered: your router's link. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

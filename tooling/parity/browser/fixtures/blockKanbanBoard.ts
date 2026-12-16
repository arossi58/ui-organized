/**
 * The cases KanbanBoard is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title`, `description`, every `*Label`, and the
 * columns and cards as blocks-core's `BlockKanbanColumnData` and
 * `BlockKanbanCardData`, as they are. A router link is not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it. `as` stands for React's `render`, as in `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. KanbanBoard has two: `actions` (the header's) and
 * `emptyColumn` (drawn in every column with no cards, once per column).
 *
 * ── The three per-item slots ────────────────────────────────────────────────
 *
 * `cardContent` (per card), `columnActions` and `columnFooter` (per column)
 * are React render functions and each port's per-item slot. A case gives each
 * as a record of id to text, such as `cardContent: { board: "Checklist" }`.
 * When the record is there, the fixture passes the block its slot, and the
 * slot renders `<div class="parity-slot" data-slot="card-content">text</div>`
 * (`column-actions`, `column-footer`) for the ids in the record and nothing
 * for the rest. The block draws the slot's wrapper on every card or column
 * whenever the slot is given, empty where it rendered nothing, because a
 * port's slot can't tell the block whether it did. Without the record the
 * fixture passes no slot at all, and no wrapper is drawn.
 *
 * ── Three props that are the fixture's, not the block's ─────────────────────
 *
 *  - `held: true` plays the caller. The fixture holds `columns` in state,
 *    starting from the case's, and on `onCardMove(move)` replaces them with
 *    blocks-core's `kanbanMove(columns, move.cardId, move.toColumnId,
 *    move.toIndex).columns`. Without `held` it passes `columns` straight
 *    through and listens to nothing, so a move changes nothing drawn.
 *  - `activatable: true` passes an `onCardActivate` that does nothing, so a
 *    card without an `href` has a button for a title.
 *  - `cardContent`, `columnActions`, `columnFooter`: see above.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Every default (`headingLevel` 2, `draggable` true, `readOnly` false, the
 * seven `*Label` defaults in blocks-core's `KANBAN_BOARD_LABELS`). A card's
 * Move button is the library Button (`intent="ghost"`, `size="sm"`, the system
 * `grip` glyph, `data-kanban-move="<card id>"`) as the library Menu's trigger,
 * and the menu's content is rendered only while it is open, its items the
 * library MenuItem with `value` `up`, `down` or `column:<id>` and a
 * MenuSeparator between the two groups. See `port-notes/KanbanBoard.md`.
 */
import type { BlockKanbanColumnData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `emptyColumn`. `held`, `activatable` and the three records: see above. */
export type KanbanBoardCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  description?: string;
  columns: BlockKanbanColumnData[];
  moveLabel?: string;
  moveToLabel?: string;
  moveUpLabel?: string;
  moveDownLabel?: string;
  cardCountLabel?: string;
  limitLabel?: string;
  movedLabel?: string;
  dragLabel?: string;
  draggable?: boolean;
  readOnly?: boolean;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
  held?: boolean;
  activatable?: boolean;
  cardContent?: Record<string, string>;
  columnActions?: Record<string, string>;
  columnFooter?: Record<string, string>;
};

/** Three columns: a full one, one with a limit, and an empty one. */
export const KANBAN_COLUMNS: BlockKanbanColumnData[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "brief",
        title: "Write the brief",
        description: "One page.",
        tags: [{ label: "Docs", tone: "info" }, { label: "Small" }],
        meta: "Due 3 March",
        assignees: [{ name: "Vinny Rossi" }, { name: "Angie Bonpensiero" }],
      },
      { id: "venue", title: "Pick a venue" },
      { id: "dates", title: "Set the dates", meta: "Due 9 March" },
    ],
  },
  {
    id: "doing",
    title: "Doing",
    limit: 2,
    cards: [
      {
        id: "travel",
        title: "Book travel",
        tags: [{ label: "Urgent", tone: "error" }],
        assignees: [
          { name: "Sal Bonpensiero" },
          { name: "Vinny Rossi" },
          { name: "Angie Bonpensiero" },
          { name: "Phil Leotardo" },
        ],
      },
    ],
  },
  { id: "done", title: "Done", cards: [] },
];

const BASE = { title: "Launch", columns: KANBAN_COLUMNS };

/** The same board with every card a link. */
const LINKED = KANBAN_COLUMNS.map((column) => ({
  ...column,
  cards: column.cards.map((card) => ({ ...card, href: `/cards/${card.id}` })),
}));

/** The board with "Doing" past its limit. */
const OVER = KANBAN_COLUMNS.map((column) =>
  column.id === "doing"
    ? { ...column, cards: [...column.cards, { id: "visa", title: "Apply for visas" }] }
    : column,
);

export const KANBAN_BOARD_CASES: BlockCase<KanbanBoardCaseProps>[] = [
  // A <section> named by its h2: a <ul> of columns, each a <section> of an <ol> of Cards.
  { name: "default", props: BASE },
  { name: "headingLevel/4", props: { ...BASE, headingLevel: 4 } },
  // Past h6 the column and card headings stay at h6.
  { name: "headingLevel/6", props: { ...BASE, headingLevel: 6 } },
  { name: "description", props: { ...BASE, description: "What the team is working on." } },
  { name: "actions", props: { ...BASE, slots: { actions: "New card" } } },
  // Drawn in each column that has no cards.
  {
    name: "emptyColumn",
    props: {
      ...BASE,
      columns: [...KANBAN_COLUMNS, { id: "later", title: "Later", cards: [] }],
      slots: { emptyColumn: "No cards" },
    },
  },
  // The count drawn as "3 of 2" and a caution Tag, the column marked data-over-limit.
  { name: "over limit", props: { ...BASE, columns: OVER } },
  {
    name: "labels",
    props: {
      ...BASE,
      columns: OVER,
      moveLabel: "Shift {title}",
      cardCountLabel: "{count} cards",
      limitLabel: "{count}/{limit}",
    },
  },
  // The words are a hidden paragraph after the board, describing every Move button.
  { name: "dragLabel", props: { ...BASE, dragLabel: "Or drag the card to another column." } },
  // Not draggable: Move buttons, but no draggable attribute and no drag words.
  {
    name: "draggable/false",
    props: { ...BASE, draggable: false, dragLabel: "Or drag the card to another column." },
  },
  // No Move buttons, nothing draggable, the root's read-only modifier.
  {
    name: "readOnly",
    props: { ...BASE, readOnly: true, dragLabel: "Or drag the card to another column." },
  },
  // Each card's title an <a> through the library Button (link-neutral).
  { name: "links", props: { ...BASE, columns: LINKED } },
  // A card with neither an href nor a listener is text; with the listener, a button.
  { name: "activatable", props: { ...BASE, activatable: true } },
  {
    name: "per-item slots",
    props: {
      ...BASE,
      cardContent: { brief: "Checklist: 2 of 5" },
      columnActions: { todo: "Add a card", doing: "Add a card" },
      columnFooter: { todo: "3 this week" },
    },
  },
  // One column holding one card: the card can't move, so it has no Move button.
  {
    name: "nowhere to move",
    props: { ...BASE, columns: [{ id: "todo", title: "To do", cards: [{ id: "a", title: "A" }] }] },
  },
  // No columns: an empty list.
  { name: "no columns", props: { ...BASE, columns: [] } },
  {
    name: "everything",
    props: {
      ...BASE,
      columns: OVER,
      description: "What the team is working on.",
      dragLabel: "Or drag the card to another column.",
      activatable: true,
      cardContent: { brief: "Checklist: 2 of 5" },
      columnActions: { todo: "Add a card", doing: "Add a card", done: "Add a card" },
      slots: { actions: "New card", emptyColumn: "No cards" },
    },
  },
  { name: "as/div", props: { ...BASE, as: "div" } },
  // Named by aria-label: the title no longer names the board.
  { name: "aria-label", props: { ...BASE, "aria-label": "Launch board" } },
  // The caller's part, for the scenarios that move a card.
  { name: "held", props: { ...BASE, held: true, slots: { emptyColumn: "No cards" } } },
];

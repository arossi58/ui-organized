import type { UsageGuide } from "../types.js";

export const kanbanBoardUsage: UsageGuide = {
  slug: "kanban-board",
  codeName: "KanbanBoard",
  summary:
    "Columns of cards that a reader moves between and within columns, from a Move menu on each card or by dragging it with a mouse. You hold the columns; the board reports each move for you to apply.",
  useWhen: [
    "Work moves through a few stages, and a reader should see every stage at once.",
    "Readers reorder or reassign items themselves, and the order means something.",
    "A team shares one view of what is waiting, in progress and finished.",
  ],
  avoid: [
    {
      text: "Items with many fields to compare, sort or filter.",
      instead: ["data-table"],
    },
    {
      text: "One person's checklist with no stages between not done and done.",
      instead: ["todo-list"],
    },
    {
      text: "A fixed sequence of steps a reader goes through in order.",
      instead: ["steps"],
    },
  ],
  guidance: [
    {
      do: "Name each column for the state its cards are in, in a word or two.",
      dont: "Number the columns or name them for people, so a card's column says nothing about it.",
      example: "column-names",
    },
    {
      do: "Keep a card to its title, a few tags and who it belongs to.",
      dont: "Put a card's whole description on the board, so each column shows two cards and a scrollbar.",
      example: "short-cards",
    },
    {
      do: "Set a column's `limit` when there is a real limit, and let the warning show it was passed.",
      dont: "Refuse a move that passes it: the board warns and never refuses, so the team can decide.",
    },
    {
      do: "Apply each move to your own columns, with `kanbanMove` if you like, and save it from there.",
      dont: "Expect the board to move a card by itself: nothing changes until your new columns arrive.",
    },
  ],
  accessibility: [
    "Each card has a Move button named by its card, such as Move Fix the login, whose menu moves it up, down or to another column.",
    "The Move menu is the way to move a card by keyboard, screen reader or touch. Dragging is for a mouse only, and touch dragging is not supported.",
    "Once your columns have the move, a polite live region says where the card went, and focus stays on the card's Move button.",
    "Each column is a region named by its title and count, such as To do Cards: 3. Translate every word with the `*Label` props.",
  ],
  content: [
    "Write card titles as the thing to do, starting with a verb.",
    "Keep column titles short enough to fit beside their count.",
  ],
  related: [
    { slug: "data-table", when: "readers sort and filter rows rather than move cards." },
    { slug: "menu", when: "you need a menu of actions outside a board." },
    { slug: "card", when: "you want one card's surface without a board around it." },
  ],
};

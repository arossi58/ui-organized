import { KanbanBoard, type KanbanBoardColumn } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each board's title is an
// h3. The examples are read-only: the point is what the board says, and a Move
// menu that moves nothing would only distract.

const page = { padding: 16 };

const card = (id: string, title: string) => ({ id, title });

const named: KanbanBoardColumn[] = [
  { id: "todo", title: "To do", cards: [card("a", "Write the brief")] },
  { id: "doing", title: "Doing", cards: [card("b", "Pick a venue")] },
  { id: "done", title: "Done", cards: [card("c", "Set a date")] },
];

const short: KanbanBoardColumn[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "a",
        title: "Write the brief",
        tags: [{ label: "Docs", tone: "info" }],
        assignees: [{ name: "Vinny Rossi" }],
      },
      { id: "b", title: "Pick a venue", meta: "Due 14 March" },
    ],
  },
];

export const kanbanBoardExamples: UsageExampleSet = {
  "column-names": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <KanbanBoard title="Launch" headingLevel={3} readOnly columns={named} />
      </div>
    ),
    // Numbered columns: a card's column says nothing about where it is.
    Dont: () => (
      <div style={page}>
        <KanbanBoard
          title="Launch"
          headingLevel={3}
          readOnly
          columns={named.map((column, index) => ({ ...column, title: `Column ${index + 1}` }))}
        />
      </div>
    ),
  },

  "short-cards": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <KanbanBoard title="Launch" headingLevel={3} readOnly columns={short} />
      </div>
    ),
    // The whole description on the card: one card fills the column.
    Dont: () => (
      <div style={page}>
        <KanbanBoard
          title="Launch"
          headingLevel={3}
          readOnly
          columns={[
            {
              ...short[0]!,
              cards: [
                {
                  ...short[0]!.cards[0]!,
                  description:
                    "Cover the goals, who it is for, what is in and out of scope, the dates, the budget, the people to ask and every open question, with links to last year's notes and the survey results.",
                },
                short[0]!.cards[1]!,
              ],
            },
          ]}
        />
      </div>
    ),
  },
};

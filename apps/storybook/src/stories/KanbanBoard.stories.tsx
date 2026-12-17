import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Progress } from "@ui-organized/react";
import {
  KanbanBoard,
  Section,
  kanbanMove,
  type KanbanBoardColumn,
  type KanbanBoardProps,
} from "@ui-organized/react-blocks";

const COLUMNS: KanbanBoardColumn[] = [
  {
    id: "backlog",
    title: "Backlog",
    cards: [
      {
        id: "tokens",
        title: "Audit the spacing tokens",
        description: "List every value the blocks use that core doesn't.",
        tags: [{ label: "Tokens", tone: "info" }],
        assignees: [{ name: "Vinny Rossi" }],
      },
      {
        id: "icons",
        title: "Pick a glyph for Move",
        tags: [{ label: "Design" }],
        meta: "Due 14 March",
      },
    ],
  },
  {
    id: "doing",
    title: "In progress",
    limit: 2,
    cards: [
      {
        id: "board",
        title: "Build the board block",
        description: "Columns, cards, a Move menu and dragging.",
        tags: [
          { label: "Blocks", tone: "success" },
          { label: "Large", tone: "caution" },
        ],
        meta: "Due 10 March",
        assignees: [
          { name: "Angie Bonpensiero" },
          { name: "Sal Bonpensiero" },
          { name: "Vinny Rossi" },
        ],
      },
      {
        id: "docs",
        title: "Write the usage guide",
        assignees: [{ name: "Sal Bonpensiero" }],
      },
    ],
  },
  {
    id: "review",
    title: "In review",
    cards: [
      {
        id: "parity",
        title: "Parity cases for the board",
        tags: [{ label: "Tests", tone: "info" }],
        meta: "Opened 2 days ago",
      },
    ],
  },
  { id: "done", title: "Done", cards: [] },
];

/** A page's own padding around the board. */
const page = { padding: 32 };

/** Plays the caller: holds the columns and applies every move. */
function Held(props: Partial<KanbanBoardProps>) {
  const [columns, setColumns] = useState(props.columns ?? COLUMNS);
  return (
    <KanbanBoard
      title="Launch"
      {...props}
      columns={columns}
      onCardMove={(move) =>
        setColumns(
          (now) => kanbanMove(now, move.cardId, move.toColumnId, move.toIndex)?.columns ?? now,
        )
      }
    />
  );
}

const meta: Meta<typeof KanbanBoard> = {
  title: "Components/App Blocks/KanbanBoard",
  component: KanbanBoard,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Columns of cards that move between and within columns, from a menu or by drag.",
      },
    },
  },
  argTypes: {
    columns: { control: false },
    actions: { control: false },
    cardContent: { control: false },
    columnActions: { control: false },
    columnFooter: { control: false },
    emptyColumn: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof KanbanBoard>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Launch",
    description: "What the team is working on this sprint.",
    columns: COLUMNS,
    emptyColumn: "No cards",
    dragLabel: "Or drag the card to another column.",
    draggable: true,
    readOnly: false,
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/**
 * The story plays the caller and applies each move. Move a card from its Move
 * menu, or drag it with a mouse; a column past its limit draws its count as a
 * warning.
 */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <Held
        data-testid="kanban-default"
        description="What the team is working on this sprint."
        actions={<Button size="sm">New card</Button>}
        emptyColumn="No cards yet"
        dragLabel="Or drag the card to another column."
        columnActions={(column) => (
          <Button
            size="sm"
            intent="ghost"
            icon="plus"
            aria-label={`Add a card to ${column.title}`}
          />
        )}
      />
    </div>
  ),
};

/** Extra content in each card, and a footer under each column. */
export const CardContent: Story = {
  render: () => (
    <div style={page}>
      <Held
        data-testid="kanban-content"
        columns={COLUMNS.slice(0, 3)}
        cardContent={(card) =>
          card.id === "board" ? <Progress value={60} size="sm" label="Checklist: 3 of 5" /> : null
        }
        columnFooter={(column) => (
          <Button size="sm" intent="ghost" icon="plus">
            {column.id === "backlog" ? "Add a card" : "Add another card"}
          </Button>
        )}
      />
    </div>
  ),
};

/** Nothing moves: no Move menus, and nothing drags. Cards are links. */
export const ReadOnly: Story = {
  render: () => (
    <div style={page}>
      <KanbanBoard
        data-testid="kanban-read-only"
        title="Launch"
        readOnly
        columns={COLUMNS.map((column) => ({
          ...column,
          cards: column.cards.map((card) => ({ ...card, href: `#${card.id}` })),
        }))}
        emptyColumn="No cards"
      />
    </div>
  ),
};

/** In a narrow column: the columns scroll sideways inside the board, never the page. */
export const Narrow: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 390 }}>
      <Held data-testid="kanban-narrow" emptyColumn="No cards" />
    </div>
  ),
};

/** On an inverse band. */
export const Inverse: Story = {
  render: () => (
    <Section tone="inverse" padding="sm" width="full">
      <Held data-testid="kanban-inverse" emptyColumn="No cards" />
    </Section>
  ),
};

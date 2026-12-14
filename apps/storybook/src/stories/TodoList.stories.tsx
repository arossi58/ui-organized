import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import {
  Section,
  TodoList,
  type TodoListItem,
  type TodoListProps,
} from "@ui-organized/react-blocks";

const ITEMS: TodoListItem[] = [
  { id: "agenda", label: "Draft the agenda", completed: true },
  { id: "room", label: "Book the room", description: "Seats twelve, with a screen." },
  { id: "invites", label: "Send the invites" },
  { id: "notes", label: "Share last week's notes", completed: true },
  { id: "lunch", label: "Order lunch", description: "Due Thursday" },
];

const FILTERS = { all: "All", active: "Active", completed: "Done" };

/** A page's own padding, and the width a sidebar or a dashboard column might give the list. */
const page = { padding: 32, maxInlineSize: 560 };

/** Plays the caller: holds the tasks, applies every change and says what it did. */
function Held(props: Partial<TodoListProps>) {
  const [items, setItems] = useState(props.items ?? ITEMS);
  const [status, setStatus] = useState<string | undefined>();
  const label = (id: string) => items.find((item) => item.id === id)?.label ?? "Task";
  return (
    <TodoList
      title="Team meeting"
      add={{ label: "New task", placeholder: "Add a task", submitLabel: "Add" }}
      filterLabels={FILTERS}
      remainingLabel="Tasks left: {count}"
      clearCompletedLabel="Clear completed"
      onItemRemove={(id) => {
        setItems((now) => now.filter((item) => item.id !== id));
        setStatus(`${label(id)} removed`);
      }}
      {...props}
      items={items}
      statusLabel={status}
      onItemCheckedChange={(id, completed) => {
        setItems((now) => now.map((item) => (item.id === id ? { ...item, completed } : item)));
        setStatus(`${label(id)} ${completed ? "done" : "not done"}`);
      }}
      onItemAdd={(text) => {
        setItems((now) => [...now, { id: `task-${now.length + 1}-${text}`, label: text }]);
        setStatus(`${text} added`);
      }}
      onClearCompleted={() => {
        setItems((now) => now.filter((item) => !item.completed));
        setStatus("Completed tasks cleared");
      }}
    />
  );
}

const meta: Meta<typeof TodoList> = {
  title: "Components/App Blocks/TodoList",
  component: TodoList,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A list of tasks to tick off, with a field to add one and a filter.",
      },
    },
  },
  argTypes: {
    items: { control: false },
    actions: { control: false },
    empty: { control: false },
    emptyFiltered: { control: false },
    filter: { control: "inline-radio", options: ["all", "active", "completed"] },
  },
};

export default meta;
type Story = StoryObj<typeof TodoList>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Team meeting",
    description: "Before Friday's planning session.",
    items: ITEMS,
    add: { label: "New task", placeholder: "Add a task", submitLabel: "Add" },
    filterLabels: FILTERS,
    remainingLabel: "Tasks left: {count}",
    clearCompletedLabel: "Clear completed",
    emptyFiltered: "No tasks here.",
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** Every part: add, tick, filter, remove and clear. The story plays the caller. */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <Held
        data-testid="todo-default"
        description="Before Friday's planning session."
        emptyFiltered="No tasks here."
        empty={
          <EmptyState
            size="sm"
            headingLevel={3}
            title="Nothing to do"
            description="Add a task to get started."
          />
        }
      />
    </div>
  ),
};

/** Only a list to tick off: no field, no filter, no footer. */
export const Plain: Story = {
  render: () => (
    <div style={page}>
      <TodoList
        data-testid="todo-plain"
        title="Before you launch"
        headingLevel={3}
        items={ITEMS.slice(0, 3)}
        onItemCheckedChange={() => {}}
        actions={
          <Button size="sm" intent="ghost">
            Edit
          </Button>
        }
      />
    </div>
  ),
};

/** No tasks at all: the caller's empty state in place of the list. */
export const Empty: Story = {
  render: () => (
    <div style={page}>
      <Held
        data-testid="todo-empty"
        items={[]}
        empty={
          <EmptyState
            size="sm"
            headingLevel={3}
            title="Nothing to do"
            description="Add a task to get started."
          />
        }
      />
    </div>
  ),
};

/** In a narrow column: the filter takes the whole width. */
export const Narrow: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 340, padding: 16 }}>
      <Held data-testid="todo-narrow" emptyFiltered="No tasks here." />
    </div>
  ),
};

/** On an inverse band. */
export const Inverse: Story = {
  render: () => (
    <Section tone="inverse" padding="sm" width="sm">
      <Held data-testid="todo-inverse" emptyFiltered="No tasks here." />
    </Section>
  ),
};

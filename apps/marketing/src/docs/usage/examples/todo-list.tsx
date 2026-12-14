import { EmptyState } from "@ui-organized/react";
import { TodoList, type TodoListItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each list's title is an h3.
// Nothing is held: ticking reports a change no one applies, which is enough to
// show the arrangement.

const page = { padding: 16 };

const three: TodoListItem[] = [
  { id: "a", label: "Book the room", completed: true },
  { id: "b", label: "Send the invites" },
  { id: "c", label: "Order lunch" },
];

export const todoListExamples: UsageExampleSet = {
  controls: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <TodoList title="Before Friday" headingLevel={3} items={three} />
      </div>
    ),
    // A filter, a count and Clear completed over three tasks.
    Dont: () => (
      <div style={page}>
        <TodoList
          title="Before Friday"
          headingLevel={3}
          items={three}
          filterLabels={{ all: "All", active: "Active", completed: "Done" }}
          remainingLabel="Tasks left: {count}"
          clearCompletedLabel="Clear completed"
        />
      </div>
    ),
  },

  empty: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <TodoList
          title="Before Friday"
          headingLevel={3}
          items={[]}
          add={{ label: "New task", placeholder: "Add a task", submitLabel: "Add" }}
          empty={
            <EmptyState
              size="sm"
              headingLevel={4}
              title="Nothing to do yet"
              description="Add the first task above."
            />
          }
        />
      </div>
    ),
    // An empty box: nothing says whether the list is empty or failed to load.
    Dont: () => (
      <div style={page}>
        <TodoList
          title="Before Friday"
          headingLevel={3}
          items={[]}
          add={{ label: "New task", placeholder: "Add a task", submitLabel: "Add" }}
        />
      </div>
    ),
  },
};

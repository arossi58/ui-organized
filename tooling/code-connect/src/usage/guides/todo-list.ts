import type { UsageGuide } from "../types.js";

export const todoListUsage: UsageGuide = {
  slug: "todo-list",
  codeName: "TodoList",
  summary:
    "A list of tasks a reader ticks off, with an optional field to add one, a filter between all, active and done tasks, a count of what is left, and a button that clears the done ones. You hold the tasks; the list reports each change.",
  useWhen: [
    "A reader keeps a short list of their own tasks and ticks them off.",
    "A small set of things to do sits beside other content, such as a meeting's actions.",
    "Readers add tasks as they think of them, one line at a time.",
  ],
  avoid: [
    {
      text: "A fixed sequence of steps a reader goes through in order.",
      instead: ["steps"],
    },
    {
      text: "Work that moves through stages between not started and done.",
      instead: ["kanban-board"],
    },
    {
      text: "A few set-up steps a new person works through once, with progress.",
      instead: ["onboarding-checklist"],
    },
    {
      text: "Choosing options in a form, which are not tasks.",
      instead: ["checkbox"],
    },
  ],
  guidance: [
    {
      do: "Give the filter, the count and Clear completed only to a list long enough to need them.",
      dont: "Put a filter and a count over three tasks, so the controls outweigh the list.",
      example: "controls",
    },
    {
      do: "Pass an `empty` that says what the list is for, and `emptyFiltered` for a filter that shows nothing.",
      dont: "Leave an empty box, so the reader can't tell an empty list from one that failed to load.",
      example: "empty",
    },
    {
      do: "Write each task as a short action, starting with a verb.",
      dont: "Paste whole sentences of detail into a label, so every row wraps to three lines.",
    },
  ],
  accessibility: [
    "Each task is a checkbox labelled by its text. A done task is checked and struck through, never told by colour alone.",
    "Each remove button is named by its task. After a removal, focus moves to the next task, the one before it, or the empty state.",
    "After an add, the field clears and keeps focus for the next task. A label of only spaces is refused.",
    "The filter is a radio group named by `filterLabel`. Pass `statusLabel` to have a polite live region say what changed, such as Task added.",
  ],
  content: [
    "Write `remainingLabel` so it reads right for any number, such as Tasks left: {count}.",
    "Keep the filter's three labels short and parallel, such as All, Active and Done.",
  ],
  related: [
    { slug: "checkbox", when: "you need one checkbox in a form." },
    { slug: "segmented-control", when: "you filter a list of your own, outside a block." },
    { slug: "onboarding-checklist", when: "the steps are yours to set and people do them once." },
  ],
};

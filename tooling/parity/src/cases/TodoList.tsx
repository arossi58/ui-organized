import { useState, type ComponentType } from "react";
import { TodoList as RTodoList } from "@ui-organized/react-blocks";
import TodoListFixture from "../fixtures/TodoListFixture.svelte";
import VueTodoListFixture from "../fixtures/vue/TodoListFixture.vue";
// The remove button's trash glyph and the checkbox's check resolve through the stub icon set.
import "../fixtures/reactIcons.js";
import { TODO_LIST_CASES, type TodoListCaseProps } from "../../browser/fixtures/blockTodoList.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** React's fixture. `held` plays the caller and `removable` passes a listener: see blockTodoList.ts. */
function TodoListCase({ slots, as, held, removable, items, statusLabel, ...p }: TodoListCaseProps) {
  const [state, setState] = useState({ items, statusLabel });
  const shown = held ? state : { items, statusLabel };
  return (
    <RTodoList
      {...p}
      render={hostElement(as)}
      {...slotProps(slots)}
      items={shown.items}
      statusLabel={shown.statusLabel}
      onItemCheckedChange={
        held
          ? (id, completed) =>
              setState((now) => ({
                items: now.items.map((item) => (item.id === id ? { ...item, completed } : item)),
                statusLabel: `${id}: ${completed ? "done" : "not done"}`,
              }))
          : undefined
      }
      onItemAdd={
        held
          ? (label) =>
              setState((now) => ({
                items: [...now.items, { id: `new-${now.items.length}`, label }],
                statusLabel: `${label} added`,
              }))
          : undefined
      }
      onItemRemove={
        held
          ? (id) =>
              setState((now) => ({
                items: now.items.filter((item) => item.id !== id),
                statusLabel: `${id} removed`,
              }))
          : removable
            ? () => {}
            : undefined
      }
      onClearCompleted={
        held
          ? () =>
              setState((now) => ({
                items: now.items.filter((item) => !item.completed),
                statusLabel: "Cleared",
              }))
          : undefined
      }
    />
  );
}

/** A list of tasks. `slots`, `held`, `removable`: see blockTodoList.ts. */
const spec: ParitySpec = {
  component: "TodoList",
  react: (props) => <TodoListCase {...(props as TodoListCaseProps)} />,
  svelte: TodoListFixture as unknown as ComponentType<any>,
  vue: VueTodoListFixture as unknown as ComponentType<any>,
  cases: TODO_LIST_CASES,
};

export default spec;

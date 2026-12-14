// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { TodoList, type TodoListItem, type TodoListProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The filter is a zag machine, which finds its parts by escaped id and
// measures them; jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

const ITEMS: TodoListItem[] = [
  { id: "a", label: "Draft the agenda", completed: true },
  { id: "b", label: "Book the room", description: "Seats twelve." },
  { id: "c", label: "Send the invites" },
  { id: "d", label: "Order lunch", completed: true, disabled: true },
];

const FILTERS = { all: "All", active: "Active", completed: "Done" };
const ADD = { label: "New task", placeholder: "Add a task", submitLabel: "Add" };

/** Plays the caller: applies every change, and says what it did. */
function Held(props: Partial<TodoListProps>) {
  const [items, setItems] = useState(props.items ?? ITEMS);
  const [status, setStatus] = useState<string | undefined>();
  return (
    <TodoList
      title="Today"
      add={ADD}
      filterLabels={FILTERS}
      remainingLabel="Tasks left: {count}"
      clearCompletedLabel="Clear completed"
      {...props}
      items={items}
      statusLabel={status}
      onItemCheckedChange={(id, completed) => {
        setItems((now) => now.map((item) => (item.id === id ? { ...item, completed } : item)));
        props.onItemCheckedChange?.(id, completed);
      }}
      onItemAdd={(label) => {
        setItems((now) => [...now, { id: `n${now.length}`, label }]);
        setStatus(`${label} added`);
        props.onItemAdd?.(label);
      }}
      onItemRemove={(id) => {
        setItems((now) => now.filter((item) => item.id !== id));
        setStatus(`${id} removed`);
      }}
      onClearCompleted={() => setItems((now) => now.filter((item) => !item.completed))}
    />
  );
}

const q = (el: ParentNode, selector: string) => el.querySelector<HTMLElement>(selector)!;
const qa = (el: ParentNode, selector: string) => [...el.querySelectorAll<HTMLElement>(selector)];
const ids = (el: ParentNode) => qa(el, "[data-todo-id]").map((row) => row.dataset.todoId);
const checkbox = (el: ParentNode, id: string) =>
  q(el, `[data-todo-id="${id}"] input[type="checkbox"]`) as HTMLInputElement;
const remove = (el: ParentNode, id: string) =>
  q(el, `[data-todo-id="${id}"] .block-todo-list__remove`);
/** A filter segment's radio, which a click on the segment checks. */
const segment = (el: ParentNode, value: string) =>
  qa(el, ".segmented input[type='radio']").find(
    (input) => (input as HTMLInputElement).value === value,
  )!;
const field = (el: ParentNode) => q(el, ".block-todo-list__add input") as HTMLInputElement;

async function type(el: ParentNode, value: string) {
  const input = field(el);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit(el: ParentNode) {
  await act(async () => {
    q(el, ".block-todo-list__add button[type='submit']").click();
  });
}

describe("TodoList", () => {
  it("is a section named by its title, its tasks a list of checkboxes labelled by their text", async () => {
    const { el } = await render(
      <TodoList title="Today" description="Before Friday." items={ITEMS} />,
    );
    const root = q(el, "section.block-todo-list");
    expect(root.className).toBe("block-todo-list");
    const title = q(root, "h2.block-todo-list__title");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    expect(q(root, ".block-todo-list__description").textContent).toBe("Before Friday.");
    expect(ids(root)).toEqual(["a", "b", "c", "d"]);
    expect(q(root, "ul.block-todo-list__items")).not.toBeNull();

    const row = q(root, '[data-todo-id="a"]');
    expect(row.hasAttribute("data-completed")).toBe(true);
    expect(q(row, ".checkbox__label").textContent).toBe("Draft the agenda");
    expect(checkbox(root, "a").checked).toBe(true);
    expect(checkbox(root, "b").checked).toBe(false);
    expect(q(root, '[data-todo-id="b"]').hasAttribute("data-completed")).toBe(false);
    expect(q(root, '[data-todo-id="b"] p.block-todo-list__description').textContent).toBe(
      "Seats twelve.",
    );
    expect(checkbox(root, "d").disabled).toBe(true);

    // Nothing the caller didn't ask for.
    expect(root.querySelector("form, .segmented, .block-todo-list__remove")).toBeNull();
    expect(root.querySelector(".block-todo-list__footer")).toBeNull();
    expect(q(root, '.block-todo-list__status[role="status"]').textContent).toBe("");
  });

  it("reports a tick, and draws only what the caller's items say", async () => {
    const onItemCheckedChange = vi.fn();
    const { el } = await render(
      <TodoList title="Today" items={ITEMS} onItemCheckedChange={onItemCheckedChange} />,
    );
    await act(async () => checkbox(el, "b").click());
    expect(onItemCheckedChange).toHaveBeenCalledWith("b", true);
    expect(q(el, '[data-todo-id="b"]').hasAttribute("data-completed")).toBe(false);
  });

  it("adds a trimmed task, clears the field and keeps focus in it, and refuses whitespace", async () => {
    const onItemAdd = vi.fn();
    const { el } = await render(<Held onItemAdd={onItemAdd} />);
    const input = field(el);
    expect(input.getAttribute("aria-label")).toBe("New task");
    expect(input.placeholder).toBe("Add a task");
    expect(q(el, ".block-todo-list__add").hasAttribute("novalidate")).toBe(true);

    await type(el, "   ");
    await submit(el);
    expect(onItemAdd).not.toHaveBeenCalled();
    expect(input.value).toBe("   ");
    (document.activeElement as HTMLElement | null)?.blur();
    await act(async () => q(el, '.block-todo-list__add button[type="submit"]').click());
    expect(onItemAdd).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);

    await type(el, "  Print badges  ");
    await submit(el);
    expect(onItemAdd).toHaveBeenCalledWith("Print badges");
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(ids(el)).toEqual(["a", "b", "c", "d", "n4"]);
    expect(q(el, ".block-todo-list__status").textContent).toBe("Print badges added");
  });

  it("filters its own view of the tasks", async () => {
    const onFilterChange = vi.fn();
    const { el } = await render(
      <TodoList
        title="Today"
        items={ITEMS}
        filterLabels={FILTERS}
        onFilterChange={onFilterChange}
      />,
    );
    const group = q(el, ".block-todo-list__filter .segmented");
    expect(group.getAttribute("aria-label")).toBe("Show");
    expect(qa(group, ".segmented__item-text").map((t) => t.textContent)).toEqual([
      "All",
      "Active",
      "Done",
    ]);
    await act(async () => segment(el, "active").click());
    expect(onFilterChange).toHaveBeenCalledWith("active");
    expect(ids(el)).toEqual(["b", "c"]);
    await act(async () => segment(el, "completed").click());
    expect(ids(el)).toEqual(["a", "d"]);
  });

  it("holds a controlled filter, and starts from defaultFilter", async () => {
    const { el, rerender } = await render(
      <TodoList title="Today" items={ITEMS} filterLabels={FILTERS} filter="completed" />,
    );
    expect(ids(el)).toEqual(["a", "d"]);
    await act(async () => segment(el, "all").click());
    expect(ids(el)).toEqual(["a", "d"]);
    // Let go, the list shows what it holds itself, which the click didn't change.
    await rerender(<TodoList title="Today" items={ITEMS} filterLabels={FILTERS} />);
    expect(ids(el)).toEqual(["a", "b", "c", "d"]);
  });

  it("filters without a visible filter when told to", async () => {
    const { el } = await render(<TodoList title="Today" items={ITEMS} defaultFilter="active" />);
    expect(ids(el)).toEqual(["b", "c"]);
    expect(el.querySelector(".segmented")).toBeNull();
  });

  it("shows `empty` with no tasks, and `emptyFiltered` with none under the filter", async () => {
    const { el, rerender } = await render(
      <TodoList title="Today" items={[]} empty="Nothing to do" emptyFiltered="None here" />,
    );
    expect(q(el, ".block-todo-list__empty").textContent).toBe("Nothing to do");
    expect(q(el, ".block-todo-list__empty").getAttribute("tabindex")).toBe("-1");
    expect(el.querySelector("ul")).toBeNull();
    await rerender(
      <TodoList
        title="Today"
        items={[ITEMS[1]!]}
        filter="completed"
        empty="Nothing to do"
        emptyFiltered="None here"
      />,
    );
    expect(q(el, ".block-todo-list__empty").textContent).toBe("None here");
  });

  it("counts the tasks left in the caller's words, and offers to clear the done ones", async () => {
    const onClearCompleted = vi.fn();
    const { el, rerender } = await render(
      <TodoList
        title="Today"
        items={ITEMS}
        remainingLabel="Tasks left: {count}"
        clearCompletedLabel="Clear completed"
        onClearCompleted={onClearCompleted}
      />,
    );
    expect(q(el, ".block-todo-list__remaining").textContent).toBe("Tasks left: 2");
    await act(async () => q(el, ".block-todo-list__clear").click());
    expect(onClearCompleted).toHaveBeenCalledTimes(1);

    await rerender(
      <TodoList
        title="Today"
        items={ITEMS.filter((item) => !item.completed)}
        clearCompletedLabel="Clear completed"
      />,
    );
    expect(el.querySelector(".block-todo-list__footer")).toBeNull();
  });

  it("names each remove button by its task, in the caller's words", async () => {
    const { el } = await render(
      <TodoList title="Today" items={ITEMS} onItemRemove={() => {}} removeLabel="Delete {label}" />,
    );
    expect(remove(el, "b").getAttribute("aria-label")).toBe("Delete Book the room");
    expect(remove(el, "d").hasAttribute("disabled")).toBe(true);
  });

  it("after a removal focus moves to the next task, the one before, then the empty state", async () => {
    const { el } = await render(<Held items={ITEMS.slice(0, 3)} empty="All done" />);
    await act(async () => remove(el, "a").click());
    expect(ids(el)).toEqual(["b", "c"]);
    expect(document.activeElement).toBe(remove(el, "b"));
    expect(q(el, ".block-todo-list__status").textContent).toBe("a removed");

    await act(async () => remove(el, "c").click());
    expect(document.activeElement).toBe(remove(el, "b"));

    await act(async () => remove(el, "b").click());
    expect(document.activeElement).toBe(q(el, ".block-todo-list__empty"));
    expect(q(el, ".block-todo-list__empty").textContent).toBe("All done");
  });

  it("skips a disabled task when moving focus, to the nearest one with a control", async () => {
    // "d" is next after "c", but nothing in it can take focus: "b" is the nearest that can.
    const { el } = await render(<Held />);
    await act(async () => remove(el, "c").click());
    expect(ids(el)).toEqual(["a", "b", "d"]);
    expect(document.activeElement).toBe(remove(el, "b"));
  });

  it("moves focus on when a tick takes a task out of the filter", async () => {
    const { el } = await render(<Held defaultFilter="active" />);
    expect(ids(el)).toEqual(["b", "c"]);
    await act(async () => checkbox(el, "b").click());
    expect(ids(el)).toEqual(["c"]);
    expect(document.activeElement).toBe(remove(el, "c"));
  });

  it("after clearing, focus is on the task after the first cleared one", async () => {
    const { el } = await render(<Held />);
    await act(async () => q(el, ".block-todo-list__clear").click());
    expect(ids(el)).toEqual(["b", "c"]);
    expect(el.querySelector(".block-todo-list__clear")).toBeNull();
    expect(document.activeElement).toBe(remove(el, "b"));
  });

  it("says statusLabel only once it changes", async () => {
    const { el, rerender } = await render(
      <TodoList title="Today" items={ITEMS} statusLabel="Loaded" />,
    );
    const status = q(el, ".block-todo-list__status");
    expect(status.textContent).toBe("");
    await rerender(<TodoList title="Today" items={ITEMS} statusLabel="Saved" />);
    expect(status.textContent).toBe("Saved");
  });

  it("takes headingLevel, aria-label, render and a ref", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <TodoList
        ref={ref}
        title="Today"
        headingLevel={3}
        aria-label="Tasks for today"
        render={<div />}
        className="mine"
        items={ITEMS}
        actions={<button type="button">Sort</button>}
      />,
    );
    const root = q(el, ".block-todo-list");
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-todo-list mine");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(q(root, "h3.block-todo-list__title")).not.toBeNull();
    expect(q(root, ".block-todo-list__actions").textContent).toBe("Sort");
  });

  it("draws the same markup right to left: only the library controls carry the direction", async () => {
    const ui = (
      <TodoList
        title="Today"
        items={ITEMS}
        add={ADD}
        filterLabels={FILTERS}
        onItemRemove={() => {}}
        remainingLabel="Tasks left: {count}"
        clearCompletedLabel="Clear completed"
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll(' dir="rtl"', "")).toBe(ltr.replaceAll(' dir="ltr"', ""));
  });

  it("hydrates its server markup without a warning", async () => {
    const el = await hydrates(
      <TodoList
        title="Today"
        items={ITEMS}
        add={ADD}
        filterLabels={FILTERS}
        defaultFilter="active"
        onItemRemove={() => {}}
        remainingLabel="Tasks left: {count}"
        clearCompletedLabel="Clear completed"
        statusLabel="Loaded"
      />,
      "list",
    );
    expect(q(el, ".block-todo-list__status").textContent).toBe("");
    await hydrates(<TodoList title="Today" items={[]} empty="Nothing" />, "empty");
  });
});

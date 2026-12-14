import { describe, expect, it } from "vitest";
import {
  TODO_FILTERS,
  TODO_LIST_LABELS,
  blockTodoListStyles,
  filterTodoItems,
  formatTodoRemaining,
  formatTodoRemove,
  nextTodoFocus,
  todoFilter,
  todoHasCompleted,
  todoLabel,
  todoRemaining,
} from "./todo-list.js";

const ITEMS = [
  { id: "a", label: "Draft", completed: true },
  { id: "b", label: "Review" },
  { id: "c", label: "Send", completed: false },
  { id: "d", label: "File", completed: true },
];

describe("blockTodoListStyles", () => {
  it("is the root's one class", () => {
    expect(blockTodoListStyles()).toBe("block-todo-list");
  });
});

describe("TODO_LIST_LABELS and TODO_FILTERS", () => {
  it("has the English defaults, and the filters in order", () => {
    expect(TODO_LIST_LABELS).toEqual({ remove: "Remove {label}", filter: "Show" });
    expect(TODO_FILTERS).toEqual(["all", "active", "completed"]);
  });
});

describe("todoFilter", () => {
  it("is the value when it is a filter, all otherwise", () => {
    expect(todoFilter("active")).toBe("active");
    expect(todoFilter("completed")).toBe("completed");
    expect(todoFilter("all")).toBe("all");
    expect(todoFilter("done")).toBe("all");
    expect(todoFilter(undefined)).toBe("all");
    expect(todoFilter(null)).toBe("all");
  });
});

describe("filterTodoItems", () => {
  it("shows every task, the ones not done, or the done ones, in order", () => {
    expect(filterTodoItems(ITEMS, "all").map((i) => i.id)).toEqual(["a", "b", "c", "d"]);
    expect(filterTodoItems(ITEMS, "active").map((i) => i.id)).toEqual(["b", "c"]);
    expect(filterTodoItems(ITEMS, "completed").map((i) => i.id)).toEqual(["a", "d"]);
  });

  it("returns a new array, never the caller's", () => {
    expect(filterTodoItems(ITEMS, "all")).not.toBe(ITEMS);
    expect(filterTodoItems([], "active")).toEqual([]);
  });
});

describe("todoRemaining and todoHasCompleted", () => {
  it("counts the tasks not done", () => {
    expect(todoRemaining(ITEMS)).toBe(2);
    expect(todoRemaining([])).toBe(0);
  });

  it("knows whether any is done", () => {
    expect(todoHasCompleted(ITEMS)).toBe(true);
    expect(todoHasCompleted([{ completed: false }, {}])).toBe(false);
  });
});

describe("formatTodoRemaining and formatTodoRemove", () => {
  it("puts the count and the label in", () => {
    expect(formatTodoRemaining("Tasks left: {count}", 2)).toBe("Tasks left: 2");
    expect(formatTodoRemaining("{count} left, {count} to go", 1)).toBe("1 left, 1 to go");
    expect(formatTodoRemove(TODO_LIST_LABELS.remove, "Draft")).toBe("Remove Draft");
  });
});

describe("todoLabel", () => {
  it("trims, and refuses nothing", () => {
    expect(todoLabel("  Book the room \n")).toBe("Book the room");
    expect(todoLabel("   ")).toBeNull();
    expect(todoLabel("")).toBeNull();
    expect(todoLabel(undefined)).toBeNull();
  });
});

describe("nextTodoFocus", () => {
  it("goes to the next task, or the one before when the last went", () => {
    expect(nextTodoFocus(ITEMS, "a")).toBe("b");
    expect(nextTodoFocus(ITEMS, "c")).toBe("d");
    expect(nextTodoFocus(ITEMS, "d")).toBe("c");
  });

  it("is null when nothing is left", () => {
    expect(nextTodoFocus([{ id: "a" }], "a")).toBeNull();
    expect(nextTodoFocus([], "a")).toBeNull();
  });

  it("skips every task that went with it", () => {
    // Clearing a and d: after a, b stays.
    expect(nextTodoFocus(ITEMS, ["a", "d"])).toBe("b");
    // b and c gone: after b, d stays.
    expect(nextTodoFocus(ITEMS, ["b", "c"])).toBe("d");
    // c and d gone: nothing after, so the last before.
    expect(nextTodoFocus(ITEMS, ["c", "d"])).toBe("b");
    expect(nextTodoFocus(ITEMS, ["a", "b", "c", "d"])).toBeNull();
  });

  it("is the first task when none of the ids is in the list", () => {
    expect(nextTodoFocus(ITEMS, "z")).toBe("a");
    expect(nextTodoFocus(ITEMS, [])).toBe("a");
  });
});

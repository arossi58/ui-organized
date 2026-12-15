/**
 * TodoList in jsdom, from the built package, for the reason blocks.spec.ts
 * gives.
 *
 * The parity cases compare its markup with React's element for element; these
 * cover what they don't: defaults and every input, the slots coming and going,
 * the filter it keeps or follows, the draft it holds, its outputs, where focus
 * goes when a task leaves the view, the live region's words, how a caller
 * names the section, and what it renders before it has mounted, which is what
 * a server sends and hydration starts from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerIconSet } from "@ui-organized/angular";
import {
  UioTodoList,
  UioTodoListActions,
  UioTodoListEmpty,
  UioTodoListEmptyFiltered,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { trash: GLYPH, "trash-2": GLYPH, check: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

const IMPORTS = [UioTodoList, UioTodoListActions, UioTodoListEmpty, UioTodoListEmptyFiltered];

async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
    // The held list's caller.
    tick(items: Item[], { id, completed }: { id: string; completed: boolean }) {
      return items.map((item) => (item.id === id ? { ...item, completed } : item));
    }
    without(items: Item[], id: string) {
      return items.filter((item) => item.id !== id);
    }
    undone(items: Item[]) {
      return items.filter((item) => !item.completed);
    }
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    log: fixture.componentInstance.log,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    async type(target: HTMLInputElement, value: string) {
      target.value = value;
      target.dispatchEvent(new Event("input"));
      await settle();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));

type Item = {
  id: string;
  label: string;
  description?: string;
  completed?: boolean;
  disabled?: boolean;
};

const ITEMS: Item[] = [
  { id: "agenda", label: "Draft the agenda", completed: true },
  { id: "room", label: "Book the room", description: "Seats twelve." },
  { id: "invites", label: "Send the invites" },
  { id: "lunch", label: "Order lunch", completed: true, disabled: true },
];
const LABELS = { all: "All", active: "Active", completed: "Done" };
const ids = (all: (s: string) => HTMLElement[]) =>
  all("[data-todo-id]").map((row) => row.dataset["todoId"]);
const box = (el: (s: string) => HTMLElement, id: string) =>
  el(`[data-todo-id="${id}"] input[type="checkbox"]`) as HTMLInputElement;
const removeOf = (el: (s: string) => HTMLElement, id: string) =>
  el(`[data-todo-id="${id}"] .block-todo-list__remove`);
const segment = (el: (s: string) => HTMLElement, value: string) =>
  el(`.block-todo-list__filter input[value="${value}"]`) as HTMLInputElement;

/** A list whose caller applies every change, as the parity fixture's `held` does. */
const HELD = `<section uioTodoList title="Today" [items]="v.items()" removable
  [add]="{ label: 'New task', placeholder: 'Add a task', submitLabel: 'Add' }"
  [filterLabels]="v.labels()" remainingLabel="Tasks left: {count}"
  clearCompletedLabel="Clear completed" [statusLabel]="v.status()"
  (itemCheckedChange)="log.push($event); v.items.set(tick(v.items(), $event))"
  (itemAdd)="log.push('add ' + $event); v.items.set(v.items().concat({ id: 'new', label: $event }))"
  (itemRemove)="log.push('remove ' + $event); v.items.set(without(v.items(), $event))"
  (clearCompleted)="log.push('clear'); v.items.set(undone(v.items()))"
  (filterChange)="log.push('filter ' + $event)">
  <p uioTodoListEmpty>Nothing to do</p>
  <p uioTodoListEmptyFiltered>None here</p>
</section>`;

describe("TodoList", () => {
  it("draws its tasks as Checkboxes, named by its title, with nothing else by default", async () => {
    const { el, all } = await render(
      `<section uioTodoList title="Today" [items]="v.items()"></section>`,
      { items: ITEMS },
    );
    const host = el("section");
    expect(host.className).toBe("block-todo-list");
    expect(host.hasAttribute("title")).toBe(false);
    const title = el("h2.block-todo-list__title");
    expect(host.getAttribute("aria-labelledby")).toBe(title.id);
    expect(text(title)).toBe("Today");
    expect(ids(all)).toEqual(["agenda", "room", "invites", "lunch"]);
    expect(el('[data-todo-id="agenda"]').hasAttribute("data-completed")).toBe(true);
    expect(el('[data-todo-id="room"]').hasAttribute("data-completed")).toBe(false);
    expect(box(el, "agenda").checked).toBe(true);
    expect(box(el, "lunch").disabled).toBe(true);
    expect(text(el('[data-todo-id="room"] .block-todo-list__description'))).toBe("Seats twelve.");
    for (const selector of [
      ".block-todo-list__description.text-default-body-medium",
      ".block-todo-list__actions",
      "form",
      ".block-todo-list__filter",
      ".block-todo-list__remove",
      ".block-todo-list__footer",
    ]) {
      expect(el(selector)).toBeNull();
    }
    const status = el("p.block-todo-list__status");
    expect(status.getAttribute("role")).toBe("status");
    expect(text(status)).toBe("");
  });

  it("takes a heading level, a description, actions, and a name of the caller's", async () => {
    const { el } = await render(
      `<div uioTodoList title="Today" [headingLevel]="3" description="Before Friday."
         aria-label="Tasks" [items]="v.items()"><button uioTodoListActions id="sort">Sort</button></div>`,
      { items: ITEMS },
    );
    expect(el("h3.block-todo-list__title")).not.toBeNull();
    expect(text(el("p.block-todo-list__description"))).toBe("Before Friday.");
    expect(el(".block-todo-list__actions > #sort")).not.toBeNull();
    expect(el("div.block-todo-list").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws remove buttons with `removable`, named by the task, a disabled task's disabled", async () => {
    const { el, all, log, click } = await render(
      `<section uioTodoList title="T" [items]="v.items()" removable removeLabel="Delete {label}"
         (itemRemove)="log.push($event)"></section>`,
      { items: ITEMS },
    );
    expect(all(".block-todo-list__remove").map((b) => b.getAttribute("aria-label"))).toEqual([
      "Delete Draft the agenda",
      "Delete Book the room",
      "Delete Send the invites",
      "Delete Order lunch",
    ]);
    expect((removeOf(el, "lunch") as HTMLButtonElement).disabled).toBe(true);
    await click(removeOf(el, "room"));
    expect(log).toEqual(["room"]);
    // Not applied: nothing moves.
    expect(ids(all)).toHaveLength(4);
  });

  it("reports a tick, and keeps the box on the task when the caller doesn't follow", async () => {
    const { el, log, click } = await render(
      `<section uioTodoList title="T" [items]="v.items()"
         (itemCheckedChange)="log.push($event)"></section>`,
      { items: ITEMS },
    );
    await click(box(el, "room"));
    expect(log).toEqual([{ id: "room", completed: true }]);
    expect(box(el, "room").checked).toBe(false);
  });

  it("filters by its own choice, from defaultFilter, and says each change", async () => {
    const { el, all, log, click } = await render(
      `<section uioTodoList title="T" [items]="v.items()" [filterLabels]="v.labels()"
         defaultFilter="active" filterLabel="Tasks to show"
         (filterChange)="log.push($event)"></section>`,
      { items: ITEMS, labels: LABELS },
    );
    const group = el(".block-todo-list__filter [role='radiogroup']");
    expect(group.getAttribute("aria-label")).toBe("Tasks to show");
    expect(texts(all(".segmented__item-text"))).toEqual(["All", "Active", "Done"]);
    expect(ids(all)).toEqual(["room", "invites"]);
    expect(segment(el, "active").checked).toBe(true);
    await click(segment(el, "completed"));
    expect(log).toEqual(["completed"]);
    expect(ids(all)).toEqual(["agenda", "lunch"]);
    await click(segment(el, "completed"));
    expect(log).toEqual(["completed"]);
  });

  it("filters with no filter drawn", async () => {
    const { all } = await render(
      `<section uioTodoList title="T" [items]="v.items()" defaultFilter="completed"></section>`,
      { items: ITEMS },
    );
    expect(ids(all)).toEqual(["agenda", "lunch"]);
  });

  it("follows a bound filter, and holds it where the caller doesn't move", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioTodoList title="T" [items]="v.items()" [filterLabels]="v.labels()"
         [filter]="v.filter()" (filterChange)="log.push($event)"></section>`,
      { items: ITEMS, labels: LABELS, filter: "completed" },
    );
    expect(ids(all)).toEqual(["agenda", "lunch"]);
    await click(segment(el, "all"));
    expect(log).toEqual(["all"]);
    expect(ids(all)).toEqual(["agenda", "lunch"]);
    expect(segment(el, "completed").checked).toBe(true);
    await set("filter", "active");
    expect(ids(all)).toEqual(["room", "invites"]);
  });

  it("draws the empty state: `empty` with no tasks, `emptyFiltered` with none shown", async () => {
    const { el, set } = await render(
      `<section uioTodoList title="T" [items]="v.items()" [filter]="v.filter()">
         <p uioTodoListEmpty id="none">Nothing to do</p>
         <p uioTodoListEmptyFiltered id="filtered">None here</p>
       </section>`,
      { items: [], filter: "all" },
    );
    const region = el(".block-todo-list__list > .block-todo-list__empty");
    expect(region.getAttribute("tabindex")).toBe("-1");
    expect(el(".block-todo-list__empty > #none")).not.toBeNull();
    expect(el("#filtered")).toBeNull();
    await set("items", [ITEMS[1]]);
    await set("filter", "completed");
    expect(el(".block-todo-list__empty > #filtered")).not.toBeNull();
    expect(el("#none")).toBeNull();
  });

  it("draws the footer: how many are left, and Clear only while something is done", async () => {
    const { el, set, log, click } = await render(
      `<section uioTodoList title="T" [items]="v.items()" remainingLabel="Tasks left: {count}"
         clearCompletedLabel="Clear completed" (clearCompleted)="log.push('clear')"></section>`,
      { items: ITEMS },
    );
    expect(text(el(".block-todo-list__remaining"))).toBe("Tasks left: 2");
    await click(el(".block-todo-list__clear"));
    expect(log).toEqual(["clear"]);
    await set(
      "items",
      ITEMS.filter((item) => !item.completed),
    );
    expect(el(".block-todo-list__clear")).toBeNull();
    expect(text(el(".block-todo-list__remaining"))).toBe("Tasks left: 2");
  });

  it("adds the trimmed task, clears the field, refuses a blank one, focus kept in the field", async () => {
    const { el, log, type, settle } = await render(
      `<section uioTodoList title="T" [items]="v.items()"
         [add]="{ label: 'New task', placeholder: 'Add a task', submitLabel: 'Add' }"
         (itemAdd)="log.push($event)"></section>`,
      { items: ITEMS },
    );
    const form = el("form.block-todo-list__add");
    expect(form.hasAttribute("novalidate")).toBe(true);
    const input = el(".block-todo-list__field input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("New task");
    expect(input.getAttribute("placeholder")).toBe("Add a task");
    expect(input.getAttribute("autocomplete")).toBe("off");
    const submit = el("form > button") as HTMLButtonElement;
    expect(submit.type).toBe("submit");
    expect(text(submit)).toBe("Add");

    await type(input, "   ");
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(log).toEqual([]);
    expect(input.value).toBe("   ");
    expect(document.activeElement).toBe(input);

    await type(input, "  Buy cake ");
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(log).toEqual(["Buy cake"]);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("moves focus to the next task's remove button once a removed task is gone", async () => {
    const { el, click } = await render(HELD, {
      items: ITEMS,
      labels: LABELS,
      status: undefined,
    });
    await click(removeOf(el, "room"));
    expect(el('[data-todo-id="room"]')).toBeNull();
    expect(document.activeElement).toBe(removeOf(el, "invites"));
    // The next is disabled: the one before it.
    await click(removeOf(el, "invites"));
    expect(document.activeElement).toBe(removeOf(el, "agenda"));
  });

  it("moves focus on when a tick takes a task out of the filter, and to the empty state at last", async () => {
    const { el, click } = await render(HELD, {
      items: ITEMS,
      labels: LABELS,
      status: undefined,
    });
    await click(segment(el, "active"));
    await click(box(el, "room"));
    expect(el('[data-todo-id="room"]')).toBeNull();
    expect(document.activeElement).toBe(removeOf(el, "invites"));
    await click(box(el, "invites"));
    expect(document.activeElement).toBe(el(".block-todo-list__empty"));
  });

  it("clears the completed, focus on what is left", async () => {
    const { el, all, click } = await render(HELD, {
      items: ITEMS,
      labels: LABELS,
      status: undefined,
    });
    await click(segment(el, "completed"));
    await click(el(".block-todo-list__clear"));
    expect(ids(all)).toEqual([]);
    expect(document.activeElement).toBe(el(".block-todo-list__empty"));
  });

  it("says statusLabel when it changes, never on the first render", async () => {
    const { el, set } = await render(
      `<section uioTodoList title="T" [items]="v.items()" [statusLabel]="v.status()"></section>`,
      { items: ITEMS, status: "Loaded" },
    );
    const status = el(".block-todo-list__status");
    expect(text(status)).toBe("");
    await set("status", "room removed");
    expect(text(status)).toBe("room removed");
  });

  it("renders before mount as after, its live region empty", async () => {
    const { el, all } = await render(
      `<section uioTodoList title="T" [items]="v.items()" [filterLabels]="v.labels()"
         statusLabel="Loaded" removable></section>`,
      { items: ITEMS, labels: LABELS },
      { before: "mount" },
    );
    expect(ids(all)).toEqual(["agenda", "room", "invites", "lunch"]);
    expect(all(".block-todo-list__remove")).toHaveLength(4);
    expect(text(el(".block-todo-list__status"))).toBe("");
  });
});

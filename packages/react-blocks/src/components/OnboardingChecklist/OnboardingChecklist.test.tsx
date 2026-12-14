// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import {
  OnboardingChecklist,
  type OnboardingChecklistProps,
  type OnboardingChecklistTask,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Collapsible and Checkbox are zag machines, which find parts by escaped id.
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

const text = (el: Element | null | undefined) => el?.textContent ?? "";
/** Press, then let zag finish: a closing panel updates its ARIA on a later tick. */
const click = async (target: Element) => {
  await act(async () => (target as HTMLElement).click());
  await act(() => new Promise((resolve) => setTimeout(resolve, 30)));
};

const tasks: OnboardingChecklistTask[] = [
  {
    id: "profile",
    title: "Add your photo",
    description: "So the team knows who you are.",
    completed: true,
    actionLabel: "Edit profile",
    href: "/profile",
  },
  {
    id: "invite",
    title: "Invite your team",
    description: "Work goes faster together.",
    actionLabel: "Invite people",
  },
  {
    id: "project",
    title: "Create a project",
    description: "Somewhere to keep your work.",
    actionLabel: "New project",
  },
  { id: "read", title: "Read the guide", checkable: true },
];

const base: OnboardingChecklistProps = {
  title: "Get started",
  tasks,
  progressLabel: "{completed} of {total} done",
};

const list = (props: Partial<OnboardingChecklistProps> = {}) => (
  <OnboardingChecklist {...base} {...props} />
);

const items = (el: Element) => [...el.querySelectorAll(".block-onboarding-checklist__task")];
/** The tasks whose detail is shown: an open panel, or a body with no panel. */
const openTasks = (el: Element) =>
  items(el)
    .filter((li) => {
      const panel = li.querySelector(".block-onboarding-checklist__task-panel");
      const toggle = li.querySelector(".block-onboarding-checklist__task-toggle");
      return toggle && panel
        ? toggle.getAttribute("aria-expanded") === "true"
        : li.querySelector(".block-onboarding-checklist__task-body") != null;
    })
    .map((li) => text(li.querySelector(".block-onboarding-checklist__task-title")));

describe("OnboardingChecklist", () => {
  it("is a section named by its title, holding a card with a toggle header, progress and an ordered list", async () => {
    const { el } = await render(list());
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe(
      "block-onboarding-checklist block-onboarding-checklist--collapsible",
    );
    const card = root.firstElementChild!;
    expect(card.className).toBe(
      "card card--default card--padding-none block-onboarding-checklist__card",
    );
    const collapsible = card.firstElementChild!;
    expect(collapsible.className).toBe("collapsible block-onboarding-checklist__collapsible");
    expect([...collapsible.children].map((c) => c.className.split(" ").pop())).toEqual([
      "block-onboarding-checklist__header",
      "block-onboarding-checklist__progress",
      "block-onboarding-checklist__panel",
    ]);

    const heading = root.querySelector(".block-onboarding-checklist__title")!;
    expect(heading.tagName).toBe("H3");
    const toggle = heading.querySelector("button.block-onboarding-checklist__toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const titleText = toggle.querySelector(".block-onboarding-checklist__title-text")!;
    expect(text(titleText)).toBe("Get started");
    expect(root.getAttribute("aria-labelledby")).toBe(titleText.id);
    expect(text(toggle.querySelector(".block-onboarding-checklist__toggle-label"))).toBe(
      "Show steps",
    );

    const progress = root.querySelector(".block-onboarding-checklist__progress .progress")!;
    expect(text(progress.querySelector(".progress__label"))).toBe("1 of 4 done");
    const bar = progress.querySelector("[role='progressbar']")!;
    expect(bar.getAttribute("aria-valuenow")).toBe("25");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");

    const ol = root.querySelector("ol.block-onboarding-checklist__tasks")!;
    expect(ol.children).toHaveLength(4);
    expect(root.querySelector(".block-onboarding-checklist__dismiss")).toBeNull();
  });

  it("says each task's state in words, with a check or a real checkbox, never colour alone", async () => {
    const onTaskCheckedChange = vi.fn();
    const { el } = await render(
      list({ onTaskCheckedChange, completedLabel: "Done", incompleteLabel: "To do" }),
    );
    const [profile, invite, , read] = items(el) as [Element, Element, Element, Element];
    expect(profile.hasAttribute("data-completed")).toBe(true);
    expect(
      profile.querySelector(".block-onboarding-checklist__check")!.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(text(profile.querySelector(".block-onboarding-checklist__state"))).toBe("Done");
    expect(invite.hasAttribute("data-completed")).toBe(false);
    expect(
      invite.querySelector(".block-onboarding-checklist__dot")!.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(text(invite.querySelector(".block-onboarding-checklist__state"))).toBe("To do");
    // A checkable task has a checkbox instead, named by its title.
    expect(read.querySelector(".block-onboarding-checklist__state")).toBeNull();
    const box = read.querySelector<HTMLInputElement>("input[type='checkbox']")!;
    expect(box.getAttribute("aria-label")).toBe("Read the guide");
    expect(box.checked).toBe(false);
    await click(box);
    expect(onTaskCheckedChange.mock.calls).toEqual([["read", true]]);
  });

  it("shows the first unfinished task alone, and opens one other at a time from its title", async () => {
    const { el } = await render(list());
    expect(openTasks(el)).toEqual(["Invite your team"]);
    const titles = items(el).map(
      (li) => li.querySelector(".block-onboarding-checklist__task-title")!,
    );
    expect(titles.map((h) => h.tagName)).toEqual(["H4", "H4", "H4", "H4"]);
    // A task with nothing to show has no toggle.
    expect(titles[3]!.querySelector("button")).toBeNull();
    const toggle = (i: number) =>
      titles[i]!.querySelector("button.block-onboarding-checklist__task-toggle")!;
    expect(toggle(1).getAttribute("aria-expanded")).toBe("true");
    expect(toggle(2).getAttribute("aria-expanded")).toBe("false");

    await click(toggle(2));
    expect(openTasks(el)).toEqual(["Create a project"]);
    expect(toggle(1).getAttribute("aria-expanded")).toBe("false");
    // Pressing the open one closes it.
    await click(toggle(2));
    expect(openTasks(el)).toEqual([]);
  });

  it("moves the open task on once the first unfinished one is done", async () => {
    const { el, rerender } = await render(list());
    await click(items(el)[0]!.querySelector(".block-onboarding-checklist__task-toggle")!);
    expect(openTasks(el)).toEqual(["Add your photo"]);
    await rerender(
      list({ tasks: tasks.map((t) => (t.id === "invite" ? { ...t, completed: true } : t)) }),
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(openTasks(el)).toEqual(["Create a project"]);
    expect(text(el.querySelector(".progress__label"))).toBe("2 of 4 done");
  });

  it("shows every task in full without expandFirstIncomplete", async () => {
    const { el } = await render(list({ expandFirstIncomplete: false }));
    expect(el.querySelector(".block-onboarding-checklist__task-toggle")).toBeNull();
    expect(openTasks(el)).toEqual(["Add your photo", "Invite your team", "Create a project"]);
  });

  it("reports a task's action, and links one with an href through renderLink", async () => {
    const onTaskAction = vi.fn();
    const { el } = await render(
      list({
        expandFirstIncomplete: false,
        onTaskAction,
        // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
        renderLink: (link) => <a href={`/app${link.href}`} data-router="" />,
      }),
    );
    const [profile, invite] = items(el) as [Element, Element];
    const link = profile.querySelector(".block-onboarding-checklist__task-action a")!;
    expect(link.getAttribute("href")).toBe("/app/profile");
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(text(link)).toBe("Edit profile");
    // Done: the action steps back; not done, it leads.
    expect(link.className).toContain("btn--secondary");
    const action = invite.querySelector<HTMLButtonElement>(
      ".block-onboarding-checklist__task-action button",
    )!;
    expect(action.className).toContain("btn--primary");
    await click(action);
    expect(onTaskAction.mock.calls).toEqual([["invite"]]);
  });

  it("folds the steps away from its header, and follows the page when it holds that", async () => {
    const onOpenChange = vi.fn();
    const { el, rerender } = await render(list({ onOpenChange }));
    const toggle = el.querySelector(".block-onboarding-checklist__toggle")!;
    const panel = el.querySelector(".block-onboarding-checklist__panel")!;
    expect(panel.hasAttribute("hidden")).toBe(false);
    await click(toggle);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    // The progress stays in view.
    expect(el.querySelector(".block-onboarding-checklist__progress")).not.toBeNull();

    await rerender(list({ open: false, onOpenChange }));
    await click(toggle);
    expect(onOpenChange.mock.calls.at(-1)).toEqual([true]);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders a controlled closed checklist closed from the server on", () => {
    const html = renderToStaticMarkup(list({ open: false }));
    expect(html).toMatch(
      /class="block-onboarding-checklist__toggle"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*class="block-onboarding-checklist__toggle"/,
    );
  });

  it("starts closed with defaultOpen false", async () => {
    const { el } = await render(list({ defaultOpen: false }));
    expect(
      el.querySelector(".block-onboarding-checklist__toggle")!.getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("has no toggle when it isn't collapsible", async () => {
    const { el } = await render(list({ collapsible: false, headingLevel: 2 }));
    const root = el.firstElementChild!;
    expect(root.className).toBe("block-onboarding-checklist");
    expect(root.querySelector("button.block-onboarding-checklist__toggle")).toBeNull();
    expect(root.querySelector(".collapsible.block-onboarding-checklist__collapsible")).toBeNull();
    const heading = root.querySelector(".block-onboarding-checklist__title")!;
    expect(heading.tagName).toBe("H2");
    expect(root.getAttribute("aria-labelledby")).toBe(heading.querySelector("span")!.id);
    expect([...root.querySelector(".card")!.children].map((c) => c.className)).toEqual([
      "block-onboarding-checklist__header",
      "block-onboarding-checklist__progress",
      "block-onboarding-checklist__body",
    ]);
    expect(items(root)[0]!.querySelector(".block-onboarding-checklist__task-title")!.tagName).toBe(
      "H3",
    );
  });

  it("reports a dismiss, and leaves hiding to the page", async () => {
    const onDismiss = vi.fn();
    const { el } = await render(list({ dismissLabel: "Dismiss checklist", onDismiss }));
    const close = el.querySelector<HTMLButtonElement>(".block-onboarding-checklist__dismiss")!;
    expect(close.getAttribute("aria-label")).toBe("Dismiss checklist");
    await click(close);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(el.querySelector(".block-onboarding-checklist")).not.toBeNull();
  });

  it("shows the complete slot in place of the list once every task is done", async () => {
    const done = tasks.map((t) => ({ ...t, completed: true }));
    const { el, rerender } = await render(
      list({
        tasks: done,
        complete: <p data-testid="done">All set</p>,
        footer: <a href="#guide">Guide</a>,
      }),
    );
    const root = el.firstElementChild!;
    expect(root.className).toContain("block-onboarding-checklist--complete");
    expect(root.querySelector("ol")).toBeNull();
    expect(
      root.querySelector(".block-onboarding-checklist__complete [data-testid='done']"),
    ).not.toBeNull();
    expect(text(root.querySelector(".block-onboarding-checklist__footer"))).toBe("Guide");
    expect(root.querySelector(".progress")!.className).toContain("progress--success");
    // Without the slot, the finished list stays.
    await rerender(list({ tasks: done }));
    expect(root.querySelector("ol")).not.toBeNull();
  });

  it("forwards its ref, takes render, and keeps the caller's class and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      list({
        ref,
        render: <aside />,
        className: "theirs",
        "aria-label": "Setup",
        "data-testid": "x",
      } as Partial<OnboardingChecklistProps>),
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("ASIDE");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("x");
    expect(root.getAttribute("aria-label")).toBe("Setup");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("is the same markup in either direction, but for the library parts' own dir", () => {
    const plain = list({
      collapsible: false,
      expandFirstIncomplete: false,
      tasks: tasks.slice(0, 3),
    });
    const ltr = renderToStaticMarkup(plain);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{plain}</DirectionProvider>);
    // Progress is an Ark part that carries the page's direction itself.
    expect(rtl.replaceAll(' dir="rtl"', "")).toBe(ltr.replaceAll(' dir="ltr"', ""));
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const collapsible of [true, false]) {
      for (const expandFirstIncomplete of [true, false]) {
        const el = await hydrates(
          list({
            collapsible,
            expandFirstIncomplete,
            description: "A few steps.",
            dismissLabel: "Dismiss",
            footer: <a href="#guide">Guide</a>,
          }),
          `${collapsible} ${expandFirstIncomplete}`,
        );
        expect(el.querySelectorAll(".block-onboarding-checklist__task")).toHaveLength(4);
        await act(async () => unmount!());
        unmount = undefined;
        el.remove();
      }
    }
  });
});

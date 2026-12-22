// Blocks given their props as a spread (#261). A spread reads every prop
// through one object, so when any of them changes Svelte reads each again, and
// a `$bindable()` prop the caller never gave lost what the block had written
// to it: AuthForm's fields emptied while the page signed up, TodoList's filter
// went back to All when a task was added. React, Vue and Angular keep it.
import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import Spread from "./Spread.fixture.svelte";
import type { FAQItem, PricingPeriod, PricingTier, TodoListItem } from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; the library measures with one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
  Element.prototype.scrollIntoView ??= function () {};
});

const QUESTIONS: FAQItem[] = [
  { id: "free", question: "Is there a free plan?", answer: "Yes." },
  { id: "change", question: "Can I change plans?", answer: "At any time." },
  { id: "cancel", question: "How do I cancel?", answer: "From Settings." },
];
const PERIODS: PricingPeriod[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];
const TIERS: PricingTier[] = [
  {
    id: "growth",
    name: "Growth",
    price: { month: { amount: "$24" }, year: { amount: "$19" } },
    action: { label: "Choose Growth", href: "#growth" },
  },
];
const TODOS: TodoListItem[] = [
  { id: "t1", label: "Buy milk" },
  { id: "t2", label: "Walk dog", completed: true },
];

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  // zag measures a frame after a change; let it pass before the next test.
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
});

function render(): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(Spread, {
    target,
    props: { questions: QUESTIONS, periods: PERIODS, tiers: TIERS, todos: TODOS },
  });
  flushSync();
  return target;
}

/** Ark settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function type(input: HTMLInputElement, value: string) {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;

describe("a block given its props as a spread", () => {
  it("keeps what was typed into AuthForm while the page signs up and answers", async () => {
    const root = render();
    const form = root.querySelector<HTMLElement>(".block-auth-form")!;
    const control = (name: string) =>
      form.querySelector<HTMLInputElement>(`[data-auth-field="${name}"] .field__control`)!;
    type(control("name"), "Vinny Rossi");
    type(control("email"), "vinny@example.com");
    type(control("password"), "hunter22hunter22");
    form
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await settle();

    // Sending: the page's `status` changed, and with it the spread.
    expect(form.querySelector('button[type="submit"]')!.getAttribute("aria-busy")).toBe("true");
    expect(control("name").value).toBe("Vinny Rossi");
    expect(control("email").value).toBe("vinny@example.com");
    expect(control("password").value).toBe("hunter22hunter22");

    // Answered with an error: what was typed stays for the reader to fix.
    press(root.querySelector('[data-set="answer"]')!);
    await settle();
    expect(text(form.querySelector('[data-auth-field="email"]'))).toContain(
      "An account with this email already exists.",
    );
    expect(control("name").value).toBe("Vinny Rossi");
    expect(control("email").value).toBe("vinny@example.com");
    expect(control("password").value).toBe("hunter22hunter22");
  });

  it("keeps TodoList's filter when the page adds a task", async () => {
    const root = render();
    const list = root.querySelector<HTMLElement>(".block-todo-list")!;
    const done = all(list, `.block-todo-list__filter ${part("segment-group", "item")}`).find(
      (el) => text(el) === "Done",
    )!;
    press(done);
    await settle();
    const rows = () => all(list, ".block-todo-list__item").map(text);
    expect(rows()).toEqual(["Walk dog"]);

    const input = list.querySelector<HTMLInputElement>(".block-todo-list__add input")!;
    type(input, "Write tests");
    list
      .querySelector(".block-todo-list__add form, form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await settle();

    // The new task is still to do, so the Done filter leaves it out.
    expect(rows()).toEqual(["Walk dog"]);
    expect(done.getAttribute("data-state")).toBe("checked");
  });

  it("keeps FAQ's open questions when the page's props change", async () => {
    const root = render();
    const faq = root.querySelector<HTMLElement>(".block-faq")!;
    const trigger = (id: string) =>
      faq.querySelector<HTMLElement>(
        `${part("accordion", "item-trigger")}[data-controls$=":${id}"]`,
      )!;
    const openIds = () =>
      QUESTIONS.map((q) => q.id).filter((id) => trigger(id).getAttribute("data-state") === "open");
    press(trigger("free"));
    press(trigger("cancel"));
    await settle();
    expect(openIds()).toEqual(["free", "cancel"]);

    press(root.querySelector('[data-set="renders"]')!);
    await settle();
    expect(faq.getAttribute("data-renders")).toBe("1");
    expect(openIds()).toEqual(["free", "cancel"]);
  });

  it("keeps Pricing's period when the page's props change", async () => {
    const root = render();
    const pricing = root.querySelector<HTMLElement>(".block-pricing")!;
    const segment = (value: string) =>
      pricing.querySelector<HTMLElement>(
        `${part("segment-group", "item")}[id$=":radio:${value}"]`,
      )!;
    press(segment("year"));
    await settle();
    expect(text(pricing.querySelector(".block-pricing__amount"))).toBe("$19");

    press(root.querySelector('[data-set="renders"]')!);
    await settle();
    expect(segment("year").getAttribute("data-state")).toBe("checked");
    expect(text(pricing.querySelector(".block-pricing__amount"))).toBe("$19");
  });
});

import { describe, it, expect, afterEach, beforeAll } from "vitest";
import { cleanup, render, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";
import Fixture from "./Spread.fixture.svelte";

/**
 * State a component keeps for itself, under a caller that passes its props as
 * a spread of a `$derived` object (`<Input {...props} />`).
 *
 * Every key of such a spread is read through the one object, so any change to
 * it makes Svelte read each prop again. A component that kept its state only
 * by writing its own `$bindable()` prop lost it then: typed text emptied, and
 * an Ark control fell back to its own copy, which it stops updating once it is
 * given a value, so it showed the first choice made instead of the last. Issue
 * #261; see `internal/kept.svelte.ts`. React, Vue and Angular keep it.
 */

beforeAll(() => {
  // zag's popper measures with this, and Select scrolls its list; jsdom has
  // neither.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= () => {};
});

// Unmounted after each test, so the Select's portalled list is the one test's.
afterEach(cleanup);

/**
 * Svelte flushes, then zag answers a frame later: a Collapsible measures its
 * content before it lets a second press close it.
 */
const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await tick();
};

function mount() {
  const { container } = render(Fixture);
  const within = <E extends Element = HTMLElement>(id: string, selector: string) =>
    container.querySelector<E>(`[data-testid="${id}"] ${selector}`)!;
  const all = (id: string, selector: string) => [
    ...container.querySelectorAll<HTMLElement>(`[data-testid="${id}"] ${selector}`),
  ];
  const type = async (id: string, selector: string, text: string) => {
    const field = within<HTMLInputElement | HTMLTextAreaElement>(id, selector);
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  };
  const click = async (element: HTMLElement) => {
    // Focus first, as a press would: an Accordion's trigger acts on the item
    // that has focus.
    element.focus();
    await fireEvent.click(element);
    await settle();
  };
  const press = async (id: string) =>
    click(container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!);
  const bump = () => press("bump");
  const text = (id: string) => container.querySelector(`[data-testid="${id}"]`)!.textContent;
  const selectedTab = (id: string) =>
    all(id, '[role="tab"]')
      .find((tab) => tab.getAttribute("aria-selected") === "true")
      ?.textContent?.trim();
  return { within, all, type, click, press, bump, text, selectedTab };
}

describe("state kept under a spread caller", () => {
  it("keeps the text typed into an Input, a TextArea, a SearchInput and a PromptInput", async () => {
    const view = mount();
    await view.type("input", "input", "Vinny");
    await view.type("textarea", "textarea", "A cat");
    await view.type("search", "input", "naps");
    await view.type("prompt", "textarea", "Hello");
    await view.bump();
    expect(view.within<HTMLInputElement>("input", "input").value).toBe("Vinny");
    expect(view.within<HTMLTextAreaElement>("textarea", "textarea").value).toBe("A cat");
    expect(view.within<HTMLInputElement>("search", "input").value).toBe("naps");
    expect(view.within<HTMLTextAreaElement>("prompt", "textarea").value).toBe("Hello");
    // The clear button follows the kept text, not the caller's empty prop.
    expect(view.within("search", ".input-affix__action")).not.toBeNull();
  });

  it("keeps the last tab and segment chosen, not the first", async () => {
    const view = mount();
    await view.click(view.all("tabs", '[role="tab"]')[1]!);
    await view.click(view.all("tabs", '[role="tab"]')[2]!);
    await view.click(view.all("segments", "label")[1]!);
    await view.click(view.all("segments", "label")[2]!);
    expect(view.selectedTab("tabs")).toBe("C");
    await view.bump();
    expect(view.selectedTab("tabs")).toBe("C");
    expect(
      view.within("segments", '[data-part="item"][data-state="checked"]').textContent?.trim(),
    ).toBe("C");
  });

  it("keeps a Switch and a Checkbox turned on and off again", async () => {
    const view = mount();
    for (const id of ["switch", "checkbox"]) {
      await view.click(view.within(id, '[data-part="control"]'));
      await view.click(view.within(id, '[data-part="control"]'));
      expect(view.within(id, '[data-part="root"]').dataset.state).toBe("unchecked");
    }
    await view.bump();
    expect(view.within("switch", '[data-part="root"]').dataset.state).toBe("unchecked");
    expect(view.within("checkbox", '[data-part="root"]').dataset.state).toBe("unchecked");
  });

  it("keeps an Accordion item opened and closed again", async () => {
    const view = mount();
    const trigger = () => view.all("accordion", '[data-part="item-trigger"]')[0]!;
    await view.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    await view.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    await view.bump();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  /**
   * zag holds open as a state of its machine rather than a copy, but it closes
   * when its `open` goes from `true` to `undefined`: what the component's own
   * write turned into once Svelte dropped it.
   */
  it("keeps a Collapsible and a Dialog open", async () => {
    const view = mount();
    for (const id of ["collapsible", "dialog"]) {
      await view.click(view.within(id, '[data-part="trigger"]'));
      expect(view.within(id, '[data-part="trigger"]').getAttribute("aria-expanded")).toBe("true");
    }
    await view.bump();
    expect(view.within("collapsible", '[data-part="trigger"]').getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(view.within("dialog", '[data-part="trigger"]').getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("keeps the last option chosen in a Select", async () => {
    const view = mount();
    const choose = async (label: string) => {
      await view.click(view.within("select", '[data-part="trigger"]'));
      // The list is portalled to the body.
      const items = [
        ...document.querySelectorAll<HTMLElement>('[data-scope="select"][data-part="item"]'),
      ];
      await view.click(items.find((item) => item.textContent?.trim() === label)!);
    };
    await choose("Pear");
    await choose("Plum");
    const chosen = () => view.within<HTMLSelectElement>("select", "select").value;
    expect(chosen()).toBe("plum");
    await view.bump();
    expect(chosen()).toBe("plum");
  });
});

describe("a spread caller that binds or holds the value", () => {
  it("still hears of each change through bind:", async () => {
    const view = mount();
    await view.type("bound-input", "input", "Tony");
    await view.click(view.all("bound-tabs", '[role="tab"]')[1]!);
    await view.click(view.all("bound-tabs", '[role="tab"]')[2]!);
    await view.bump();
    expect(view.text("bound-text")).toBe("Tony");
    expect(view.text("bound-tab")).toBe("c");
    expect(view.within<HTMLInputElement>("bound-input", "input").value).toBe("Tony");
    expect(view.selectedTab("bound-tabs")).toBe("C");
  });

  it("shows the value it holds once it changes it", async () => {
    const view = mount();
    expect(view.within<HTMLInputElement>("held-input", "input").value).toBe("held");
    expect(view.selectedTab("held-tabs")).toBe("A");
    await view.press("hold");
    expect(view.within<HTMLInputElement>("held-input", "input").value).toBe("given");
    expect(view.selectedTab("held-tabs")).toBe("C");
  });
});

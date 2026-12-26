// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { createApp, h, nextTick, shallowRef, type App } from "vue";
import Combobox from "./Combobox.vue";
import type { ComboboxOption } from "./Combobox.types.js";

/**
 * A value that arrives before its options.
 *
 * zag works out the input text once, when the machine starts, so options
 * fetched after mount gave an empty box with the placeholder showing over a
 * perfectly good selection. See `SelectedLabelSync.vue`. React and Svelte pin
 * the same cases in their own `Combobox.test`.
 *
 * The parity gate cannot see any of this: it compares attributes, and an
 * input's text is its `value` *property*.
 */
const FRUIT: ComboboxOption[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry" },
];

beforeAll(() => {
  // zag's popper measures with this; jsdom ships none.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.restoreAllMocks();
});

/** Vue flushes, then zag syncs the text in a microtask of its own. */
const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve));
};

function mount(props: { modelValue?: string; defaultValue?: string }) {
  // No icon set is registered in a unit test, so the trigger's chevron says so.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const options = shallowRef<ComboboxOption[]>([]);
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(Combobox, { label: "Fruit", placeholder: "Pick one", options: options.value, ...props }),
  });
  app.mount(host);
  mounted.push({ app, host });

  const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
  const load = async (next: ComboboxOption[]) => {
    options.value = next;
    await settle();
  };
  /** The machine opens on typing, so this is the open, filtering state. */
  const type = async (text: string) => {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  };
  return { input, load, type };
}

describe("Combobox options that load after the value", () => {
  it("shows the chosen label once the options holding it arrive", async () => {
    const { input, load } = mount({ defaultValue: "b" });
    await settle();
    expect(input.value).toBe("");

    await load(FRUIT);
    expect(input.value).toBe("Banana");
  });

  it("does the same for a v-model value", async () => {
    const { input, load } = mount({ modelValue: "c" });
    await load(FRUIT);
    expect(input.value).toBe("Cherry");
  });

  it("waits for the option it needs, not merely for some options", async () => {
    const { input, load } = mount({ defaultValue: "b" });
    await load([FRUIT[0]!]);
    expect(input.value).toBe("");

    await load(FRUIT);
    expect(input.value).toBe("Banana");
  });

  it("leaves typed text alone when the options arrive mid-query", async () => {
    const { input, load, type } = mount({ defaultValue: "b" });
    await type("ch");

    await load(FRUIT);
    expect(input.value).toBe("ch");
  });

  it("leaves typed text alone when the options re-render", async () => {
    const { input, load, type } = mount({ defaultValue: "b" });
    await load(FRUIT);
    await type("ch");
    expect(input.value).toBe("ch");

    // A fresh array with the same options in it — a refetch, or a parent that
    // rebuilds the list every render — must not put the label back.
    await load(FRUIT.map((option) => ({ ...option })));
    expect(input.value).toBe("ch");
  });
});

describe("Combobox with more matches than it draws (#283)", () => {
  /** Option 1 … Option 150: "Option 14" matches eleven of them. */
  const MANY: ComboboxOption[] = Array.from({ length: 150 }, (_, i) => ({
    value: `v${i}`,
    label: `Option ${i + 1}`,
  }));
  const items = () => [...document.querySelectorAll<HTMLElement>('[data-part="item"]')];
  const more = () => document.querySelector(".combobox-popup__more");

  async function render(props: Record<string, unknown>) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () => h(Combobox, { label: "Pick", options: MANY, ...props }),
    });
    app.mount(host);
    mounted.push({ app, host });
    await settle();
    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
    const type = async (text: string) => {
      input.focus();
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    };
    return { host, input, type };
  }

  it("draws the first hundred, then a row that says to keep typing", async () => {
    await render({ defaultOpen: true });
    expect(items()).toHaveLength(100);
    expect(items()[99]?.dataset.value).toBe("v99");
    expect(more()?.textContent?.trim()).toBe("Keep typing to see more results.");
    expect(more()?.getAttribute("role")).toBe("presentation");
    expect(more()?.previousElementSibling).toBe(items()[99]);
  });

  it("drops the row once typing narrows the matches below the cap", async () => {
    const { type } = await render({});
    await type("Option 14");
    expect(items().map((item) => item.dataset.value)).toEqual([
      "v13",
      ...Array.from({ length: 10 }, (_, i) => `v${139 + i}`),
    ]);
    expect(more()).toBeNull();
  });

  it("draws a chosen option past the cap, and shows its label in the box", async () => {
    const { input } = await render({ defaultValue: "v139", defaultOpen: true });
    expect(input.value).toBe("Option 140");
    expect(items()).toHaveLength(101);
    expect(items()[100]?.dataset.value).toBe("v139");
    expect(more()).not.toBeNull();
  });

  it("does the same for a v-model value", async () => {
    const { input } = await render({ modelValue: "v120" });
    expect(input.value).toBe("Option 121");
    expect(items().at(-1)?.dataset.value).toBe("v120");
  });

  it("keeps the tags of chosen options past the cap in multiple mode", async () => {
    const { host } = await render({ multiple: true, values: ["v2", "v130"] });
    const tags = [...host.querySelectorAll(".combobox-field__tags .tag__label")].map(
      (tag) => tag.textContent,
    );
    expect(tags).toEqual(["Option 3", "Option 131"]);
    expect(items()).toHaveLength(101);
  });

  it('draws every match for :limit="Infinity", with no row', async () => {
    await render({ limit: Infinity, defaultOpen: true });
    expect(items()).toHaveLength(150);
    expect(more()).toBeNull();
  });

  it("takes its own limit and message", async () => {
    await render({ limit: 20, moreMessage: "Type to narrow", defaultOpen: true });
    expect(items()).toHaveLength(20);
    expect(more()?.textContent?.trim()).toBe("Type to narrow");
  });
});

/**
 * #325 and #323. The box submits its text, so text that isn't an option must
 * not survive focus leaving it; zag puts it back when the list is open and
 * focus goes elsewhere, but not once Escape has closed the list. A multiple
 * one's values are hidden inputs, never validated and never disabled.
 */
describe("Combobox in a form", () => {
  function mountWith(props: Record<string, unknown>) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () => h(Combobox, { label: "Fruit", options: FRUIT, ...props }),
    });
    app.mount(host);
    mounted.push({ app, host });
    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
    const type = async (text: string) => {
      input.focus();
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    };
    const leave = async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await settle();
      input.blur();
      await settle();
    };
    const hidden = () => [
      ...host.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="fruit"]'),
    ];
    return { input, type, leave, hidden };
  }

  it("puts the chosen label back after Escape", async () => {
    const { input, type, leave } = mountWith({ defaultValue: "a" });
    await type("nowhere");
    await leave();
    expect(input.value).toBe("Apple");
  });

  it("empties the box when nothing is chosen", async () => {
    const { input, type, leave } = mountWith({});
    await type("nowhere");
    await leave();
    expect(input.value).toBe("");
  });

  it("multiple: empties the query when focus leaves, and keeps the values", async () => {
    const { input, type, leave, hidden } = mountWith({
      multiple: true,
      name: "fruit",
      defaultValue: ["a"],
    });
    await type("ban");
    await leave();
    expect(input.value).toBe("");
    expect(hidden().map((el) => el.value)).toEqual(["a"]);
  });

  it("multiple: is required only while nothing is chosen", async () => {
    const empty = mountWith({ multiple: true, name: "fruit", required: true });
    await settle();
    expect(empty.input.required).toBe(true);
    expect(empty.input.getAttribute("aria-required")).toBe("true");
    const chosen = mountWith({
      multiple: true,
      name: "fruit",
      required: true,
      defaultValue: ["a"],
    });
    await settle();
    expect(chosen.input.required).toBe(false);
    expect(chosen.input.getAttribute("aria-required")).toBe("true");
  });

  it("multiple: sends nothing when disabled", async () => {
    const { hidden } = mountWith({
      multiple: true,
      name: "fruit",
      defaultValue: ["a", "b"],
      disabled: true,
    });
    await settle();
    expect(hidden().map((el) => el.value)).toEqual(["a", "b"]);
    expect(hidden().every((el) => el.disabled)).toBe(true);
  });
});

// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives. `Tour.test.ts` beside this one is a server render and
// stays in node.
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";
import Tour from "./Tour.vue";
import type { TourStep } from "./Tour.types.js";

/**
 * A running tour, pressed. The parity gate compares the card each step renders
 * (`browser/scenarios/Tour.ts`) but drives no buttons. React and Svelte pin the
 * same cases in their own `Tour.test`.
 *
 * - A step with no `target` and no `type` is documented as a centred step. zag
 *   throws on it ("has no target or type"), so the facade has to infer it.
 * - An action with no `action` is documented as a "next". zag reads a missing
 *   one as a custom action with no function, so `{ label: "Start" }` did nothing.
 * - zag labels next, prev and dismiss buttons "next step", "previous step" and
 *   "close tour", over the button's text (WCAG 2.5.3, label in name).
 * - zag 1.43 no longer clears the step when a tour is dismissed, so closing it
 *   never emitted the documented `stepChange` with `null`.
 */
const STEPS: TourStep[] = [
  { id: "one", title: "Welcome", description: "A quick look round", actions: [{ label: "Start" }] },
  { id: "two", title: "Projects", description: "Everything you are working on" },
  {
    id: "three",
    title: "That's all",
    description: "Off you go",
    actions: [{ label: "Done", action: "dismiss" }],
  },
];

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // zag reads the bare global `visualViewport`, which jsdom does not define; a
  // null one sends it down its own window fallback.
  (globalThis as { visualViewport?: VisualViewport | null }).visualViewport ??= null;
});

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.restoreAllMocks();
});

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

/** Steps that name no actions, so every row is the default one. */
const PLAIN: TourStep[] = [
  { id: "one", title: "Welcome", description: "A quick look round" },
  { id: "two", title: "That's all", description: "Off you go" },
];

/** Wired the documented way: each `stepChange` comes back as the prop. */
async function mount(
  initial: string,
  steps: TourStep[] = STEPS,
  extra: { doneLabel?: string } = {},
) {
  // No icon set is registered in a unit test, so the close button's icon says so.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const stepId = ref<string | null>(initial);
  const changes: Array<string | null> = [];
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(Tour, {
        steps,
        ...extra,
        stepId: stepId.value,
        onStepChange: (id: string | null) => {
          changes.push(id);
          stepId.value = id;
        },
      }),
  });
  app.mount(host);
  mounted.push({ app, host });
  await settle();
  // Opening reports too: zag 1.43's start clears the step, then sets it.
  changes.length = 0;
  return { changes, stepId };
}

const title = () => document.querySelector(".tour__title")?.textContent;
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>(".tour__actions button")];
const button = (text: string) => buttons().find((b) => b.textContent?.trim() === text);
const cardState = () =>
  document.querySelector('[data-scope="tour"][data-part="content"]')?.getAttribute("data-state");

describe("Tour actions", () => {
  it("opens a step that has neither a target nor a type", async () => {
    await mount("one");
    expect(title()).toBe("Welcome");
  });

  it("treats an action with no `action` as Next", async () => {
    const { changes } = await mount("one");
    const start = button("Start")!;
    expect(start.dataset.type).toBe("next");
    expect(start.className).toContain("btn--primary");
    start.click();
    await settle();
    expect(changes).toEqual(["two"]);
    expect(title()).toBe("Projects");
  });

  it("names every action button by its visible label", async () => {
    await mount("one");
    expect(buttons().map((b) => b.getAttribute("aria-label"))).toEqual(["Start"]);
    button("Start")!.click();
    await settle();
    expect(buttons().map((b) => [b.textContent?.trim(), b.getAttribute("aria-label")])).toEqual([
      ["Back", "Back"],
      ["Next", "Next"],
    ]);
    button("Next")!.click();
    await settle();
    expect(button("Done")!.getAttribute("aria-label")).toBe("Done");
  });
});

describe("Tour stepId", () => {
  it("jumps when the prop changes", async () => {
    const { stepId } = await mount("one");
    stepId.value = "three";
    await settle();
    expect(title()).toBe("That's all");
  });

  it("reports a dismissal as null, and stays closed", async () => {
    const { changes } = await mount("three");
    button("Done")!.click();
    await settle();
    expect(changes).toEqual([null]);
    expect(cardState()).toBe("closed");
  });
});

/**
 * A tour whose steps name no actions ended on a Back button and a disabled
 * Next, so the only way out of its last step was the close button. The last
 * step's default row is Back and Done, and Done takes Next's primary look.
 */
describe("Tour default actions", () => {
  it("ends the last step with a primary Done that closes the tour", async () => {
    const { changes } = await mount("one", PLAIN);
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(["Back", "Next"]);
    button("Next")!.click();
    await settle();
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(["Back", "Done"]);
    const done = button("Done")!;
    expect(done.dataset.type).toBe("close");
    expect(done.disabled).toBe(false);
    expect(done.className).toContain("btn--primary");
    done.click();
    await settle();
    expect(changes.at(-1)).toBe(null);
    expect(cardState()).toBe("closed");
  });

  it("takes the Done label from `doneLabel`", async () => {
    await mount("two", PLAIN, { doneLabel: "Finish" });
    expect(buttons().map((b) => [b.textContent?.trim(), b.getAttribute("aria-label")])).toEqual([
      ["Back", "Back"],
      ["Finish", "Finish"],
    ]);
  });

  it("leaves a step's own dismiss action secondary", async () => {
    await mount("three");
    expect(button("Done")!.className).toContain("btn--secondary");
  });
});

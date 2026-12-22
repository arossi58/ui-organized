import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import Tour from "./Tour.svelte";
import type { TourStep } from "./Tour.types.js";

/**
 * Every `flushSync` zag makes, counted when Svelte was running an effect at
 * the time; see "Tour and flushSync" below. Passed through unchanged.
 */
const flushes = vi.hoisted(() => ({ inEffect: 0 }));
vi.mock("svelte", async (importOriginal) => {
  const svelte = await importOriginal<typeof import("svelte")>();
  // Svelte's own note of the effect it is running, null between them. An
  // internal: a Svelte that drops it fails here rather than letting the
  // count below pass with nothing counted.
  const internal = (await import("svelte/internal/client" as string)) as {
    active_effect?: unknown;
  };
  if (!("active_effect" in internal)) {
    throw new Error("svelte/internal/client no longer exports active_effect: rewrite this check");
  }
  const flushSync = ((fn?: () => unknown) => {
    if (internal.active_effect != null) flushes.inEffect++;
    return svelte.flushSync(fn as () => void);
  }) as typeof svelte.flushSync;
  return { ...svelte, flushSync };
});

/**
 * The action row of a running tour, pressed. The parity gate compares the card
 * each step renders (`browser/scenarios/Tour.ts`) but drives no buttons. React
 * pins the same cases in `Tour.test.tsx`, and Vue in its own `Tour.test.ts`.
 *
 * - A step with no `target` and no `type` is documented as a centred step. zag
 *   throws on it ("has no target or type"), so the facade has to infer it.
 * - An action with no `action` is documented as a "next". zag reads a missing
 *   one as a custom action with no function, so `{ label: "Start" }` did nothing.
 * - zag labels next, prev and dismiss buttons "next step", "previous step" and
 *   "close tour", over the button's text (WCAG 2.5.3, label in name).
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve));
  await tick();
};

/** zag 1.43, which Ark Svelte bundles, opens a tour rendered with a `stepId`. */
async function mount() {
  const changes: Array<string | null> = [];
  render(Tour, { steps: STEPS, stepId: "one", onStepChange: (id) => changes.push(id) });
  await settle();
  return { changes };
}

const title = () => document.querySelector(".tour__title")?.textContent;
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>(".tour__actions button")];
const button = (text: string) => buttons().find((b) => b.textContent?.trim() === text);

describe("Tour actions", () => {
  it("opens a step that has neither a target nor a type", async () => {
    await mount();
    expect(title()).toBe("Welcome");
  });

  it("treats an action with no `action` as Next", async () => {
    const { changes } = await mount();
    const start = button("Start")!;
    expect(start.dataset.type).toBe("next");
    expect(start.className).toContain("btn--primary");
    start.click();
    await settle();
    expect(changes).toContain("two");
    expect(title()).toBe("Projects");
  });

  it("names every action button by its visible label", async () => {
    await mount();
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

/**
 * A tour whose steps name no actions ended on a Back button and a disabled
 * Next, so the only way out of its last step was the close button. The last
 * step's default row is Back and Done, and Done takes Next's primary look.
 */
describe("Tour default actions", () => {
  const PLAIN: TourStep[] = [
    { id: "one", title: "Welcome", description: "A quick look round" },
    { id: "two", title: "That's all", description: "Off you go" },
  ];

  it("ends the last step with a primary Done that closes the tour", async () => {
    const changes: Array<string | null> = [];
    render(Tour, { steps: PLAIN, stepId: "one", onStepChange: (id) => changes.push(id) });
    await settle();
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
  });

  it("takes the Done label from `doneLabel`", async () => {
    render(Tour, { steps: PLAIN, stepId: "two", doneLabel: "Finish" });
    await settle();
    expect(buttons().map((b) => [b.textContent?.trim(), b.getAttribute("aria-label")])).toEqual([
      ["Back", "Back"],
      ["Finish", "Finish"],
    ]);
  });

  it("leaves a step's own dismiss action secondary", async () => {
    render(Tour, { steps: STEPS, stepId: "three" });
    await settle();
    expect(button("Done")!.className).toContain("btn--secondary");
  });
});

/**
 * The step sync acts on the prop, not on the machine. It used to re-run on the
 * tour's own state too, so a Next was undone by a prop that had not changed.
 * React's `Tour.tsx` had the same race.
 *
 * Closing is reported as `null`. zag 1.43 stopped clearing the step on dismiss,
 * so the callback never heard it, and the caller's state kept the last step.
 */
describe("Tour stepId", () => {
  it("still jumps when the prop changes", async () => {
    const view = render(Tour, { steps: STEPS, stepId: "one" });
    await settle();
    await view.rerender({ steps: STEPS, stepId: "three" });
    await settle();
    expect(title()).toBe("That's all");
  });

  it("stays closed once dismissed", async () => {
    const changes: Array<string | null> = [];
    // Wired the documented way: each change comes back as the prop.
    const view: { rerender?: (next: typeof props) => Promise<void> } = {};
    const props = {
      steps: STEPS,
      stepId: "three" as string | null,
      onStepChange: (id: string | null) => {
        changes.push(id);
        void view.rerender?.({ ...props, stepId: id });
      },
    };
    view.rerender = render(Tour, props).rerender;
    await settle();
    // Opening reports too: zag 1.43's start clears the step, then sets it.
    changes.length = 0;
    button("Done")!.click();
    await settle();
    expect(changes).toEqual([null]);
    expect(
      document
        .querySelector('[data-scope="tour"][data-part="content"]')
        ?.getAttribute("data-state"),
    ).toBe("closed");
  });
});

/**
 * zag commits a tour's step with `flushSync`, which Svelte 6 ignores while
 * effects are running. Svelte 5.61 warns about it in dev as
 * `flush_sync_ignored`, and the tour opened on mount and moved by its prop
 * from an effect (#250). The lockfile's Svelte predates that warning, so the
 * call is also caught where it is made: no `flushSync` while an effect runs.
 */
describe("Tour and flushSync", () => {
  it("opens on mount and follows a new stepId with no flushSync inside an effect", async () => {
    const warn = vi.spyOn(console, "warn");
    flushes.inEffect = 0;
    const view = render(Tour, { steps: STEPS, stepId: "one" });
    await settle();
    expect(title()).toBe("Welcome");
    await view.rerender({ steps: STEPS, stepId: "three" });
    await settle();
    expect(title()).toBe("That's all");
    expect(flushes.inEffect).toBe(0);
    const ignored = warn.mock.calls.filter(([message]) =>
      String(message).includes("flush_sync_ignored"),
    );
    expect(ignored).toEqual([]);
  });
});

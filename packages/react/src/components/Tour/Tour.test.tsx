// @vitest-environment jsdom
/**
 * The action row of a running tour, pressed. The parity gate compares the card
 * each step renders (`browser/scenarios/Tour.ts`) but drives no buttons. Here
 * the tour is opened the documented way, after mount, and its buttons pressed.
 *
 * - An action with no `action` is documented as a "next". zag reads a missing
 *   one as a custom action with no function, so `{ label: "Start" }` did nothing.
 * - zag labels next, prev and dismiss buttons "next step", "previous step" and
 *   "close tour", over the button's text, so a Start or Done button was
 *   announced as something it does not say (WCAG 2.5.3, label in name).
 */
import { StrictMode, act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { Tour } from "./Tour.js";
import type { TourStep } from "./Tour.types.js";
import { registerIconSet } from "../../icons/registry.js";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // zag reads the bare global `visualViewport`, which jsdom does not define; a
  // null one sends it down its own window fallback.
  (globalThis as { visualViewport?: VisualViewport | null }).visualViewport ??= null;
});

/* No `type` and no `target`: the centred step the docs promise, which the
   component has to infer, because the machine rejects a step with neither. */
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

const mounted: Array<{ root: Root; host: HTMLElement }> = [];
afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    act(() => root.unmount());
    host.remove();
  }
});

const settle = () => act(async () => {});

/** Steps that name no actions, so every row is the default one. */
const PLAIN: TourStep[] = [
  { id: "one", title: "Welcome", description: "A quick look round" },
  { id: "two", title: "That's all", description: "Off you go" },
];

/** Opens the tour after mount, as `TourProps.stepId` asks, and records each change. */
async function mount(steps: TourStep[] = STEPS, extra: { doneLabel?: string } = {}) {
  const changes: Array<string | null> = [];
  let open: (id: string) => void = () => {};
  function Harness() {
    const [stepId, setStepId] = useState<string | null>(null);
    open = setStepId;
    return (
      <Tour
        steps={steps}
        stepId={stepId}
        {...extra}
        onStepChange={(id) => {
          changes.push(id);
          setStepId(id);
        }}
      />
    );
  }
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(<Harness />));
  mounted.push({ root, host });
  await settle();
  await act(async () => open("one"));
  await settle();
  return { changes };
}

const title = () => document.querySelector(".tour__title")?.textContent;
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>(".tour__actions button")];
const button = (text: string) => buttons().find((b) => b.textContent === text);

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
    await act(async () => start.click());
    await settle();
    expect(changes).toContain("two");
    expect(title()).toBe("Projects");
  });

  it("names every action button by its visible label", async () => {
    await mount();
    expect(buttons().map((b) => b.getAttribute("aria-label"))).toEqual(["Start"]);
    await act(async () => button("Start")!.click());
    await settle();
    expect(buttons().map((b) => [b.textContent, b.getAttribute("aria-label")])).toEqual([
      ["Back", "Back"],
      ["Next", "Next"],
    ]);
    await act(async () => button("Next")!.click());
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
  it("ends the last step with a primary Done that closes the tour", async () => {
    const { changes } = await mount(PLAIN);
    expect(buttons().map((b) => b.textContent)).toEqual(["Back", "Next"]);
    await act(async () => button("Next")!.click());
    await settle();
    expect(buttons().map((b) => b.textContent)).toEqual(["Back", "Done"]);
    const done = button("Done")!;
    expect(done.dataset.type).toBe("close");
    expect(done.disabled).toBe(false);
    expect(done.className).toContain("btn--primary");
    await act(async () => done.click());
    await settle();
    expect(changes.at(-1)).toBe(null);
  });

  it("takes the Done label from `doneLabel`", async () => {
    await mount(PLAIN, { doneLabel: "Finish" });
    await act(async () => button("Next")!.click());
    await settle();
    expect(buttons().map((b) => [b.textContent, b.getAttribute("aria-label")])).toEqual([
      ["Back", "Back"],
      ["Finish", "Finish"],
    ]);
  });

  it("leaves a step's own dismiss action secondary", async () => {
    await mount();
    await act(async () => button("Start")!.click());
    await settle();
    await act(async () => button("Next")!.click());
    await settle();
    expect(button("Done")!.className).toContain("btn--secondary");
  });
});

/**
 * StrictMode, on in every new React app, mounts each component, unmounts it and
 * mounts it again in a development build, keeping its refs. Under React 19 that
 * unmount stops the tour's machine, and the second mount found its step already
 * applied, so a tour opened at mount never started (issue #211, development
 * only).
 *
 * Rendered without `act`, which runs React's effects before zag's machine has
 * started and hides the bug; here they run in the order a browser runs them.
 * Only React 19 orders them so: on React 18 these pass either way, and on 19
 * the first fails without the fix.
 */
describe("Tour under StrictMode", () => {
  const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  beforeAll(() => {
    environment.IS_REACT_ACT_ENVIRONMENT = false;
  });
  afterAll(() => {
    environment.IS_REACT_ACT_ENVIRONMENT = true;
  });

  const roots: Array<{ root: Root; host: HTMLElement }> = [];
  afterEach(() => {
    for (const { root, host } of roots.splice(0)) {
      root.unmount();
      host.remove();
    }
  });

  const tick = () => new Promise((resolve) => setTimeout(resolve, 50));
  const state = () =>
    document.querySelector('[data-scope="tour"][data-part="content"]')?.getAttribute("data-state");

  async function mountStrict(initialStepId: string | null) {
    const changes: Array<string | null> = [];
    let open: (id: string) => void = () => {};
    function Harness() {
      const [stepId, setStepId] = useState<string | null>(initialStepId);
      open = setStepId;
      return (
        <Tour
          steps={PLAIN}
          stepId={stepId}
          onStepChange={(id) => {
            changes.push(id);
            setStepId(id);
          }}
        />
      );
    }
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    roots.push({ root, host });
    root.render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );
    await tick();
    if (initialStepId == null) {
      open("one");
      await tick();
    }
    return { changes };
  }

  it("opens the step it mounts with", async () => {
    await mountStrict("one");
    expect(state()).toBe("open");
    expect(title()).toBe("Welcome");
  });

  it("opens a step set after mount", async () => {
    await mountStrict(null);
    expect(state()).toBe("open");
    expect(title()).toBe("Welcome");
  });

  it("stays closed once dismissed", async () => {
    // What the step-applying effect must still never do: closing updates the
    // machine before the parent's `null` arrives, and a run that saw the old
    // step on a closed tour would open it again.
    const { changes } = await mountStrict("one");
    button("Next")!.click();
    await tick();
    button("Done")!.click();
    await tick();
    await tick();
    expect(changes.at(-1)).toBe(null);
    expect(state()).toBe("closed");
  });
});

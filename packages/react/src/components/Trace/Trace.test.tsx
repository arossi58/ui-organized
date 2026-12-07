// @vitest-environment jsdom
/**
 * Trace's steps: the status in words after the title, a plain header without
 * details and a Collapsible trigger with them, and the open state: a running
 * step opens and closes when it's done, until the reader takes over.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { Trace, TraceStep } from "./Trace.js";
import type { TraceStepProps } from "./Trace.types.js";
import { registerIconSet } from "../../icons/registry.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function mount(node: ReactNode) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(node));
}

function render(node: ReactNode) {
  act(() => root.render(node));
}

/**
 * zag keeps a closing panel in `closing` (still `aria-expanded="true"`) until a
 * frame shows it has no exit animation, and its events land after a microtask.
 */
async function settle(work: () => void = () => {}) {
  await act(async () => work());
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

const step = (props: Partial<TraceStepProps> = {}) => (
  <Trace aria-label="Steps">
    <TraceStep title="Looked up order" {...props} />
  </Trace>
);

const li = () => container.querySelector("li")!;
const trigger = () => container.querySelector<HTMLButtonElement>("button.trace-step__header");
const expanded = () => trigger()!.getAttribute("aria-expanded");

describe("Trace", () => {
  it("is a list of steps, each with its status in words after the title", () => {
    mount(step({ status: "running", description: "Order #10471" }));
    const list = container.querySelector("ol")!;
    expect(list.className).toBe("trace");
    expect(list.getAttribute("aria-label")).toBe("Steps");
    expect(li().className).toContain("trace-step--running");
    expect(container.querySelector(".trace-step__title")!.textContent).toBe(
      "Looked up order, Running",
    );
    expect(container.querySelector(".trace-step__description")!.textContent).toBe("Order #10471");
    expect(container.querySelector(".trace-step__marker")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("translates the status, and draws a ring for pending, a check for done", () => {
    mount(step({ status: "error", statusLabel: "Échec" }));
    expect(container.querySelector(".trace-step__title")!.textContent).toBe(
      "Looked up order, Échec",
    );
    render(step({ status: "pending" }));
    expect(container.querySelector(".trace-step__dot")).not.toBeNull();
    render(step({ status: "done" }));
    expect(container.querySelector(".trace-step__dot")).toBeNull();
    expect(container.querySelector(".spinner")).toBeNull();
    render(step({ status: "running" }));
    expect(container.querySelector(".spinner")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("has a plain header without details, and a trigger with them", () => {
    mount(step());
    expect(trigger()).toBeNull();
    expect(container.querySelector("div.trace-step__header")).not.toBeNull();
    expect(container.querySelector(".collapsible__panel")).toBeNull();
    render(step({ children: "Shipped Monday." }));
    expect(trigger()).not.toBeNull();
    expect(container.querySelector(".trace-step__panel")!.textContent).toBe("Shipped Monday.");
  });

  it("opens while running and closes once it's done", async () => {
    mount(step({ status: "running", children: "Details" }));
    expect(expanded()).toBe("true");
    await settle(() => render(step({ status: "done", children: "Details" })));
    expect(expanded()).toBe("false");
  });

  it("keeps the reader's choice once they toggle it", async () => {
    const onOpenChange = vi.fn();
    mount(step({ status: "running", children: "Details", onOpenChange }));
    await settle(() => trigger()!.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(expanded()).toBe("false");
    // Still closed when the step finishes, and opened again only by the reader.
    await settle(() => render(step({ status: "done", children: "Details", onOpenChange })));
    expect(expanded()).toBe("false");
    await settle(() => trigger()!.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(expanded()).toBe("true");
    await settle(() => render(step({ status: "error", children: "Details", onOpenChange })));
    expect(expanded()).toBe("true");
  });

  it("starts from defaultOpen, and follows open when controlled", async () => {
    mount(step({ defaultOpen: true, children: "Details" }));
    expect(expanded()).toBe("true");
    await settle(() => render(step({ open: false, status: "running", children: "Details" })));
    expect(expanded()).toBe("false");
  });
});

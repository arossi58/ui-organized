import { beforeAll, describe, it, expect } from "vitest";
import { render, waitFor } from "@testing-library/svelte";
import Fixture from "./Tooltip.fixture.svelte";

/**
 * A trigger projected through `asChild`, which the parity gate reaches only
 * through the blocks that use it (Team's wall). React projects onto a single
 * element child by itself; here the caller asks for it.
 */
const within = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const bubble = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".tooltip__popup")].find(
    (popup) => popup.textContent?.trim() === name && popup.getAttribute("data-state") === "open",
  );

beforeAll(() => {
  // The open bubble is positioned against its trigger, and jsdom has no
  // ResizeObserver to watch either with.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe("Tooltip asChild", () => {
  it("makes the caller's element the trigger, with no button of its own", () => {
    const { container } = render(Fixture);
    const root = within(container, "projected");
    expect(root.querySelector("button")).toBeNull();
    expect(root.querySelector(".tooltip__trigger")).toBeNull();
    const link = root.querySelector("a")!;
    expect(root.firstElementChild).toBe(link);
    expect(link.getAttribute("data-scope")).toBe("tooltip");
    expect(link.getAttribute("data-part")).toBe("trigger");
    expect(link.getAttribute("data-state")).toBe("closed");
    expect(link.id).not.toBe("");
    // Its own look and attributes stay.
    expect([...link.classList]).toEqual(["mine"]);
    expect(link.getAttribute("href")).toBe("/team/vinny");
    expect(link.textContent).toBe("VR");
  });

  it("opens on focus, and describes the element", async () => {
    const { container } = render(Fixture);
    const link = within(container, "projected").querySelector("a")!;
    // A tooltip opens on focus from the keyboard, not on a click's.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    link.focus();
    await waitFor(() => expect(bubble("Vinny Rossi")).toBeDefined());
    expect(link.getAttribute("data-state")).toBe("open");
    expect(link.getAttribute("aria-describedby")).toBe(bubble("Vinny Rossi")!.id);
  });

  it("opens on hover", async () => {
    const { container } = render(Fixture);
    const link = within(container, "projected").querySelector("a")!;
    link.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    await waitFor(() => expect(bubble("Vinny Rossi")).toBeDefined());
  });

  it("keeps its own button without it", () => {
    const { container } = render(Fixture);
    const trigger = within(container, "own").firstElementChild!;
    expect(trigger.tagName).toBe("BUTTON");
    expect([...trigger.classList]).toEqual(["tooltip__trigger"]);
    expect(trigger.getAttribute("data-part")).toBe("trigger");
    expect(trigger.textContent).toBe("SD");
  });

  it("renders the element alone when disabled", () => {
    const { container } = render(Fixture);
    const link = within(container, "disabled").firstElementChild!;
    expect(link.tagName).toBe("A");
    expect(link.hasAttribute("data-scope")).toBe(false);
  });
});

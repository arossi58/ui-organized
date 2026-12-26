import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import Fixture from "./Popover.fixture.svelte";

type Close = "text" | "projected" | "icon" | "hidden" | "own-label" | "empty";

/**
 * The close control is named by its content (WCAG 2.5.3, Label in Name).
 *
 * Ark gives it `aria-label="close"`, which *replaces* the name its text gives
 * it: "Done" answered only to "close", so a voice-control user saying the word
 * on the button reached nothing. The parity fixture's close says "Close", the
 * one text that label happens to contain, so no gate saw it. React pins the same
 * cases in `Popover.test.tsx`, and Vue and Angular in their own Popover tests.
 */
beforeAll(() => {
  // The positioner watches its anchor's size, and jsdom ships no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

/** Mount an open popover and return its close control, once the portal holds it. */
const closeOf = async (close: Close) => {
  render(Fixture, { props: { close } });
  await tick();
  return document.querySelector<HTMLElement>('[data-scope="popover"][data-part="close-trigger"]')!;
};

describe("PopoverClose name", () => {
  it("is its own text, with no label to replace it", async () => {
    const close = await closeOf("text");
    expect(close.hasAttribute("aria-label")).toBe(false);
    expect(screen.getByRole("button", { name: "Done", hidden: true })).toBe(close);
  });

  it("is the projected element's text when rendered through `asChild`", async () => {
    const close = await closeOf("projected");
    expect(close.hasAttribute("aria-label")).toBe(false);
    expect(screen.getByRole("button", { name: "Got it", hidden: true })).toBe(close);
  });

  it("is 'Close' when it shows no text, an icon alone", async () => {
    expect((await closeOf("icon")).getAttribute("aria-label")).toBe("Close");
  });

  it("is 'Close' when its only text is hidden from assistive technology", async () => {
    expect((await closeOf("hidden")).getAttribute("aria-label")).toBe("Close");
  });

  it("is the caller's own label when given one", async () => {
    expect((await closeOf("own-label")).getAttribute("aria-label")).toBe("Dismiss tips");
  });

  it("follows its text when the text arrives after mount", async () => {
    const close = await closeOf("empty");
    expect(close.getAttribute("aria-label")).toBe("Close");
    close.append("Done");
    // A MutationObserver reports on a microtask, and Svelte flushes on the next.
    await new Promise((resolve) => setTimeout(resolve));
    expect(close.hasAttribute("aria-label")).toBe(false);
  });
});

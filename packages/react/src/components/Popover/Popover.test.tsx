// @vitest-environment jsdom
/**
 * The close control is named by its content (WCAG 2.5.3, Label in Name).
 *
 * Ark gives it `aria-label="close"`, which *replaces* the name its text gives
 * it: "Done" answered only to "close", so a voice-control user saying the word
 * on the button reached nothing. The parity fixture's close says "Close", the
 * one text that label happens to contain, so no gate saw it. Svelte, Vue and
 * Angular pin the same cases in their own Popover tests.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./Popover.js";
import { Button } from "../Button/index.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // The positioner watches its anchor's size, and jsdom ships no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

/** Mount an open popover around `close` and return the close control. */
function mountClose(close: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <Popover defaultOpen>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>{close}</PopoverContent>
      </Popover>,
    ),
  );
  return document.querySelector<HTMLElement>('[data-scope="popover"][data-part="close-trigger"]')!;
}

describe("PopoverClose name", () => {
  it("is its own text, with no label to replace it", () => {
    const close = mountClose(<PopoverClose>Done</PopoverClose>);
    expect(close.textContent).toBe("Done");
    expect(close.hasAttribute("aria-label")).toBe(false);
  });

  it("is the projected element's text when rendered through `render`", () => {
    const close = mountClose(<PopoverClose render={<Button intent="secondary">Got it</Button>} />);
    expect(close.textContent?.trim()).toBe("Got it");
    expect(close.hasAttribute("aria-label")).toBe(false);
  });

  it("is 'Close' when it shows no text, an icon alone", () => {
    const close = mountClose(
      <PopoverClose>
        <svg aria-hidden="true" />
      </PopoverClose>,
    );
    expect(close.getAttribute("aria-label")).toBe("Close");
  });

  it("is 'Close' when its only text is hidden from assistive technology", () => {
    const close = mountClose(
      <PopoverClose>
        <span aria-hidden="true">×</span>
      </PopoverClose>,
    );
    expect(close.getAttribute("aria-label")).toBe("Close");
  });

  it("is the caller's own label when given one", () => {
    const close = mountClose(<PopoverClose aria-label="Dismiss tips">Done</PopoverClose>);
    expect(close.getAttribute("aria-label")).toBe("Dismiss tips");
  });

  it("follows its text when the text arrives after mount", async () => {
    const close = mountClose(<PopoverClose />);
    expect(close.getAttribute("aria-label")).toBe("Close");
    // A MutationObserver reports on a microtask.
    await act(async () => {
      close.append("Done");
    });
    expect(close.hasAttribute("aria-label")).toBe(false);
  });
});

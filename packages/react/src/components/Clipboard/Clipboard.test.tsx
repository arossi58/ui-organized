// @vitest-environment jsdom
/**
 * The trigger's accessible name is the text on it (WCAG 2.5.3, Label in Name).
 *
 * Ark names the trigger "Copy to clipboard" / "Copied to clipboard" whatever it
 * shows. That passed only while the visible text was the default "Copy", which
 * the name happens to contain; a `copyLabel` of "Copy URL" left a voice-control
 * user saying a word the button did not answer to. Svelte, Vue and Angular pin
 * the same cases in their own Clipboard tests.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { Clipboard } from "./Clipboard.js";
import { registerIconSet } from "../../icons/registry.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // The trigger's glyphs are icons; a stub set keeps the missing-set warning out.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  // jsdom has no clipboard, and the fallback it would take needs execCommand.
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()) },
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function mount(node: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(node));
  return container.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
}

describe("Clipboard trigger name", () => {
  it("is the copy label, and contains the visible text", () => {
    const trigger = mount(<Clipboard value="v" copyLabel="Copy URL" copiedLabel="Done" />);
    expect(trigger.textContent?.trim()).toBe("Copy URL");
    expect(trigger.getAttribute("aria-label")).toBe("Copy URL");
  });

  it("follows the copied label once copied", async () => {
    const trigger = mount(<Clipboard value="v" copyLabel="Copy URL" copiedLabel="Done" />);
    await act(async () => trigger.click());
    expect(trigger.textContent?.trim()).toBe("Done");
    expect(trigger.getAttribute("aria-label")).toBe("Done");
  });

  it("is the visible default too", () => {
    expect(mount(<Clipboard value="v" />).getAttribute("aria-label")).toBe("Copy");
  });

  it("keeps a name when the label is empty and the trigger shows only its icon", () => {
    expect(mount(<Clipboard value="v" copyLabel="" />).getAttribute("aria-label")).toBe(
      "Copy to clipboard",
    );
  });
});

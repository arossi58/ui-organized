import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, cleanup, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import Clipboard from "./Clipboard.svelte";

/**
 * The trigger's accessible name is the text on it (WCAG 2.5.3, Label in Name).
 *
 * Ark names the trigger "Copy to clipboard" / "Copied to clipboard" whatever it
 * shows. That passed only while the visible text was the default "Copy", which
 * the name happens to contain; a `copyLabel` of "Copy URL" left a voice-control
 * user saying a word the button did not answer to. React pins the same cases in
 * `Clipboard.test.tsx`, and Vue and Angular in their own Clipboard tests.
 */
beforeAll(() => {
  // jsdom has no clipboard, and the fallback it would take needs execCommand.
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()) },
  });
});
afterEach(cleanup);

const triggerOf = (props: Record<string, unknown>) => {
  const { container } = render(Clipboard, { props: { value: "v", ...props } });
  return container.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
};

describe("Clipboard trigger name", () => {
  it("is the copy label, and contains the visible text", () => {
    const trigger = triggerOf({ copyLabel: "Copy URL", copiedLabel: "Done" });
    expect(trigger.textContent?.trim()).toBe("Copy URL");
    expect(trigger.getAttribute("aria-label")).toBe("Copy URL");
    expect(screen.getByRole("button", { name: "Copy URL" })).toBe(trigger);
  });

  it("follows the copied label once copied", async () => {
    const trigger = triggerOf({ copyLabel: "Copy URL", copiedLabel: "Done" });
    trigger.click();
    await tick();
    expect(trigger.textContent?.trim()).toBe("Done");
    expect(trigger.getAttribute("aria-label")).toBe("Done");
  });

  it("is the visible default too", () => {
    expect(triggerOf({}).getAttribute("aria-label")).toBe("Copy");
  });

  it("keeps a name when the label is empty and the trigger shows only its icon", () => {
    expect(triggerOf({ copyLabel: "" }).getAttribute("aria-label")).toBe("Copy to clipboard");
  });
});

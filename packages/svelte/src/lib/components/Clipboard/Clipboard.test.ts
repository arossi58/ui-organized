import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, cleanup, screen } from "@testing-library/svelte";
import { tick, type Component } from "svelte";
import Clipboard from "./Clipboard.svelte";
import CodeBlock from "../CodeBlock/CodeBlock.svelte";

/**
 * The trigger's accessible name is the text on it (WCAG 2.5.3, Label in Name).
 *
 * Ark names the trigger "Copy to clipboard" / "Copied to clipboard" whatever it
 * shows. That passed only while the visible text was the default "Copy", which
 * the name happens to contain; a `copyLabel` of "Copy URL" left a voice-control
 * user saying a word the button did not answer to. React pins the same cases in
 * `Clipboard.test.tsx`, and Vue and Angular in their own Clipboard tests.
 */
// jsdom has no clipboard, and the fallback it would take needs execCommand.
function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}
const allowCopy = () => stubClipboard(vi.fn(() => Promise.resolve()));
beforeAll(allowCopy);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  allowCopy();
});

/** Lets a write's promise chain settle, then renders. */
async function settled() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
  await tick();
}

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
    await settled();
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

/**
 * #271: a copy the browser refuses must not say "Copied".
 *
 * Ark's machine entered its copied state on every press without waiting for the
 * write, so a page without clipboard permission showed "Copied" over an empty
 * clipboard, and the rejection went unhandled. React, Vue and Angular pin the
 * same cases.
 */
describe("Clipboard copy outcome", () => {
  /** Unhandled rejections Node reports while `run` and one macrotask after it run. */
  async function unhandledDuring(run: () => Promise<void>) {
    const seen: unknown[] = [];
    const record = (reason: unknown) => seen.push(reason);
    process.on("unhandledRejection", record);
    try {
      await run();
      await new Promise((resolve) => setTimeout(resolve, 0));
    } finally {
      process.off("unhandledRejection", record);
    }
    return seen;
  }

  // The two take different props; the cast only lets one table hold both.
  const both = [
    ["Clipboard", Clipboard, { value: "v" }],
    ["CodeBlock", CodeBlock, { code: "v" }],
  ] as unknown as [string, Component<Record<string, unknown>>, Record<string, unknown>][];
  const mountIn = (
    component: Component<Record<string, unknown>>,
    props: Record<string, unknown>,
  ) => {
    const { container } = render(component, { props });
    return {
      container,
      trigger: container.querySelector<HTMLButtonElement>('[data-part="trigger"]')!,
    };
  };

  it.each(both)(
    "%s: says Copied once the write succeeds, and reverts after the timeout",
    async (_, component, props) => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      stubClipboard(writeText);
      const { trigger } = mountIn(component, props);

      trigger.click();
      await settled();
      expect(writeText).toHaveBeenCalledWith("v");
      expect(trigger.textContent?.trim()).toBe("Copied");
      expect(trigger.getAttribute("aria-label")).toBe("Copied");
      expect(trigger.hasAttribute("data-copied")).toBe(true);

      vi.advanceTimersByTime(3000);
      await tick();
      expect(trigger.textContent?.trim()).toBe("Copy");
      expect(trigger.getAttribute("aria-label")).toBe("Copy");
      expect(trigger.hasAttribute("data-copied")).toBe(false);
    },
  );

  it("reports each success to onStatusChange", async () => {
    const onStatusChange = vi.fn();
    const trigger = triggerOf({ onStatusChange });
    trigger.click();
    await settled();
    expect(onStatusChange.mock.calls).toEqual([[true]]);
  });

  it.each(both)(
    "%s: stays on Copy when the write is refused, and reports it",
    async (_, component, props) => {
      const error = new DOMException("denied", "NotAllowedError");
      stubClipboard(() => Promise.reject(error));
      const onCopyError = vi.fn();
      const { container, trigger } = mountIn(component, { ...props, onCopyError });

      const unhandled = await unhandledDuring(async () => {
        trigger.click();
        await settled();
      });
      expect(trigger.textContent?.trim()).toBe("Copy");
      expect(trigger.getAttribute("aria-label")).toBe("Copy");
      expect(container.querySelector("[data-copied]")).toBeNull();
      expect(onCopyError.mock.calls).toEqual([[error]]);
      expect(unhandled).toEqual([]);
    },
  );

  it("leaves no rejection unhandled when nobody listens for the error", async () => {
    stubClipboard(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    const trigger = triggerOf({});
    const unhandled = await unhandledDuring(async () => {
      trigger.click();
      await settled();
    });
    expect(unhandled).toEqual([]);
    expect(trigger.textContent?.trim()).toBe("Copy");
  });
});

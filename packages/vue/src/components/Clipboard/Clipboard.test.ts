// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { createApp, h, nextTick, type App, type Component } from "vue";
import Clipboard from "./Clipboard.vue";
import CodeBlock from "../CodeBlock/CodeBlock.vue";

/**
 * The trigger's accessible name is the text on it (WCAG 2.5.3, Label in Name).
 *
 * Ark names the trigger "Copy to clipboard" / "Copied to clipboard" whatever it
 * shows. That passed only while the visible text was the default "Copy", which
 * the name happens to contain; a `copyLabel` of "Copy URL" left a voice-control
 * user saying a word the button did not answer to. React and Svelte pin the
 * same cases in their own Clipboard tests, and Angular in `clipboard.spec.ts`.
 */
// jsdom has no clipboard, and the fallback it would take needs execCommand.
function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}
const allowCopy = () => stubClipboard(vi.fn(() => Promise.resolve()));
beforeAll(allowCopy);

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.useRealTimers();
  allowCopy();
});

function mountIn(component: Component, props: Record<string, unknown>) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render: () => h(component, props) });
  app.mount(host);
  mounted.push({ app, host });
  return { host, trigger: host.querySelector<HTMLButtonElement>('[data-part="trigger"]')! };
}
const mount = (props: Record<string, unknown>) =>
  mountIn(Clipboard, { value: "v", ...props }).trigger;

/** Lets a write's promise chain settle, then renders. */
async function settled() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
  await nextTick();
}

describe("Clipboard trigger name", () => {
  it("is the copy label, and contains the visible text", () => {
    const trigger = mount({ copyLabel: "Copy URL", copiedLabel: "Done" });
    expect(trigger.textContent?.trim()).toBe("Copy URL");
    expect(trigger.getAttribute("aria-label")).toBe("Copy URL");
  });

  it("follows the copied label once copied", async () => {
    const trigger = mount({ copyLabel: "Copy URL", copiedLabel: "Done" });
    trigger.click();
    await settled();
    expect(trigger.textContent?.trim()).toBe("Done");
    expect(trigger.getAttribute("aria-label")).toBe("Done");
  });

  it("is the visible default too", () => {
    expect(mount({}).getAttribute("aria-label")).toBe("Copy");
  });

  it("keeps a name when the label is empty and the trigger shows only its icon", () => {
    expect(mount({ copyLabel: "" }).getAttribute("aria-label")).toBe("Copy to clipboard");
  });
});

/**
 * #271: a copy the browser refuses must not say "Copied".
 *
 * Ark's machine entered its copied state on every press without waiting for the
 * write, so a page without clipboard permission showed "Copied" over an empty
 * clipboard, and the rejection went unhandled. React, Svelte and Angular pin
 * the same cases.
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

  const both: [string, Component, Record<string, unknown>][] = [
    ["Clipboard", Clipboard, { value: "v" }],
    ["CodeBlock", CodeBlock, { code: "v" }],
  ];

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
      await nextTick();
      expect(trigger.textContent?.trim()).toBe("Copy");
      expect(trigger.getAttribute("aria-label")).toBe("Copy");
      expect(trigger.hasAttribute("data-copied")).toBe(false);
    },
  );

  it("emits statusChange for each success", async () => {
    const onStatusChange = vi.fn();
    const trigger = mount({ onStatusChange });
    trigger.click();
    await settled();
    expect(onStatusChange.mock.calls).toEqual([[true]]);
  });

  it.each(both)(
    "%s: stays on Copy when the write is refused, and emits copyError",
    async (_, component, props) => {
      const error = new DOMException("denied", "NotAllowedError");
      stubClipboard(() => Promise.reject(error));
      const onCopyError = vi.fn();
      const { host, trigger } = mountIn(component, { ...props, onCopyError });

      const unhandled = await unhandledDuring(async () => {
        trigger.click();
        await settled();
      });
      expect(trigger.textContent?.trim()).toBe("Copy");
      expect(trigger.getAttribute("aria-label")).toBe("Copy");
      expect(host.querySelector("[data-copied]")).toBeNull();
      expect(onCopyError.mock.calls).toEqual([[error]]);
      expect(unhandled).toEqual([]);
    },
  );

  it("leaves no rejection unhandled when nobody listens for the error", async () => {
    stubClipboard(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    const trigger = mount({});
    const unhandled = await unhandledDuring(async () => {
      trigger.click();
      await settled();
    });
    expect(unhandled).toEqual([]);
    expect(trigger.textContent?.trim()).toBe("Copy");
  });
});

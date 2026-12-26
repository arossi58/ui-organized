// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import Clipboard from "./Clipboard.vue";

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
beforeAll(() => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()) },
  });
});

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

function mount(props: Record<string, unknown>) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render: () => h(Clipboard, { value: "v", ...props }) });
  app.mount(host);
  mounted.push({ app, host });
  return host.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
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
    await nextTick();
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

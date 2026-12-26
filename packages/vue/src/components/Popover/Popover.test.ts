// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from "vitest";
import { createApp, h, nextTick, type App, type VNodeChild } from "vue";
import Popover from "./Popover.vue";
import PopoverClose from "./PopoverClose.vue";
import PopoverContent from "./PopoverContent.vue";
import PopoverTrigger from "./PopoverTrigger.vue";
import Button from "../Button/Button.vue";

/**
 * The close control is named by its content (WCAG 2.5.3, Label in Name).
 *
 * Ark gives it `aria-label="close"`, which *replaces* the name its text gives
 * it: "Done" answered only to "close", so a voice-control user saying the word
 * on the button reached nothing. The parity fixture's close says "Close", the
 * one text that label happens to contain, so no gate saw it. React and Svelte
 * pin the same cases in their own Popover tests, and Angular in `popover.spec.ts`.
 */
// An open popover is positioned by floating-ui, which watches sizes. jsdom
// has no ResizeObserver.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

/** Mount an open popover around `close` and return the close control. */
async function mountClose(close: () => VNodeChild) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(Popover, { defaultOpen: true }, () => [
        h(PopoverTrigger, null, () => "Open"),
        h(PopoverContent, null, close),
      ]),
  });
  app.mount(host);
  mounted.push({ app, host });
  await nextTick();
  return document.querySelector<HTMLElement>('[data-scope="popover"][data-part="close-trigger"]')!;
}

describe("PopoverClose name", () => {
  it("is its own text, with no label to replace it", async () => {
    const close = await mountClose(() => h(PopoverClose, null, () => "Done"));
    expect(close.textContent).toBe("Done");
    expect(close.hasAttribute("aria-label")).toBe(false);
  });

  it("is the projected element's text when rendered through `as-child`", async () => {
    const close = await mountClose(() =>
      h(PopoverClose, { asChild: true }, () => h(Button, { intent: "secondary" }, () => "Got it")),
    );
    expect(close.textContent?.trim()).toBe("Got it");
    expect(close.hasAttribute("aria-label")).toBe(false);
  });

  it("is 'Close' when it shows no text, an icon alone", async () => {
    const close = await mountClose(() =>
      h(PopoverClose, null, () => h("svg", { "aria-hidden": "true" })),
    );
    expect(close.getAttribute("aria-label")).toBe("Close");
  });

  it("is 'Close' when its only text is hidden from assistive technology", async () => {
    const close = await mountClose(() =>
      h(PopoverClose, null, () => h("span", { "aria-hidden": "true" }, "×")),
    );
    expect(close.getAttribute("aria-label")).toBe("Close");
  });

  it("is the caller's own label when given one", async () => {
    const close = await mountClose(() =>
      h(PopoverClose, { "aria-label": "Dismiss tips" }, () => "Done"),
    );
    expect(close.getAttribute("aria-label")).toBe("Dismiss tips");
  });

  it("follows its text when the text arrives after mount", async () => {
    const close = await mountClose(() => h(PopoverClose));
    expect(close.getAttribute("aria-label")).toBe("Close");
    close.append("Done");
    // A MutationObserver reports on a microtask, and Vue patches on the next.
    await new Promise((resolve) => setTimeout(resolve));
    expect(close.hasAttribute("aria-label")).toBe(false);
  });
});

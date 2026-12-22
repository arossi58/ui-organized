// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import Editable from "./Editable.vue";

/**
 * WCAG 2.5.3, label in name: Save is named by its text. zag labels it "submit",
 * which replaced the name, so a voice-control user saying "Save" reached
 * nothing. Edit and Cancel keep zag's labels, which contain their text. React,
 * Svelte and Angular pin the same case in their own Editable tests.
 */
const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

describe("Editable controls", () => {
  it("names the Save button by its text", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () => h(Editable, { showControls: true, defaultValue: "Vinny" }),
    });
    app.mount(host);
    mounted.push({ app, host });
    await nextTick();
    const save = host.querySelector<HTMLButtonElement>('[data-part="submit-trigger"]')!;
    expect(save.textContent?.trim()).toBe("Save");
    expect(save.hasAttribute("aria-label")).toBe(false);
  });
});

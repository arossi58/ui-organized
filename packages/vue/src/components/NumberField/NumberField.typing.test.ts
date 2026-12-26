// @vitest-environment jsdom
//
// A file of its own because NumberField.test.ts runs on the server environment.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import NumberField from "./NumberField.vue";

/**
 * #306: with a currency format, zag hands the formatted value over as
 * `defaultValue`, zag-vue renames it `value`, and Vue writes `value` on every
 * render, so "2" became "$2.00" while it was being typed.
 */
const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.restoreAllMocks();
});

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve));
};

describe("NumberField typing", () => {
  it("keeps what is typed into a currency field while it is typed", async () => {
    // No icon set is registered in a unit test, so the steppers say so.
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(NumberField, {
          label: "Budget",
          defaultValue: 1299.5,
          format: { style: "currency", currency: "USD" },
        }),
    });
    app.mount(host);
    mounted.push({ app, host });
    await settle();
    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
    expect(input.value).toBe("$1,299.50");

    input.focus();
    for (const text of ["2", "20"]) {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      expect(input.value).toBe(text);
    }
  });
});

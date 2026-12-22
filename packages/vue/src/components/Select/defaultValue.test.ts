// @vitest-environment jsdom
// #220: React's `defaultValue` takes a multiple Select's initial values, an
// array, and so does Vue's, beside its own `defaultValues`.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, type App, type Component } from "vue";
import Select from "./Select.vue";
import Combobox from "../Combobox/Combobox.vue";

const OPTIONS = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry" },
];

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.restoreAllMocks();
});

async function mount(component: Component, props: Record<string, unknown>) {
  // No icon set is registered in a unit test, so the chevron says so.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () => h(component, { label: "Fruit", options: OPTIONS, name: "fruit", ...props }),
  });
  app.mount(host);
  mounted.push({ app, host });
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve));
  return host;
}

describe.each([
  ["Select", Select],
  ["Combobox", Combobox],
] as const)("%s", (_, component) => {
  const chosen = (host: HTMLElement) =>
    [...host.querySelectorAll(".tag__label")].map((label) => label.textContent?.trim());

  it("starts a multiple one on `defaultValue`'s values, as React's does", async () => {
    const host = await mount(component, { multiple: true, defaultValue: ["a", "c"] });
    expect(chosen(host)).toEqual(["Apple", "Cherry"]);
  });

  it("takes `defaultValues` over `defaultValue`", async () => {
    const host = await mount(component, {
      multiple: true,
      defaultValues: ["b"],
      defaultValue: ["a", "c"],
    });
    expect(chosen(host)).toEqual(["Banana"]);
  });
});

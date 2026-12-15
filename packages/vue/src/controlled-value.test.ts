// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import Accordion from "./components/Accordion/Accordion.vue";
import Tabs from "./components/Tabs/Tabs.vue";
import Radio from "./components/Radio/Radio.vue";
import RadioCardGroup from "./components/RadioCardGroup/RadioCardGroup.vue";

/**
 * Ark's Vue roots read a controlled value from `modelValue`, not `value`.
 * Handed `value`, they ignore it and print it as a stray attribute, so
 * `v-model` set nothing: each component showed its default until clicked.
 * Parity never caught it because its cases set `defaultValue`.
 */
const render = (component: Component, props: Record<string, unknown>) =>
  renderToString(createSSRApp({ render: () => h(component, props) }));

const second = (html: string, part: string) =>
  [...html.matchAll(new RegExp(`data-part="${part}"[^>]*>`, "g"))].map((m) => m[0])[1] ?? "";

describe("a controlled value reaches Ark", () => {
  it("Accordion opens the items its v-model names", async () => {
    const html = await render(Accordion, {
      items: [
        { value: "a", title: "A", content: "x" },
        { value: "b", title: "B", content: "y" },
      ],
      modelValue: ["b"],
    });
    expect(second(html, "item")).toContain('data-state="open"');
    expect(html).not.toMatch(/data-part="root"[^>]* value=/);
  });

  it("Tabs selects the tab its v-model names", async () => {
    const html = await render(Tabs, {
      tabs: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
      modelValue: "b",
    });
    expect(second(html, "trigger")).toContain('aria-selected="true"');
    expect(html).not.toMatch(/data-part="root"[^>]* value=/);
  });

  it.each([
    ["Radio", Radio],
    ["RadioCardGroup", RadioCardGroup],
  ])("%s checks the option its v-model names", async (_name, component) => {
    const html = await render(component, {
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
      modelValue: "b",
    });
    expect(second(html, "item")).toContain('data-state="checked"');
  });
});

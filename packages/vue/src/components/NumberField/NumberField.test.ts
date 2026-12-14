// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import NumberField from "./NumberField.vue";

describe("NumberField on the server", () => {
  it("writes one `for` on its label, and it is the input's id", async () => {
    const html = await renderToString(createSSRApp(() => h(NumberField, { label: "Quantity" })));
    const label = html.match(/<label[^>]*>/)?.[0] ?? "";
    const fors = [...label.matchAll(/\sfor="([^"]*)"/g)].map((m) => m[1]);
    const inputId = html.match(/<input[^>]*\sid="([^"]*)"/)?.[1];
    expect(fors).toHaveLength(1);
    expect(fors[0]).toBe(inputId);
  });
});

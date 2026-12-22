import { describe, it, expect, vi, afterEach } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { Field, FieldControl, Label } from "./index.js";

/**
 * A label with no field around it (#208). React's `FieldLabel` is also
 * exported as `Label` and renders on its own; this one threw inside Ark's
 * `Field.Label`, which reads its field with no fallback.
 */
const render = async (node: () => ReturnType<typeof h>) =>
  (await renderToString(createSSRApp({ render: node }))).replace(/<!--[^]*?-->/g, "");

describe("Label", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renders React's plain label outside a field, without a warning", async () => {
    const warn = vi.spyOn(console, "warn");
    expect(await render(() => h(Label, null, () => "Email address"))).toBe(
      '<label class="field__label">Email address</label>',
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps the caller's for, id and class", async () => {
    const html = await render(() =>
      h(Label, { for: "email", id: "mine", class: "extra" }, () => "Email address"),
    );
    expect(html).toBe(
      '<label class="field__label extra" for="email" id="mine">Email address</label>',
    );
  });

  it("is the field's label inside one", async () => {
    const html = await render(() =>
      h(Field, null, () => [h(Label, null, () => "Email"), h(FieldControl)]),
    );
    expect(html).toMatch(
      /<label data-scope="field" data-part="label" id="[^"]+:label" for="[^"]+"[^>]*class="field__label">Email<\/label>/,
    );
  });
});

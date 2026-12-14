// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { createApp, createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "vue/server-renderer";
import Button from "./Button.vue";

/**
 * `download` is `boolean | string`, so Vue casts an absent value to `false`
 * unless the prop has a default, and an anchor then renders `download="false"`.
 * Any `download` attribute, whatever its value, makes a browser save a
 * same-origin link's target instead of following it. The parity contract never
 * compares `download`, so only this test catches it.
 */
describe("Button as a link", () => {
  it("renders no download attribute unless one is given", async () => {
    const html = await renderToString(
      createSSRApp({ render: () => h(Button, { href: "/pricing" }, () => "Pricing") }),
    );
    expect(html).toContain('href="/pricing"');
    expect(html).not.toContain("download");

    const host = document.createElement("div");
    const app = createApp({ render: () => h(Button, { href: "/pricing" }, () => "Pricing") });
    app.mount(host);
    expect(host.querySelector("a")!.hasAttribute("download")).toBe(false);
    app.unmount();
  });

  it("passes a download the caller gives", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(Button, { href: "/report.pdf", download: "report" }, () => "Report"),
      }),
    );
    expect(html).toContain('download="report"');
  });

  /**
   * A router link builds its own `href` from `to` and applies the attributes it
   * is handed after it. Handing it `href: undefined` wiped the href it built.
   */
  it("hands an asChild element only the link attributes it was given", () => {
    const RouterLinkLike = defineComponent({
      inheritAttrs: false,
      setup(_, { attrs, slots }) {
        return () => h("a", { href: "/built-from-to", ...attrs }, slots.default?.());
      },
    });
    const host = document.createElement("div");
    const app = createApp({
      render: () =>
        h(
          Button,
          { asChild: true, variant: "link" },
          { default: () => h(RouterLinkLike, null, () => "Docs") },
        ),
    });
    app.mount(host);
    const a = host.querySelector("a")!;
    expect(a.getAttribute("href")).toBe("/built-from-to");
    expect(a.hasAttribute("download")).toBe(false);
    expect(a.classList).toContain("btn");
    app.unmount();
  });
});

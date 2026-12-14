// The Vue blocks in jsdom. React's react-blocks tests are the twin; the parity
// gate compares the two libraries' markup directly.
import { createApp, createSSRApp, h, nextTick, ref, type App, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Container, Grid, Section } from "./index.js";

let host: HTMLElement | undefined;
let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  host?.remove();
  host = undefined;
  vi.restoreAllMocks();
});

const content = () => h("p", "Content");

function mount(component: Component, props: Record<string, unknown> = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, props, { default: content }) });
  app.mount(host);
  return host.firstElementChild as HTMLElement;
}

const ssr = (component: Component, props: Record<string, unknown> = {}) =>
  renderToString(createSSRApp({ render: () => h(component, props, { default: content }) }));

/** Vue's fragment anchors (`<!--[-->`, `<!--]-->`) are bookkeeping, not markup. */
const withoutAnchors = (html: string) => html.replace(/<!--[[\]]-->/g, "");

describe("Section", () => {
  it("defaults to a default-tone, md-padded section around an lg column", () => {
    const el = mount(Section);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe("block-section block-section--default block-section--padding-md");
    expect(el.hasAttribute("data-tone")).toBe(false);
    const inner = el.firstElementChild as HTMLElement;
    expect(inner.tagName).toBe("DIV");
    expect(inner.className).toBe("block-container block-container--lg block-section__inner");
    expect(inner.innerHTML).toBe("<p>Content</p>");
    expect(el.children).toHaveLength(1);
  });

  it.each(["default", "subtle", "inverse", "none"] as const)("tone %s", (tone) => {
    const el = mount(Section, { tone });
    expect(el.classList.contains(`block-section--${tone}`)).toBe(true);
    expect(el.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
  });

  it.each(["none", "sm", "md", "lg"] as const)("padding %s", (padding) => {
    const el = mount(Section, { padding });
    expect(el.className).toBe(
      `block-section block-section--default block-section--padding-${padding}`,
    );
  });

  it.each(["sm", "md", "lg", "full"] as const)("width %s goes on the inner column", (width) => {
    const el = mount(Section, { width });
    expect(el.className).not.toContain("block-container");
    expect((el.firstElementChild as HTMLElement).className).toBe(
      `block-container block-container--${width} block-section__inner`,
    );
  });

  it("renders another host element with `as`", () => {
    const el = mount(Section, { as: "footer", tone: "inverse" });
    expect(el.tagName).toBe("FOOTER");
    expect(el.className).toBe("block-section block-section--inverse block-section--padding-md");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(el.firstElementChild?.classList.contains("block-section__inner")).toBe(true);
  });

  it("an inverse tone's data-tone wins over the caller's, as in React", () => {
    const el = mount(Section, { tone: "inverse", "data-tone": "light" });
    expect(el.getAttribute("data-tone")).toBe("inverse");
  });

  it("any other tone leaves the caller's data-tone alone", () => {
    const el = mount(Section, { tone: "subtle", "data-tone": "light" });
    expect(el.getAttribute("data-tone")).toBe("light");
  });

  it("follows prop changes", async () => {
    const tone = ref<"default" | "inverse">("inverse");
    const width = ref<"lg" | "sm">("lg");
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () => h(Section, { tone: tone.value, width: width.value }, { default: content }),
    });
    app.mount(host);
    const el = host.firstElementChild as HTMLElement;
    expect(el.getAttribute("data-tone")).toBe("inverse");
    tone.value = "default";
    width.value = "sm";
    await nextTick();
    expect(el.hasAttribute("data-tone")).toBe(false);
    expect(el.className).toBe("block-section block-section--default block-section--padding-md");
    expect(el.firstElementChild?.className).toBe(
      "block-container block-container--sm block-section__inner",
    );
  });
});

describe("Container", () => {
  it("defaults to an lg div", () => {
    const el = mount(Container);
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe("block-container block-container--lg");
    expect(el.innerHTML).toBe("<p>Content</p>");
  });

  it.each(["sm", "md", "lg", "full"] as const)("width %s", (width) => {
    expect(mount(Container, { width }).className).toBe(`block-container block-container--${width}`);
  });

  it("renders another host element with `as`", () => {
    const el = mount(Container, { as: "section", width: "sm" });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe("block-container block-container--sm");
  });
});

describe("Grid", () => {
  it("defaults to three columns with the md gap", () => {
    const el = mount(Grid);
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe("block-grid block-grid--cols-3 block-grid--gap-md");
    expect(el.innerHTML).toBe("<p>Content</p>");
  });

  it.each([1, 2, 3, 4] as const)("columns %i", (columns) => {
    expect(mount(Grid, { columns }).className).toBe(
      `block-grid block-grid--cols-${columns} block-grid--gap-md`,
    );
  });

  it.each(["md", "lg"] as const)("gap %s", (gap) => {
    expect(mount(Grid, { gap }).className).toBe(
      `block-grid block-grid--cols-3 block-grid--gap-${gap}`,
    );
  });

  it("renders a list with `as`", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(
          Grid,
          { as: "ul", columns: 2 },
          { default: () => ["A", "B"].map((c) => h("li", { key: c }, c)) },
        ),
    });
    app.mount(host);
    const el = host.firstElementChild as HTMLElement;
    expect(el.tagName).toBe("UL");
    expect(el.className).toBe("block-grid block-grid--cols-2 block-grid--gap-md");
    expect([...el.children].map((c) => c.outerHTML)).toEqual(["<li>A</li>", "<li>B</li>"]);
  });
});

describe("`as` is a tag, never a registered component", () => {
  // `<component :is="footer">` would resolve an app's global `Footer` before
  // the element, and a global `Section` would make `<Container as="section">`
  // render itself forever.
  function mountWithGlobals(component: Component, props: Record<string, unknown>) {
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({ render: () => h(component, props, { default: content }) });
    app.component("Footer", { render: () => h("nav", "app footer") });
    app.component("Section", Section);
    app.component("Ul", { render: () => h("ol") });
    app.mount(host);
    return host.firstElementChild as HTMLElement;
  }

  it.each([
    ["Section", Section, "footer", "FOOTER"],
    ["Container", Container, "section", "SECTION"],
    ["Grid", Grid, "ul", "UL"],
  ] as const)("%s as %s", (_name, component, as, tagName) => {
    const el = mountWithGlobals(component, { as });
    expect(el.tagName).toBe(tagName);
    expect(el.textContent).toBe("Content");
  });
});

describe.each([
  ["Section", Section, "section", { as: "aside", tone: "subtle", padding: "sm", width: "sm" }],
  ["Container", Container, "div", { as: "aside", width: "sm" }],
  ["Grid", Grid, "div", { as: "aside", columns: 2, gap: "lg" }],
] as const)("%s attributes", (_name, component, tag, ownProps) => {
  it("appends the caller's class to the block's", () => {
    const el = mount(component, { class: "page-hero" });
    expect(el.tagName.toLowerCase()).toBe(tag);
    expect(el.className.split(" ").at(-1)).toBe("page-hero");
    expect(el.className.split(" ")[0]).toMatch(/^block-/);
  });

  it("takes a class array or object, as any Vue class binding", () => {
    const el = mount(component, { class: ["one", { two: true, three: false }] });
    expect(el.classList.contains("one")).toBe(true);
    expect(el.classList.contains("two")).toBe(true);
    expect(el.classList.contains("three")).toBe(false);
  });

  it("passes other attributes and listeners through to the host", () => {
    const onClick = vi.fn();
    const el = mount(component, {
      id: "pricing",
      "aria-labelledby": "pricing-title",
      "data-test": "x",
      style: { color: "red" },
      onClick,
    });
    expect(el.id).toBe("pricing");
    expect(el.getAttribute("aria-labelledby")).toBe("pricing-title");
    expect(el.getAttribute("data-test")).toBe("x");
    expect(el.style.color).toBe("red");
    el.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("never renders its own props as attributes", () => {
    const el = mount(component, ownProps);
    expect(el.tagName).toBe("ASIDE");
    for (const name of Object.keys(ownProps)) expect(el.hasAttribute(name), name).toBe(false);
  });

  it("follows class and attribute changes", async () => {
    const extra = ref("first");
    const label = ref("One");
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(component, { class: extra.value, "aria-label": label.value }, { default: content }),
    });
    app.mount(host);
    const el = host.firstElementChild as HTMLElement;
    expect(el.classList.contains("first")).toBe(true);
    extra.value = "second";
    label.value = "Two";
    await nextTick();
    expect(el.classList.contains("first")).toBe(false);
    expect(el.classList.contains("second")).toBe(true);
    expect(el.className).toMatch(/^block-/);
    expect(el.getAttribute("aria-label")).toBe("Two");
  });

  it("hydrates its own server render without a mismatch", async () => {
    const props = { class: "extra", id: "block" };
    const html = await ssr(component, props);
    host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    app = createSSRApp({ render: () => h(component, props, { default: content }) });
    app.mount(host);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(host.innerHTML).toBe(html);
  });
});

describe("server render", () => {
  it("Section", async () => {
    expect(withoutAnchors(await ssr(Section))).toBe(
      '<section class="block-section block-section--default block-section--padding-md">' +
        '<div class="block-container block-container--lg block-section__inner"><p>Content</p></div>' +
        "</section>",
    );
  });

  it("an inverse Section as a footer", async () => {
    expect(
      withoutAnchors(
        await ssr(Section, { as: "footer", tone: "inverse", padding: "lg", width: "full" }),
      ),
    ).toBe(
      '<footer data-tone="inverse" class="block-section block-section--inverse block-section--padding-lg">' +
        '<div class="block-container block-container--full block-section__inner"><p>Content</p></div>' +
        "</footer>",
    );
  });

  it("Container", async () => {
    expect(withoutAnchors(await ssr(Container, { width: "md", class: "page" }))).toBe(
      '<div class="block-container block-container--md page"><p>Content</p></div>',
    );
  });

  it("Grid", async () => {
    expect(withoutAnchors(await ssr(Grid, { columns: 4, gap: "lg", id: "g" }))).toBe(
      '<div id="g" class="block-grid block-grid--cols-4 block-grid--gap-lg"><p>Content</p></div>',
    );
  });
});

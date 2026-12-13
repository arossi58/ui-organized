// The Vue blocks in jsdom. React's react-blocks tests are the twin; the parity
// gate compares the two libraries' markup directly.
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
  type Component,
  type Slots,
} from "vue";
import { renderToString } from "vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerIconSet, SectionHeader, type IconComponent } from "@ui-organized/vue";
import {
  CallToAction,
  Container,
  FeatureGrid,
  Footer,
  Grid,
  Hero,
  Metrics,
  Prose,
  Section,
  SplitSection,
  type BlockLink,
  type FeatureItem,
  type FooterColumn,
  type MetricItem,
} from "./index.js";
import BlockHeader from "./internal/BlockHeader.vue";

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

// ── The marketing blocks ────────────────────────────────────────────────────
//
// SplitSection, Hero, FeatureGrid, Metrics, CallToAction, Prose and Footer. The
// parity gate compares every case in tooling/parity against React's markup;
// these cover each prop, slot and default one at a time, the link override
// (which the parity cases leave out, since each framework overrides a link its
// own way) and hydration.

type SlotFns = Record<string, (scope: never) => unknown>;

/** A block with named slots, mounted in jsdom. */
function render(component: Component, props: Record<string, unknown> = {}, slots: SlotFns = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, props, slots as unknown as Slots) });
  app.mount(host);
  return host.firstElementChild as HTMLElement;
}

/** A slot's content: an element that says which slot it came from. */
const slot = (name: string) => () => h("div", { class: "slot", "data-slot": name }, name);

const find = (el: Element, selector: string) => el.querySelector<HTMLElement>(selector);
const classesOf = (el: Element | null | undefined) =>
  [...(el?.children ?? [])].map((child) => child.className);

/** The element the root's `aria-labelledby` names, or null. */
function labelOf(el: HTMLElement): HTMLElement | null {
  const id = el.getAttribute("aria-labelledby");
  return id ? document.getElementById(id) : null;
}

/** An icon component, as FeaturedIcon takes in place of a registered name. */
const StubIcon = defineComponent({
  props: { size: Number, strokeWidth: Number },
  setup: (props) => () => h("svg", { "data-size": props.size }),
});

// Stat draws a trend's arrow from the registered set's system glyphs.
registerIconSet({
  library: "lucide",
  outline: { "chevron-up": StubIcon, "chevron-down": StubIcon, minus: StubIcon } as Record<
    string,
    IconComponent
  >,
  svgProps: (size) => ({ size }),
} as Parameters<typeof registerIconSet>[0]);

/**
 * RouterLink's shape: it resolves `to` into its own `href` and click handler,
 * sets its own class and `aria-current`, and lets the caller's attributes fall
 * through to the `<a>` after its own, as vue-router's does.
 */
const navigated: unknown[] = [];
const RouterLink = defineComponent({
  name: "RouterLink",
  props: { to: { type: [String, Object], required: true } },
  setup(props, { slots }) {
    return () =>
      h(
        "a",
        {
          href: typeof props.to === "string" ? `/app${props.to}` : "/app/named",
          class: "router-link",
          "aria-current": null,
          onClick: (event: MouseEvent) => {
            event.preventDefault();
            navigated.push(props.to);
          },
        },
        slots.default?.(),
      );
  },
});

describe("BlockHeader", () => {
  // It stands in for the library's SectionHeader, which takes its title as a
  // string and so can't hold the `<span id>` that names the block. These hold
  // it to SectionHeader's own markup, so a change there fails here.
  const normal = (html: string) =>
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<span id="t">Title<\/span>/, "Title")
      .replace(/>\s+</g, "><")
      .replace(/>\s+|\s+</g, (m) => m.trim());

  it.each([
    [{}],
    [{ eyebrow: "Eyebrow" }],
    [{ description: "Description" }],
    [{ eyebrow: "Eyebrow", description: "Description", align: "center" }],
    [{ align: "start", headingLevel: 3 }],
    [{ eyebrow: "Eyebrow", headingLevel: 1, actions: true }],
    [{ description: "Description", align: "center", headingLevel: 6, actions: true }],
  ] as const)("renders SectionHeader's lg markup for %o", async (variant) => {
    const { actions, ...props } = { actions: false, ...variant };
    const slots = actions ? { actions: () => h("button", "Act") } : {};
    const library = await renderToString(
      createSSRApp({
        render: () => h(SectionHeader, { size: "lg", title: "Title", ...props }, slots),
      }),
    );
    const block = await renderToString(
      createSSRApp({
        render: () => h(BlockHeader, { titleId: "t", title: "Title", ...props }, slots),
      }),
    );
    expect(block).toContain('<span id="t">Title</span>');
    expect(normal(block)).toBe(normal(library));
  });
});

describe("SplitSection", () => {
  const TEXT = { eyebrow: "Analytics", title: "See every order", description: "Live." };

  it("defaults: media at the end, centred, under an h2 that names the section", () => {
    const el = render(SplitSection, TEXT);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-split block-split--media-end block-split--align-center",
    );
    const inner = el.firstElementChild!;
    expect(inner.className).toBe("block-container block-container--lg block-section__inner");
    const layout = inner.firstElementChild!;
    expect(layout.className).toBe("block-split__layout");
    expect(classesOf(layout)).toEqual(["block-split__body", "block-split__media"]);
    // The media column renders even empty.
    expect(find(el, ".block-split__media")!.innerHTML).toBe("");
    const body = find(el, ".block-split__body")!;
    expect(classesOf(body)).toEqual(["section-header section-header--lg"]);
    const title = labelOf(el)!;
    expect(title.tagName).toBe("SPAN");
    expect(title.textContent).toBe("See every order");
    expect(title.parentElement!.tagName).toBe("H2");
    expect(title.parentElement!.className).toBe("section-header__title text-strong-display-medium");
    expect(find(el, ".section-header__eyebrow")!.textContent).toBe("Analytics");
    expect(find(el, ".section-header__description")!.textContent).toBe("Live.");
  });

  it.each([
    ["start", ["block-split__body", "block-split__media"]],
    ["end", ["block-split__body", "block-split__media"]],
    ["top", ["block-split__media", "block-split__body"]],
  ] as const)("mediaPosition %s", (mediaPosition, order) => {
    const el = render(SplitSection, { ...TEXT, mediaPosition }, { media: slot("media") });
    expect(el.classList.contains(`block-split--media-${mediaPosition}`)).toBe(true);
    expect(classesOf(find(el, ".block-split__layout"))).toEqual(order);
    expect(find(el, ".block-split__media > .slot")!.dataset.slot).toBe("media");
  });

  it.each(["start", "center"] as const)("align %s", (align) => {
    const el = render(SplitSection, { ...TEXT, align });
    expect(el.classList.contains(`block-split--align-${align}`)).toBe(true);
    // The heading itself never centres: SplitSection gives SectionHeader no align.
    expect(find(el, ".section-header")!.className).toBe("section-header section-header--lg");
  });

  it("puts the actions, then the content, under the heading", () => {
    const el = render(SplitSection, TEXT, {
      media: slot("media"),
      actions: slot("actions"),
      default: slot("children"),
    });
    const body = find(el, ".block-split__body")!;
    expect(classesOf(body)).toEqual([
      "section-header section-header--lg",
      "block-split__actions",
      "block-split__content",
    ]);
    expect(find(body, ".block-split__actions > .slot")!.dataset.slot).toBe("actions");
    expect(find(body, ".block-split__content > .slot")!.dataset.slot).toBe("children");
    // Not beside the title, where SectionHeader would put them.
    expect(find(el, ".section-header__actions")).toBeNull();
  });

  it("content without actions", () => {
    const el = render(SplitSection, TEXT, { default: slot("children") });
    expect(classesOf(find(el, ".block-split__body"))).toEqual([
      "section-header section-header--lg",
      "block-split__content",
    ]);
  });

  it("headingLevel", () => {
    const el = render(SplitSection, { ...TEXT, headingLevel: 3 });
    expect(labelOf(el)!.parentElement!.tagName).toBe("H3");
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const named = render(SplitSection, { ...TEXT, "aria-label": "Orders" });
    expect(named.getAttribute("aria-label")).toBe("Orders");
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
    app!.unmount();
    host!.remove();
    const byId = render(SplitSection, { ...TEXT, "aria-labelledby": "elsewhere" });
    expect(byId.getAttribute("aria-labelledby")).toBe("elsewhere");
  });

  it("gives each instance its own title id", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () => [h(SplitSection, { title: "One" }), h(SplitSection, { title: "Two" })],
    });
    app.mount(host);
    const [one, two] = [...host.querySelectorAll("section")] as HTMLElement[];
    expect(one!.getAttribute("aria-labelledby")).not.toBe(two!.getAttribute("aria-labelledby"));
    expect(labelOf(one!)!.textContent).toBe("One");
    expect(labelOf(two!)!.textContent).toBe("Two");
  });
});

describe("Hero", () => {
  const TEXT = { title: "Every order in one place", description: "Live totals." };

  it("defaults: centred, lg padding, an h1 that names the section", () => {
    const el = render(Hero, TEXT);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-lg block-hero block-hero--center",
    );
    const layout = find(el, ".block-section__inner > .block-hero__layout")!;
    expect(classesOf(layout)).toEqual(["block-hero__body"]);
    expect(classesOf(find(layout, ".block-hero__body"))).toEqual(["block-hero__heading"]);
    const title = labelOf(el)!;
    expect(title.tagName).toBe("H1");
    expect(title.className).toBe("block-hero__title text-strong-display-medium");
    expect(title.textContent).toBe("Every order in one place");
    expect(find(el, ".block-hero__description")!.className).toBe(
      "block-hero__description text-default-body-large",
    );
  });

  it("title only", () => {
    const el = render(Hero, { title: "Title" });
    expect(classesOf(find(el, ".block-hero__heading"))).toEqual([
      "block-hero__title text-strong-display-medium",
    ]);
  });

  it("puts each slot in its place", () => {
    const el = render(Hero, TEXT, {
      badge: slot("badge"),
      actions: slot("actions"),
      media: slot("media"),
      default: slot("children"),
    });
    const layout = find(el, ".block-hero__layout")!;
    expect(classesOf(layout)).toEqual(["block-hero__body", "block-hero__media"]);
    expect(classesOf(find(layout, ".block-hero__body"))).toEqual([
      "block-hero__heading",
      "block-hero__actions",
      "block-hero__content",
    ]);
    expect(classesOf(find(layout, ".block-hero__heading"))).toEqual([
      "block-hero__badge",
      "block-hero__title text-strong-display-medium",
      "block-hero__description text-default-body-large",
    ]);
    for (const [part, name] of [
      ["badge", "badge"],
      ["actions", "actions"],
      ["media", "media"],
      ["content", "children"],
    ]) {
      expect(find(el, `.block-hero__${part} > .slot`)!.dataset.slot).toBe(name);
    }
  });

  it.each([
    ["align", { align: "start" }, (el: HTMLElement) => el.classList.contains("block-hero--start")],
    [
      "padding",
      { padding: "md" },
      (el: HTMLElement) => el.classList.contains("block-section--padding-md"),
    ],
    ["headingLevel", { headingLevel: 2 }, (el: HTMLElement) => labelOf(el)?.tagName === "H2"],
    ["tone", { tone: "inverse" }, (el: HTMLElement) => el.dataset.tone === "inverse"],
    ["width", { width: "sm" }, (el: HTMLElement) => !!find(el, ".block-container--sm")],
  ] as const)("%s", (_name, props, check) => {
    expect(check(render(Hero, { ...TEXT, ...props }))).toBe(true);
  });

  it("drops its aria-labelledby when the caller names it, and keeps the title's id", () => {
    const el = render(Hero, { ...TEXT, "aria-label": "Welcome" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, "h1")!.id).not.toBe("");
  });
});

describe("FeatureGrid", () => {
  const FEATURES: FeatureItem[] = [
    {
      id: "totals",
      title: "Live totals",
      description: "Orders update as they happen.",
      icon: StubIcon,
      action: { label: "How totals work", href: "#totals" },
    },
    {
      title: "Exports",
      description: "A CSV every morning.",
      media: "exports.png",
      span: { columns: 2, rows: 2 },
    },
    { title: "Alerts", span: { columns: 4 } },
  ];
  const items = () => [...document.querySelectorAll<HTMLElement>("li.block-feature")];

  it("defaults: a plain, start-aligned list of three columns, each title one level down", () => {
    const el = render(FeatureGrid, { title: "Features", items: FEATURES });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-feature-grid block-feature-grid--plain block-feature-grid--align-start",
    );
    const layout = find(el, ".block-section__inner > .block-feature-grid__layout")!;
    expect(classesOf(layout)).toEqual([
      "section-header section-header--lg",
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
    ]);
    expect(labelOf(el)!.textContent).toBe("Features");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    expect(items().map((li) => li.className)).toEqual([
      "block-feature",
      "block-feature",
      "block-feature",
    ]);
    expect(items().map((li) => find(li, ".block-feature__title")!.tagName)).toEqual([
      "H3",
      "H3",
      "H3",
    ]);
    expect(find(el, ".card")).toBeNull();
    // An item's id is only its key.
    expect(el.querySelector("#totals")).toBeNull();
  });

  it("draws each item's parts in order, and only the parts it has", () => {
    render(FeatureGrid, { title: "Features", items: FEATURES });
    const [first, , third] = items();
    expect(classesOf(first)).toEqual(["block-feature__body"]);
    expect(classesOf(find(first!, ".block-feature__body"))).toEqual([
      "block-feature__icon",
      "block-feature__title text-strong-heading-small",
      "block-feature__description text-default-body-medium",
      "block-feature__action",
    ]);
    expect(
      find(first!, ".block-feature__icon > .featured-icon")!.classList.contains(
        "featured-icon--lg",
      ),
    ).toBe(true);
    expect(classesOf(find(third!, ".block-feature__body"))).toEqual([
      "block-feature__title text-strong-heading-small",
    ]);
  });

  it("renders an item's action as a link Button", () => {
    render(FeatureGrid, { title: "Features", items: FEATURES });
    const link = find(items()[0]!, ".block-feature__action > a")!;
    expect(link.className).toBe("text-default-body-large btn btn--link btn--md");
    expect(link.getAttribute("href")).toBe("#totals");
    expect(link.getAttribute("data-block-link")).toBe("");
    expect(link.hasAttribute("aria-current")).toBe(false);
    // Button would otherwise render download="false", which makes any link a download.
    expect(link.hasAttribute("download")).toBe(false);
    expect(link.textContent).toBe("How totals work");
  });

  it.each([2, 3, 4] as const)("columns %i", (columns) => {
    const el = render(FeatureGrid, { items: FEATURES, columns });
    expect(find(el, "ul")!.className).toBe(
      `block-grid block-grid--cols-${columns} block-grid--gap-lg block-feature-grid__list`,
    );
  });

  it("cards: each item in a Card, on the md gap", () => {
    const el = render(FeatureGrid, { title: "Features", items: FEATURES, variant: "cards" });
    expect(el.classList.contains("block-feature-grid--cards")).toBe(true);
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-feature-grid__list",
    );
    for (const li of items()) {
      expect(classesOf(li)).toEqual(["card card--default card--padding-none block-feature__card"]);
      expect(li.className).toBe("block-feature");
    }
  });

  it("bento: Cards that span, clamped to the columns", () => {
    const el = render(FeatureGrid, { items: FEATURES, variant: "bento" });
    expect(el.classList.contains("block-feature-grid--bento")).toBe(true);
    expect(items().map((li) => li.className)).toEqual([
      "block-feature",
      "block-feature block-feature--span-2 block-feature--rows-2",
      "block-feature block-feature--span-3",
    ]);
    expect(find(items()[0]!, ".block-feature__card")).not.toBeNull();
    app!.unmount();
    host!.remove();
    render(FeatureGrid, { items: FEATURES, variant: "bento", columns: 2 });
    expect(items()[2]!.className).toBe("block-feature block-feature--span-2");
  });

  it("centres the heading and the items", () => {
    const el = render(FeatureGrid, { title: "Features", items: FEATURES, align: "center" });
    expect(el.classList.contains("block-feature-grid--align-center")).toBe(true);
    expect(find(el, ".section-header")!.className).toBe(
      "section-header section-header--lg section-header--center",
    );
  });

  it.each([
    [3, "H3", "H4"],
    [6, "H6", "H6"],
  ] as const)("headingLevel %i", (headingLevel, title, item) => {
    const el = render(FeatureGrid, { title: "Features", items: FEATURES, headingLevel });
    expect(labelOf(el)!.parentElement!.tagName).toBe(title);
    expect(find(items()[0]!, ".block-feature__title")!.tagName).toBe(item);
  });

  it("without a title: no heading, no name, and the items at the section's level", () => {
    const el = render(
      FeatureGrid,
      { items: FEATURES, headingLevel: 3 },
      { actions: slot("actions") },
    );
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".slot")).toBeNull();
    expect(find(items()[0]!, ".block-feature__title")!.tagName).toBe("H3");
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const el = render(FeatureGrid, { title: "Features", items: FEATURES, "aria-label": "All" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("All");
  });

  it("puts the actions beside the heading and the footer under the list", () => {
    const el = render(
      FeatureGrid,
      { title: "Features", items: FEATURES },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-feature-grid__layout"))).toEqual([
      "section-header section-header--lg",
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
      "block-feature-grid__footer",
    ]);
    expect(find(el, ".block-feature-grid__footer > .slot")!.dataset.slot).toBe("footer");
  });

  it("runs #item-media for the items with media, given the item and its index", () => {
    const seen: string[] = [];
    render(
      FeatureGrid,
      { title: "Features", items: FEATURES, variant: "cards" },
      {
        "item-media": ({ item, index }: { item: FeatureItem; index: number }) => {
          seen.push(`${index}:${item.title}`);
          return h("img", { alt: "", src: item.media as string });
        },
      },
    );
    expect(seen).toEqual(["1:Exports"]);
    const card = find(items()[1]!, ".block-feature__card")!;
    expect(classesOf(card)).toEqual(["block-feature__media", "block-feature__body"]);
    expect(find(card, ".block-feature__media > img")!.getAttribute("src")).toBe("exports.png");
    expect(find(items()[0]!, ".block-feature__media")).toBeNull();
  });

  it("draws no media wrapper for an item with media but no #item-media", () => {
    render(FeatureGrid, { items: FEATURES });
    expect(document.querySelector(".block-feature__media")).toBeNull();
  });

  it("renders the block's own attributes over the caller's", () => {
    const el = render(FeatureGrid, {
      items: FEATURES,
      tone: "inverse",
      "data-tone": "light",
      as: "div",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.dataset.tone).toBe("inverse");
  });
});

describe("Metrics", () => {
  const METRICS: MetricItem[] = [
    {
      id: "teams",
      label: "Teams",
      value: "12,400",
      delta: "+18%",
      trend: "up",
      description: "since last year",
    },
    { label: "Uptime", value: "99.98%" },
    { label: "Reply", value: "4 min", delta: "-2 min", trend: "down", sentiment: "positive" },
    { label: "Countries", value: "140", delta: "0", trend: "flat", trendLabel: "Unchanged" },
  ];
  const stats = () => [...document.querySelectorAll<HTMLElement>("li.block-metrics__item > .stat")];

  it("defaults: plain, start-aligned, a column per number, under an h2", () => {
    const el = render(Metrics, { title: "By the numbers", items: METRICS });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-metrics block-metrics--plain block-metrics--align-start",
    );
    expect(classesOf(find(el, ".block-metrics__layout"))).toEqual([
      "section-header section-header--lg",
      "block-grid block-grid--cols-4 block-grid--gap-lg block-metrics__list",
    ]);
    expect(labelOf(el)!.textContent).toBe("By the numbers");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    // Stat defaults to a card; Metrics asks for plain.
    expect(stats().map((s) => s.className)).toEqual(Array(4).fill("stat stat--plain stat--lg"));
    expect(el.querySelector("#teams")).toBeNull();
  });

  it("hands each item's fields to its Stat", () => {
    render(Metrics, { items: METRICS });
    const [teams, uptime, , countries] = stats();
    expect(find(teams!, ".stat__label")!.textContent).toBe("Teams");
    expect(find(teams!, ".stat__value")!.textContent).toBe("12,400");
    expect(find(teams!, ".stat__delta")!.textContent).toBe("Increase, +18%");
    expect(find(teams!, ".stat__description")!.textContent).toBe("since last year");
    expect(find(uptime!, ".stat__footer")).toBeNull();
    expect(find(countries!, ".stat__sr")!.textContent).toBe("Unchanged, ");
  });

  it.each([
    [1, 2],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 4],
  ])("%i items default to %i columns", (count, columns) => {
    const many = Array.from({ length: count }, (_, i) => ({ label: `L${i}`, value: String(i) }));
    const el = render(Metrics, { items: many });
    expect(find(el, "ul")!.classList.contains(`block-grid--cols-${columns}`)).toBe(true);
  });

  it("columns beats the count", () => {
    const el = render(Metrics, { items: METRICS, columns: 2 });
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-lg block-metrics__list",
    );
  });

  it("cards: each Stat a card, on the md gap", () => {
    const el = render(Metrics, { items: METRICS, variant: "cards" });
    expect(el.classList.contains("block-metrics--cards")).toBe(true);
    expect(find(el, "ul")!.classList.contains("block-grid--gap-md")).toBe(true);
    expect(stats()[0]!.classList.contains("stat--card")).toBe(true);
    expect(stats()[0]!.classList.contains("card")).toBe(true);
  });

  it("centres, takes a heading level, and puts its slots in place", () => {
    const el = render(
      Metrics,
      { title: "Numbers", items: METRICS, align: "center", headingLevel: 3, eyebrow: "Proof" },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.classList.contains("block-metrics--align-center")).toBe(true);
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(labelOf(el)!.parentElement!.tagName).toBe("H3");
    expect(find(el, ".section-header__eyebrow")!.textContent).toBe("Proof");
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-metrics__layout")).at(-1)).toBe("block-metrics__footer");
    expect(find(el, ".block-metrics__footer > .slot")!.dataset.slot).toBe("footer");
  });

  it("without a title: no heading and no name", () => {
    const el = render(Metrics, { items: METRICS });
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const el = render(Metrics, { title: "Numbers", items: METRICS, "aria-labelledby": "x" });
    expect(el.getAttribute("aria-labelledby")).toBe("x");
  });
});

describe("CallToAction", () => {
  const TEXT = { eyebrow: "Get started", title: "Start today", description: "Free to try." };

  it("defaults: plain and centred, an h2 that names the section, and no aside", () => {
    const el = render(CallToAction, TEXT);
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-cta block-cta--plain block-cta--align-center",
    );
    const panel = find(el, ".block-section__inner > .block-cta__panel")!;
    expect(classesOf(panel)).toEqual(["block-cta__layout"]);
    expect(classesOf(find(panel, ".block-cta__layout"))).toEqual([
      "section-header section-header--lg section-header--center",
    ]);
    expect(labelOf(el)!.textContent).toBe("Start today");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    // The actions go in the aside, never beside the title.
    expect(find(el, ".section-header__actions")).toBeNull();
  });

  it.each([
    ["actions", { actions: slot("actions") }, ["block-cta__actions"]],
    ["form", { form: slot("form") }, ["block-cta__form"]],
    [
      "the form, then the actions",
      { actions: slot("actions"), form: slot("form") },
      ["block-cta__form", "block-cta__actions"],
    ],
  ] as const)("an aside with %s", (_name, slots, parts) => {
    const el = render(CallToAction, TEXT, slots);
    expect(classesOf(find(el, ".block-cta__layout"))).toEqual([
      "section-header section-header--lg section-header--center",
      "block-cta__aside",
    ]);
    expect(classesOf(find(el, ".block-cta__aside"))).toEqual(parts);
  });

  it("puts the media in the panel, after the layout", () => {
    const el = render(CallToAction, TEXT, { media: slot("media") });
    expect(classesOf(find(el, ".block-cta__panel"))).toEqual([
      "block-cta__layout",
      "block-cta__media",
    ]);
    expect(find(el, ".block-cta__media > .slot")!.dataset.slot).toBe("media");
  });

  it("card, start-aligned, at another level", () => {
    const el = render(CallToAction, { ...TEXT, variant: "card", align: "start", headingLevel: 3 });
    expect(el.classList.contains("block-cta--card")).toBe(true);
    expect(el.classList.contains("block-cta--align-start")).toBe(true);
    expect(find(el, ".section-header")!.className).toBe("section-header section-header--lg");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H3");
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const el = render(CallToAction, { ...TEXT, "aria-label": "Sign up" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("Prose", () => {
  const article = () => [h("h2", "Heading"), h("p", "Body")];

  it("defaults to an md div around the content, unwrapped", () => {
    const el = render(Prose, {}, { default: article });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe("block-prose block-prose--md");
    expect(el.innerHTML).toBe("<h2>Heading</h2><p>Body</p>");
    expect(el.classList.contains("block-section")).toBe(false);
  });

  it("size, as, class and other attributes", () => {
    const el = render(
      Prose,
      { size: "lg", as: "article", class: "mine", id: "post" },
      { default: article },
    );
    expect(el.tagName).toBe("ARTICLE");
    expect(el.className).toBe("block-prose block-prose--lg mine");
    expect(el.id).toBe("post");
    expect(el.hasAttribute("size")).toBe(false);
    expect(el.hasAttribute("as")).toBe(false);
  });

  it("takes a sanitised string as v-html, in the browser and on the server", async () => {
    // `<Prose v-html="html" />` compiles to an `innerHTML` prop.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = render(Prose, { innerHTML: "<h2>From a CMS</h2>" });
    expect(el.className).toBe("block-prose block-prose--md");
    expect(el.innerHTML).toBe("<h2>From a CMS</h2>");
    expect(warn).not.toHaveBeenCalled();
    expect(
      await renderToString(
        createSSRApp({ render: () => h(Prose, { innerHTML: "<h2>From a CMS</h2>" }) }),
      ),
    ).toBe('<div class="block-prose block-prose--md"><h2>From a CMS</h2></div>');
  });
});

describe("Footer", () => {
  const COLUMNS: FooterColumn[] = [
    {
      id: "product",
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { id: "price", label: "Pricing", href: "#pricing", current: true },
      ],
    },
    { title: "Company", links: [{ label: "About", href: "#about" }] },
  ];
  const LINKS: BlockLink[] = [
    { label: "Features", href: "#features" },
    { label: "Docs", href: "#docs" },
  ];
  const LEGAL_LINKS: BlockLink[] = [{ label: "Privacy", href: "#privacy" }];

  it("defaults to a simple <footer> without columns", () => {
    const el = render(Footer, { links: LINKS });
    expect(el.tagName).toBe("FOOTER");
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md block-footer block-footer--simple",
    );
    const nav = find(el, ".block-footer__top > nav.block-footer__nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Footer");
    expect(classesOf(nav)).toEqual(["block-footer__list block-footer__links"]);
    expect([...nav.querySelectorAll("li > a")].map((a) => a.textContent)).toEqual([
      "Features",
      "Docs",
    ]);
  });

  it("columns: a heading over each column's links", () => {
    const el = render(Footer, { columns: COLUMNS });
    expect(el.classList.contains("block-footer--columns")).toBe(true);
    const columns = find(el, "nav.block-footer__nav > .block-footer__columns")!;
    expect(classesOf(columns)).toEqual(["block-footer__column", "block-footer__column"]);
    const first = columns.firstElementChild!;
    expect(classesOf(first)).toEqual([
      "block-footer__column-title text-strong-body-medium",
      "block-footer__list",
    ]);
    expect(first.firstElementChild!.tagName).toBe("H2");
    expect(first.firstElementChild!.textContent).toBe("Product");
    // Ids are keys, not attributes.
    expect(el.querySelector("#product, #price")).toBeNull();
  });

  it("renders each link as a small link-neutral Button", () => {
    const el = render(Footer, { columns: COLUMNS });
    const [features, pricing] = [...el.querySelectorAll<HTMLAnchorElement>("a")];
    expect(features!.className).toBe("text-default-body-medium btn btn--link-neutral btn--sm");
    expect(features!.getAttribute("href")).toBe("#features");
    expect(features!.getAttribute("data-block-link")).toBe("");
    expect(features!.hasAttribute("aria-current")).toBe(false);
    expect(features!.hasAttribute("download")).toBe(false);
    expect(pricing!.getAttribute("aria-current")).toBe("page");
  });

  it("an explicit variant beats the one columns implies", () => {
    const el = render(Footer, { variant: "simple", columns: COLUMNS, links: LINKS });
    expect(el.classList.contains("block-footer--simple")).toBe(true);
    expect(find(el, ".block-footer__columns")).toBeNull();
    expect(find(el, ".block-footer__links")).not.toBeNull();
  });

  it("an empty columns list is still the columns variant, with no nav", () => {
    const el = render(Footer, { columns: [], legal: "©" });
    expect(el.classList.contains("block-footer--columns")).toBe(true);
    expect(find(el, "nav")).toBeNull();
    expect(classesOf(find(el, ".block-footer__layout"))).toEqual(["block-footer__bottom"]);
  });

  it("stacked: the brand and nav on top, the legal row under them", () => {
    const el = render(
      Footer,
      {
        tagline: "Plans for small teams.",
        columns: COLUMNS,
        legal: "© 2026",
        legalLinks: LEGAL_LINKS,
      },
      { brand: slot("brand"), newsletter: slot("newsletter"), social: slot("social") },
    );
    const layout = find(el, ".block-footer__layout")!;
    expect(classesOf(layout)).toEqual(["block-footer__top", "block-footer__bottom"]);
    expect(classesOf(find(layout, ".block-footer__top"))).toEqual([
      "block-footer__brand",
      "block-footer__nav",
    ]);
    expect(classesOf(find(layout, ".block-footer__brand"))).toEqual([
      "block-footer__logo",
      "block-footer__tagline text-default-body-medium",
      "block-footer__newsletter",
    ]);
    expect(classesOf(find(layout, ".block-footer__bottom"))).toEqual([
      "block-footer__legal text-default-body-medium",
      "block-footer__list block-footer__legal-links",
      "block-footer__social",
    ]);
    expect(find(el, ".block-footer__tagline")!.textContent).toBe("Plans for small teams.");
    expect(find(el, ".block-footer__legal")!.textContent).toBe("© 2026");
    for (const name of ["brand", "newsletter", "social"]) {
      expect(el.querySelector(`[data-slot="${name}"]`)).not.toBeNull();
    }
  });

  it.each([
    [
      "the brand alone",
      {},
      { brand: slot("brand") },
      ["block-footer__top"],
      ["block-footer__brand"],
    ],
    ["the tagline alone", { tagline: "T" }, {}, ["block-footer__top"], ["block-footer__brand"]],
    ["the nav alone", { links: LINKS }, {}, ["block-footer__top"], ["block-footer__nav"]],
    ["legal alone", { legal: "©" }, {}, ["block-footer__bottom"], null],
    ["legal links alone", { legalLinks: LEGAL_LINKS }, {}, ["block-footer__bottom"], null],
    ["social alone", {}, { social: slot("social") }, ["block-footer__bottom"], null],
    ["empty lists", { links: [], legalLinks: [] }, {}, [], null],
  ] as const)("renders only the rows it has: %s", (_name, props, slots, rows, top) => {
    const el = render(Footer, props, slots);
    expect(classesOf(find(el, ".block-footer__layout"))).toEqual(rows);
    if (top) expect(classesOf(find(el, ".block-footer__top"))).toEqual(top);
  });

  it("inline: one row of the parts, without the tagline or the newsletter", () => {
    const el = render(
      Footer,
      { variant: "inline", tagline: "T", links: LINKS, legal: "©", legalLinks: LEGAL_LINKS },
      { brand: slot("brand"), newsletter: slot("newsletter"), social: slot("social") },
    );
    expect(el.classList.contains("block-footer--inline")).toBe(true);
    expect(classesOf(find(el, ".block-footer__layout"))).toEqual([
      "block-footer__logo",
      "block-footer__nav",
      "block-footer__legal text-default-body-medium",
      "block-footer__list block-footer__legal-links",
      "block-footer__social",
    ]);
    expect(find(el, "[data-slot='newsletter']")).toBeNull();
    expect(find(el, ".block-footer__tagline")).toBeNull();
  });

  it("navLabel and headingLevel", () => {
    const el = render(Footer, { columns: COLUMNS, navLabel: "Site", headingLevel: 3 });
    expect(find(el, "nav")!.getAttribute("aria-label")).toBe("Site");
    expect(find(el, ".block-footer__column-title")!.tagName).toBe("H3");
  });

  it("another host with `as`, and an app's global Footer component never stands in for it", () => {
    const div = render(Footer, { as: "div", links: LINKS });
    expect(div.tagName).toBe("DIV");
    expect(div.classList.contains("block-footer")).toBe(true);
    app!.unmount();
    host!.remove();
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({ render: () => h(Footer, { links: LINKS }) });
    app.component("Footer", { render: () => h("nav", "app footer") });
    app.mount(host);
    expect(host.firstElementChild!.tagName).toBe("FOOTER");
  });
});

describe("the link override", () => {
  afterEach(() => {
    navigated.length = 0;
  });

  it("renders a link with a `to` through the block's linkAs, with the Button's classes on it", () => {
    const onClick = vi.fn();
    const el = render(Footer, {
      linkAs: RouterLink,
      links: [{ label: "Pricing", to: "/pricing", current: true, onClick }],
    });
    const link = find(el, "nav a")!;
    // The router's own href, class and click handler survive the Button's.
    expect(link.getAttribute("href")).toBe("/app/pricing");
    expect(link.classList.contains("router-link")).toBe(true);
    for (const name of ["text-default-body-medium", "btn", "btn--link-neutral", "btn--sm"]) {
      expect(link.classList.contains(name), name).toBe(true);
    }
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(link.getAttribute("data-block-link")).toBe("");
    for (const name of ["download", "type", "disabled", "target", "rel"]) {
      expect(link.hasAttribute(name), name).toBe(false);
    }
    expect(link.textContent).toBe("Pricing");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(MouseEvent);
    expect(navigated).toEqual(["/pricing"]);
  });

  it("leaves aria-current to the router when the link isn't marked current", () => {
    const el = render(Footer, {
      linkAs: RouterLink,
      links: [{ label: "Docs", to: { name: "docs" } }],
    });
    const link = find(el, "nav a")!;
    expect(link.getAttribute("href")).toBe("/app/named");
    expect(link.hasAttribute("aria-current")).toBe(false);
  });

  it("renders FeatureGrid's actions through it too, as `link` Buttons", () => {
    render(FeatureGrid, {
      linkAs: RouterLink,
      items: [{ title: "Totals", action: { label: "Read", to: "/totals" } }],
    });
    const link = document.querySelector<HTMLElement>(".block-feature__action > a")!;
    expect(link.getAttribute("href")).toBe("/app/totals");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.classList.contains("btn--md")).toBe(true);
    expect(link.getAttribute("data-block-link")).toBe("");
  });

  it("a link without a `to` stays a plain <a href>", () => {
    const el = render(Footer, {
      linkAs: RouterLink,
      links: [{ label: "Status", href: "https://status.example.com" }],
    });
    const link = find(el, "nav a")!;
    expect(link.getAttribute("href")).toBe("https://status.example.com");
    expect(link.classList.contains("router-link")).toBe(false);
  });

  it("without a linkAs, a `to` is ignored and the link is a plain <a href>", () => {
    const el = render(Footer, { links: [{ label: "Home", href: "#home", to: "/" }] });
    const link = find(el, "nav a")!;
    expect(link.getAttribute("href")).toBe("#home");
    expect(link.hasAttribute("to")).toBe(false);
  });

  it("calls a plain link's onClick", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const el = render(Footer, { links: [{ label: "Home", href: "#home", onClick }] });
    find(el, "nav a")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe.each([
  [
    "SplitSection",
    SplitSection,
    "section",
    { title: "T", mediaPosition: "top", align: "start", headingLevel: 3 },
  ],
  ["Hero", Hero, "section", { title: "T", align: "start", headingLevel: 2 }],
  [
    "FeatureGrid",
    FeatureGrid,
    "section",
    { title: "T", items: [{ title: "A" }], columns: 2, variant: "cards" },
  ],
  [
    "Metrics",
    Metrics,
    "section",
    { title: "T", items: [{ label: "A", value: "1" }], columns: 2, variant: "cards" },
  ],
  ["CallToAction", CallToAction, "section", { title: "T", align: "start", variant: "card" }],
  [
    "Footer",
    Footer,
    "footer",
    { variant: "inline", navLabel: "Site", links: [{ label: "A", href: "#a" }] },
  ],
  ["Prose", Prose, "div", { size: "lg" }],
] as const)("%s attributes", (_name, component, tag, ownProps) => {
  it("appends the caller's class and passes other attributes through", () => {
    const onClick = vi.fn();
    const el = render(component, {
      ...ownProps,
      class: "mine",
      id: "block",
      "data-test": "x",
      onClick,
    });
    expect(el.tagName.toLowerCase()).toBe(tag);
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.className).toMatch(/^block-/);
    expect(el.id).toBe("block");
    expect(el.getAttribute("data-test")).toBe("x");
    el.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("never renders its own props as attributes", () => {
    // Prose is not a section, so it has no tone, padding or width.
    const section = tag === "div" ? {} : { tone: "subtle", padding: "sm", width: "sm", as: tag };
    const el = render(component, { ...ownProps, ...section });
    for (const name of [...Object.keys(ownProps), ...Object.keys(section)]) {
      expect(el.hasAttribute(name), name).toBe(false);
    }
  });

  if (tag !== "div") {
    it("an inverse tone's data-tone wins over the caller's", () => {
      const el = render(component, { ...ownProps, tone: "inverse", "data-tone": "light" });
      expect(el.getAttribute("data-tone")).toBe("inverse");
    });
  }

  it("hydrates its own server render without a mismatch", async () => {
    const slots = {
      default: () => h("p", "Content"),
      media: () => h("p", "Media"),
      actions: () => h("p", "Actions"),
      footer: () => h("p", "Footer"),
      brand: () => h("p", "Brand"),
    };
    const props = { ...ownProps, class: "extra" };
    const block = component as Component;
    // Two of them, so each needs an id of its own that the client agrees on.
    const view = () =>
      createSSRApp({ render: () => [h(block, props, slots), h(block, props, slots)] });
    host = document.createElement("div");
    host.innerHTML = await renderToString(view());
    document.body.appendChild(host);
    // The DOM's own serialisation, which spells an empty attribute `=""`.
    const before = host.innerHTML;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    app = view();
    app.mount(host);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(host.innerHTML).toBe(before);
  });
});

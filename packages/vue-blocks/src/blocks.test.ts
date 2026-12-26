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
import {
  Breadcrumb,
  internalGlyph as glyph,
  registerIconSet,
  SectionHeader,
  Timer,
  type IconComponent,
} from "@ui-organized/vue";
import {
  COUNTDOWN_PARTS,
  blockAwardsStyles,
  blockBannerStyles,
  blockBlogPostsStyles,
  blockCareersStyles,
  blockChangelogStyles,
  blockCollectionHeaderStyles,
  blockDetailHeaderStyles,
  blockEventsStyles,
  blockPortfolioStyles,
  blockContactStyles,
  blockFeatureTabsStyles,
  blockGalleryListStyles,
  blockGalleryStyles,
  blockIntegrationsStyles,
  blockLocationsStyles,
  blockReviewsStyles,
  blockStatusPageStyles,
  blockTeamStyles,
  blockTimelineStyles,
  blockWizardStyles,
  blockCartStyles,
  blockCategoryFiltersStyles,
  blockCheckoutStyles,
  blockProductCardStyles,
  blockProductGridStyles,
  blockProductHeaderStyles,
  blockAuthFormStyles,
  blockBillingOverviewStyles,
  blockDashboardPanelStyles,
  blockProfileHeaderStyles,
  blockResourceBulkStyles,
  blockResourcePageStyles,
  blockServiceOverallStyles,
  blockServiceStatusStyles,
  blockServiceSwatchStyles,
  blockServiceTickStyles,
  blockSettingsSectionStyles,
} from "@ui-organized/blocks-core";
import {
  AuthForm,
  BillingOverview,
  DashboardPanel,
  ProfileHeader,
  ResourcePage,
  ServiceStatus,
  SettingsSection,
  worstServiceState,
  Awards,
  Banner,
  BlogPosts,
  CallToAction,
  Careers,
  Cart,
  CategoryFilters,
  Changelog,
  Checkout,
  CollectionHeader,
  ComparisonTable,
  Contact,
  ContactDialog,
  Container,
  CookieConsent,
  DetailHeader,
  Events,
  FAQ,
  FeatureGrid,
  FeatureTabs,
  Footer,
  Gallery,
  Grid,
  HeaderNav,
  Hero,
  Integrations,
  LinkPage,
  Locations,
  LogoCloud,
  Metrics,
  PageLoader,
  Portfolio,
  Pricing,
  ProductCard,
  ProductGrid,
  ProductHeader,
  Prose,
  Reviews,
  Section,
  SplitSection,
  StatusPage,
  Team,
  Testimonials,
  Timeline,
  Wizard,
  type AwardItem,
  type BlogPost,
  type CareersJob,
  type ChangelogRelease,
  type EventItem,
  type PortfolioItem,
  type BlockContactSubmission,
  type ConsentCategory,
  type ContactField,
  type ContactMethod,
  type Location,
  type Review,
  type WizardStep,
  type CartLine,
  type CategoryFiltersGroup,
  type CategoryFiltersValue,
  type CheckoutLine,
  type CheckoutSection,
  type Product,
  type ProductGridProduct,
  type ProductHeaderOption,
  type BlockLink,
  type FeatureTabsItem,
  type GalleryImage,
  type IntegrationItem,
  type TeamMember,
  type TimelineItem,
  type ComparisonGroup,
  type ComparisonPlan,
  type FAQItem,
  type FeatureItem,
  type FooterColumn,
  type HeaderNavItem,
  type LogoCloudItem,
  type MetricItem,
  type PricingPeriod,
  type PricingTier,
  type TestimonialItem,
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

/**
 * A block mounted with `slots`: by default the content a layout block holds.
 * Give a block without a default slot none, or it warns about it (#220).
 */
function mount(
  component: Component,
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = { default: content },
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, props, slots) });
  app.mount(host);
  return host.firstElementChild as HTMLElement;
}

const ssr = (
  component: Component,
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = { default: content },
) => renderToString(createSSRApp({ render: () => h(component, props, slots) }));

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

// Stat draws a trend's arrow from the registered set's system glyphs, and the
// interactive blocks' parts draw the rest: Pricing's checks, Testimonials'
// stars, the Accordion's chevrons, the Carousel's arrows, the Marquee's pause
// button, and HeaderNav's menu and the Sheet's close buttons.
registerIconSet({
  library: "lucide",
  outline: Object.fromEntries(
    [
      "chevron-up",
      "chevron-down",
      "chevron-left",
      "chevron-right",
      "minus",
      "check",
      "star",
      "menu",
      "close",
      "pause",
      "play",
    ].map((name) => [name, StubIcon]),
  ) as Record<string, IconComponent>,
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
    [{ description: "Description" }],
    [{ description: "Description", align: "center" }],
    [{ align: "start", headingLevel: 3 }],
    [{ headingLevel: 1, actions: true }],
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

describe("eyebrow, removed in 6.4.0", () => {
  // Declared as `never` so vue-tsc rejects it (NoEyebrow.fixture.vue). Being
  // declared also keeps it out of `$attrs`: an old `eyebrow` is dropped, never
  // drawn on the block's root as an attribute.
  it.each([
    ["Awards", Awards, { title: "Won", items: [] }],
    ["FAQ", FAQ, { title: "Questions", items: [] }],
    ["SplitSection", SplitSection, { title: "Split" }],
    ["Contact", Contact, { title: "Talk", fields: [] }],
  ] as const)("%s drops it", (_, component, props) => {
    const root = mount(component as Component, { ...props, eyebrow: "Old" }, {});
    expect(root.hasAttribute("eyebrow")).toBe(false);
    expect(host!.innerHTML).not.toContain("Old");
  });
});

describe("SplitSection", () => {
  const TEXT = { title: "See every order", description: "Live." };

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

  // #220: React takes `badge` as a prop; so does Vue, and it never falls
  // through to the root as an attribute.
  it("draws the badge prop, text or a component, where the slot goes", () => {
    const text = render(Hero, { ...TEXT, badge: "New in 6.5" });
    expect(text.hasAttribute("badge")).toBe(false);
    expect(find(text, ".block-hero__heading > .block-hero__badge")!.innerHTML).toBe("New in 6.5");
    app!.unmount();
    host!.remove();
    const Badge = defineComponent({ render: () => h("span", { class: "tag" }, "Beta") });
    const component = render(Hero, { ...TEXT, badge: Badge });
    expect(find(component, ".block-hero__badge")!.innerHTML).toBe('<span class="tag">Beta</span>');
    app!.unmount();
    host!.remove();
    const slotted = render(Hero, { ...TEXT, badge: "Prop" }, { badge: slot("badge") });
    expect(find(slotted, ".block-hero__badge")!.textContent).toBe("badge");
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
      { title: "Numbers", items: METRICS, align: "center", headingLevel: 3 },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.classList.contains("block-metrics--align-center")).toBe(true);
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(labelOf(el)!.parentElement!.tagName).toBe("H3");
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
  const TEXT = { title: "Start today", description: "Free to try." };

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
  [
    "Pricing",
    Pricing,
    "section",
    {
      title: "T",
      tiers: [{ id: "a", name: "A", price: { amount: "$1" }, action: { label: "Go", href: "#a" } }],
      periods: [
        { id: "m", label: "Monthly" },
        { id: "y", label: "Yearly" },
      ],
      align: "start",
      periodLabel: "Billed",
    },
  ],
  [
    "FAQ",
    FAQ,
    "section",
    {
      title: "T",
      items: [{ id: "q", question: "Q?", answer: "A." }],
      layout: "split",
      accordionVariant: "bordered",
    },
  ],
  [
    "LogoCloud",
    LogoCloud,
    "section",
    { title: "T", logos: [{ name: "A", href: "#a" }], columns: 3, align: "start" },
  ],
  [
    "Testimonials",
    Testimonials,
    "section",
    {
      title: "T",
      items: [{ quote: "Q", author: { name: "A B" }, rating: 4 }],
      columns: 2,
      ratingMax: 10,
    },
  ],
  [
    "ComparisonTable",
    ComparisonTable,
    "section",
    {
      title: "T",
      plans: [{ id: "a", name: "A", action: { label: "Go", href: "#a" } }],
      groups: [{ id: "g", title: "G", features: [{ id: "f", label: "F", values: { a: true } }] }],
      caption: "C",
      includedLabel: "Yes",
    },
  ],
  [
    "HeaderNav",
    HeaderNav,
    "header",
    { collapseBelow: "lg", sticky: true, navLabel: "Site", menuLabel: "Menu", sheetTitle: "S" },
  ],
  [
    "FeatureTabs",
    FeatureTabs,
    "section",
    {
      title: "T",
      items: [{ label: "A", media: "a" }, { label: "B" }],
      variant: "accordion",
      mediaPosition: "start",
      defaultValue: "B",
    },
  ],
  [
    "Team",
    Team,
    "section",
    {
      title: "T",
      members: [{ name: "A B", links: [{ label: "Site", href: "#a" }] }],
      variant: "cards",
      columns: 2,
    },
  ],
  [
    "Timeline",
    Timeline,
    "section",
    {
      title: "T",
      items: [{ date: "2024", title: "A", media: "a" }],
      orientation: "horizontal",
      alternate: true,
      // Not `true`: the reveal marks entries once mounted, as it should.
      reveal: false,
      label: "L",
    },
  ],
  [
    "Gallery",
    Gallery,
    "section",
    {
      title: "T",
      images: [{ src: "a.png", alt: "A", caption: "C" }],
      // Not `carousel`: the library Carousel's track takes a tabindex once mounted.
      variant: "masonry",
      columns: 2,
      aspectRatio: "square",
      lightbox: true,
      lightboxLabel: "Viewer",
      label: "L",
    },
  ],
  [
    "Banner",
    Banner,
    "div",
    {
      message: "M",
      variant: "card",
      title: "T",
      dismissible: true,
      dismissLabel: "Close",
      countdown: { to: "2999-01-01T00:00:00Z" },
      headingLevel: 3,
      regionLabel: "News",
      action: { label: "Go", href: "#a" },
    },
  ],
  [
    "Awards",
    Awards,
    "section",
    { title: "T", items: [{ title: "A", href: "#a", logo: "a" }], variant: "list", columns: 3 },
  ],
  [
    "Integrations",
    Integrations,
    "section",
    {
      title: "T",
      items: [{ name: "A", logo: "a", action: { label: "Go", href: "#a" } }],
      variant: "cards",
      columns: 2,
      filter: { allLabel: "All", categories: [{ id: "c", label: "C" }] },
      search: { placeholder: "Find" },
      defaultCategory: null,
      defaultQuery: "",
      resultsLabel: "{count}",
      filterLabel: "Kind",
    },
  ],
  [
    "Contact",
    Contact,
    "section",
    {
      title: "T",
      layout: "cards",
      align: "start",
      fields: [
        { name: "name", label: "Name", required: true },
        { name: "message", label: "Message", type: "textarea" },
      ],
      topics: { label: "About", options: [{ value: "a", label: "A" }] },
      defaultTopic: "a",
      methods: [{ title: "Email", action: { label: "Write", href: "#a" } }],
      submitLabel: "Send",
      status: "error",
      successTitle: "Sent",
      errorTitle: "Failed",
      errors: { name: "Taken" },
      messages: { required: "Needed" },
      honeypot: "website",
    },
  ],
  [
    "Locations",
    Locations,
    "section",
    {
      title: "T",
      locations: [{ name: "A", address: ["1 Road"], action: { label: "Go", href: "#a" } }],
      layout: "stacked",
      mapPosition: "start",
      selectable: true,
      defaultSelected: "A",
      mapLabel: "Where",
      align: "center",
    },
  ],
  [
    "Wizard",
    Wizard,
    "section",
    {
      title: "T",
      steps: [
        { id: "a", title: "A" },
        { id: "b", title: "B", optional: true },
      ],
      layout: "sidebar",
      align: "center",
      defaultStep: "a",
      completing: false,
      backLabel: "Back",
      nextLabel: "Next",
      completeLabel: "Done",
      // Not linear: a linear wizard marks the steps ahead once mounted, as it should.
      linear: false,
      stepLabel: "{current}/{total}",
      optionalLabel: "Skippable",
    },
  ],
  [
    "StatusPage",
    StatusPage,
    "section",
    {
      title: "T",
      status: "success",
      layout: "split",
      align: "center",
      code: "200",
      actions: [{ label: "Home", href: "#a" }],
      headingLevel: 2,
    },
  ],
  [
    "Reviews",
    Reviews,
    "section",
    {
      title: "T",
      summary: { average: 4.5, count: 2, distribution: [1, 1] },
      reviews: [{ author: { name: "A B" }, rating: 4, body: "Good." }],
      layout: "split",
      max: 5,
      summaryLabel: "Two reviews",
      ratingLabel: "{rating}/{max}",
      distributionLabel: "{stars}",
      align: "start",
    },
  ],
  [
    "CookieConsent",
    CookieConsent,
    "div",
    {
      title: "T",
      categories: [
        { id: "n", label: "Necessary", required: true },
        { id: "a", label: "Analytics" },
      ],
      defaultOpen: true,
      defaultConsent: { a: true },
      acceptLabel: "Accept",
      rejectLabel: "Reject",
      customizeLabel: "Customize",
      saveLabel: "Save",
      preferencesTitle: "Preferences",
      regionLabel: "Cookies",
    },
  ],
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
      invite: () => h("p", "Invite"),
      "no-results": () => h("p", "None"),
      "item-media": () => h("p", "Item media"),
      "item-logo": () => h("p", "Item logo"),
      map: () => h("p", "Map"),
      captcha: () => h("p", "Captcha"),
      note: () => h("p", "Note"),
      "success-message": () => h("p", "Sent"),
      "error-message": () => h("p", "Failed"),
      "step-content": () => h("p", "Step"),
      message: () => h("p", "Message"),
      action: () => h("p", "Action"),
      "no-reviews": () => h("p", "No reviews"),
    };
    const props = { ...ownProps, class: "extra" };
    const block = component as Component;
    // Two of them, so each needs an id of its own that the client agrees on.
    const view = () =>
      createSSRApp({ render: () => [h(block, props, slots), h(block, props, slots)] });
    host = document.createElement("div");
    // Every block gets every slot here, so each warns, once, about the ones it
    // doesn't have (#220); hydrating, below, must warn about nothing.
    const unknownSlots = vi.spyOn(console, "warn").mockImplementation(() => {});
    host.innerHTML = await renderToString(view());
    unknownSlots.mockRestore();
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

// ── The interactive blocks ──────────────────────────────────────────────────
//
// Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav. The
// parity gate compares their markup with React's and the browser scenarios
// drive their state; these cover each prop, slot, emit and default one at a
// time, the link override, and the state jsdom can reach. A carousel's paging
// is measured from the laid-out track, which jsdom never lays out, so paging is
// the browser scenarios' to compare.

// The machines measure with these on mount. Stubs, not polyfills: jsdom lays
// nothing out, so a real one would only report zeroes.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
Element.prototype.scrollTo ??= function scrollTo() {};

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
};

describe("Pricing", () => {
  const PERIODS: PricingPeriod[] = [
    { id: "month", label: "Monthly" },
    { id: "year", label: "Yearly", badge: "Save 20%" },
  ];
  const TIERS: PricingTier[] = [
    {
      id: "starter",
      name: "Starter",
      description: "For one shop.",
      price: {
        month: { amount: "$0", unit: "/ month" },
        year: { amount: "$0", unit: "/ month", note: "Free for good" },
      },
      features: ["One shop", "Live totals"],
      action: { label: "Start free", href: "#starter" },
    },
    {
      id: "growth",
      name: "Growth",
      badge: "Most popular",
      highlighted: true,
      price: { month: { amount: "$24" }, year: { amount: "$19", note: "Billed yearly" } },
      action: { label: "Choose Growth", href: "#growth" },
    },
    {
      id: "launch",
      name: "Launch",
      price: { month: { amount: "$9" } },
      action: { label: "Claim", href: "#launch", intent: "tertiary" },
    },
  ];
  const amounts = () =>
    [...document.querySelectorAll(".block-pricing__tier")].map(
      (li) => li.querySelector(".block-pricing__amount")?.textContent ?? null,
    );
  const segment = (id: string) =>
    document.querySelector<HTMLElement>(`[data-part="item"][id$=":radio:${id}"]`)!;
  const badge = () => document.querySelector(".block-pricing__period .tag");

  it("defaults: centred, the first period, tiers one level under an h2 that names it", () => {
    const el = render(Pricing, { title: "Plans", periods: PERIODS, tiers: TIERS });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-pricing block-pricing--align-center",
    );
    expect(classesOf(find(el, ".block-pricing__layout"))).toEqual([
      "section-header section-header--lg section-header--center",
      "block-pricing__period",
      "block-grid block-grid--cols-3 block-grid--gap-md block-pricing__tiers",
    ]);
    expect(labelOf(el)!.textContent).toBe("Plans");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    const group = find(el, '.block-pricing__period > [role="radiogroup"]')!;
    expect(group.getAttribute("aria-label")).toBe("Billing period");
    expect(segment("month").getAttribute("data-state")).toBe("checked");
    // Monthly has no badge, so no Tag beside the switch.
    expect(badge()).toBeNull();
    expect([...el.querySelectorAll(".block-pricing__name")].map((n) => n.tagName)).toEqual([
      "H3",
      "H3",
      "H3",
    ]);
    expect(amounts()).toEqual(["$0", "$24", "$9"]);
  });

  it("draws each tier's card: elevated when highlighted, its badge, price, features and button", () => {
    render(Pricing, { title: "Plans", periods: PERIODS, tiers: TIERS });
    const [starter, growth, launch] = [...document.querySelectorAll(".block-pricing__tier")];
    expect(starter!.className).toBe("block-pricing__tier");
    expect(growth!.className).toBe("block-pricing__tier block-pricing__tier--highlighted");
    expect(find(starter!, ".card")!.className).toBe(
      "card card--default card--padding-none block-pricing__card",
    );
    expect(find(growth!, ".card")!.className).toBe(
      "card card--elevated card--padding-none block-pricing__card",
    );
    expect(classesOf(find(starter!, ".card"))).toEqual([
      "block-pricing__header",
      "block-pricing__price",
      "block-pricing__features",
      "block-pricing__action",
    ]);
    expect(find(starter!, ".block-pricing__description")!.textContent).toBe("For one shop.");
    expect(find(starter!, ".block-pricing__unit")!.textContent).toBe("/ month");
    expect(find(growth!, ".block-pricing__name-row .tag")!.textContent).toBe("Most popular");
    expect(classesOf(find(starter!, ".block-pricing__features"))).toEqual([
      "divider divider--horizontal divider--spacing-none",
      "block-pricing__feature-list",
    ]);
    expect(
      [...starter!.querySelectorAll(".block-pricing__feature")].map((f) => f.textContent),
    ).toEqual(["One shop", "Live totals"]);
    // No features, no features block.
    expect(find(growth!, ".block-pricing__features")).toBeNull();
    const button = (li: Element) => find(li, ".block-pricing__action > a")!;
    expect(button(starter!).className).toBe("text-default-body-large btn btn--secondary btn--lg");
    expect(button(growth!).className).toBe("text-default-body-large btn btn--primary btn--lg");
    // An action's own intent wins.
    expect(button(launch!).classList.contains("btn--tertiary")).toBe(true);
    expect(button(starter!).getAttribute("href")).toBe("#starter");
    expect(button(starter!).getAttribute("data-block-link")).toBe("");
  });

  it("switches period: the block holds it, and the prices, notes and badge follow", async () => {
    const changes: string[] = [];
    const models: string[] = [];
    render(Pricing, {
      title: "Plans",
      periods: PERIODS,
      tiers: TIERS,
      onPeriodChange: (p: string) => changes.push(p),
      "onUpdate:period": (p: string) => models.push(p),
    });
    segment("year").click();
    await settle();
    expect(changes).toEqual(["year"]);
    expect(models).toEqual(["year"]);
    expect(segment("year").getAttribute("data-state")).toBe("checked");
    // Launch has no yearly price, so its card drops the price block.
    expect(amounts()).toEqual(["$0", "$19", null]);
    expect(document.querySelector(".block-pricing__note")!.textContent).toBe("Free for good");
    expect(badge()!.className).toBe("tag tag--brand tag--sm tag--subdued tag--pill");
    expect(badge()!.textContent).toBe("Save 20%");
  });

  it("defaultPeriod picks the first period shown", () => {
    render(Pricing, { periods: PERIODS, tiers: TIERS, defaultPeriod: "year" });
    expect(segment("year").getAttribute("data-state")).toBe("checked");
    expect(amounts()).toEqual(["$0", "$19", null]);
    expect(badge()!.textContent).toBe("Save 20%");
  });

  it("a controlled period stays until the caller changes it", async () => {
    const period = ref("year");
    const changes: string[] = [];
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(Pricing, {
          periods: PERIODS,
          tiers: TIERS,
          period: period.value,
          onPeriodChange: (p: string) => changes.push(p),
        }),
    });
    app.mount(host);
    segment("month").click();
    await settle();
    expect(changes).toEqual(["month"]);
    expect(amounts()).toEqual(["$0", "$19", null]);
    period.value = "month";
    await settle();
    expect(amounts()).toEqual(["$0", "$24", "$9"]);
    expect(segment("month").getAttribute("data-state")).toBe("checked");
  });

  it("v-model:period", async () => {
    const period = ref("month");
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(Pricing, {
          periods: PERIODS,
          tiers: TIERS,
          period: period.value,
          "onUpdate:period": (p: string) => (period.value = p),
        }),
    });
    app.mount(host);
    segment("year").click();
    await settle();
    expect(period.value).toBe("year");
    expect(amounts()).toEqual(["$0", "$19", null]);
  });

  it.each([
    ["one period", PERIODS.slice(0, 1)],
    ["no periods", undefined],
  ])("%s: no switch, and a record price reads its first entry", (_name, periods) => {
    const el = render(Pricing, { title: "Plans", periods, tiers: TIERS });
    expect(find(el, ".block-pricing__period")).toBeNull();
    expect(amounts()).toEqual(["$0", "$24", "$9"]);
  });

  it("periodLabel names the switch", () => {
    const el = render(Pricing, { periods: PERIODS, periodLabel: "Billed", tiers: TIERS });
    expect(find(el, '[role="radiogroup"]')!.getAttribute("aria-label")).toBe("Billed");
  });

  it("reports the tier and period after the action's own click", async () => {
    const order: string[] = [];
    const selected: unknown[] = [];
    render(Pricing, {
      periods: PERIODS,
      tiers: TIERS.map((tier) =>
        tier.id === "growth"
          ? {
              ...tier,
              action: {
                ...tier.action,
                onClick: (event: MouseEvent) => {
                  event.preventDefault();
                  order.push("action");
                },
              },
            }
          : tier,
      ),
      onTierSelect: (id: string, period: string | undefined) => {
        order.push("tierSelect");
        selected.push([id, period]);
      },
    });
    document.querySelectorAll<HTMLElement>(".block-pricing__action > a")[1]!.click();
    expect(order).toEqual(["action", "tierSelect"]);
    expect(selected).toEqual([["growth", "month"]]);
    segment("year").click();
    await settle();
    const starter = document.querySelector<HTMLElement>(".block-pricing__action > a")!;
    starter.addEventListener("click", (event) => event.preventDefault());
    starter.click();
    expect(selected.at(-1)).toEqual(["starter", "year"]);
  });

  it("renders an action with a `to` through linkAs, and still reports the tier", () => {
    const selected: string[] = [];
    render(Pricing, {
      linkAs: RouterLink,
      tiers: [{ ...TIERS[0]!, action: { label: "Start", to: "/start" } }],
      onTierSelect: (id: string) => selected.push(id),
    });
    const link = document.querySelector<HTMLElement>(".block-pricing__action > a")!;
    expect(link.getAttribute("href")).toBe("/app/start");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("btn--lg")).toBe(true);
    link.click();
    expect(navigated.splice(0)).toEqual(["/start"]);
    expect(selected).toEqual(["starter"]);
  });

  it("without a title: no heading and no name, and the tiers at the section's level", () => {
    const el = render(Pricing, { tiers: TIERS, headingLevel: 3 }, { actions: slot("actions") });
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".block-pricing__name")!.tagName).toBe("H3");
  });

  it("headingLevel, align, slots and the caller's name", () => {
    const el = render(
      Pricing,
      { title: "Plans", tiers: TIERS, headingLevel: 6, align: "start", "aria-label": "Prices" },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.classList.contains("block-pricing--align-start")).toBe(true);
    expect(find(el, ".section-header")!.className).toBe("section-header section-header--lg");
    expect(find(el, "h6 > span")!.textContent).toBe("Plans");
    expect(find(el, ".block-pricing__name")!.tagName).toBe("H6");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Prices");
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-pricing__layout")).at(-1)).toBe("block-pricing__footer");
    expect(find(el, ".block-pricing__footer > .slot")!.dataset.slot).toBe("footer");
  });
});

describe("FAQ", () => {
  const ITEMS: FAQItem[] = [
    { id: "free", question: "Is it free?", answer: "Yes." },
    { id: "cancel", question: "How do I cancel?", answer: "From Settings." },
    { id: "data", question: "Where is my data?", answer: "In the EU.", disabled: true },
  ];
  const trigger = (id: string) =>
    document.querySelector<HTMLElement>(`[data-part="item-trigger"][data-controls$=":${id}"]`)!;
  const state = (id: string) => trigger(id).getAttribute("data-state");

  it("defaults: stacked and centred, an lg Accordion of every question, questions h3", () => {
    const el = render(FAQ, { title: "Questions", items: ITEMS });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md block-faq block-faq--stacked",
    );
    const layout = find(el, ".block-section__inner > .block-faq__layout")!;
    expect(classesOf(layout)).toEqual(["block-faq__intro", "block-faq__body"]);
    expect(classesOf(find(layout, ".block-faq__intro"))).toEqual([
      "section-header section-header--lg section-header--center",
    ]);
    const list = find(layout, ".block-faq__body > .accordion")!;
    expect(list.className).toBe("accordion accordion--default accordion--lg block-faq__list");
    expect([...list.querySelectorAll(".accordion__header")].map((h) => h.tagName)).toEqual([
      "H3",
      "H3",
      "H3",
    ]);
    expect(labelOf(el)!.textContent).toBe("Questions");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    expect(state("free")).toBe("closed");
    expect(trigger("data").hasAttribute("disabled")).toBe(true);
  });

  /**
   * The props the block hands its Accordion, read off the vnode tree. Opening
   * a question is the browser scenarios' to drive: zag's accordion ignores a
   * click in jsdom (the library's own Accordion doesn't open there either).
   */
  function accordionProps(): Record<string, unknown> {
    const walk = (vnode: unknown): Record<string, unknown> | undefined => {
      const node = vnode as {
        props?: Record<string, unknown>;
        component?: { subTree: unknown };
        children?: unknown;
      };
      if (!node || typeof node !== "object") return undefined;
      if (node.props?.class === "block-faq__list") return node.props;
      if (node.component) return walk(node.component.subTree);
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          const found = walk(child);
          if (found) return found;
        }
      }
      return undefined;
    };
    return walk(app!._instance!.subTree)!;
  }

  it("hands its Accordion the items, multiple (true unless said), size and heading level", () => {
    render(FAQ, { title: "Q", items: ITEMS });
    const props = accordionProps();
    expect(props.multiple).toBe(true);
    expect(props.size).toBe("lg");
    expect(props["heading-level"]).toBe(3);
    expect(props.items).toEqual([
      { value: "free", title: "Is it free?", content: "Yes.", disabled: undefined },
      {
        value: "cancel",
        title: "How do I cancel?",
        content: "From Settings.",
        disabled: undefined,
      },
      { value: "data", title: "Where is my data?", content: "In the EU.", disabled: true },
    ]);
    app!.unmount();
    host!.remove();
    render(FAQ, { title: "Q", items: ITEMS, multiple: false });
    expect(accordionProps().multiple).toBe(false);
  });

  it("defaultOpen opens those questions", () => {
    render(FAQ, { title: "Q", items: ITEMS, defaultOpen: ["cancel"] });
    expect(state("cancel")).toBe("open");
    expect(state("free")).toBe("closed");
  });

  it("reports the open ids as openChange and update:open", () => {
    const changes: string[][] = [];
    const models: string[][] = [];
    render(FAQ, {
      title: "Q",
      items: ITEMS,
      onOpenChange: (open: string[]) => changes.push(open),
      "onUpdate:open": (open: string[]) => models.push(open),
    });
    (accordionProps().onValueChange as (value: string[]) => void)(["free", "cancel"]);
    expect(changes).toEqual([["free", "cancel"]]);
    expect(models).toEqual(changes);
  });

  it("hands `open` to the Accordion as its controlled value", () => {
    render(FAQ, { title: "Q", items: ITEMS, open: ["cancel"] });
    expect(accordionProps()["model-value"]).toEqual(["cancel"]);
  });

  it("open, controlled: the named questions show open", () => {
    render(FAQ, { title: "Q", items: ITEMS, open: ["cancel"] });
    expect(state("cancel")).toBe("open");
  });

  it("split: the heading at the start, the actions under it, the footer under the list", () => {
    const el = render(
      FAQ,
      { title: "Q", items: ITEMS, layout: "split" },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.classList.contains("block-faq--split")).toBe(true);
    expect(classesOf(find(el, ".block-faq__intro"))).toEqual([
      "section-header section-header--lg",
      "block-faq__actions",
    ]);
    expect(find(el, ".block-faq__actions > .slot")!.dataset.slot).toBe("actions");
    // Not beside the title, where SectionHeader would put them.
    expect(find(el, ".section-header__actions")).toBeNull();
    expect(classesOf(find(el, ".block-faq__body"))).toEqual([
      "accordion accordion--default accordion--lg block-faq__list",
      "block-faq__footer",
    ]);
    expect(find(el, ".block-faq__footer > .slot")!.dataset.slot).toBe("footer");
  });

  it.each([
    [3, "H3", "H4"],
    [6, "H6", "H6"],
  ] as const)("headingLevel %i", (headingLevel, title, question) => {
    const el = render(FAQ, { title: "Q", items: ITEMS, headingLevel });
    expect(labelOf(el)!.parentElement!.tagName).toBe(title);
    expect(find(el, ".accordion__header")!.tagName).toBe(question);
  });

  it("accordionVariant and description", () => {
    const el = render(FAQ, {
      title: "Q",
      description: "D",
      items: ITEMS,
      accordionVariant: "separated",
    });
    expect(find(el, ".accordion")!.classList.contains("accordion--separated")).toBe(true);
    expect(find(el, ".section-header__description")!.textContent).toBe("D");
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const el = render(FAQ, { title: "Q", items: ITEMS, "aria-label": "Billing" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Billing");
  });
});

describe("LogoCloud", () => {
  const LOGOS: LogoCloudItem[] = ["Ottermill", "Quillworks", "Brightfern"].map((name) => ({
    name,
    logo: `${name}.svg`,
  }));
  const logoSlot = ({ item, index }: { item: LogoCloudItem; index: number }) =>
    h("img", { alt: "", src: item.logo as string, "data-index": index });

  it("defaults: a centred grid, a column a logo, each a picture named by its name", () => {
    const el = render(LogoCloud, { title: "Trusted by", logos: LOGOS }, { "item-logo": logoSlot });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-logo-cloud block-logo-cloud--grid block-logo-cloud--align-center",
    );
    const layout = find(el, ".block-logo-cloud__layout")!;
    expect(classesOf(layout)).toEqual([
      "block-logo-cloud__title text-emphasis-body-large",
      "block-logo-cloud__list block-logo-cloud__list--cols-3",
    ]);
    const title = labelOf(el)!;
    expect(title.tagName).toBe("H2");
    expect(title.className).toBe("block-logo-cloud__title text-emphasis-body-large");
    expect(title.textContent).toBe("Trusted by");
    const marks = [...el.querySelectorAll("li.block-logo-cloud__item > span")];
    expect(marks.map((m) => m.outerHTML)).toEqual(
      LOGOS.map(
        (logo, index) =>
          `<span class="block-logo-cloud__logo" role="img" aria-label="${logo.name}">` +
          `<img alt="" src="${logo.logo}" data-index="${index}"></span>`,
      ),
    );
  });

  it.each([
    [2, 2],
    [6, 6],
    [7, 4],
    [8, 4],
  ])("%i logos default to %i columns", (count, columns) => {
    const logos = Array.from({ length: count }, (_, i) => ({ name: `L${i}` }));
    const el = render(LogoCloud, { logos });
    expect(find(el, "ul")!.className).toBe(
      `block-logo-cloud__list block-logo-cloud__list--cols-${columns}`,
    );
  });

  it("columns, align, headingLevel", () => {
    const el = render(LogoCloud, {
      title: "T",
      logos: LOGOS,
      columns: 5,
      align: "start",
      headingLevel: 3,
    });
    expect(el.classList.contains("block-logo-cloud--align-start")).toBe(true);
    expect(find(el, "ul")!.classList.contains("block-logo-cloud__list--cols-5")).toBe(true);
    expect(labelOf(el)!.tagName).toBe("H3");
  });

  it("without a title: no heading and no name", () => {
    const el = render(LogoCloud, { logos: LOGOS });
    expect(find(el, ".block-logo-cloud__title")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("a logo with an href is a link-neutral Button around its picture", () => {
    const el = render(
      LogoCloud,
      { logos: [{ ...LOGOS[0]!, href: "#ottermill" }, LOGOS[1]!] },
      { "item-logo": logoSlot },
    );
    const [linked, plain] = [...el.querySelectorAll("li")];
    const a = find(linked!, ":scope > a")!;
    expect(a.className).toBe("text-default-body-large btn btn--link-neutral btn--md");
    expect(a.getAttribute("href")).toBe("#ottermill");
    expect(a.getAttribute("data-block-link")).toBe("");
    expect(classesOf(a)).toEqual(["block-logo-cloud__logo"]);
    expect(find(a, '[role="img"]')!.getAttribute("aria-label")).toBe("Ottermill");
    expect(find(plain!, ":scope > a")).toBeNull();
  });

  it("a logo with a `to` links through linkAs; without linkAs it stays a picture", () => {
    const onClick = vi.fn();
    const logos = [{ name: "A", to: "/a", onClick }];
    const el = render(LogoCloud, { logos, linkAs: RouterLink });
    const a = find(el, "li > a")!;
    expect(a.getAttribute("href")).toBe("/app/a");
    a.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated.splice(0)).toEqual(["/a"]);
    app!.unmount();
    host!.remove();
    expect(find(render(LogoCloud, { logos }), "li > a")).toBeNull();
  });

  it("marquee: every logo, its slot in every copy, never a link, and a pause button", async () => {
    const seen: number[] = [];
    const el = render(
      LogoCloud,
      { variant: "marquee", logos: LOGOS.map((logo) => ({ ...logo, href: "#x" })) },
      {
        "item-logo": (scope: { item: LogoCloudItem; index: number }) => {
          seen.push(scope.index);
          return logoSlot(scope);
        },
      },
    );
    expect(el.classList.contains("block-logo-cloud--marquee")).toBe(true);
    expect(find(el, "ul")).toBeNull();
    expect(find(el, "a")).toBeNull();
    const marquee = find(el, ".block-logo-cloud__layout > .marquee")!;
    expect(marquee.classList.contains("block-logo-cloud__marquee")).toBe(true);
    expect(marquee.style.getPropertyValue("--marquee-spacing")).toBe(
      "calc(var(--spacing-space-06) * 4)",
    );
    const copies = [...el.querySelectorAll(".marquee__content")];
    expect(copies.length).toBeGreaterThanOrEqual(2);
    for (const copy of copies) {
      expect(
        [...copy.querySelectorAll('.block-logo-cloud__logo[role="img"]')].map((m) =>
          m.getAttribute("aria-label"),
        ),
      ).toEqual(["Ottermill", "Quillworks", "Brightfern"]);
      expect(copy.querySelectorAll(".block-logo-cloud__logo > img")).toHaveLength(3);
    }
    expect(seen.length).toBe(3 * copies.length);
    // Marquee's own labels: LogoCloud passes none.
    const control = find(el, ".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause marquee");
    control.click();
    await settle();
    expect(control.getAttribute("aria-label")).toBe("Play marquee");
    expect(marquee.hasAttribute("data-paused")).toBe(true);
  });

  it("drops its aria-labelledby when the caller names it", () => {
    const el = render(LogoCloud, { title: "T", logos: LOGOS, "aria-label": "Customers" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Customers");
  });

  // #221: without the slot each logo's own `logo` is drawn, as React draws it.
  it("draws each logo's own `logo` without #item-logo: text, a VNode or a component", () => {
    const Mark = defineComponent({ render: () => h("svg", { "data-mark": "" }) });
    const logos: LogoCloudItem[] = [
      { name: "Ottermill", logo: "Ottermill wordmark" },
      { name: "Quillworks", logo: h("img", { src: "/quillworks.svg", alt: "" }) },
      { name: "Brightfern", logo: Mark },
      // Anything else is for a slot to read, so it draws nothing.
      { name: "Tidewell", logo: { src: "/tidewell.svg" } },
    ];
    const el = render(LogoCloud, { logos });
    const marks = [...el.querySelectorAll('li > .block-logo-cloud__logo[role="img"]')];
    expect(marks.map((m) => m.getAttribute("aria-label"))).toEqual(logos.map((l) => l.name));
    expect(marks.map((m) => m.innerHTML.replace(/<!--[\s\S]*?-->/g, ""))).toEqual([
      "Ottermill wordmark",
      '<img src="/quillworks.svg" alt="">',
      '<svg data-mark=""></svg>',
      "",
    ]);
  });

  it("draws a logo's own `logo` in every copy a marquee draws", () => {
    const el = render(LogoCloud, { variant: "marquee", logos: LOGOS });
    const copies = [...el.querySelectorAll(".marquee__content")];
    expect(copies.length).toBeGreaterThanOrEqual(2);
    for (const copy of copies) {
      expect(
        [...copy.querySelectorAll(".block-logo-cloud__logo")].map((m) => m.textContent),
      ).toEqual(LOGOS.map((l) => l.logo));
    }
  });
});

describe("Testimonials", () => {
  const QUOTES: TestimonialItem[] = [
    { quote: "Shipped early.", author: { name: "Vinny Rossi", description: "Design" }, rating: 5 },
    { quote: "Quieter handoffs.", author: { name: "Silvio Dante" }, rating: 3.6 },
    { id: "tony", quote: "An afternoon.", author: { name: "Tony Soprano", avatar: "/s.png" } },
    { quote: "Answers first.", author: { name: "Carmela Soprano" }, logo: "quill.svg" },
  ];
  const logoSlot = ({ item }: { item: TestimonialItem }) =>
    h("img", { alt: "", src: item.logo as string });
  const figures = (root: ParentNode = document) => [
    ...root.querySelectorAll<HTMLElement>("figure.block-testimonial"),
  ];

  it("defaults: a centred grid of cards, a figure each, with stars and the rating in words", () => {
    const el = render(Testimonials, { title: "Loved", items: QUOTES });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-testimonials block-testimonials--grid block-testimonials--align-center",
    );
    expect(classesOf(find(el, ".block-testimonials__layout"))).toEqual([
      "section-header section-header--lg section-header--center",
      "block-grid block-grid--cols-2 block-grid--gap-md block-testimonials__list",
    ]);
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    const items = [...el.querySelectorAll("li.block-testimonials__item")];
    expect(items.map((li) => classesOf(li))).toEqual(
      Array(4).fill(["card card--default card--padding-none block-testimonials__card"]),
    );
    const [first, second, third] = figures();
    expect(first!.className).toBe("block-testimonial");
    expect(classesOf(first)).toEqual([
      "block-testimonial__rating",
      "block-testimonial__quote text-default-body-large",
      "block-testimonial__author",
    ]);
    expect(find(first!, "blockquote")!.innerHTML).toBe("<p>Shipped early.</p>");
    const stars = [...first!.querySelectorAll(".block-testimonial__star")];
    expect(stars).toHaveLength(5);
    expect(find(first!, ".block-testimonial__stars")!.getAttribute("aria-hidden")).toBe("true");
    expect(find(first!, ".block-testimonial__star svg")!.getAttribute("data-size")).toBe("20");
    expect(find(first!, ".block-testimonial__sr")!.textContent).toBe("Rated 5 out of 5");
    // Rounded to a whole star, in the stars and the words alike.
    expect(second!.querySelectorAll(".block-testimonial__star--filled")).toHaveLength(4);
    expect(find(second!, ".block-testimonial__sr")!.textContent).toBe("Rated 4 out of 5");
    // No rating, no rating row.
    expect(find(third!, ".block-testimonial__rating")).toBeNull();
    const avatar = find(first!, "figcaption > .avatar-label")!;
    expect(avatar.classList.contains("avatar-label--md")).toBe(true);
    expect(avatar.textContent).toContain("Vinny Rossi");
    expect(avatar.textContent).toContain("Design");
  });

  it("columns default from the count, and columns beats it", () => {
    const three = QUOTES.slice(0, 3);
    expect(find(render(Testimonials, { items: three }), "ul")!.className).toContain("cols-3");
    app!.unmount();
    host!.remove();
    expect(find(render(Testimonials, { items: three, columns: 2 }), "ul")!.className).toContain(
      "cols-2",
    );
  });

  it("ratingMax and ratingLabel", () => {
    render(Testimonials, {
      items: [{ ...QUOTES[0]!, rating: 7.6 }],
      ratingMax: 10,
      ratingLabel: (rating: number, max: number) => `${rating} of ${max} stars`,
    });
    expect(document.querySelectorAll(".block-testimonial__star")).toHaveLength(10);
    expect(document.querySelectorAll(".block-testimonial__star--filled")).toHaveLength(8);
    expect(document.querySelector(".block-testimonial__sr")!.textContent).toBe("8 of 10 stars");
  });

  it("runs #item-logo for the items with a logo, above the quote", () => {
    const seen: number[] = [];
    render(
      Testimonials,
      { items: QUOTES },
      {
        "item-logo": (scope: { item: TestimonialItem; index: number }) => {
          seen.push(scope.index);
          return logoSlot(scope);
        },
      },
    );
    expect(seen).toEqual([3]);
    const fourth = figures()[3]!;
    expect(classesOf(fourth)[0]).toBe("block-testimonial__logo");
    expect(find(fourth, ".block-testimonial__logo > img")!.getAttribute("src")).toBe("quill.svg");
    expect(find(figures()[0]!, ".block-testimonial__logo")).toBeNull();
  });

  it("draws no logo wrapper without #item-logo", () => {
    render(Testimonials, { items: QUOTES });
    expect(document.querySelector(".block-testimonial__logo")).toBeNull();
  });

  it("featured: each quote large, with no card, an lg avatar and larger stars", () => {
    const el = render(
      Testimonials,
      { variant: "featured", items: QUOTES.slice(0, 2), align: "start" },
      { "item-logo": logoSlot },
    );
    expect(el.classList.contains("block-testimonials--featured")).toBe(true);
    expect(el.classList.contains("block-testimonials--align-start")).toBe(true);
    const featured = find(el, ".block-testimonials__layout > .block-testimonials__featured")!;
    expect(find(featured, ".card")).toBeNull();
    for (const figure of figures(featured)) {
      expect(figure.className).toBe("block-testimonial block-testimonial--featured");
      expect(find(figure, "blockquote")!.className).toBe(
        "block-testimonial__quote text-default-heading-medium",
      );
      expect(find(figure, ".avatar-label")!.classList.contains("avatar-label--lg")).toBe(true);
      expect(find(figure, ".block-testimonial__star svg")!.getAttribute("data-size")).toBe("24");
    }
  });

  it("carousel: a featured quote a slide by default, named Testimonials", () => {
    const el = render(Testimonials, { variant: "carousel", items: QUOTES.slice(0, 3) });
    const carousel = find(el, ".block-testimonials__layout > .carousel")!;
    expect(carousel.classList.contains("block-testimonials__carousel")).toBe(true);
    expect(carousel.getAttribute("aria-label")).toBe("Testimonials");
    const slides = [...el.querySelectorAll(".carousel__item")];
    expect(slides).toHaveLength(3);
    for (const slide of slides) {
      expect(classesOf(slide)).toEqual(["block-testimonials__slide block-testimonials__slide--1"]);
      expect(figures(slide).map((f) => f.className)).toEqual([
        "block-testimonial block-testimonial--featured",
      ]);
    }
    expect(el.querySelectorAll('[data-part="indicator"]')).toHaveLength(3);
    expect(find(el, '[data-part="next-trigger"]')).not.toBeNull();
  });

  it("carousel: perSlide cards a slide, a slide's id its items' keys joined", () => {
    const el = render(
      Testimonials,
      { variant: "carousel", perSlide: 2, label: "Reviews", items: QUOTES.slice(0, 3) },
      { footer: slot("footer") },
    );
    expect(find(el, ".carousel")!.getAttribute("aria-label")).toBe("Reviews");
    const slides = [...el.querySelectorAll<HTMLElement>(".carousel__item")];
    expect(slides).toHaveLength(2);
    expect(classesOf(slides[0])).toEqual([
      "block-testimonials__slide block-testimonials__slide--2",
    ]);
    expect(classesOf(find(slides[0]!, ".block-testimonials__slide"))).toEqual([
      "card card--default card--padding-none block-testimonials__card",
      "card card--default card--padding-none block-testimonials__card",
    ]);
    expect(figures(slides[1]!)).toHaveLength(1);
    expect(figures(slides[0]!)[0]!.className).toBe("block-testimonial");
    expect(find(el, ".block-testimonials__footer > .slot")!.dataset.slot).toBe("footer");
  });

  it("marquee: cards in every copy, its own speed and labels, paused from its button", async () => {
    const el = render(
      Testimonials,
      { variant: "marquee", items: QUOTES },
      { "item-logo": logoSlot },
    );
    const marquee = find(el, ".block-testimonials__layout > .marquee")!;
    expect(marquee.classList.contains("block-testimonials__marquee")).toBe(true);
    expect(marquee.style.getPropertyValue("--marquee-spacing")).toBe("var(--spacing-space-06)");
    const copies = [...el.querySelectorAll(".marquee__content")];
    expect(copies.length).toBeGreaterThanOrEqual(2);
    for (const copy of copies) {
      expect(copy.querySelectorAll(".block-testimonials__card > figure")).toHaveLength(4);
      expect(copy.querySelectorAll(".block-testimonial__logo > img")).toHaveLength(1);
    }
    const control = find(el, ".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause testimonials");
    control.click();
    await settle();
    expect(control.getAttribute("aria-label")).toBe("Play testimonials");
    expect(marquee.hasAttribute("data-paused")).toBe(true);
  });

  it("marquee: pauseLabel, playLabel and speed", async () => {
    // The speed reaches the machine, which turns it into the animation's duration.
    const duration = (speed?: number) => {
      const el = render(Testimonials, {
        variant: "marquee",
        items: QUOTES,
        pauseLabel: "Pause reviews",
        playLabel: "Play reviews",
        ...(speed ? { speed } : {}),
      });
      const value = find(el, ".marquee")!.style.getPropertyValue("--marquee-duration");
      return { el, value };
    };
    const { el, value: atDefault } = duration();
    const control = find(el, ".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause reviews");
    control.click();
    await settle();
    expect(control.getAttribute("aria-label")).toBe("Play reviews");
    app!.unmount();
    host!.remove();
    expect(duration(30).value).toBe(atDefault);
  });

  it("headingLevel, slots and the caller's name", () => {
    const el = render(
      Testimonials,
      { title: "Loved", items: QUOTES, headingLevel: 3, "aria-labelledby": "elsewhere" },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(find(el, "h3 > span")!.textContent).toBe("Loved");
    expect(el.getAttribute("aria-labelledby")).toBe("elsewhere");
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-testimonials__layout")).at(-1)).toBe(
      "block-testimonials__footer",
    );
  });

  it("without a title: no heading and no name", () => {
    const el = render(Testimonials, { items: QUOTES }, { actions: slot("actions") });
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("ComparisonTable", () => {
  const PLANS: ComparisonPlan[] = [
    { id: "starter", name: "Starter", description: "Free", action: { label: "Start", href: "#s" } },
    {
      id: "team",
      name: "Team",
      badge: "Most popular",
      highlighted: true,
      action: { label: "Try", href: "#t" },
    },
    { id: "studio", name: "Studio" },
  ];
  const GROUPS: ComparisonGroup[] = [
    {
      id: "basics",
      features: [
        { id: "projects", label: "Projects", values: { starter: "3", team: "Unlimited" } },
      ],
    },
    {
      id: "security",
      title: "Security",
      features: [
        {
          id: "sso",
          label: "SSO",
          description: "Single sign-on",
          values: { starter: false, team: true },
        },
      ],
    },
  ];
  const rows = (el: Element, selector: string) => [...el.querySelectorAll<HTMLElement>(selector)];

  it("defaults: a scrolling group named by the caption, which is the title", () => {
    const el = render(ComparisonTable, { title: "Compare", plans: PLANS, groups: GROUPS });
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-comparison block-comparison--align-center",
    );
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    const scroller = find(el, ".block-comparison__layout > .block-comparison__scroller")!;
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    const caption = document.getElementById(scroller.getAttribute("aria-labelledby")!)!;
    expect(caption.tagName).toBe("CAPTION");
    expect(caption.className).toBe("block-comparison__caption");
    expect(caption.textContent!.trim()).toBe("Compare");
    const table = find(scroller, "table")!;
    expect(table.className).toBe("block-comparison__table");
    expect(table.style.getPropertyValue("--block-comparison-plans")).toBe("3");
  });

  it("the head: a corner over every header row, the names, descriptions and actions", () => {
    const el = render(ComparisonTable, { title: "Compare", plans: PLANS, groups: GROUPS });
    const head = find(el, "thead")!;
    expect(classesOf(head)).toEqual([
      "block-comparison__names",
      "block-comparison__descriptions",
      "block-comparison__actions",
    ]);
    expect(find(head, ".block-comparison__corner")!.getAttribute("rowspan")).toBe("3");
    const names = rows(head, "th");
    expect(names.map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    expect(names.map((th) => th.className)).toEqual([
      "block-comparison__plan",
      "block-comparison__plan block-comparison__plan--highlighted",
      "block-comparison__plan",
    ]);
    expect(find(names[1]!, ".tag")!.textContent).toBe("Most popular");
    expect(
      rows(head, ".block-comparison__plan-description").map((td) => td.textContent!.trim()),
    ).toEqual(["Free", "", ""]);
    const actions = rows(head, ".block-comparison__action");
    expect(actions).toHaveLength(3);
    // A plan without an action still gets its cell, empty.
    expect(actions[2]!.children).toHaveLength(0);
    expect(find(actions[0]!, ".block-comparison__action-inner > a")!.className).toBe(
      "text-default-body-large btn btn--secondary btn--md",
    );
    expect(find(actions[1]!, "a")!.classList.contains("btn--primary")).toBe(true);
    expect(actions[1]!.className).toBe(
      "block-comparison__action block-comparison__action--highlighted",
    );
  });

  it("names alone: one header row", () => {
    const plans = PLANS.map(({ id, name }) => ({ id, name }));
    const el = render(ComparisonTable, { plans, groups: GROUPS });
    expect(classesOf(find(el, "thead"))).toEqual(["block-comparison__names"]);
    expect(find(el, ".block-comparison__corner")!.getAttribute("rowspan")).toBe("1");
  });

  it("the groups: a titled group's row, then a row a feature, its values in words", () => {
    const el = render(ComparisonTable, { title: "Compare", plans: PLANS, groups: GROUPS });
    const [basics, security] = rows(el, "tbody.block-comparison__group");
    expect(classesOf(basics)).toEqual(["block-comparison__row"]);
    expect(classesOf(security)).toEqual(["block-comparison__group-row", "block-comparison__row"]);
    const groupRow = find(security!, ".block-comparison__group-row")!;
    const title = find(groupRow, "th")!;
    expect(title.getAttribute("scope")).toBe("rowgroup");
    expect(title.innerHTML).toBe('<span class="text-strong-body-medium">Security</span>');
    expect(rows(groupRow, "td").map((td) => [td.className, td.innerHTML])).toEqual([
      ["block-comparison__group-cell", ""],
      ["block-comparison__group-cell block-comparison__group-cell--highlighted", ""],
      ["block-comparison__group-cell", ""],
    ]);
    const projects = find(basics!, "tr")!;
    expect(find(projects, "th")!.getAttribute("scope")).toBe("row");
    expect(rows(projects, "td").map((td) => td.textContent)).toEqual([
      "3",
      "Unlimited",
      "Not included",
    ]);
    expect(find(projects, "td > span")!.className).toBe("text-default-body-medium");
    const sso = find(security!, ".block-comparison__row")!;
    expect(classesOf(find(sso, "th"))).toEqual([
      "block-comparison__feature-label text-default-body-medium",
      "block-comparison__feature-description text-default-body-small",
    ]);
    const [no, yes, missing] = rows(sso, "td");
    expect(classesOf(yes)).toEqual([
      "block-comparison__mark block-comparison__mark--included",
      "block-comparison__sr",
    ]);
    expect(yes!.className).toBe("block-comparison__value block-comparison__value--highlighted");
    expect(find(yes!, ".block-comparison__mark")!.getAttribute("aria-hidden")).toBe("true");
    expect(find(yes!, ".block-comparison__sr")!.textContent).toBe("Included");
    expect(find(no!, ".block-comparison__mark--excluded")).not.toBeNull();
    expect(find(no!, ".block-comparison__sr")!.textContent).toBe("Not included");
    expect(find(missing!, ".block-comparison__sr")!.textContent).toBe("Not included");
  });

  it("includedLabel and excludedLabel", () => {
    const el = render(ComparisonTable, {
      plans: PLANS,
      groups: GROUPS,
      includedLabel: "Yes",
      excludedLabel: "No",
    });
    expect(rows(el, ".block-comparison__sr").map((s) => s.textContent)).toEqual([
      "No",
      "No",
      "Yes",
      "No",
    ]);
  });

  it("a caption names the table in place of the title", () => {
    const el = render(ComparisonTable, {
      title: "Compare",
      caption: "Features by plan",
      plans: PLANS,
      groups: GROUPS,
    });
    expect(find(el, "caption")!.textContent!.trim()).toBe("Features by plan");
    expect(labelOf(el)!.textContent).toBe("Compare");
  });

  it("neither: no caption, and the group is named by label", () => {
    const el = render(ComparisonTable, { plans: PLANS, groups: GROUPS });
    expect(find(el, "caption")).toBeNull();
    const scroller = find(el, ".block-comparison__scroller")!;
    expect(scroller.getAttribute("aria-label")).toBe("Plan comparison");
    expect(scroller.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    app!.unmount();
    host!.remove();
    const labelled = render(ComparisonTable, { plans: PLANS, groups: GROUPS, label: "Plans" });
    expect(find(labelled, ".block-comparison__scroller")!.getAttribute("aria-label")).toBe("Plans");
  });

  it("an action's intent, and linkAs for an action with a `to`", () => {
    const el = render(ComparisonTable, {
      linkAs: RouterLink,
      plans: [{ id: "a", name: "A", action: { label: "Go", to: "/a", intent: "tertiary" } }],
      groups: GROUPS,
    });
    const link = find(el, ".block-comparison__action-inner > a")!;
    expect(link.getAttribute("href")).toBe("/app/a");
    expect(link.classList.contains("btn--tertiary")).toBe(true);
    expect(link.getAttribute("data-block-link")).toBe("");
  });

  it("align, headingLevel and slots", () => {
    const el = render(
      ComparisonTable,
      { title: "Compare", plans: PLANS, groups: GROUPS, align: "start", headingLevel: 3 },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.classList.contains("block-comparison--align-start")).toBe(true);
    expect(find(el, "h3 > span")!.textContent).toBe("Compare");
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-comparison__layout")).at(-1)).toBe(
      "block-comparison__footer",
    );
  });
});

describe("HeaderNav", () => {
  const ITEMS: HeaderNavItem[] = [
    {
      label: "Product",
      columns: 2,
      links: [
        { label: "Reports", href: "#reports", icon: StubIcon, description: "Charts." },
        { label: "Exports", href: "#exports" },
      ],
    },
    { id: "res", label: "Resources", links: [{ label: "Guides", href: "#guides" }] },
    { label: "Pricing", href: "#pricing", current: true },
    { label: "About", href: "#about" },
  ];
  const actions = () => h("a", { href: "#sign-in", class: "slot", "data-slot": "actions" }, "In");
  const sheet = () =>
    document.querySelector<HTMLElement>('[data-scope="dialog"][data-part="content"]');
  const isOpen = () => sheet()?.getAttribute("data-state") === "open";
  const toggle = () => document.querySelector<HTMLElement>(".block-header-nav__toggle > button")!;

  it("defaults: a <header> bar with the brand, the menu, the actions and a closed sheet", () => {
    const el = render(
      HeaderNav,
      { items: ITEMS },
      { brand: slot("brand"), actions: slot("actions") },
    );
    expect(el.tagName).toBe("HEADER");
    expect(el.className).toBe(
      "block-section block-section--default block-section--padding-none " +
        "block-header-nav block-header-nav--collapse-md",
    );
    const bar = find(el, ".block-section__inner > .block-header-nav__bar")!;
    expect(classesOf(bar)).toEqual([
      "block-header-nav__brand",
      "block-header-nav__menu",
      "block-header-nav__actions block-header-nav__actions--fold",
      "block-header-nav__toggle",
    ]);
    expect(find(bar, ".block-header-nav__brand > .slot")!.dataset.slot).toBe("brand");
    const nav = find(bar, ".block-header-nav__menu > nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Main");
    const button = toggle();
    expect(button.className).toBe("btn btn--ghost btn--md btn--icon-only");
    expect(button.getAttribute("aria-label")).toBe("Open navigation");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(isOpen()).toBe(false);
  });

  it("the bar: each item a NavigationMenuItem valued by its place", () => {
    const el = render(HeaderNav, { items: ITEMS });
    const items = [
      ...el.querySelectorAll<HTMLElement>('[data-scope="navigation-menu"][data-part="item"]'),
    ];
    expect(items.map((i) => i.dataset.value)).toEqual(["item-0", "item-1", "item-2", "item-3"]);
    expect(find(items[0]!, '[data-part="trigger"]')!.textContent).toBe("Product");
    const panel = find(items[0]!, '[data-part="content"]')!;
    expect(panel.classList.contains("navigation-menu__content--columns-2")).toBe(true);
    const reports = find(panel, "a")!;
    expect(reports.getAttribute("href")).toBe("#reports");
    expect(reports.getAttribute("data-block-link")).toBe("");
    expect(find(reports, ".navigation-menu__link-icon")).not.toBeNull();
    expect(find(reports, ".navigation-menu__link-description")!.textContent).toBe("Charts.");
    // A bar link: the item holds the link alone.
    expect(items[2]!.children).toHaveLength(1);
    const pricing = items[2]!.firstElementChild as HTMLElement;
    expect(pricing.tagName).toBe("A");
    expect(pricing.getAttribute("href")).toBe("#pricing");
    expect(pricing.getAttribute("aria-current")).toBe("page");
    expect(pricing.getAttribute("data-block-link")).toBe("");
    expect(items[3]!.firstElementChild!.hasAttribute("aria-current")).toBe(false);
  });

  it("no items: no nav, no toggle, no sheet, and actions that never fold", () => {
    const el = render(HeaderNav, {}, { brand: slot("brand"), actions: slot("actions") });
    expect(classesOf(find(el, ".block-header-nav__bar"))).toEqual([
      "block-header-nav__brand",
      "block-header-nav__actions",
    ]);
    expect(sheet()).toBeNull();
  });

  it("sticky, collapseBelow, as, tone and width", () => {
    const el = render(HeaderNav, {
      items: ITEMS,
      sticky: true,
      collapseBelow: "lg",
      as: "div",
      tone: "inverse",
      width: "sm",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.classList.contains("block-header-nav--collapse-lg")).toBe(true);
    expect(el.classList.contains("block-header-nav--sticky")).toBe(true);
    expect(el.dataset.tone).toBe("inverse");
    expect(find(el, ".block-container--sm")).not.toBeNull();
  });

  it("the menu button opens a sheet of the same links, the groups an accordion", async () => {
    const changes: boolean[] = [];
    const models: boolean[] = [];
    render(
      HeaderNav,
      {
        items: ITEMS,
        onOpenChange: (open: boolean) => changes.push(open),
        "onUpdate:open": (open: boolean) => models.push(open),
      },
      { actions },
    );
    toggle().click();
    await settle();
    expect(isOpen()).toBe(true);
    expect(changes).toEqual([true]);
    expect(models).toEqual([true]);
    const content = sheet()!;
    expect(content.className).toBe(
      "sheet__popup sheet__popup--end sheet__popup--sm block-header-nav__sheet",
    );
    expect(classesOf(content)).toEqual([
      "dialog__close",
      "dialog__title text-strong-heading-small",
      "block-header-nav__sheet-nav",
      "dialog__footer sheet__footer block-header-nav__sheet-actions",
    ]);
    expect(find(content, ".dialog__title")!.textContent).toBe("Menu");
    const nav = find(content, "nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Main");
    expect(classesOf(nav)).toEqual([
      "accordion accordion--default accordion--md",
      "block-header-nav__sheet-links",
    ]);
    const groups = [...nav.querySelectorAll<HTMLElement>('[data-part="item"]')];
    expect(groups.map((g) => g.id.split(":").at(-1))).toEqual(["Product", "res"]);
    const links = [...nav.querySelectorAll<HTMLElement>(".block-header-nav__sheet-links > li > a")];
    expect(links.map((a) => a.textContent)).toEqual([
      "Reports",
      "Exports",
      "Guides",
      "Pricing",
      "About",
    ]);
    expect(links.at(-2)!.className).toBe(
      "text-default-body-large btn btn--ghost btn--lg block-header-nav__sheet-link",
    );
    expect(links.at(-2)!.getAttribute("aria-current")).toBe("page");
    // The actions slot, drawn in the bar and again at the sheet's foot.
    expect(document.querySelectorAll('[data-slot="actions"]')).toHaveLength(2);
    expect(find(content, ".sheet__footer > [data-slot='actions']")).not.toBeNull();
  });

  it("a link in the sheet closes it; an accordion trigger leaves it open", async () => {
    const changes: boolean[] = [];
    render(
      HeaderNav,
      { items: ITEMS, onOpenChange: (open: boolean) => changes.push(open) },
      { actions },
    );
    toggle().click();
    await settle();
    const content = sheet()!;
    find(content, '[data-part="item-trigger"]')!.click();
    await settle();
    expect(isOpen()).toBe(true);
    const about = [...content.querySelectorAll<HTMLElement>(".block-header-nav__sheet-link")].at(
      -1,
    )!;
    about.addEventListener("click", (event) => event.preventDefault());
    about.click();
    await settle();
    expect(isOpen()).toBe(false);
    expect(changes).toEqual([true, false]);
    // An action that is a link closes it too.
    toggle().click();
    await settle();
    const signIn = find(sheet()!, ".sheet__footer a")!;
    signIn.addEventListener("click", (event) => event.preventDefault());
    signIn.click();
    await settle();
    expect(isOpen()).toBe(false);
  });

  it("defaultOpen, navLabel, menuLabel and sheetTitle", () => {
    render(HeaderNav, {
      items: ITEMS,
      defaultOpen: true,
      navLabel: "Site",
      menuLabel: "Open the menu",
      sheetTitle: "Site menu",
    });
    expect(isOpen()).toBe(true);
    expect(toggle().getAttribute("aria-label")).toBe("Open the menu");
    expect(find(sheet()!, ".dialog__title")!.textContent).toBe("Site menu");
    expect([...document.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label"))).toEqual([
      "Site",
      "Site",
    ]);
  });

  it("a controlled sheet follows `open`, and v-model:open", async () => {
    const open = ref(true);
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(HeaderNav, {
          items: ITEMS,
          open: open.value,
          "onUpdate:open": (next: boolean) => (open.value = next),
        }),
    });
    app.mount(host);
    await settle();
    expect(isOpen()).toBe(true);
    open.value = false;
    await settle();
    expect(isOpen()).toBe(false);
    toggle().click();
    await settle();
    expect(open.value).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it("closes an open sheet once the menu button is no longer laid out", async () => {
    const observers: { callback: ResizeObserverCallback; target?: Element }[] = [];
    const Original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      entry: { callback: ResizeObserverCallback; target?: Element };
      constructor(callback: ResizeObserverCallback) {
        this.entry = { callback };
        observers.push(this.entry);
      }
      observe(target: Element) {
        this.entry.target = target;
      }
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const el = render(HeaderNav, { items: ITEMS, defaultOpen: true });
      await settle();
      const watching = observers.find((o) => o.target === el)!;
      expect(watching).toBeDefined();
      // Laid out: the sheet stays.
      const rects = vi
        .spyOn(Element.prototype, "getClientRects")
        .mockReturnValue([{}] as unknown as DOMRectList);
      watching.callback([], {} as ResizeObserver);
      await settle();
      expect(isOpen()).toBe(true);
      // Folded away (display: none has no boxes): it closes.
      rects.mockReturnValue([] as unknown as DOMRectList);
      watching.callback([], {} as ResizeObserver);
      await settle();
      expect(isOpen()).toBe(false);
    } finally {
      globalThis.ResizeObserver = Original;
    }
  });

  it("renders links with a `to` through linkAs, in the bar and the sheet", async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(HeaderNav, {
      linkAs: RouterLink,
      defaultOpen: true,
      items: [
        { label: "Docs", to: "/docs", onClick },
        { label: "Status", href: "https://status.example.com" },
      ],
    });
    await settle();
    const bar = document.querySelector<HTMLElement>(".block-header-nav__menu a")!;
    expect(bar.getAttribute("href")).toBe("/app/docs");
    expect(bar.classList.contains("router-link")).toBe(true);
    expect(bar.getAttribute("data-block-link")).toBe("");
    bar.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated.splice(0)).toEqual(["/docs"]);
    const [docs, status] = [
      ...sheet()!.querySelectorAll<HTMLElement>(".block-header-nav__sheet-link"),
    ];
    expect(docs!.getAttribute("href")).toBe("/app/docs");
    expect(docs!.classList.contains("btn--ghost")).toBe(true);
    expect(status!.getAttribute("href")).toBe("https://status.example.com");
    expect(status!.classList.contains("router-link")).toBe(false);
  });

  it("hydrates its server render; only the library's teleported Sheet may mismatch", async () => {
    // @ui-organized/vue's Sheet doesn't hydrate cleanly on its own: Ark Vue's
    // dialog renders its closed backdrop and positioner on the client but not
    // in the teleport on the server. Everything the block itself draws must.
    const view = () =>
      createSSRApp({
        render: () =>
          h(HeaderNav, { items: ITEMS }, { brand: slot("brand"), actions: slot("actions") }),
      });
    const context: { teleports?: Record<string, string> } = {};
    const html = await renderToString(view(), context);
    host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const teleported = document.createElement("template");
    teleported.innerHTML = context.teleports?.body ?? "";
    document.body.append(teleported.content);
    const before = host.innerHTML;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    app = view();
    app.mount(host);
    const blocks = warn.mock.calls.filter(
      (call) => !call.some((arg) => typeof arg === "string" && arg.includes('data-scope="dialog"')),
    );
    expect(blocks).toEqual([]);
    // Vue's summary of the Sheet's mismatches, and nothing else.
    expect(
      error.mock.calls.filter((call) => call[0] !== "Hydration completed but contains mismatches."),
    ).toEqual([]);
    expect(host.innerHTML).toBe(before);
  });
});

// ── Wave 1 ──────────────────────────────────────────────────────────────────
//
// FeatureTabs, Team, Timeline, Gallery, Banner, Awards and Integrations. As
// above: the parity gate compares their markup with React's and the browser
// scenarios drive their state; these cover each prop, slot, emit and default
// one at a time, the link override, and the state jsdom can reach.

/**
 * The props a block hands the library component it gave `className`, read off
 * the vnode tree. zag's tabs, accordion and segment group ignore a click in
 * jsdom, so a test calls the handler the block passed instead; the browser
 * scenarios drive the real thing.
 */
function handedTo(className: string): Record<string, any> {
  const walk = (vnode: unknown): Record<string, unknown> | undefined => {
    const node = vnode as {
      props?: Record<string, unknown>;
      component?: { subTree: unknown };
      children?: unknown;
    };
    if (!node || typeof node !== "object") return undefined;
    if (node.component && node.props?.class === className) return node.props;
    if (node.component) return walk(node.component.subTree);
    if (Array.isArray(node.children)) {
      for (const child of node.children) {
        const found = walk(child);
        if (found) return found;
      }
    }
    return undefined;
  };
  const found = walk(app!._instance!.subTree);
  if (!found) throw new Error(`nothing was handed the class ${className}`);
  return camelKeys(found);
}

/** A vnode's props under the names the component declares: a template's `model-value` is `modelValue`. */
const camelKeys = (props: Record<string, unknown>): Record<string, any> =>
  Object.fromEntries(
    Object.entries(props).map(([key, value]) => [
      key.startsWith("aria-")
        ? key
        : key.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ]),
  );

const SECTION = "block-section block-section--default block-section--padding-md";

/** A scoped slot's content: an element that says which item it was given. */
const itemSlot =
  (name: string, read: (item: any) => unknown) =>
  ({ item, index }: { item: unknown; index: number }) =>
    h("div", { class: "slot", "data-slot": name, "data-index": index }, String(read(item)));

describe("FeatureTabs", () => {
  const ITEMS: FeatureTabsItem[] = [
    {
      id: "reports",
      label: "Reports",
      icon: StubIcon,
      title: "Numbers you can act on",
      description: "Totals by day.",
      action: { label: "See a report", href: "#reports" },
      media: "chart.png",
    },
    { id: "tasks", label: "Tasks", title: "One list", description: "Assign a task." },
    { label: "Live files", description: "Find any file.", media: "files.png" },
  ];
  const mediaSlot = itemSlot("item-media", (item: FeatureTabsItem) => item.media);
  const tabs = (el: Element) => [...el.querySelectorAll<HTMLElement>('[role="tab"]')];
  const selectedTab = (el: Element) =>
    tabs(el).findIndex((tab) => tab.getAttribute("aria-selected") === "true");

  it("defaults: underline tabs keyed by position, the first selected, media at the end", () => {
    const el = render(
      FeatureTabs,
      { title: "Features", items: ITEMS },
      { "item-media": mediaSlot },
    );
    expect(el.className).toBe(
      `${SECTION} ${blockFeatureTabsStyles({ variant: "tabs", mediaPosition: "end", align: "start" })}`,
    );
    expect(el.className).toContain(
      "block-feature-tabs--tabs block-feature-tabs--media-end block-feature-tabs--align-start",
    );
    expect(labelOf(el)!.textContent).toBe("Features");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    const root = find(el, ".block-feature-tabs__layout > .tabs")!;
    expect(root.className).toBe(
      "tabs tabs--horizontal tabs--default tabs--underline block-feature-tabs__tabs",
    );
    expect(tabs(el).map((tab) => tab.getAttribute("data-value"))).toEqual(["0", "1", "2"]);
    expect(selectedTab(el)).toBe(0);
    expect(handedTo("block-feature-tabs__tabs").modelValue).toBe("0");

    // The label: the icon at 20, then the text.
    const label = find(tabs(el)[0]!, ".block-feature-tabs__label")!;
    expect(find(label, "svg")!.getAttribute("data-size")).toBe("20");
    expect(label.textContent).toBe("Reports");
    expect(find(tabs(el)[1]!, ".block-feature-tabs__label svg")).toBeNull();

    const panel = find(el, ".tabs__panel > .block-feature-tabs__panel")!;
    expect(classesOf(panel)).toEqual(["block-feature-tabs__text", "block-feature-tabs__media"]);
    const text = find(panel, ".block-feature-tabs__text")!;
    expect(classesOf(text)).toEqual([
      "block-feature-tabs__title text-strong-heading-medium",
      "block-feature-tabs__description text-default-body-large",
      "block-feature-tabs__action",
    ]);
    expect(text.firstElementChild!.tagName).toBe("H3");
    const link = find(text, ".block-feature-tabs__action > a")!;
    expect(link.getAttribute("href")).toBe("#reports");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(find(panel, ".block-feature-tabs__media > .slot")!.textContent).toBe("chart.png");
  });

  it.each([
    [{ variant: "accordion" }, "block-feature-tabs--accordion"],
    [{ mediaPosition: "start" }, "block-feature-tabs--media-start"],
    [{ align: "center" }, "block-feature-tabs--align-center"],
  ] as const)("%o", (props, className) => {
    const el = render(FeatureTabs, { title: "T", items: ITEMS, ...props });
    expect(el.classList.contains(className)).toBe(true);
    if ("align" in props) {
      expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    }
  });

  it("without a title: no header, panel titles at the section's own level, named by the caller", () => {
    const el = render(FeatureTabs, { items: ITEMS, headingLevel: 3, "aria-label": "Features" });
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Features");
    expect(find(el, ".block-feature-tabs__title")!.tagName).toBe("H3");
  });

  it("panel titles sit one level under the title, and no deeper than h6", () => {
    const el = render(FeatureTabs, { title: "T", items: ITEMS, headingLevel: 6 });
    expect(labelOf(el)!.parentElement!.tagName).toBe("H6");
    expect(find(el, ".block-feature-tabs__title")!.tagName).toBe("H6");
  });

  it("leaves its aria-labelledby off when the caller names the section", () => {
    const el = render(FeatureTabs, { title: "T", items: ITEMS, "aria-labelledby": "other" });
    expect(el.getAttribute("aria-labelledby")).toBe("other");
  });

  it("draws #item-media only for the items that have media, and #actions beside the heading", () => {
    const seen: number[] = [];
    const el = render(
      FeatureTabs,
      { title: "T", items: ITEMS },
      {
        actions: slot("actions"),
        "item-media": (scope: { item: FeatureTabsItem; index: number }) => {
          seen.push(scope.index);
          return mediaSlot(scope);
        },
      },
    );
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect([...new Set(seen)].sort()).toEqual([0, 2]);
    expect(el.querySelectorAll(".block-feature-tabs__media")).toHaveLength(2);
  });

  it("draws no media wrapper without #item-media, and no actions without #actions", () => {
    const el = render(FeatureTabs, { title: "T", items: ITEMS });
    expect(find(el, ".block-feature-tabs__media")).toBeNull();
    expect(find(el, ".section-header__actions")).toBeNull();
  });

  it("defaultValue names an item by its id, or by its label without one", () => {
    expect(selectedTab(render(FeatureTabs, { items: ITEMS, defaultValue: "tasks" }))).toBe(1);
    app!.unmount();
    expect(selectedTab(render(FeatureTabs, { items: ITEMS, defaultValue: "Live files" }))).toBe(2);
    app!.unmount();
    // An id no item has selects the first.
    expect(selectedTab(render(FeatureTabs, { items: ITEMS, defaultValue: "nope" }))).toBe(0);
  });

  it("uncontrolled: selecting a tab moves it, and emits the item's value twice over", async () => {
    const onUpdate = vi.fn();
    const onValueChange = vi.fn();
    const el = render(FeatureTabs, { items: ITEMS, "onUpdate:value": onUpdate, onValueChange });
    handedTo("block-feature-tabs__tabs").onValueChange("2");
    await settle();
    expect(onUpdate.mock.calls).toEqual([["Live files"]]);
    expect(onValueChange.mock.calls).toEqual([["Live files"]]);
    expect(selectedTab(el)).toBe(2);
    // The selected one again says nothing.
    handedTo("block-feature-tabs__tabs").onValueChange("2");
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it("controlled: `value` holds the selection until the caller moves it", async () => {
    const value = ref("tasks");
    const onUpdate = vi.fn();
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(FeatureTabs, { items: ITEMS, value: value.value, "onUpdate:value": onUpdate }),
    });
    app.mount(host);
    expect(selectedTab(host)).toBe(1);
    handedTo("block-feature-tabs__tabs").onValueChange("0");
    await settle();
    expect(onUpdate.mock.calls).toEqual([["reports"]]);
    expect(handedTo("block-feature-tabs__tabs").modelValue).toBe("1");
    value.value = "reports";
    await settle();
    expect(handedTo("block-feature-tabs__tabs").modelValue).toBe("0");
    expect(selectedTab(host)).toBe(0);
  });

  describe("accordion", () => {
    it("an lg single Accordion beside the open item's media, its triggers one level under the title", () => {
      const el = render(
        FeatureTabs,
        { title: "T", variant: "accordion", items: ITEMS },
        { "item-media": mediaSlot },
      );
      const split = find(el, ".block-feature-tabs__layout > .block-feature-tabs__split")!;
      expect(classesOf(split)).toEqual([
        "accordion accordion--default accordion--lg block-feature-tabs__accordion",
        "block-feature-tabs__aside",
      ]);
      const handed = handedTo("block-feature-tabs__accordion");
      expect(handed.multiple).toBe(false);
      expect(handed.modelValue).toEqual(["0"]);
      expect([...split.querySelectorAll(".accordion__header")].map((h) => h.tagName)).toEqual([
        "H3",
        "H3",
        "H3",
      ]);
      expect(find(split, ".accordion__title > .block-feature-tabs__label")!.textContent).toBe(
        "Reports",
      );
      // A panel: the description a step smaller, the action, then the media. No title.
      const panel = find(split, ".accordion__content > .block-feature-tabs__panel")!;
      expect(classesOf(panel)).toEqual([
        "block-feature-tabs__description text-default-body-medium",
        "block-feature-tabs__action",
        "block-feature-tabs__media",
      ]);
      expect(find(split, ".block-feature-tabs__title")).toBeNull();
      expect(
        find(split, ".block-feature-tabs__aside > .block-feature-tabs__media > .slot")!.textContent,
      ).toBe("chart.png");
    });

    it("the aside follows the selection, and an item with no media leaves it empty", async () => {
      const el = render(
        FeatureTabs,
        { variant: "accordion", items: ITEMS, defaultValue: "Live files" },
        { "item-media": mediaSlot },
      );
      const aside = () => find(el, ".block-feature-tabs__aside")!;
      expect(aside().textContent).toBe("files.png");
      handedTo("block-feature-tabs__accordion").onValueChange(["1"]);
      await settle();
      expect(aside().children).toHaveLength(0);
    });

    it("has no aside when no item has media, or the block no #item-media", () => {
      const bare = ITEMS.map(({ media: _media, ...item }) => item);
      const el = render(
        FeatureTabs,
        { variant: "accordion", items: bare },
        { "item-media": mediaSlot },
      );
      expect(find(el, ".block-feature-tabs__aside")).toBeNull();
      app!.unmount();
      expect(
        find(
          render(FeatureTabs, { variant: "accordion", items: ITEMS }),
          ".block-feature-tabs__aside",
        ),
      ).toBeNull();
    });

    it("never closes: closing the open item is ignored, and another opens in its place", async () => {
      const onValueChange = vi.fn();
      render(FeatureTabs, { variant: "accordion", items: ITEMS, onValueChange });
      handedTo("block-feature-tabs__accordion").onValueChange([]);
      await settle();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(handedTo("block-feature-tabs__accordion").modelValue).toEqual(["0"]);
      handedTo("block-feature-tabs__accordion").onValueChange(["1"]);
      await settle();
      expect(onValueChange.mock.calls).toEqual([["tasks"]]);
      expect(handedTo("block-feature-tabs__accordion").modelValue).toEqual(["1"]);
    });

    it("triggers stay at h2 under an untitled level 1 section, and follow headingLevel otherwise", () => {
      render(FeatureTabs, { variant: "accordion", items: ITEMS, headingLevel: 1 });
      expect(handedTo("block-feature-tabs__accordion").headingLevel).toBe(2);
      app!.unmount();
      render(FeatureTabs, { title: "T", variant: "accordion", items: ITEMS, headingLevel: 4 });
      expect(handedTo("block-feature-tabs__accordion").headingLevel).toBe(5);
    });
  });

  it("renders an action with a `to` through linkAs", () => {
    const el = render(FeatureTabs, {
      linkAs: RouterLink,
      items: [{ label: "A", action: { label: "Read", to: "/a" } }],
    });
    const link = find(el, ".block-feature-tabs__action > a")!;
    expect(link.getAttribute("href")).toBe("/app/a");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("btn--link")).toBe(true);
  });
});

describe("Team", () => {
  const MEMBERS: TeamMember[] = [
    {
      name: "Vinny Rossi",
      role: "Design lead",
      bio: "Draws the system.",
      links: [
        { label: "Vinny Rossi's site", href: "#vinny", icon: StubIcon },
        { label: "Writing", href: "#writing" },
      ],
    },
    { id: "tony", name: "Tony Soprano" },
    // A first link with nowhere to go.
    {
      name: "Carmela Soprano",
      role: "PM",
      links: [{ label: "Carmela" }, { label: "Email", href: "#n" }],
    },
  ];
  const items = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-team__item")];

  it("defaults: a centred grid of four columns, an xl avatar over each name and role", () => {
    const el = render(Team, { title: "The team", members: MEMBERS });
    expect(el.className).toBe(
      `${SECTION} ${blockTeamStyles({ variant: "grid", align: "center" })}`,
    );
    expect(el.className).toContain("block-team--grid block-team--align-center");
    expect(labelOf(el)!.textContent).toBe("The team");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    const list = find(el, ".block-team__layout > ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-4 block-grid--gap-lg block-team__list",
    );
    expect(items(el)).toHaveLength(3);
    const first = items(el)[0]!;
    expect(classesOf(first)).toEqual([
      "avatar avatar--xl avatar--circle block-team__avatar",
      "block-team__text",
    ]);
    const avatar = find(first, ".avatar")!;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.textContent).toBe("VR");
    expect(classesOf(find(first, ".block-team__text"))).toEqual([
      "block-team__name text-strong-body-large",
      "block-team__role text-default-body-medium",
    ]);
    // No role: no paragraph for it. A grid draws no bio and no links.
    expect(classesOf(find(items(el)[1]!, ".block-team__text"))).toEqual([
      "block-team__name text-strong-body-large",
    ]);
    expect(find(el, ".block-team__bio, .block-team__links, .block-team__item--invite")).toBeNull();
  });

  it("cards: three columns of Cards, each with a bio and its links", () => {
    const el = render(Team, { variant: "cards", align: "start", members: MEMBERS });
    expect(el.className).toContain("block-team--cards block-team--align-start");
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-team__list",
    );
    const card = find(items(el)[0]!, ":scope > .card")!;
    expect(card.className).toBe("card card--default card--padding-none block-team__card");
    expect(classesOf(find(card, ".block-team__body"))).toEqual([
      "avatar avatar--xl avatar--circle block-team__avatar",
      "block-team__text",
      "block-team__bio text-default-body-medium",
      "block-team__links",
    ]);
    const [icon, text] = [...card.querySelectorAll<HTMLElement>(".block-team__links > li > a")];
    // An icon link: the icon alone, named by its label.
    expect(icon!.className).toBe("text-default-body-medium btn btn--ghost btn--sm btn--icon-only");
    expect(icon!.getAttribute("aria-label")).toBe("Vinny Rossi's site");
    expect(icon!.getAttribute("href")).toBe("#vinny");
    expect(icon!.textContent).toBe("");
    expect(find(icon!, "svg")).not.toBeNull();
    // A text link.
    expect(text!.classList.contains("btn--link-neutral")).toBe(true);
    expect(text!.hasAttribute("aria-label")).toBe(false);
    expect(text!.textContent).toBe("Writing");
    // No links: no list.
    expect(find(items(el)[1]!, ".block-team__links")).toBeNull();
  });

  it("list: an lg AvatarLabel a row, the role its description, then the bio and links", () => {
    const el = render(Team, { variant: "list", members: MEMBERS });
    expect(find(el, "ul")!.className).toBe("block-team__list");
    expect(classesOf(items(el)[0])).toEqual([
      "avatar-label avatar-label--lg block-team__person",
      "block-team__bio text-default-body-medium",
      "block-team__links",
    ]);
    expect(find(items(el)[0]!, ".avatar-label__description")!.textContent).toBe("Design lead");
    expect(classesOf(items(el)[1])).toEqual(["avatar-label avatar-label--lg block-team__person"]);
  });

  it("wall: each avatar in a Tooltip, a link when the first link goes somewhere, a picture otherwise", () => {
    const el = render(Team, { variant: "wall", members: MEMBERS });
    expect(find(el, "ul")!.className).toBe("block-team__list");
    const link = find(items(el)[0]!, "a.block-team__wall-link")!;
    expect(link.getAttribute("href")).toBe("#vinny");
    expect(link.getAttribute("aria-label")).toBe("Vinny Rossi");
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    expect(find(link, ".avatar.block-team__avatar")!.getAttribute("aria-hidden")).toBe("true");
    // The first link's icon is its own business: a wall draws the avatar.
    expect(find(link, "svg")).toBeNull();
    for (const index of [1, 2]) {
      expect(find(items(el)[index]!, "a")).toBeNull();
      const picture = find(items(el)[index]!, ".block-team__wall-avatar")!;
      expect(picture.getAttribute("role")).toBe("img");
      expect(picture.getAttribute("aria-label")).toBe(MEMBERS[index]!.name);
      expect(picture.hasAttribute("tabindex")).toBe(false);
    }
    // The link or the picture is itself the Tooltip's trigger: no button around it.
    expect(find(el, "button, .tooltip__trigger")).toBeNull();
    for (const item of items(el)) {
      const trigger = find(item, '[data-scope="tooltip"][data-part="trigger"]')!;
      expect(trigger.matches("a.block-team__wall-link, div.block-team__wall-avatar")).toBe(true);
      expect(trigger.parentElement).toBe(item);
    }
    expect(find(el, ".block-team__name")).toBeNull();
  });

  it.each([
    [{ columns: 2 }, "block-grid--cols-2"],
    [{ variant: "cards", columns: 4 }, "block-grid--cols-4"],
  ] as const)("%o", (props, className) => {
    const el = render(Team, { members: MEMBERS, ...props });
    expect(find(el, "ul")!.classList.contains(className)).toBe(true);
  });

  it("#invite is the last cell, in a Card for cards", () => {
    const el = render(Team, { members: MEMBERS }, { invite: slot("invite"), actions: slot("a") });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    const last = items(el).at(-1)!;
    expect(last.className).toBe("block-team__item block-team__item--invite");
    expect(find(last, ":scope > .block-team__invite > .slot")!.dataset.slot).toBe("invite");
    app!.unmount();
    const cards = render(Team, { variant: "cards", members: MEMBERS }, { invite: slot("invite") });
    const cell = items(cards).at(-1)!;
    expect(
      find(cell, ":scope > .card.block-team__card > .block-team__invite > .slot"),
    ).not.toBeNull();
  });

  it("#actions goes beside the heading", () => {
    const el = render(Team, { title: "T", members: MEMBERS }, { actions: slot("actions") });
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
  });

  it("renders member links with a `to` through linkAs: a text link, and an icon link by its label", () => {
    const el = render(Team, {
      variant: "cards",
      linkAs: RouterLink,
      members: [
        {
          name: "Vinny Rossi",
          links: [
            { label: "Profile", to: "/vinny" },
            { label: "Posts", to: "/posts", icon: StubIcon },
            { label: "Site", href: "#site", icon: StubIcon },
          ],
        },
      ],
    });
    const [profile, posts, site] = [...el.querySelectorAll<HTMLElement>(".block-team__links a")];
    expect(profile!.getAttribute("href")).toBe("/app/vinny");
    expect(profile!.classList.contains("router-link")).toBe(true);
    expect(profile!.classList.contains("btn--link-neutral")).toBe(true);
    // Button draws no icon for an asChild link, so this one reads its label.
    expect(posts!.getAttribute("href")).toBe("/app/posts");
    expect(posts!.textContent).toBe("Posts");
    expect(posts!.classList.contains("btn--ghost")).toBe(true);
    expect(site!.classList.contains("btn--icon-only")).toBe(true);
  });

  it("wall: a first link with a `to` is a link only with a linkAs", () => {
    const members = [{ name: "Vinny Rossi", links: [{ label: "Profile", to: "/vinny" }] }];
    const el = render(Team, { variant: "wall", members });
    expect(find(el, "a")).toBeNull();
    expect(find(el, ".block-team__wall-avatar")).not.toBeNull();
    app!.unmount();
    const routed = render(Team, { variant: "wall", members, linkAs: RouterLink });
    const link = find(routed, "a.block-team__wall-link")!;
    expect(link.getAttribute("href")).toBe("/app/vinny");
    expect(link.getAttribute("aria-label")).toBe("Vinny Rossi");
  });

  it("a member's key is its id, or its name", () => {
    const members = ref<TeamMember[]>([{ id: "a", name: "Same Name" }, { name: "Same Name" }]);
    host = document.createElement("div");
    document.body.appendChild(host);
    const error = vi.spyOn(console, "warn").mockImplementation(() => {});
    app = createApp({ render: () => h(Team, { members: members.value }) });
    app.mount(host);
    expect(items(host)).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
  });
});

describe("Timeline", () => {
  const ITEMS: TimelineItem[] = [
    {
      date: "March 2022",
      dateTime: "2022-03",
      title: "First release",
      description: "Twelve components.",
      icon: StubIcon,
      media: "release.png",
    },
    { id: "dark", date: "October 2022", title: "Dark mode" },
  ];
  const entries = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-timeline__entry")];
  const mediaSlot = itemSlot("item-media", (item: TimelineItem) => item.media);

  it("defaults: a vertical ordered list, each date a <time> and each title an h3", () => {
    const el = render(Timeline, { title: "History", items: ITEMS }, { "item-media": mediaSlot });
    expect(el.className).toBe(
      `${SECTION} ${blockTimelineStyles({ orientation: "vertical", alternate: false, align: "start" })}`,
    );
    expect(el.className).toContain("block-timeline--vertical");
    expect(el.className).not.toContain("alternate");
    expect(labelOf(el)!.textContent).toBe("History");
    const list = find(el, ".block-timeline__layout > ol.block-timeline__list")!;
    expect(list).not.toBeNull();
    expect(find(el, ".block-timeline__scroller")).toBeNull();
    const [first, second] = entries(el);
    expect(classesOf(first)).toEqual(["block-timeline__marker", "block-timeline__body"]);
    // An icon in a small FeaturedIcon, or a dot.
    expect(find(first!, ".block-timeline__marker > .featured-icon")!.className).toContain(
      "featured-icon--sm",
    );
    expect(classesOf(find(second!, ".block-timeline__marker"))).toEqual(["block-timeline__dot"]);
    expect(classesOf(find(first!, ".block-timeline__body"))).toEqual([
      "block-timeline__date text-emphasis-body-small",
      "block-timeline__title text-strong-heading-small",
      "block-timeline__description text-default-body-medium",
      "block-timeline__media",
    ]);
    const time = find(first!, "time")!;
    expect(time.getAttribute("datetime")).toBe("2022-03");
    expect(time.textContent).toBe("March 2022");
    expect(find(second!, "time")!.hasAttribute("datetime")).toBe(false);
    expect(find(first!, ".block-timeline__title")!.tagName).toBe("H3");
    expect(find(first!, ".block-timeline__media > .slot")!.textContent).toBe("release.png");
    // No description, no media: neither wrapper.
    expect(classesOf(find(second!, ".block-timeline__body"))).toEqual([
      "block-timeline__date text-emphasis-body-small",
      "block-timeline__title text-strong-heading-small",
    ]);
  });

  it("alternate takes for a vertical timeline only, and align centres the heading", () => {
    const el = render(Timeline, { title: "T", items: ITEMS, alternate: true, align: "center" });
    expect(el.className).toContain(
      blockTimelineStyles({ orientation: "vertical", alternate: true, align: "center" }),
    );
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    app!.unmount();
    const across = render(Timeline, { items: ITEMS, orientation: "horizontal", alternate: true });
    expect(across.className).toBe(
      `${SECTION} ${blockTimelineStyles({ orientation: "horizontal", alternate: true })}`,
    );
    expect(across.className).toContain("block-timeline--horizontal");
  });

  it("horizontal: the list in a focusable group named by the title", () => {
    const el = render(Timeline, { title: "The road", items: ITEMS, orientation: "horizontal" });
    const scroller = find(el, ".block-timeline__layout > .block-timeline__scroller")!;
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    expect(scroller.getAttribute("aria-labelledby")).toBe(el.getAttribute("aria-labelledby"));
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    expect(classesOf(scroller)).toEqual(["block-timeline__list"]);
  });

  it("horizontal, untitled: the group is named by `label`, Timeline by default", () => {
    const el = render(Timeline, {
      items: ITEMS,
      orientation: "horizontal",
      "aria-label": "History",
    });
    const scroller = find(el, ".block-timeline__scroller")!;
    expect(scroller.getAttribute("aria-label")).toBe("Timeline");
    expect(scroller.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("History");
    app!.unmount();
    const named = render(Timeline, {
      items: ITEMS,
      orientation: "horizontal",
      label: "Milestones",
    });
    expect(find(named, ".block-timeline__scroller")!.getAttribute("aria-label")).toBe("Milestones");
  });

  it("without a title, entries take the section's own level", () => {
    const el = render(Timeline, { items: ITEMS, headingLevel: 3 });
    expect(find(el, ".section-header")).toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".block-timeline__title")!.tagName).toBe("H3");
  });

  it("draws #item-media only for items with media, and no wrapper without the slot", () => {
    const seen: number[] = [];
    const el = render(
      Timeline,
      { title: "T", items: ITEMS },
      {
        actions: slot("actions"),
        "item-media": (scope: { item: TimelineItem; index: number }) => {
          seen.push(scope.index);
          return mediaSlot(scope);
        },
      },
    );
    expect(seen).toEqual([0]);
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    app!.unmount();
    expect(find(render(Timeline, { items: ITEMS }), ".block-timeline__media")).toBeNull();
  });

  describe("reveal", () => {
    type Watched = { targets: Element[]; disconnected: boolean };
    let observers: Watched[] = [];
    /** Entries below the fold, so the reveal has something to hide. */
    function belowTheFold() {
      observers = [];
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          watched: Watched = { targets: [], disconnected: false };
          constructor() {
            observers.push(this.watched);
          }
          observe(target: Element) {
            this.watched.targets.push(target);
          }
          unobserve() {}
          disconnect() {
            this.watched.disconnected = true;
          }
        },
      );
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
        top: 10_000,
      } as DOMRect);
    }
    afterEach(() => vi.unstubAllGlobals());

    it("the server's markup carries no reveal attributes", async () => {
      const html = await renderToString(
        createSSRApp({ render: () => h(Timeline, { items: ITEMS, reveal: true }) }),
      );
      expect(html).not.toContain("data-reveal");
    });

    it("watches the list once mounted, and stops when unmounted", () => {
      belowTheFold();
      const el = render(Timeline, { items: ITEMS, reveal: true });
      const list = find(el, ".block-timeline__list")!;
      expect(list.hasAttribute("data-revealing")).toBe(true);
      expect(observers).toHaveLength(1);
      expect(observers[0]!.targets).toEqual(entries(el));
      app!.unmount();
      app = undefined;
      expect(observers[0]!.disconnected).toBe(true);
    });

    it("does nothing without `reveal`", () => {
      belowTheFold();
      const el = render(Timeline, { items: ITEMS });
      expect(find(el, ".block-timeline__list")!.hasAttribute("data-revealing")).toBe(false);
      expect(observers).toHaveLength(0);
    });

    it("starts and stops with the prop, and watches again when the entries change", async () => {
      belowTheFold();
      const reveal = ref(false);
      const list = ref(ITEMS);
      host = document.createElement("div");
      document.body.appendChild(host);
      app = createApp({ render: () => h(Timeline, { items: list.value, reveal: reveal.value }) });
      app.mount(host);
      const ol = () => find(host!, ".block-timeline__list")!;
      expect(observers).toHaveLength(0);
      reveal.value = true;
      await settle();
      expect(observers).toHaveLength(1);
      expect(ol().hasAttribute("data-revealing")).toBe(true);
      list.value = [...ITEMS, { date: "Today", title: "Blocks" }];
      await settle();
      expect(observers).toHaveLength(2);
      expect(observers[0]!.disconnected).toBe(true);
      expect(observers[1]!.targets).toHaveLength(3);
      reveal.value = false;
      await settle();
      expect(observers[1]!.disconnected).toBe(true);
      expect(ol().hasAttribute("data-revealing")).toBe(false);
    });
  });
});

describe("Gallery", () => {
  const IMAGES: GalleryImage[] = [
    {
      id: "dawn",
      src: "dawn.png",
      alt: "Hills at dawn",
      caption: "First light",
      width: 400,
      height: 300,
    },
    { src: "day.png", alt: "Ridges at midday" },
    { id: "dusk", src: "dusk.png", alt: "Hills at dusk", caption: "Dusk" },
  ];
  const figures = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-gallery__figure")];
  const lightbox = () => document.querySelector<HTMLElement>(".block-gallery__lightbox");

  it("defaults: a centred grid of three columns, each image a lazy figure with its caption", () => {
    const el = render(Gallery, { title: "A year", images: IMAGES });
    expect(el.className).toBe(
      `${SECTION} ${blockGalleryStyles({ variant: "grid", align: "center", aspectRatio: "landscape" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("A year");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    const list = find(el, ".block-gallery__layout > ul")!;
    expect(list.className).toBe(blockGalleryListStyles({ variant: "grid", columns: 3 }));
    expect(list.className).toContain("block-gallery__list");
    expect(classesOf(list)).toEqual(Array(3).fill("block-gallery__item"));
    const [first, second] = figures(el);
    expect(classesOf(first)).toEqual([
      "block-gallery__image",
      "block-gallery__caption text-default-body-small",
    ]);
    const img = find(first!, "img")!;
    expect(img.getAttribute("src")).toBe("dawn.png");
    expect(img.getAttribute("alt")).toBe("Hills at dawn");
    expect(img.getAttribute("width")).toBe("400");
    expect(img.getAttribute("height")).toBe("300");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(find(first!, "figcaption")!.textContent!.trim()).toBe("First light");
    // No caption, no size: no figcaption and no attributes for them.
    expect(classesOf(second)).toEqual(["block-gallery__image"]);
    expect(find(second!, "img")!.hasAttribute("width")).toBe(false);
    expect(find(el, "button")).toBeNull();
  });

  it.each([
    [
      { variant: "masonry", columns: 4 },
      blockGalleryListStyles({ variant: "masonry", columns: 4 }),
    ],
    [{ columns: 2 }, blockGalleryListStyles({ variant: "grid", columns: 2 })],
  ] as const)("%o", (props, className) => {
    const el = render(Gallery, { images: IMAGES, ...props });
    expect(find(el, "ul")!.className).toBe(className);
  });

  it("aspectRatio and align go on the root", () => {
    const el = render(Gallery, {
      title: "T",
      images: IMAGES,
      aspectRatio: "portrait",
      align: "start",
    });
    expect(el.className).toBe(
      `${SECTION} ${blockGalleryStyles({ variant: "grid", align: "start", aspectRatio: "portrait" })}`,
    );
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(false);
  });

  it("carousel: the library Carousel, a slide an image, named Gallery by default", () => {
    const el = render(
      Gallery,
      { variant: "carousel", images: IMAGES },
      { actions: slot("actions") },
    );
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".section-header")).toBeNull();
    const carousel = find(el, ".block-gallery__layout > .carousel")!;
    expect(carousel.classList.contains("block-gallery__carousel")).toBe(true);
    expect(carousel.getAttribute("aria-label")).toBe("Gallery");
    const slides = [...el.querySelectorAll(".carousel__item")];
    expect(slides).toHaveLength(3);
    for (const slide of slides) expect(classesOf(slide)).toEqual(["block-gallery__figure"]);
    expect(find(el, "ul")).toBeNull();
    app!.unmount();
    const named = render(Gallery, { variant: "carousel", images: IMAGES, label: "The hills" });
    expect(find(named, ".carousel")!.getAttribute("aria-label")).toBe("The hills");
  });

  it("#actions goes beside the heading", () => {
    const el = render(Gallery, { title: "T", images: IMAGES }, { actions: slot("actions") });
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
  });

  it("lightbox: each image in a button, its caption outside it, and no dialog until one is pressed", () => {
    const el = render(Gallery, { images: IMAGES, lightbox: true });
    for (const figure of figures(el)) {
      const button = find(figure, ":scope > button.block-gallery__open")!;
      expect(button.getAttribute("type")).toBe("button");
      expect(button.getAttribute("aria-haspopup")).toBe("dialog");
      expect(button.hasAttribute("tabindex")).toBe(false);
      expect(classesOf(button)).toEqual(["block-gallery__image"]);
      expect(find(button, "figcaption")).toBeNull();
    }
    expect(classesOf(figures(el)[0])).toEqual([
      "block-gallery__open",
      "block-gallery__caption text-default-body-small",
    ]);
    expect(lightbox()).toBeNull();
  });

  it("carousel lightbox: only the current slide's button is in the tab order", () => {
    const el = render(Gallery, { variant: "carousel", images: IMAGES, lightbox: true });
    expect(
      [...el.querySelectorAll(".block-gallery__open")].map((button) =>
        button.getAttribute("tabindex"),
      ),
    ).toEqual([null, "-1", "-1"]);
  });

  it("pressing an image opens the dialog on it: a viewer of every image, moved by the keys", async () => {
    const el = render(Gallery, { images: IMAGES, lightbox: true });
    el.querySelectorAll<HTMLElement>(".block-gallery__open")[2]!.click();
    await settle();
    const dialog = lightbox()!;
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.getAttribute("aria-label")).toBe("Image viewer");
    expect(dialog.className).toContain("dialog__popup--lg");
    const viewer = find(dialog, ".carousel.block-gallery__viewer")!;
    expect(viewer.hasAttribute("aria-label")).toBe(false);
    const views = [
      ...viewer.querySelectorAll<HTMLElement>(".carousel__item > .block-gallery__view"),
    ];
    expect(views).toHaveLength(3);
    expect(classesOf(views[0])).toEqual([
      "block-gallery__view-image",
      "block-gallery__view-caption text-default-body-medium",
    ]);
    expect(classesOf(views[1])).toEqual(["block-gallery__view-image"]);
    expect(find(views[2]!, "img")!.getAttribute("alt")).toBe("Hills at dusk");
    // The arrows move from anywhere in it. (That it opens at the image pressed
    // is the browser scenarios': with no layout, zag's carousel reports page 0
    // as it mounts.) Only Vue's flush between steps, never a macrotask: each
    // page change starts zag's 200ms settling timer, which snaps back to that
    // same page 0 if a busy machine lets it run before the assertion.
    dialog.dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(handedTo("block-gallery__viewer").page).toBe(2);
    dialog.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(handedTo("block-gallery__viewer").page).toBe(0);
    const arrow = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    dialog.dispatchEvent(arrow);
    await nextTick();
    expect(arrow.defaultPrevented).toBe(true);
    expect(handedTo("block-gallery__viewer").page).toBe(1);
    // A key something inside has already handled is left alone.
    const handled = new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true });
    handled.preventDefault();
    dialog.dispatchEvent(handled);
    await nextTick();
    expect(handedTo("block-gallery__viewer").page).toBe(1);

    handedTo("block-gallery__viewer").onPageChange(2);
    await nextTick();
    expect(handedTo("block-gallery__viewer").page).toBe(2);
  });

  it("lightboxLabel names the dialog", async () => {
    const el = render(Gallery, { images: IMAGES, lightbox: true, lightboxLabel: "Pictures" });
    find(el, ".block-gallery__open")!.click();
    await settle();
    expect(lightbox()!.getAttribute("aria-label")).toBe("Pictures");
  });

  it("renders no dialog on the server, and hydrates a carousel without a mismatch", async () => {
    const view = () =>
      createSSRApp({
        render: () =>
          h(Gallery, { title: "T", variant: "carousel", lightbox: true, images: IMAGES }),
      });
    const html = await renderToString(view());
    expect(html).not.toContain("block-gallery__lightbox");
    expect(html).not.toContain('data-scope="dialog"');
    host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    app = view();
    app.mount(host);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

describe("Banner", () => {
  const MESSAGE = "Charts now ship in every library.";
  const FAR = "2999-01-01T00:00:00Z";

  it("defaults: a bar, a region named Announcement, its message one paragraph", () => {
    const el = render(Banner, { message: MESSAGE });
    expect(el.tagName).toBe("DIV");
    expect(el.getAttribute("role")).toBe("region");
    expect(el.getAttribute("aria-label")).toBe("Announcement");
    expect(el.className).toBe(blockBannerStyles({ variant: "bar", tone: "default" }));
    expect(el.className).toBe("block-banner block-banner--bar block-banner--tone-default");
    expect(el.hasAttribute("data-tone")).toBe(false);
    expect(classesOf(el)).toEqual(["block-banner__panel"]);
    expect(classesOf(find(el, ".block-banner__panel"))).toEqual(["block-banner__content"]);
    expect(classesOf(find(el, ".block-banner__content"))).toEqual(["block-banner__text"]);
    const message = find(el, ".block-banner__text > p")!;
    expect(message.className).toBe("block-banner__message text-default-body-medium");
    expect(message.textContent!.trim()).toBe(MESSAGE);
    expect(message.children).toHaveLength(0);
  });

  it("bar: the icon and a bold title sit in the message's first line", () => {
    const el = render(Banner, { message: MESSAGE, title: "New:", icon: StubIcon });
    const message = find(el, "p.block-banner__message")!;
    expect(classesOf(message)).toEqual(["block-banner__icon", "block-banner__title"]);
    expect(find(message, ".block-banner__icon svg")!.getAttribute("data-size")).toBe("20");
    expect(find(message, ".block-banner__icon .featured-icon")).toBeNull();
    expect(find(message, ".block-banner__title")!.tagName).toBe("STRONG");
    expect(message.textContent!.trim()).toBe(`New: ${MESSAGE}`);
    // width and headingLevel are a card's.
    expect(el.className).not.toContain("block-container");
    expect(find(el, "h1, h2, h3")).toBeNull();
  });

  it("floating is a strip too", () => {
    const el = render(Banner, { message: MESSAGE, variant: "floating", title: "New:" });
    expect(el.className).toBe("block-banner block-banner--floating block-banner--tone-default");
    expect(find(el, "strong.block-banner__title")).not.toBeNull();
  });

  it("card: an lg column, a FeaturedIcon before the text, the title a heading over the message", () => {
    const el = render(Banner, {
      message: MESSAGE,
      variant: "card",
      title: "Office hours",
      icon: StubIcon,
    });
    expect(el.className).toBe(
      "block-banner block-banner--card block-banner--tone-default block-container block-container--lg",
    );
    expect(classesOf(find(el, ".block-banner__content"))).toEqual([
      "block-banner__icon",
      "block-banner__text",
    ]);
    expect(find(el, ".block-banner__icon > .featured-icon")!.className).toContain(
      "featured-icon--md",
    );
    const text = find(el, ".block-banner__text")!;
    expect(classesOf(text)).toEqual([
      "block-banner__title text-strong-heading-small",
      "block-banner__message text-default-body-medium",
    ]);
    expect(text.firstElementChild!.tagName).toBe("H2");
    expect(find(text, "p")!.children).toHaveLength(0);
  });

  it("card: width and headingLevel", () => {
    const el = render(Banner, {
      message: MESSAGE,
      variant: "card",
      title: "T",
      width: "sm",
      headingLevel: 4,
    });
    expect(el.className).toContain("block-container block-container--sm");
    expect(find(el, ".block-banner__title")!.tagName).toBe("H4");
  });

  it.each(["default", "subtle", "none", "brand"] as const)("tone %s is a class only", (tone) => {
    const el = render(Banner, { message: MESSAGE, tone, "data-tone": "light" });
    expect(el.classList.contains(`block-banner--tone-${tone}`)).toBe(true);
    expect(el.getAttribute("data-tone")).toBe("light");
  });

  it("an inverse tone's data-tone wins over the caller's", () => {
    const el = render(Banner, { message: MESSAGE, tone: "inverse", "data-tone": "light" });
    expect(el.classList.contains("block-banner--tone-inverse")).toBe(true);
    expect(el.getAttribute("data-tone")).toBe("inverse");
  });

  it("regionLabel names the region, unless the caller does", () => {
    expect(
      render(Banner, { message: MESSAGE, regionLabel: "News" }).getAttribute("aria-label"),
    ).toBe("News");
    app!.unmount();
    const labelled = render(Banner, { message: MESSAGE, "aria-label": "Release" });
    expect(labelled.getAttribute("aria-label")).toBe("Release");
    app!.unmount();
    const by = render(Banner, { message: MESSAGE, "aria-labelledby": "other" });
    expect(by.hasAttribute("aria-label")).toBe(false);
    expect(by.getAttribute("aria-labelledby")).toBe("other");
    expect(by.getAttribute("role")).toBe("region");
  });

  it("renders another host element with `as`", () => {
    const el = render(Banner, { message: MESSAGE, as: "aside" });
    expect(el.tagName).toBe("ASIDE");
    expect(el.getAttribute("role")).toBe("region");
  });

  it("the action is a `link` Button after the text: sm in a strip, md in a card", () => {
    const action = { label: "See what's new", href: "#new" };
    const el = render(Banner, { message: MESSAGE, action });
    expect(classesOf(find(el, ".block-banner__content"))).toEqual([
      "block-banner__text",
      "block-banner__action",
    ]);
    const link = find(el, ".block-banner__action > a")!;
    expect(link.getAttribute("href")).toBe("#new");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.classList.contains("btn--sm")).toBe(true);
    app!.unmount();
    const card = render(Banner, { message: MESSAGE, variant: "card", action });
    expect(find(card, ".block-banner__action > a")!.classList.contains("btn--md")).toBe(true);
  });

  it("renders an action with a `to` through linkAs", () => {
    const el = render(Banner, {
      message: MESSAGE,
      linkAs: RouterLink,
      action: { label: "Go", to: "/new" },
    });
    const link = find(el, ".block-banner__action > a")!;
    expect(link.getAttribute("href")).toBe("/app/new");
    expect(link.classList.contains("btn--link")).toBe(true);
  });

  it("dismissible: a ghost icon button that hides the banner, then says so", async () => {
    const onDismiss = vi.fn();
    const el = render(Banner, { message: MESSAGE, dismissible: true, onDismiss });
    expect(el.classList.contains("block-banner--dismissible")).toBe(true);
    expect(classesOf(find(el, ".block-banner__panel"))).toEqual([
      "block-banner__content",
      "text-default-body-medium btn btn--ghost btn--sm btn--icon-only block-banner__dismiss",
    ]);
    const button = find(el, "button.block-banner__dismiss")!;
    expect(button.getAttribute("aria-label")).toBe("Dismiss");
    expect(button.getAttribute("type")).toBe("button");
    button.click();
    await nextTick();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(host!.querySelector(".block-banner")).toBeNull();
    expect(host!.children).toHaveLength(0);
  });

  it("dismissLabel names the button, and there is none by default", () => {
    const el = render(Banner, { message: MESSAGE, dismissible: true, dismissLabel: "Close" });
    expect(find(el, ".block-banner__dismiss")!.getAttribute("aria-label")).toBe("Close");
    app!.unmount();
    expect(find(render(Banner, { message: MESSAGE }), "button")).toBeNull();
  });

  describe("countdown", () => {
    it("the server holds its place with a hidden Timer at zero, never started", async () => {
      const html = withoutAnchors(
        await renderToString(
          createSSRApp({ render: () => h(Banner, { message: MESSAGE, countdown: { to: FAR } }) }),
        ),
      );
      host = document.createElement("div");
      host.innerHTML = html;
      const countdown = find(host, ".block-banner__content > .block-banner__countdown")!;
      expect(classesOf(countdown)).toEqual(["block-banner__placeholder"]);
      const placeholder = find(countdown, "span.block-banner__placeholder")!;
      expect(placeholder.getAttribute("aria-hidden")).toBe("true");
      expect(find(placeholder, ".timer")!.className).toBe("timer timer--sm timer--default");
      expect(
        [...placeholder.querySelectorAll(".timer__value")].map((value) => value.textContent),
      ).toEqual(["00", "00", "00", "00"]);
    });

    it("once mounted: the running Timer in its place, days to seconds, sm in a strip", async () => {
      const onCountdownComplete = vi.fn();
      const el = render(Banner, { message: MESSAGE, countdown: { to: FAR }, onCountdownComplete });
      await settle();
      const countdown = find(el, ".block-banner__countdown")!;
      expect(classesOf(countdown)).toEqual(["timer timer--sm timer--default"]);
      expect(find(el, ".block-banner__placeholder")).toBeNull();
      expect(
        [...countdown.querySelectorAll('[data-part="item"]')].map((item) =>
          item.getAttribute("data-type"),
        ),
      ).toEqual(["days", "hours", "minutes", "seconds"]);
      expect(countdown.textContent).not.toMatch(/^[0:\s]*$/);
      expect(onCountdownComplete).not.toHaveBeenCalled();
      // Between the text and the action.
      app!.unmount();
      const both = render(Banner, {
        message: MESSAGE,
        countdown: { to: FAR },
        action: { label: "Go", href: "#" },
      });
      expect(classesOf(find(both, ".block-banner__content"))).toEqual([
        "block-banner__text",
        "block-banner__countdown",
        "block-banner__action",
      ]);
    });

    it("its own parts, and md in a card", async () => {
      const el = render(Banner, {
        message: MESSAGE,
        variant: "card",
        countdown: { to: Date.now() + 3_600_000, parts: ["hours", "minutes"] },
      });
      await settle();
      const timer = find(el, ".block-banner__countdown > .timer")!;
      expect(timer.className).toBe("timer timer--md timer--default");
      expect(
        [...timer.querySelectorAll('[data-part="item"]')].map((item) =>
          item.getAttribute("data-type"),
        ),
      ).toEqual(["hours", "minutes"]);
    });

    it("ended on arrival: no countdown, and countdownComplete once", async () => {
      const onCountdownComplete = vi.fn();
      const el = render(Banner, { message: MESSAGE, countdown: { to: 0 }, onCountdownComplete });
      await settle();
      expect(find(el, ".block-banner__countdown")).toBeNull();
      expect(onCountdownComplete).toHaveBeenCalledOnce();
    });

    it("reads the clock again when `to` changes", async () => {
      const to = ref<string | number>(FAR);
      const onCountdownComplete = vi.fn();
      host = document.createElement("div");
      document.body.appendChild(host);
      app = createApp({
        render: () =>
          h(Banner, { message: MESSAGE, countdown: { to: to.value }, onCountdownComplete }),
      });
      app.mount(host);
      await settle();
      expect(find(host, ".block-banner__countdown > .timer")).not.toBeNull();
      to.value = 0;
      await settle();
      expect(find(host, ".block-banner__countdown")).toBeNull();
      expect(onCountdownComplete).toHaveBeenCalledOnce();
    });

    it("hydrates the placeholder without a mismatch", async () => {
      const view = () =>
        createSSRApp({ render: () => h(Banner, { message: MESSAGE, countdown: { to: FAR } }) });
      host = document.createElement("div");
      host.innerHTML = await renderToString(view());
      document.body.appendChild(host);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      app = view();
      app.mount(host);
      await settle();
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect(find(host, ".block-banner__placeholder")).toBeNull();
      expect(find(host, ".block-banner__countdown > .timer")).not.toBeNull();
    });

    it("draws the library Timer's markup, at zero before mount", async () => {
      for (const [variant, size, parts] of [
        ["bar", "sm", undefined],
        ["card", "md", ["hours", "minutes"]],
      ] as const) {
        const countdown = { to: FAR, parts: parts && [...parts] };
        host = document.createElement("div");
        host.innerHTML = await renderToString(
          createSSRApp({ render: () => h(Banner, { message: MESSAGE, variant, countdown }) }),
        );
        const scratch = document.createElement("div");
        scratch.innerHTML = await renderToString(
          createSSRApp({
            render: () => h(Timer, { parts: [...(parts ?? COUNTDOWN_PARTS)], size }),
          }),
        );
        // The same but for zag's ids, which named its machine's elements, and
        // the whitespace and comments each template leaves.
        const shape = (el: Element) =>
          el.innerHTML
            .replace(/<!--[^]*?-->/g, "")
            .replace(/ id="[^"]*"/g, "")
            .replace(/>\s+/g, ">")
            .replace(/\s+</g, "<");
        expect(shape(find(host, ".block-banner__placeholder")!), variant).toBe(shape(scratch));
      }
    });
  });

  describe("countdown's clock", () => {
    const T0 = Date.UTC(2030, 0, 1);
    afterEach(() => vi.useRealTimers());

    /** A banner whose countdown can be given a new end, with each completion's time. */
    async function clocked(end: number) {
      const to = ref(end);
      const completed: number[] = [];
      host = document.createElement("div");
      document.body.appendChild(host);
      app = createApp({
        render: () =>
          h(Banner, {
            message: MESSAGE,
            countdown: { to: to.value },
            onCountdownComplete: () => completed.push(Date.now()),
          }),
      });
      app.mount(host);
      await nextTick();
      const root = host;
      return {
        to,
        completed,
        seconds: () => root.querySelector('[data-type="seconds"]')?.textContent ?? null,
        advance: async (ms: number) => {
          vi.advanceTimersByTime(ms);
          await nextTick();
        },
      };
    }

    it("completes at its end, not a second after, and draws nothing then", async () => {
      vi.useFakeTimers({ now: T0 });
      const banner = await clocked(T0 + 3000);
      expect(banner.seconds()).toBe("03");
      await banner.advance(2999);
      expect(banner.seconds()).toBe("01");
      expect(banner.completed).toEqual([]);
      await banner.advance(1);
      expect(banner.completed).toEqual([T0 + 3000]);
      expect(find(host!, ".block-banner__countdown")).toBeNull();
      await banner.advance(5000);
      expect(banner.completed).toHaveLength(1);
    });

    it("runs at one second a second when given a later end after it ended, twice", async () => {
      vi.useFakeTimers({ now: T0 });
      const banner = await clocked(T0 + 2000);
      await banner.advance(2000);
      expect(banner.completed).toHaveLength(1);
      for (const extension of [5, 7]) {
        const from = Date.now();
        banner.to.value = from + extension * 1000;
        await nextTick();
        const shown = [banner.seconds()];
        for (let i = 1; i < extension; i++) {
          await banner.advance(1000);
          shown.push(banner.seconds());
        }
        expect(shown).toEqual(
          Array.from({ length: extension }, (_, i) => String(extension - i).padStart(2, "0")),
        );
        expect(vi.getTimerCount()).toBe(1);
        await banner.advance(1000);
        expect(banner.completed.at(-1)).toBe(from + extension * 1000);
      }
      expect(banner.completed).toHaveLength(3);
    });

    it("reads the date again when the page is shown, as after a sleep", async () => {
      vi.useFakeTimers({ now: T0 });
      await clocked(T0 + 10 * 60_000);
      const minutes = () => find(host!, '[data-type="minutes"]')!.textContent;
      expect(minutes()).toBe("10");
      vi.setSystemTime(T0 + 3 * 60_000);
      document.dispatchEvent(new Event("visibilitychange"));
      await nextTick();
      expect(minutes()).toBe("07");
    });

    it("stops its clock when unmounted", async () => {
      vi.useFakeTimers({ now: T0 });
      await clocked(T0 + 60_000);
      expect(vi.getTimerCount()).toBe(1);
      app!.unmount();
      app = undefined;
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});

describe("Awards", () => {
  const ITEMS: AwardItem[] = [
    {
      title: "Best developer tool",
      issuer: "Product Awards",
      year: "2025",
      href: "#tool",
      logo: "trophy.svg",
    },
    { id: "design", title: "Design of the year", issuer: "Interface Prize", logo: "medal.svg" },
    { title: "Editor's pick", year: "2023" },
  ];
  const items = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-awards__item")];
  const logoSlot = itemSlot("item-logo", (item: AwardItem) => item.logo);

  it("defaults: a centred grid, a column an award, the badge over its title, issuer and year", () => {
    const el = render(Awards, { title: "Awards", items: ITEMS }, { "item-logo": logoSlot });
    expect(el.className).toBe(
      `${SECTION} ${blockAwardsStyles({ variant: "grid", align: "center" })}`,
    );
    expect(el.className).toContain("block-awards--grid block-awards--align-center");
    expect(labelOf(el)!.textContent).toBe("Awards");
    expect(find(el, ".block-awards__layout > ul")!.className).toBe(
      "block-awards__list block-awards__list--cols-3",
    );
    const [linked, plain, bare] = items(el);
    expect(classesOf(plain)).toEqual([
      "block-awards__logo block-logo-cloud__logo",
      "block-awards__text",
    ]);
    expect(plain!.className).toBe("block-awards__item");
    const logo = find(plain!, ".block-awards__logo")!;
    expect(logo.getAttribute("aria-hidden")).toBe("true");
    expect(find(logo, ".slot")!.textContent).toBe("medal.svg");
    expect(classesOf(find(plain!, ".block-awards__text"))).toEqual([
      "block-awards__title text-strong-body-large",
      "block-awards__issuer text-default-body-medium",
    ]);
    expect(find(plain!, ".block-awards__title")!.textContent!.trim()).toBe("Design of the year");
    expect(find(plain!, "a")).toBeNull();
    // No logo, no issuer: the title, then the year.
    expect(classesOf(bare)).toEqual([
      "block-awards__text",
      "block-awards__year text-default-body-medium",
    ]);
    expect(classesOf(find(bare!, ".block-awards__text"))).toEqual([
      "block-awards__title text-strong-body-large",
    ]);
    // A link: the title is the link, and the item says so.
    expect(linked!.className).toBe("block-awards__item block-awards__item--linked");
    const link = find(linked!, "p.block-awards__title > a")!;
    expect(link.className).toContain("btn--link-neutral");
    expect(link.classList.contains("block-awards__link")).toBe(true);
    expect(link.getAttribute("href")).toBe("#tool");
    expect(link.textContent).toBe("Best developer tool");
  });

  it("list has no columns; `columns` sets a grid's; align starts the heading", () => {
    const list = render(Awards, { title: "T", items: ITEMS, variant: "list", align: "start" });
    expect(list.className).toContain("block-awards--list block-awards--align-start");
    expect(find(list, "ul")!.className).toBe("block-awards__list");
    expect(find(list, ".section-header")!.classList.contains("section-header--center")).toBe(false);
    app!.unmount();
    const grid = render(Awards, { items: ITEMS, columns: 5 });
    expect(find(grid, "ul")!.className).toBe("block-awards__list block-awards__list--cols-5");
    expect(grid.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("past six awards, the columns that leave the fullest last row", () => {
    const seven = Array.from({ length: 7 }, (_, i) => ({ title: `Award ${i}` }));
    expect(find(render(Awards, { items: seven }), "ul")!.className).toBe(
      "block-awards__list block-awards__list--cols-4",
    );
  });

  it("draws #item-logo only for items with a logo, no wrapper without the slot, and #actions", () => {
    const seen: number[] = [];
    const el = render(
      Awards,
      { title: "T", items: ITEMS },
      {
        actions: slot("actions"),
        "item-logo": (scope: { item: AwardItem; index: number }) => {
          seen.push(scope.index);
          return logoSlot(scope);
        },
      },
    );
    expect(seen).toEqual([0, 1]);
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    app!.unmount();
    expect(find(render(Awards, { items: ITEMS }), ".block-awards__logo")).toBeNull();
  });

  it("an award with a `to` is a link through linkAs, and not a link without one", () => {
    const onClick = vi.fn();
    const awards = [{ title: "Best tool", to: "/tool", onClick }];
    const el = render(Awards, { items: awards, linkAs: RouterLink });
    const link = find(el, ".block-awards__title > a")!;
    expect(link.getAttribute("href")).toBe("/app/tool");
    expect(link.classList.contains("block-awards__link")).toBe(true);
    expect(items(el)[0]!.classList.contains("block-awards__item--linked")).toBe(true);
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated).toEqual(["/tool"]);
    navigated.length = 0;
    app!.unmount();
    const plain = render(Awards, { items: awards });
    expect(find(plain, "a")).toBeNull();
    expect(items(plain)[0]!.className).toBe("block-awards__item");
  });

  it("runs a linked award's onClick", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const el = render(Awards, { items: [{ title: "A", href: "#a", onClick }] });
    find(el, "a")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Integrations", () => {
  const ITEMS: IntegrationItem[] = [
    {
      id: "email",
      name: "Email",
      description: "A summary on a schedule.",
      categories: ["messages"],
      icon: StubIcon,
      action: { label: "Set up email", href: "#email" },
    },
    { name: "Calendar", description: "Due dates.", categories: ["messages"], logo: "calendar.svg" },
    { name: "Exports", description: "A file every morning.", categories: ["files", "data"] },
  ];
  const FILTER = {
    allLabel: "All",
    categories: [
      { id: "messages", label: "Messages" },
      { id: "files", label: "Files" },
      { id: "data", label: "Data" },
    ],
  };
  const entries = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-integration")];
  const names = (el: Element) =>
    [...el.querySelectorAll(".block-integration__name")].map((name) => name.textContent);
  const logoSlot = itemSlot("item-logo", (item: IntegrationItem) => item.logo);
  const status = (el: Element) => find(el, ".block-integrations__status");
  /** The props handed to the filter, which has no class of its own. */
  const filterProps = () => {
    const walk = (vnode: any): Record<string, any> | undefined => {
      if (!vnode || typeof vnode !== "object") return undefined;
      if (vnode.component && Array.isArray(vnode.props?.items) && "onValueChange" in vnode.props)
        return vnode.props;
      if (vnode.component) return walk(vnode.component.subTree);
      if (Array.isArray(vnode.children)) {
        for (const child of vnode.children) {
          const found = walk(child);
          if (found) return found;
        }
      }
      return undefined;
    };
    return camelKeys(walk(app!._instance!.subTree)!);
  };
  const type = async (el: Element, text: string) => {
    const input = find(el, ".block-integrations__search input")! as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  };

  it("defaults: four columns of tiles, a tile with an action one link, and no controls", () => {
    const el = render(
      Integrations,
      { title: "Integrations", items: ITEMS },
      { "item-logo": logoSlot },
    );
    expect(el.className).toBe(
      `${SECTION} ${blockIntegrationsStyles({ variant: "grid", align: "start" })}`,
    );
    expect(el.className).toContain("block-integrations--grid block-integrations--align-start");
    expect(labelOf(el)!.textContent).toBe("Integrations");
    expect(classesOf(find(el, ".block-integrations__layout > .block-integrations__body"))).toEqual([
      "block-integrations__list block-integrations__list--cols-4",
    ]);
    expect(status(el)).toBeNull();
    const [linked, logo, bare] = entries(el);
    // The whole tile is the action's link, named by the integration's name.
    const tile = find(linked!, ":scope > a.block-integration__tile")!;
    expect(tile.getAttribute("href")).toBe("#email");
    expect(tile.classList.contains("btn--link-neutral")).toBe(true);
    expect(classesOf(tile)).toEqual([
      "block-integration__logo",
      "block-integration__name text-emphasis-body-medium",
    ]);
    expect(tile.textContent).toBe("Email");
    const mark = find(tile, "span.block-integration__logo")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(find(mark, ".featured-icon")!.className).toContain("featured-icon--lg");
    // No action: a div. A logo is drawn by #item-logo.
    const plain = find(logo!, ":scope > div.block-integration__tile")!;
    expect(find(plain, ".block-integration__logo > .slot")!.textContent).toBe("calendar.svg");
    expect(find(plain, ".block-integration__name")!.tagName).toBe("SPAN");
    // Neither a logo nor an icon: no mark.
    expect(classesOf(find(bare!, ".block-integration__tile"))).toEqual([
      "block-integration__name text-emphasis-body-medium",
    ]);
    expect(find(el, ".block-integration__description")).toBeNull();
  });

  it("cards: three columns of Cards, the name a heading, then the description and the action", () => {
    const el = render(
      Integrations,
      { title: "T", variant: "cards", items: ITEMS },
      { "item-logo": logoSlot },
    );
    expect(el.className).toContain("block-integrations--cards");
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-integrations__list",
    );
    const card = find(entries(el)[0]!, ":scope > .card")!;
    expect(card.className).toBe("card card--default card--padding-none block-integration__card");
    expect(classesOf(card)).toEqual([
      "block-integration__header",
      "block-integration__description text-default-body-medium",
      "block-integration__action",
    ]);
    expect(classesOf(find(card, ".block-integration__header"))).toEqual([
      "block-integration__logo",
      "block-integration__name text-strong-heading-small",
    ]);
    expect(find(card, ".block-integration__name")!.tagName).toBe("H3");
    const link = find(card, ".block-integration__action > a")!;
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.textContent).toBe("Set up email");
    expect(find(entries(el)[1]!, ".block-integration__action")).toBeNull();
    expect(find(entries(el)[1]!, ".block-integration__logo > .slot")).not.toBeNull();
  });

  it("names sit at the section's own level without a title; columns and align", () => {
    const el = render(Integrations, {
      variant: "cards",
      items: ITEMS,
      columns: 2,
      align: "center",
      headingLevel: 4,
    });
    expect(find(el, ".block-integration__name")!.tagName).toBe("H4");
    expect(find(el, "ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    expect(el.classList.contains("block-integrations--align-center")).toBe(true);
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    app!.unmount();
    const tiles = render(Integrations, { items: ITEMS, columns: 3 });
    expect(find(tiles, "ul")!.className).toBe(
      "block-integrations__list block-integrations__list--cols-3",
    );
  });

  it("without #item-logo a logo's item falls back to its icon, or to no mark; #actions", () => {
    const el = render(
      Integrations,
      {
        title: "T",
        items: [
          { name: "A", logo: "a.svg", icon: StubIcon },
          { name: "B", logo: "b.svg" },
        ],
      },
      { actions: slot("actions") },
    );
    expect(find(entries(el)[0]!, ".block-integration__logo > .featured-icon")).not.toBeNull();
    expect(find(entries(el)[1]!, ".block-integration__logo")).toBeNull();
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
  });

  it("filter: a SegmentedControl of All and each category by position, and an empty live region", () => {
    const el = render(
      Integrations,
      { items: ITEMS, filter: FILTER },
      { "no-results": slot("none") },
    );
    expect(classesOf(find(el, ".block-integrations__body"))).toEqual([
      "block-integrations__controls",
      "block-integrations__status",
      "block-integrations__list block-integrations__list--cols-4",
    ]);
    expect(classesOf(find(el, ".block-integrations__controls"))).toEqual([
      "block-integrations__filter",
    ]);
    const handed = filterProps();
    expect(handed["aria-label"]).toBe("Category");
    expect(handed.items).toEqual([
      { value: "all", label: "All" },
      { value: "0", label: "Messages" },
      { value: "1", label: "Files" },
      { value: "2", label: "Data" },
    ]);
    expect(handed.modelValue).toBe("all");
    expect(find(el, '.block-integrations__filter [aria-label="Category"]')).not.toBeNull();
    expect(status(el)!.getAttribute("role")).toBe("status");
    expect(status(el)!.textContent).toBe("");
    expect(names(el)).toEqual(["Email", "Calendar", "Exports"]);
  });

  it("choosing a category narrows the list, says how many are left, and emits its id", async () => {
    const onUpdate = vi.fn();
    const onCategoryChange = vi.fn();
    const el = render(
      Integrations,
      {
        items: ITEMS,
        filter: FILTER,
        filterLabel: "Kind",
        "onUpdate:category": onUpdate,
        onCategoryChange,
      },
      { "no-results": slot("none") },
    );
    expect(filterProps()["aria-label"]).toBe("Kind");
    filterProps().onValueChange("2");
    await settle();
    expect(names(el)).toEqual(["Exports"]);
    expect(status(el)!.textContent).toBe("Results: 1");
    expect(onUpdate.mock.calls).toEqual([["data"]]);
    expect(onCategoryChange.mock.calls).toEqual([["data"]]);
    expect(filterProps().modelValue).toBe("2");
    // The chosen one again says nothing; All is `null`.
    filterProps().onValueChange("2");
    expect(onUpdate).toHaveBeenCalledOnce();
    filterProps().onValueChange("all");
    await settle();
    expect(onUpdate.mock.calls[1]).toEqual([null]);
    expect(names(el)).toHaveLength(3);
    expect(status(el)!.textContent).toBe("Results: 3");
  });

  it("defaultCategory narrows from the start, silently; one the filter doesn't list is All", () => {
    const el = render(Integrations, { items: ITEMS, filter: FILTER, defaultCategory: "messages" });
    expect(names(el)).toEqual(["Email", "Calendar"]);
    expect(filterProps().modelValue).toBe("0");
    expect(status(el)!.textContent).toBe("");
    app!.unmount();
    const unknown = render(Integrations, { items: ITEMS, filter: FILTER, defaultCategory: "nope" });
    expect(names(unknown)).toHaveLength(3);
    expect(filterProps().modelValue).toBe("all");
  });

  it("a category narrows nothing without the filter", () => {
    const el = render(Integrations, {
      items: ITEMS,
      defaultCategory: "files",
      defaultQuery: "email",
    });
    expect(names(el)).toHaveLength(3);
  });

  it("search: a SearchInput named Search, and typing narrows by name, description or category", async () => {
    const onUpdate = vi.fn();
    const onQueryChange = vi.fn();
    const el = render(
      Integrations,
      {
        items: ITEMS,
        filter: FILTER,
        search: { placeholder: "Search integrations" },
        resultsLabel: "{count} shown",
        "onUpdate:query": onUpdate,
        onQueryChange,
      },
      { "no-results": slot("none") },
    );
    expect(classesOf(find(el, ".block-integrations__controls"))).toEqual([
      "block-integrations__filter",
      "block-integrations__search",
    ]);
    const input = find(el, ".block-integrations__search input")! as HTMLInputElement;
    expect(input.getAttribute("type")).toBe("search");
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.getAttribute("placeholder")).toBe("Search integrations");
    expect(input.value).toBe("");
    await type(el, "every MORNING");
    expect(names(el)).toEqual(["Exports"]);
    expect(status(el)!.textContent).toBe("1 shown");
    expect(onUpdate.mock.calls).toEqual([["every MORNING"]]);
    expect(onQueryChange.mock.calls).toEqual([["every MORNING"]]);
    // A category's label matches too.
    await type(el, "messages");
    expect(names(el)).toEqual(["Email", "Calendar"]);
    expect(status(el)!.textContent).toBe("2 shown");
  });

  it("search.label names the box, and defaultQuery fills it", () => {
    const el = render(Integrations, {
      items: ITEMS,
      search: { label: "Find" },
      defaultQuery: "due",
    });
    const input = find(el, ".block-integrations__search input")! as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Find");
    expect(input.value).toBe("due");
    expect(names(el)).toEqual(["Calendar"]);
    expect(status(el)!.textContent).toBe("");
    expect(find(el, ".block-integrations__filter")).toBeNull();
  });

  it("nothing left: #no-results in place of the list, or nothing without the slot", async () => {
    const el = render(
      Integrations,
      { items: ITEMS, search: {}, defaultQuery: "spreadsheet" },
      { "no-results": slot("none") },
    );
    expect(find(el, "ul")).toBeNull();
    expect(
      find(el, ".block-integrations__body > .block-integrations__empty > .slot")!.dataset.slot,
    ).toBe("none");
    await type(el, "");
    expect(find(el, ".block-integrations__empty")).toBeNull();
    expect(names(el)).toHaveLength(3);
    app!.unmount();
    const bare = render(Integrations, { items: ITEMS, search: {}, defaultQuery: "spreadsheet" });
    expect(classesOf(find(bare, ".block-integrations__body"))).toEqual([
      "block-integrations__controls",
      "block-integrations__status",
    ]);
  });

  it("controlled: `category` and `query` hold until the caller moves them", async () => {
    const category = ref<string | null>("messages");
    const query = ref("");
    const onCategory = vi.fn();
    const onQuery = vi.fn();
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () =>
        h(Integrations, {
          items: ITEMS,
          filter: FILTER,
          search: {},
          category: category.value,
          query: query.value,
          "onUpdate:category": onCategory,
          "onUpdate:query": onQuery,
        }),
    });
    app.mount(host);
    expect(names(host)).toEqual(["Email", "Calendar"]);
    filterProps().onValueChange("1");
    await type(host, "exports");
    expect(onCategory.mock.calls).toEqual([["files"]]);
    expect(onQuery.mock.calls).toEqual([["exports"]]);
    expect(names(host)).toEqual(["Email", "Calendar"]);
    expect(status(host)!.textContent).toBe("");
    category.value = null;
    query.value = "exports";
    await settle();
    expect(names(host)).toEqual(["Exports"]);
    expect(status(host)!.textContent).toBe("Results: 1");
    expect((find(host, ".block-integrations__search input") as HTMLInputElement).value).toBe(
      "exports",
    );
  });

  it("#item-logo is given the item's place in `items`, whatever the list is narrowed to", () => {
    const seen: number[] = [];
    render(
      Integrations,
      { items: ITEMS, search: {}, defaultQuery: "calendar" },
      {
        "item-logo": (scope: { item: IntegrationItem; index: number }) => {
          seen.push(scope.index);
          return logoSlot(scope);
        },
      },
    );
    expect(seen).toEqual([1]);
  });

  it("renders actions with a `to` through linkAs: the tile itself, and a card's link", () => {
    const routed = [{ name: "Email", action: { label: "Set up", to: "/email" } }];
    const el = render(Integrations, { items: routed, linkAs: RouterLink });
    const tile = find(el, "a.block-integration__tile")!;
    expect(tile.getAttribute("href")).toBe("/app/email");
    expect(tile.classList.contains("router-link")).toBe(true);
    expect(find(tile, ".block-integration__name")!.textContent).toBe("Email");
    app!.unmount();
    const cards = render(Integrations, { variant: "cards", items: routed, linkAs: RouterLink });
    expect(find(cards, ".block-integration__action > a")!.getAttribute("href")).toBe("/app/email");
  });
});

// ── Wave 2: forms and pages ─────────────────────────────────────────────────
//
// Contact (and ContactDialog), Locations, Wizard, CookieConsent, StatusPage and
// Reviews. The parity gate compares their markup with React's and the browser
// scenarios drive their state in a real browser; these cover each prop, slot,
// emit and default one at a time, the link override, and what a mount changes.

/** The props handed to the first component `match` accepts, under their declared names. */
function handedWhere(match: (props: Record<string, any>) => boolean): Record<string, any> {
  const walk = (vnode: any): Record<string, any> | undefined => {
    if (!vnode || typeof vnode !== "object") return undefined;
    if (vnode.component && vnode.props && match(camelKeys(vnode.props))) return vnode.props;
    if (vnode.component) return walk(vnode.component.subTree);
    if (Array.isArray(vnode.children)) {
      for (const child of vnode.children) {
        const found = walk(child);
        if (found) return found;
      }
    }
    return undefined;
  };
  const found = walk(app!._instance!.subTree);
  if (!found) throw new Error("no component was handed those props");
  return camelKeys(found);
}

/** A block under a caller that holds some of its props in refs. */
function renderWith(view: () => unknown) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: view as () => ReturnType<typeof h> });
  app.mount(host);
  return host;
}

const type = async (input: Element, text: string) => {
  (input as HTMLInputElement).value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
};
const submit = async (el: Element) => {
  const event = new Event("submit", { bubbles: true, cancelable: true });
  (el.matches("form") ? el : el.querySelector("form")!).dispatchEvent(event);
  await settle();
  return event;
};
/** Mount over a server render, and report what Vue said about it. */
async function hydrate(view: () => App) {
  const html = await renderToString(view());
  host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  app = view();
  app.mount(host);
  await settle();
  return { html, warn, error, host };
}

describe("Contact", () => {
  const FIELDS: ContactField[] = [
    { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
    { name: "email", label: "Email", type: "email", required: true, width: "half" },
    { name: "message", label: "Message", type: "textarea", description: "A line or two." },
  ];
  const TOPICS = {
    label: "What is this about?",
    options: [
      { value: "sales", label: "Sales" },
      { value: "support", label: "Support" },
    ],
  };
  const METHODS: ContactMethod[] = [
    {
      id: "email",
      icon: StubIcon,
      title: "Email",
      description: "Within a day.",
      action: { label: "hello@example.com", href: "mailto:hello@example.com" },
    },
    { title: "Post" },
  ];
  const control = (el: Element, name: string) =>
    el.querySelector<HTMLInputElement>(
      `[data-contact-field="${name}"] .field__control, [data-contact-field="${name}"] .select-field__trigger`,
    )!;
  const errorOf = (el: Element, name: string) =>
    find(el, `[data-contact-field="${name}"] .field-error`)?.textContent?.trim();
  const topics = () =>
    handedWhere((props) => Array.isArray(props.items) && "onValueChange" in props);
  const fill = async (el: Element) => {
    await type(control(el, "name"), "  Vinny  ");
    await type(control(el, "email"), "vinny@example.com");
  };

  it("defaults: split and start-aligned, the heading and the methods beside the form", () => {
    const el = render(Contact, {
      title: "Talk to us",
      description: "We answer.",
      fields: FIELDS,
      methods: METHODS,
      submitLabel: "Send",
    });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      `${SECTION} ${blockContactStyles({ layout: "split", align: "start" })}`,
    );
    expect(el.className).toContain("block-contact--split block-contact--align-start");
    expect(labelOf(el)!.textContent).toBe("Talk to us");
    expect(classesOf(find(el, ".block-contact__layout"))).toEqual([
      "block-contact__intro",
      "block-contact__panel",
    ]);
    expect(classesOf(find(el, ".block-contact__intro"))).toEqual([
      "section-header section-header--lg",
      "block-contact__methods",
    ]);
    expect(find(el, ".section-header__title")!.tagName).toBe("H2");
    const [first, second] = [...el.querySelectorAll<HTMLElement>(".block-contact__method")];
    expect(classesOf(first)[0]).toContain("featured-icon--md block-contact__method-icon");
    expect(classesOf(first)[1]).toBe("block-contact__method-text");
    const title = find(first!, ".block-contact__method-title")!;
    expect(title.tagName).toBe("H3");
    expect(title.className).toBe("block-contact__method-title text-strong-body-large");
    expect(find(first!, ".block-contact__method-description")!.textContent!.trim()).toBe(
      "Within a day.",
    );
    const link = find(first!, ".block-contact__method-action > a")!;
    expect(link.getAttribute("href")).toBe("mailto:hello@example.com");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(classesOf(second)).toEqual(["block-contact__method-text"]);
    expect(classesOf(find(second!, ".block-contact__method-text"))).toEqual([
      "block-contact__method-title text-strong-body-large",
    ]);

    const form = find(el, ".block-contact__panel > form.block-contact__form")!;
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(classesOf(form)).toEqual(["block-contact__fields", "block-contact__submit"]);
    expect(classesOf(find(form, ".block-contact__fields"))).toEqual([
      "block-contact__field block-contact__field--half",
      "block-contact__field block-contact__field--half",
      "block-contact__field block-contact__field--full",
    ]);
    const name = control(el, "name");
    expect(name.tagName).toBe("INPUT");
    expect(name.getAttribute("type")).toBe("text");
    expect(name.getAttribute("name")).toBe("name");
    expect(name.getAttribute("autocomplete")).toBe("name");
    expect(name.required).toBe(true);
    expect(name.disabled).toBe(false);
    expect(control(el, "email").getAttribute("type")).toBe("email");
    const message = control(el, "message");
    expect(message.tagName).toBe("TEXTAREA");
    expect(message.getAttribute("data-resize")).toBe("vertical");
    expect(
      find(el, '[data-contact-field="message"] .field__description')!.textContent!.trim(),
    ).toBe("A line or two.");
    expect(find(el, '[data-contact-field="name"] .field__label')!.textContent!.trim()).toBe("Name");
    const button = find(form, ".block-contact__submit > button")!;
    expect(button.getAttribute("type")).toBe("submit");
    expect(button.textContent).toBe("Send");
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(find(el, ".block-contact__alert")).toBeNull();
    expect(find(el, ".block-contact__trap")).toBeNull();
  });

  it.each([
    ["split", "start"],
    ["stacked", "center"],
    ["cards", "center"],
  ] as const)("layout %s aligns %s unless told", (layout, align) => {
    const el = render(Contact, { title: "T", layout, fields: FIELDS, methods: METHODS });
    expect(el.className).toContain(`block-contact--${layout} block-contact--align-${align}`);
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(
      align === "center",
    );
    app!.unmount();
    const other = align === "center" ? "start" : "center";
    const told = render(Contact, { title: "T", layout, align: other, fields: FIELDS });
    expect(told.className).toContain(`block-contact--align-${other}`);
  });

  it("stacked puts the methods after the form; cards puts them, as Cards, before it", () => {
    const stacked = render(Contact, {
      title: "T",
      layout: "stacked",
      fields: FIELDS,
      methods: METHODS,
    });
    expect(classesOf(find(stacked, ".block-contact__layout"))).toEqual([
      "block-contact__intro",
      "block-contact__panel",
      "block-contact__methods",
    ]);
    expect(classesOf(find(stacked, ".block-contact__intro"))).toEqual([
      "section-header section-header--lg section-header--center",
    ]);
    app!.unmount();
    const cards = render(Contact, {
      title: "T",
      layout: "cards",
      fields: FIELDS,
      methods: METHODS,
    });
    expect(classesOf(find(cards, ".block-contact__layout"))).toEqual([
      "block-contact__intro",
      "block-contact__methods",
      "block-contact__panel",
    ]);
    const card = find(cards, ".block-contact__method > .card")!;
    expect(card.className).toContain("card--padding-none");
    expect(card.className).toContain("block-contact__card");
    expect(classesOf(card)[0]).toContain("featured-icon--lg");
    expect(classesOf(card)[1]).toBe("block-contact__method-text");
  });

  it("no fields: no panel and no form; no methods: no list", () => {
    const el = render(Contact, { title: "T", layout: "cards", fields: [], methods: METHODS });
    expect(find(el, ".block-contact__panel")).toBeNull();
    expect(find(el, "form")).toBeNull();
    app!.unmount();
    const bare = render(Contact, { title: "T", fields: FIELDS, methods: [] });
    expect(find(bare, ".block-contact__methods")).toBeNull();
  });

  it("without a title: no intro unless split has methods or media, and methods at the section's level", () => {
    const el = render(Contact, { fields: FIELDS, headingLevel: 3, methods: METHODS });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(classesOf(find(el, ".block-contact__intro"))).toEqual(["block-contact__methods"]);
    expect(find(el, ".block-contact__method-title")!.tagName).toBe("H3");
    app!.unmount();
    const none = render(Contact, { fields: FIELDS });
    expect(find(none, ".block-contact__intro")).toBeNull();
    app!.unmount();
    const media = render(Contact, { fields: FIELDS }, { media: slot("media") });
    expect(classesOf(find(media, ".block-contact__intro"))).toEqual(["block-contact__media"]);
    app!.unmount();
    const stacked = render(Contact, { layout: "stacked", fields: FIELDS, methods: METHODS });
    expect(find(stacked, ".block-contact__intro")).toBeNull();
  });

  it("headingLevel sets the title, and the methods one below it, never past h6", () => {
    const el = render(Contact, { title: "T", headingLevel: 4, fields: [], methods: METHODS });
    expect(find(el, ".section-header__title")!.tagName).toBe("H4");
    expect(find(el, ".block-contact__method-title")!.tagName).toBe("H5");
    app!.unmount();
    const last = render(Contact, { title: "T", headingLevel: 6, fields: [], methods: METHODS });
    expect(find(last, ".block-contact__method-title")!.tagName).toBe("H6");
  });

  it("a caller's aria-label names the section in the title's place", () => {
    const el = render(Contact, { title: "T", fields: FIELDS, "aria-label": "Get in touch" });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Get in touch");
  });

  it("slots: actions in the heading, media in split only, captcha and note in the form", () => {
    const all = {
      actions: slot("actions"),
      media: slot("media"),
      captcha: slot("captcha"),
      note: slot("note"),
    };
    const el = render(Contact, { title: "T", fields: FIELDS, submitLabel: "Send" }, all);
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(find(el, ".block-contact__intro > .block-contact__media > .slot")!.dataset.slot).toBe(
      "media",
    );
    expect(classesOf(find(el, "form"))).toEqual([
      "block-contact__fields",
      "block-contact__captcha",
      "block-contact__submit",
      "block-contact__note text-default-body-small",
    ]);
    expect(find(el, ".block-contact__captcha > .slot")!.dataset.slot).toBe("captcha");
    expect(find(el, ".block-contact__note > .slot")!.dataset.slot).toBe("note");
    app!.unmount();
    const stacked = render(Contact, { title: "T", layout: "stacked", fields: FIELDS }, all);
    expect(find(stacked, ".block-contact__media")).toBeNull();
    app!.unmount();
    const none = render(Contact, { title: "T", fields: FIELDS });
    for (const name of ["section-header__actions", "media", "captcha", "note"]) {
      expect(find(none, `[class*="${name}"]`), name).toBeNull();
    }
  });

  it("renders a method's action with a `to` through linkAs", () => {
    const el = render(Contact, {
      fields: [],
      linkAs: RouterLink,
      methods: [{ title: "Sales", action: { label: "Book a call", to: "/sales" } }],
    });
    const link = find(el, ".block-contact__method-action > a")!;
    expect(link.getAttribute("href")).toBe("/app/sales");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("btn--link")).toBe(true);
  });

  it("draws each name once, and never a field named as the topics are", () => {
    const el = render(Contact, {
      fields: [...FIELDS, { name: "name", label: "Again" }, { name: "topic", label: "Topic" }],
      topics: TOPICS,
    });
    expect(
      [...el.querySelectorAll<HTMLElement>("[data-contact-field]")].map(
        (cell) => cell.dataset.contactField,
      ),
    ).toEqual(["name", "email", "message"]);
  });

  it("a select field is the library Select, with its options and placeholder", async () => {
    const onSubmit = vi.fn();
    const el = render(Contact, {
      fields: [
        {
          name: "size",
          label: "Team size",
          type: "select",
          required: true,
          placeholder: "Choose a size",
          options: [
            { value: "small", label: "1 to 20" },
            { value: "large", label: "More than 20" },
          ],
        },
      ],
      submitLabel: "Send",
      onContactSubmit: onSubmit,
    });
    const trigger = control(el, "size");
    expect(trigger.classList.contains("select-field__trigger")).toBe(true);
    expect(trigger.textContent).toContain("Choose a size");
    // Empty and required: its error, and focus on its trigger.
    await submit(el);
    expect(errorOf(el, "size")).toBe("This field is required.");
    expect(document.activeElement).toBe(trigger);
    const select = handedWhere((props) => Array.isArray(props.options));
    expect(select.modelValue).toBe("");
    select.onValueChange("large");
    await settle();
    expect(errorOf(el, "size")).toBeUndefined();
    expect(handedWhere((props) => Array.isArray(props.options)).modelValue).toBe("large");
    await submit(el);
    expect(onSubmit.mock.calls[0]![0].values).toEqual({ size: "large" });
  });

  it("topics: a SegmentedControl by position, named by the label, starting on the first", async () => {
    const onTopic = vi.fn();
    const onUpdate = vi.fn();
    const onSubmit = vi.fn();
    const el = render(Contact, {
      fields: [{ name: "name", label: "Name" }],
      topics: TOPICS,
      onTopicChange: onTopic,
      "onUpdate:topic": onUpdate,
      onContactSubmit: onSubmit,
    });
    expect(classesOf(find(el, "form"))).toEqual([
      "block-contact__topics",
      "block-contact__fields",
      "block-contact__submit",
    ]);
    expect(topics()["aria-label"] ?? topics().ariaLabel).toBe("What is this about?");
    expect(topics().items).toEqual([
      { value: "0", label: "Sales" },
      { value: "1", label: "Support" },
    ]);
    expect(topics().modelValue).toBe("0");
    // The chosen one again is not a change.
    topics().onValueChange("0");
    expect(onTopic).not.toHaveBeenCalled();
    topics().onValueChange("1");
    await settle();
    expect(onTopic.mock.calls).toEqual([["support"]]);
    expect(onUpdate.mock.calls).toEqual([["support"]]);
    expect(topics().modelValue).toBe("1");
    await submit(el);
    expect(onSubmit.mock.calls[0]![0].values).toEqual({ name: "", topic: "support" });
  });

  it("defaultTopic starts it, an unknown one falls back to the first, and no options draws none", () => {
    render(Contact, { fields: FIELDS, topics: TOPICS, defaultTopic: "support" });
    expect(topics().modelValue).toBe("1");
    app!.unmount();
    render(Contact, { fields: FIELDS, topics: TOPICS, defaultTopic: "billing" });
    expect(topics().modelValue).toBe("0");
    app!.unmount();
    const el = render(Contact, { fields: FIELDS, topics: { label: "About", options: [] } });
    expect(find(el, ".block-contact__topics")).toBeNull();
  });

  it("controlled: `topic` holds until the caller moves it, under the topics' own name", async () => {
    const topic = ref("sales");
    const onSubmit = vi.fn();
    const el = renderWith(() =>
      h(Contact, {
        fields: [],
        topics: { ...TOPICS, name: "about" },
        topic: topic.value,
        onContactSubmit: onSubmit,
      }),
    );
    expect(find(el, "form")).toBeNull();
    app!.unmount();
    const onTopic = vi.fn();
    const held = renderWith(() =>
      h(Contact, {
        fields: [{ name: "name", label: "Name" }],
        topics: { ...TOPICS, name: "about" },
        topic: topic.value,
        onTopicChange: onTopic,
        onContactSubmit: onSubmit,
      }),
    );
    topics().onValueChange("1");
    await settle();
    expect(onTopic.mock.calls).toEqual([["support"]]);
    expect(topics().modelValue).toBe("0");
    topic.value = "support";
    await settle();
    expect(topics().modelValue).toBe("1");
    await submit(held);
    expect(onSubmit.mock.calls[0]![0].values).toEqual({ name: "", about: "support" });
  });

  it("submitted empty: each error under its field, focus on the first, and no submission", async () => {
    const onSubmit = vi.fn();
    const el = render(Contact, { fields: FIELDS, submitLabel: "Send", onContactSubmit: onSubmit });
    const event = await submit(el);
    expect(event.defaultPrevented).toBe(true);
    expect(errorOf(el, "name")).toBe("This field is required.");
    expect(errorOf(el, "email")).toBe("This field is required.");
    expect(errorOf(el, "message")).toBeUndefined();
    expect(control(el, "name").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(control(el, "name"));
    expect(onSubmit).not.toHaveBeenCalled();
    // The error takes the help text's place, and leaves when the field changes.
    await type(control(el, "name"), "Vinny");
    expect(errorOf(el, "name")).toBeUndefined();
    expect(errorOf(el, "email")).toBe("This field is required.");
    await type(control(el, "email"), "vinny");
    await submit(el);
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");
    expect(document.activeElement).toBe(control(el, "email"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("messages replace the block's own words", async () => {
    const el = render(Contact, {
      fields: FIELDS,
      messages: { required: "Needed", email: "Not an address" },
    });
    await type(control(el, "email"), "x");
    await submit(el);
    expect(errorOf(el, "name")).toBe("Needed");
    expect(errorOf(el, "email")).toBe("Not an address");
  });

  it("submitted valid: the trimmed values, not trapped, and the time since it mounted", async () => {
    const onSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const el = render(Contact, {
      fields: [...FIELDS, { name: "plan", label: "Plan", defaultValue: "Team" }],
      onContactSubmit: onSubmit,
    });
    expect(control(el, "plan").value).toBe("Team");
    await fill(el);
    await submit(el);
    expect(onSubmit).toHaveBeenCalledOnce();
    const sent = onSubmit.mock.calls[0]![0];
    expect(sent.values).toEqual({
      name: "Vinny",
      email: "vinny@example.com",
      message: "",
      plan: "Team",
    });
    expect(sent.trapped).toBe(false);
    expect(Number.isInteger(sent.elapsedMs) && sent.elapsedMs >= 0).toBe(true);
    expect(find(el, ".field-error")).toBeNull();
  });

  it("honeypot: a hidden field no person reaches, reported as `trapped` when filled", async () => {
    const onSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const el = render(Contact, { fields: FIELDS, honeypot: "website", onContactSubmit: onSubmit });
    const trap = find(el, ".block-contact__trap")!;
    expect(trap.getAttribute("aria-hidden")).toBe("true");
    const input = find(trap, "input")! as HTMLInputElement;
    expect(input.getAttribute("name")).toBe("website");
    expect(input.getAttribute("tabindex")).toBe("-1");
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.getAttribute("type")).toBe("text");
    await fill(el);
    await submit(el);
    expect(onSubmit.mock.calls[0]![0].trapped).toBe(false);
    expect("website" in onSubmit.mock.calls[0]![0].values).toBe(false);
    input.value = "spam";
    await submit(el);
    expect(onSubmit.mock.calls[1]![0].trapped).toBe(true);
  });

  it("the caller's errors show until their field changes, and never block a submit", async () => {
    const errors = ref<Record<string, string>>({ email: "Already registered" });
    const onSubmit = vi.fn();
    const el = renderWith(() =>
      h(Contact, { fields: FIELDS, errors: errors.value, onContactSubmit: onSubmit }),
    );
    expect(errorOf(el, "email")).toBe("Already registered");
    await type(control(el, "name"), "Vinny");
    await type(control(el, "email"), "vinny@example.com");
    expect(errorOf(el, "email")).toBeUndefined();
    // The same errors in a new object are not news.
    errors.value = { email: "Already registered" };
    await settle();
    expect(errorOf(el, "email")).toBeUndefined();
    // Different ones are.
    errors.value = { email: "Blocked", name: "Too short" };
    await settle();
    expect(errorOf(el, "email")).toBe("Blocked");
    expect(errorOf(el, "name")).toBe("Too short");
    await submit(el);
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("submitting: every control disabled, the button loading, and a submit ignored", async () => {
    const onSubmit = vi.fn();
    const el = render(Contact, {
      fields: [
        ...FIELDS,
        { name: "size", label: "Size", type: "select", options: [{ value: "s", label: "S" }] },
      ],
      topics: TOPICS,
      status: "submitting",
      submitLabel: "Send",
      onContactSubmit: onSubmit,
    });
    for (const name of ["name", "email", "message", "size"]) {
      expect(control(el, name).disabled, name).toBe(true);
    }
    expect(topics().disabled).toBe(true);
    const button = find(el, ".block-contact__submit > button")!;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    await submit(el);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(find(el, ".field-error")).toBeNull();
  });

  it("becoming `success`: the Alert, the form reset, and focus on the message", async () => {
    const status = ref<"idle" | "success">("idle");
    const el = renderWith(() =>
      h(
        Contact,
        {
          fields: [...FIELDS, { name: "plan", label: "Plan", defaultValue: "Team" }],
          topics: TOPICS,
          defaultTopic: "support",
          honeypot: "website",
          status: status.value,
          successTitle: "Sent",
        },
        { "success-message": slot("sent") },
      ),
    );
    await fill(el);
    await type(control(el, "plan"), "Solo");
    topics().onValueChange("0");
    (find(el, ".block-contact__trap input") as HTMLInputElement).value = "x";
    await settle();
    status.value = "success";
    await settle();
    const alert = find(el, "form > .block-contact__alert")!;
    expect(el.querySelector("form")!.firstElementChild).toBe(alert);
    expect(alert.getAttribute("role")).toBe("status");
    expect(alert.getAttribute("tabindex")).toBe("-1");
    const inner = find(alert, ".alert")!;
    expect(inner.className).toContain("alert--success");
    expect(find(inner, ".alert__title")!.textContent).toBe("Sent");
    expect(find(inner, ".alert__message > .slot")!.dataset.slot).toBe("sent");
    expect(document.activeElement).toBe(alert);
    expect(control(el, "name").value).toBe("");
    expect(control(el, "email").value).toBe("");
    expect(control(el, "plan").value).toBe("Team");
    expect(topics().modelValue).toBe("1");
    expect((find(el, ".block-contact__trap input") as HTMLInputElement).value).toBe("");
  });

  it("mounted at `success`: the Alert, and focus left alone", () => {
    const el = render(Contact, { fields: FIELDS, status: "success", successTitle: "Sent" });
    expect(find(el, ".block-contact__alert .alert__title")!.textContent).toBe("Sent");
    expect(el.contains(document.activeElement)).toBe(false);
  });

  it("becoming `error`: the Alert with no role of its wrapper's, and what was typed kept", async () => {
    const status = ref<"idle" | "error">("idle");
    const el = renderWith(() =>
      h(
        Contact,
        { fields: FIELDS, status: status.value },
        { "error-message": slot("failed"), "success-message": slot("sent") },
      ),
    );
    await fill(el);
    const before = document.activeElement;
    status.value = "error";
    await settle();
    const alert = find(el, ".block-contact__alert")!;
    expect(alert.hasAttribute("role")).toBe(false);
    expect(find(alert, ".alert")!.className).toContain("alert--error");
    expect(find(alert, ".alert__title")).toBeNull();
    expect(find(alert, ".alert__message > .slot")!.dataset.slot).toBe("failed");
    expect(control(el, "name").value).toBe("  Vinny  ");
    expect(document.activeElement).toBe(before);
  });

  it("a status with neither a title nor a message shows no Alert", () => {
    const el = render(Contact, { fields: FIELDS, status: "success", errorTitle: "Failed" });
    expect(find(el, ".block-contact__alert")).toBeNull();
    app!.unmount();
    const error = render(
      Contact,
      { fields: FIELDS, status: "error", successTitle: "Sent" },
      { "success-message": slot("sent") },
    );
    expect(find(error, ".block-contact__alert")).toBeNull();
  });

  it("hydrates with a select, an Alert and every slot without a mismatch", async () => {
    const view = () =>
      createSSRApp({
        render: () =>
          h(
            Contact,
            {
              title: "T",
              fields: FIELDS,
              topics: TOPICS,
              methods: METHODS,
              status: "error",
              errorTitle: "Failed",
              honeypot: "website",
              submitLabel: "Send",
            },
            { media: slot("media"), note: slot("note"), "error-message": slot("failed") },
          ),
      });
    const { warn, error, html } = await hydrate(view);
    expect(html).toContain("block-contact__alert");
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

describe("ContactDialog", () => {
  const FIELDS: ContactField[] = [{ name: "name", label: "Name", required: true }];
  const popup = () => document.querySelector<HTMLElement>(".block-contact-dialog");
  const trigger = () => h("button", { type: "button", class: "opener" }, "Contact us");
  const base = { title: "Contact us", submitLabel: "Send", fields: FIELDS };

  it("closed: the trigger and nothing else, on the server too", async () => {
    const el = renderWith(() => h(ContactDialog, base, { trigger }));
    expect(el.querySelectorAll("*")).toHaveLength(1);
    const button = find(el, "button.opener")!;
    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(popup()).toBeNull();
    expect(document.querySelector("form")).toBeNull();
    const html = await renderToString(
      createSSRApp({ render: () => h(ContactDialog, base, { trigger }) }),
    );
    expect(html).toContain("opener");
    expect(html).not.toContain("block-contact");
    expect(html).not.toContain('role="dialog"');
  });

  it("without a trigger it renders nothing until the caller opens it", async () => {
    const open = ref(false);
    const el = renderWith(() => h(ContactDialog, { ...base, open: open.value }));
    expect(el.querySelectorAll("*")).toHaveLength(0);
    open.value = true;
    await settle();
    expect(popup()).not.toBeNull();
  });

  it("the trigger opens it: a dialog named by its title, holding the form", async () => {
    const onOpen = vi.fn();
    const onUpdate = vi.fn();
    const el = renderWith(() =>
      h(
        ContactDialog,
        {
          ...base,
          description: "We answer within a day.",
          class: "mine",
          onOpenChange: onOpen,
          "onUpdate:open": onUpdate,
        },
        { trigger, note: slot("note"), captcha: slot("captcha") },
      ),
    );
    find(el, "button.opener")!.click();
    await settle();
    expect(onOpen.mock.calls).toEqual([[true]]);
    expect(onUpdate.mock.calls).toEqual([[true]]);
    const dialog = popup()!;
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.className).toContain("dialog__popup--md");
    expect(dialog.className.split(" ").slice(-2)).toEqual(["block-contact-dialog", "mine"]);
    const heading = find(dialog, ".dialog__title")!;
    expect(heading.textContent).toBe("Contact us");
    expect(dialog.getAttribute("aria-labelledby")).toBe(heading.id);
    const header = find(dialog, ".block-contact-dialog__header")!;
    expect(classesOf(header)).toEqual([
      "dialog__title text-strong-heading-small",
      "dialog__description text-default-body-medium",
    ]);
    expect(find(header, ".dialog__description")!.textContent).toBe("We answer within a day.");
    expect(find(dialog, ".dialog__close")).not.toBeNull();
    const form = find(dialog, "form.block-contact__form")!;
    expect(header.nextElementSibling).toBe(form);
    expect(classesOf(form)).toEqual([
      "block-contact__fields",
      "block-contact__captcha",
      "block-contact__submit",
      "block-contact__note text-default-body-small",
    ]);
    expect(find(form, ".block-contact__submit > button")!.textContent).toBe("Send");
  });

  it("no description: the title alone", async () => {
    renderWith(() => h(ContactDialog, { ...base, defaultOpen: true }));
    await settle();
    expect(classesOf(find(popup()!, ".block-contact-dialog__header"))).toEqual([
      "dialog__title text-strong-heading-small",
    ]);
  });

  it("validates and submits as Contact does, and never closes itself", async () => {
    const onSubmit = vi.fn<(submission: BlockContactSubmission) => void>();
    const onOpen = vi.fn();
    const status = ref<"idle" | "success">("idle");
    renderWith(() =>
      h(ContactDialog, {
        ...base,
        defaultOpen: true,
        status: status.value,
        successTitle: "Sent",
        onContactSubmit: onSubmit,
        onOpenChange: onOpen,
      }),
    );
    await settle();
    const form = find(popup()!, "form")!;
    await submit(form);
    expect(find(form, ".field-error")!.textContent!.trim()).toBe("This field is required.");
    expect(onSubmit).not.toHaveBeenCalled();
    await type(find(form, "input.field__control")!, "Vinny");
    await submit(form);
    expect(onSubmit.mock.calls[0]![0].values).toEqual({ name: "Vinny" });
    status.value = "success";
    await settle();
    expect(popup()).not.toBeNull();
    expect(find(popup()!, ".block-contact__alert")!.getAttribute("role")).toBe("status");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("controlled: `open` holds until the caller moves it, and every opening is a fresh form", async () => {
    const open = ref(true);
    const onOpen = vi.fn();
    const el = renderWith(() =>
      h(ContactDialog, { ...base, open: open.value, onOpenChange: onOpen }, { trigger }),
    );
    await settle();
    await type(find(popup()!, "input.field__control")!, "Vinny");
    // Asked to close, and nothing answers.
    handedWhere((props) => "onOpenChange" in props && "open" in props).onOpenChange(false);
    await settle();
    expect(onOpen.mock.calls).toEqual([[false]]);
    expect(popup()).not.toBeNull();
    open.value = false;
    await settle();
    expect(popup()).toBeNull();
    expect(el.querySelectorAll("*")).toHaveLength(1);
    open.value = true;
    await settle();
    expect((find(popup()!, "input.field__control") as HTMLInputElement).value).toBe("");
  });

  it("topics emit from the dialog too", async () => {
    const onTopic = vi.fn();
    renderWith(() =>
      h(ContactDialog, {
        ...base,
        defaultOpen: true,
        topics: {
          label: "About",
          options: [
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ],
        },
        onTopicChange: onTopic,
      }),
    );
    await settle();
    handedWhere((props) => Array.isArray(props.items) && "onValueChange" in props).onValueChange(
      "1",
    );
    expect(onTopic.mock.calls).toEqual([["b"]]);
  });
});

describe("Locations", () => {
  const LOCATIONS: Location[] = [
    {
      id: "harbour",
      name: "Harbour office",
      address: ["12 Quay Street", "Lisbon"],
      details: [
        { label: "Hours", value: "9 to 5" },
        { label: "Phone", value: "+351 555 0100", href: "tel:+3515550100" },
      ],
      action: { label: "Get directions", href: "#harbour" },
    },
    { name: "Old town" },
    { id: "hill", name: "Hillside", address: [], details: [] },
  ];
  const places = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-location")];
  const buttons = (el: Element) => [
    ...el.querySelectorAll<HTMLButtonElement>(".block-location__select"),
  ];

  it("defaults: no map, so a grid of cards, each named by a heading under the title", () => {
    const el = render(Locations, { title: "Find us", locations: LOCATIONS });
    expect(el.className).toBe(
      `${SECTION} ${blockLocationsStyles({ layout: "split", mapPosition: "end", align: "start", map: false })}`,
    );
    expect(el.className).toContain(
      "block-locations--split block-locations--map-end block-locations--align-start block-locations--no-map",
    );
    expect(labelOf(el)!.textContent).toBe("Find us");
    expect(classesOf(find(el, ".block-locations__layout"))).toEqual([
      "section-header section-header--lg",
      "block-locations__body",
    ]);
    const list = find(el, ".block-locations__body > ul")!;
    expect(list.className).toMatch(/^block-grid .*block-grid--cols-3.* block-locations__list$/);
    expect(classesOf(find(el, ".block-locations__body"))).toHaveLength(1);
    const [first, second, third] = places(el);
    const card = find(first!, ":scope > .card")!;
    expect(card.className).toContain("card--padding-none");
    expect(card.className).toContain("block-location__card");
    expect(classesOf(find(card, ":scope > .block-location__body"))).toEqual([
      "block-location__name text-strong-heading-small",
      "block-location__address text-default-body-medium",
      expect.stringContaining("block-location__details"),
      "block-location__action",
    ]);
    const name = find(first!, ".block-location__name")!;
    expect(name.tagName).toBe("H3");
    expect(name.textContent).toBe("Harbour office");
    expect(find(name, "button")).toBeNull();
    const address = find(first!, "address")!;
    expect([...address.children].map((line) => [line.className, line.textContent])).toEqual([
      ["block-location__line", "12 Quay Street"],
      ["block-location__line", "Lisbon"],
    ]);
    const details = find(first!, "dl.block-location__details")!;
    expect(details.className).toContain("description-list--sm");
    expect([...details.querySelectorAll("dt")].map((term) => term.textContent)).toEqual([
      "Hours",
      "Phone",
    ]);
    const [hours, phone] = [...details.querySelectorAll("dd")];
    expect(hours!.innerHTML).toBe("9 to 5");
    const link = find(phone!, "a.block-location__detail-link")!;
    expect(link.getAttribute("href")).toBe("tel:+3515550100");
    expect(link.textContent).toBe("+351 555 0100");
    const action = find(first!, ".block-location__action > a")!;
    expect(action.getAttribute("href")).toBe("#harbour");
    expect(action.classList.contains("btn--link")).toBe(true);
    // Nothing but a name; and empty lists draw nothing.
    for (const bare of [second!, third!]) {
      expect(classesOf(find(bare, ".block-location__body"))).toEqual([
        "block-location__name text-strong-heading-small",
      ]);
    }
    expect(el.querySelector(".block-location--selected")).toBeNull();
  });

  it.each([
    [1, 2],
    [2, 2],
    [3, 3],
    [4, 2],
    [5, 3],
  ])("%i places lay out in %i columns", (count, columns) => {
    const el = render(Locations, {
      locations: Array.from({ length: count }, (_, i) => ({ name: `Place ${i}` })),
    });
    expect(find(el, "ul")!.className).toContain(`block-grid--cols-${columns}`);
  });

  it("a map: its frame after a list that is one column, named by mapLabel", () => {
    const el = render(Locations, { locations: LOCATIONS }, { map: slot("map") });
    expect(el.className).toContain("block-locations--with-map");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(classesOf(find(el, ".block-locations__body"))).toEqual([
      "block-locations__list",
      "block-locations__map",
    ]);
    const frame = find(el, ".block-locations__map")!;
    expect(frame.getAttribute("role")).toBe("group");
    expect(frame.getAttribute("aria-label")).toBe("Map");
    expect(find(frame, ":scope > .slot")!.dataset.slot).toBe("map");
    expect(find(el, ".block-location__name")!.tagName).toBe("H2");
    app!.unmount();
    const named = render(
      Locations,
      { locations: LOCATIONS, mapLabel: "Our offices" },
      { map: slot("map") },
    );
    expect(find(named, ".block-locations__map")!.getAttribute("aria-label")).toBe("Our offices");
  });

  it("the frame comes first when stacked, or with mapPosition start", () => {
    const stacked = render(
      Locations,
      { locations: LOCATIONS, layout: "stacked" },
      { map: slot("map") },
    );
    expect(stacked.className).toContain("block-locations--stacked block-locations--map-end");
    expect(classesOf(find(stacked, ".block-locations__body"))).toEqual([
      "block-locations__map",
      expect.stringMatching(/^block-grid .* block-locations__list$/),
    ]);
    app!.unmount();
    const start = render(
      Locations,
      { locations: LOCATIONS, mapPosition: "start" },
      { map: slot("map") },
    );
    expect(start.className).toContain("block-locations--map-start");
    expect(classesOf(find(start, ".block-locations__body"))).toEqual([
      "block-locations__map",
      "block-locations__list",
    ]);
  });

  it("align, headingLevel, the actions slot and a caller's aria-label", () => {
    const el = render(
      Locations,
      {
        title: "T",
        locations: LOCATIONS,
        align: "center",
        headingLevel: 6,
        "aria-label": "Offices",
      },
      { actions: slot("actions") },
    );
    expect(el.className).toContain("block-locations--align-center");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(find(el, ".section-header__title")!.tagName).toBe("H6");
    expect(find(el, ".block-location__name")!.tagName).toBe("H6");
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    app!.unmount();
    const bare = render(Locations, { title: "T", locations: LOCATIONS });
    expect(find(bare, ".section-header__actions")).toBeNull();
  });

  it("selectable: each name a toggle button, and a press selects it and says so every time", async () => {
    const onActivate = vi.fn();
    const onUpdate = vi.fn();
    const el = render(Locations, {
      title: "T",
      locations: LOCATIONS,
      selectable: true,
      onLocationActivate: onActivate,
      "onUpdate:selected": onUpdate,
    });
    const all = buttons(el);
    expect(all).toHaveLength(3);
    for (const button of all) {
      expect(button.getAttribute("type")).toBe("button");
      expect(button.getAttribute("aria-pressed")).toBe("false");
      expect(button.parentElement!.tagName).toBe("H3");
    }
    expect(all[0]!.textContent!.trim()).toBe("Harbour office");
    all[1]!.click();
    await settle();
    // A place without an id goes by its name.
    expect(onActivate.mock.calls).toEqual([["Old town"]]);
    expect(onUpdate.mock.calls).toEqual([["Old town"]]);
    expect(buttons(el).map((button) => button.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(places(el).map((place) => place.classList.contains("block-location--selected"))).toEqual(
      [false, true, false],
    );
    // No toggling off: pressed again it stays, and still says so.
    buttons(el)[1]!.click();
    await settle();
    expect(onActivate.mock.calls).toEqual([["Old town"], ["Old town"]]);
    expect(buttons(el)[1]!.getAttribute("aria-pressed")).toBe("true");
    buttons(el)[0]!.click();
    await settle();
    expect(onActivate.mock.calls.at(-1)).toEqual(["harbour"]);
    expect(places(el)[0]!.classList.contains("block-location--selected")).toBe(true);
  });

  it("defaultSelected starts it; a key no place has selects nothing", () => {
    const el = render(Locations, {
      locations: LOCATIONS,
      selectable: true,
      defaultSelected: "hill",
    });
    expect(buttons(el).map((button) => button.getAttribute("aria-pressed"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    app!.unmount();
    const unknown = render(Locations, {
      locations: LOCATIONS,
      selectable: true,
      defaultSelected: "nowhere",
    });
    expect(unknown.querySelector(".block-location--selected")).toBeNull();
    expect(unknown.querySelector('[aria-pressed="true"]')).toBeNull();
  });

  it("controlled: `selected` holds until the caller moves it, and null selects nothing", async () => {
    const selected = ref<string | null>("harbour");
    const onActivate = vi.fn();
    const el = renderWith(() =>
      h(Locations, {
        locations: LOCATIONS,
        selectable: true,
        selected: selected.value,
        defaultSelected: "hill",
        onLocationActivate: onActivate,
      }),
    );
    const pressed = () => buttons(el).map((button) => button.getAttribute("aria-pressed"));
    expect(pressed()).toEqual(["true", "false", "false"]);
    buttons(el)[2]!.click();
    await settle();
    expect(onActivate.mock.calls).toEqual([["hill"]]);
    expect(pressed()).toEqual(["true", "false", "false"]);
    selected.value = "hill";
    await settle();
    expect(pressed()).toEqual(["false", "false", "true"]);
    selected.value = null;
    await settle();
    expect(pressed()).toEqual(["false", "false", "false"]);
  });

  it("not selectable: no buttons, and `selected` marks nothing", () => {
    const el = render(Locations, {
      locations: LOCATIONS,
      selected: "harbour",
      defaultSelected: "hill",
    });
    expect(buttons(el)).toHaveLength(0);
    expect(el.querySelector(".block-location--selected")).toBeNull();
  });

  it("renders a place's action with a `to` through linkAs; a detail's link stays a plain anchor", () => {
    const el = render(Locations, {
      linkAs: RouterLink,
      locations: [
        {
          name: "Harbour",
          details: [{ label: "Phone", value: "0100", href: "tel:0100" }],
          action: { label: "Directions", to: "/harbour" },
        },
      ],
    });
    const link = find(el, ".block-location__action > a")!;
    expect(link.getAttribute("href")).toBe("/app/harbour");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(find(el, "a.block-location__detail-link")!.className).toBe(
      "block-location__detail-link",
    );
  });
});

describe("Wizard", () => {
  const STEPS: WizardStep[] = [
    { id: "account", title: "Account", description: "Who you are." },
    { id: "profile", title: "Profile", optional: true },
    { id: "review", title: "Review" },
  ];
  const LABELS = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Create account" };
  const content = ({ step, index }: { step: WizardStep; index: number }) =>
    h("div", { class: "slot", "data-slot": step.id, "data-index": index }, step.title);
  const triggers = (el: Element) => [...el.querySelectorAll<HTMLElement>(".steps__trigger")];
  const disabled = (el: Element) =>
    triggers(el).map((trigger) => trigger.getAttribute("aria-disabled"));
  const buttons = (el: Element) => [
    ...el.querySelectorAll<HTMLButtonElement>(".block-wizard__buttons > button"),
  ];
  const stepTitle = (el: Element) => find(el, ".block-wizard__step-title")!;
  const status = (el: Element) => find(el, ".block-wizard__status")!;
  const indicator = () => handedWhere((props) => Array.isArray(props.steps) && "step" in props);

  // #221: without the slot each step's own `content` is drawn, as React draws it.
  it("draws each step's own `content` without #step-content: text, a component or a VNode", () => {
    const Fields = defineComponent({ render: () => h("input", { name: "name" }) });
    const steps: WizardStep[] = [
      { id: "account", title: "Account", content: "Account fields" },
      { id: "profile", title: "Profile", content: Fields },
      { id: "review", title: "Review", content: h("p", "Check it") },
    ];
    const bodies = steps.map((step) => {
      const el = render(Wizard, { steps, defaultStep: step.id, ...LABELS });
      const body = find(el, ".block-wizard__content")!.innerHTML.replace(/<!--[\s\S]*?-->/g, "");
      app!.unmount();
      host!.remove();
      return body;
    });
    expect(bodies).toEqual(["Account fields", '<input name="name">', "<p>Check it</p>"]);
  });

  it("defaults: stacked, linear, on the first step, with the steps ahead marked once mounted", async () => {
    const el = render(
      Wizard,
      { title: "Sign up", steps: STEPS, ...LABELS },
      { "step-content": content },
    );
    await settle();
    expect(el.className).toBe(
      `${SECTION} ${blockWizardStyles({ layout: "stacked", align: "start", linear: true })}`,
    );
    expect(el.className).toContain(
      "block-wizard--stacked block-wizard--align-start block-wizard--linear",
    );
    expect(labelOf(el)!.textContent).toBe("Sign up");
    expect(classesOf(find(el, ".block-wizard__layout"))).toEqual([
      "section-header section-header--lg",
      "block-wizard__body",
    ]);
    expect(classesOf(find(el, ".block-wizard__body"))).toEqual([
      "block-wizard__steps",
      "block-wizard__form",
      "block-wizard__status",
    ]);
    // The library Steps, controlled, with no panels and never its own `linear`.
    expect(indicator().steps).toEqual([
      { title: "Account", description: undefined },
      { title: "Profile", description: "Optional" },
      { title: "Review", description: undefined },
    ]);
    expect(indicator().step).toBe(0);
    expect(indicator().showContent).toBe(false);
    expect(indicator().linear).toBeUndefined();
    expect(indicator().orientation).toBeUndefined();
    expect(find(el, ".block-wizard__steps > .steps")!.className).toContain("steps--horizontal");
    expect(find(el, ".steps__content")).toBeNull();
    expect([...el.querySelectorAll(".steps__description")].map((d) => d.textContent)).toEqual([
      "Optional",
    ]);
    expect(disabled(el)).toEqual([null, "true", "true"]);

    const form = find(el, "form.block-wizard__form")!;
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(classesOf(form)).toEqual([
      "block-wizard__step",
      "block-wizard__content",
      "block-wizard__footer",
    ]);
    const title = stepTitle(el);
    expect(title.tagName).toBe("H3");
    expect(title.className).toBe("block-wizard__step-title text-strong-heading-small");
    expect(title.getAttribute("tabindex")).toBe("-1");
    expect(title.textContent).toBe("Account");
    expect(find(el, ".block-wizard__step-description")!.textContent!.trim()).toBe("Who you are.");
    const shown = find(el, ".block-wizard__content > .slot")!;
    expect(shown.dataset.slot).toBe("account");
    expect(shown.dataset.index).toBe("0");
    expect(el.querySelectorAll(".block-wizard__content .slot")).toHaveLength(1);
    expect(classesOf(find(el, ".block-wizard__footer"))).toEqual(["block-wizard__buttons"]);
    const [forward, ...rest] = buttons(el);
    expect(rest).toHaveLength(0);
    expect(forward!.getAttribute("type")).toBe("submit");
    expect(forward!.className).toContain("btn--primary");
    expect(forward!.className).toContain("btn--md");
    expect(forward!.textContent).toBe("Continue");
    expect(status(el).getAttribute("role")).toBe("status");
    expect(status(el).textContent).toBe("");
    expect(el.contains(document.activeElement)).toBe(false);
  });

  it("forwards and back: the step, its announcement, focus on its title, and the marks", async () => {
    const onStep = vi.fn();
    const onUpdate = vi.fn();
    const onComplete = vi.fn();
    const el = render(
      Wizard,
      {
        title: "T",
        steps: STEPS,
        ...LABELS,
        onStepChange: onStep,
        "onUpdate:step": onUpdate,
        onWizardComplete: onComplete,
      },
      { "step-content": content },
    );
    const first = find(el, ".block-wizard__content")!;
    const heading = stepTitle(el);
    const event = await submit(el);
    expect(event.defaultPrevented).toBe(true);
    expect(onStep.mock.calls).toEqual([["profile"]]);
    expect(onUpdate.mock.calls).toEqual([["profile"]]);
    expect(stepTitle(el).textContent).toBe("Profile");
    // The same heading, refocused; the content, a new element.
    expect(stepTitle(el)).toBe(heading);
    expect(document.activeElement).toBe(heading);
    expect(find(el, ".block-wizard__content")).not.toBe(first);
    expect(find(el, ".block-wizard__content > .slot")!.dataset.slot).toBe("profile");
    expect(find(el, ".block-wizard__content > .slot")!.dataset.index).toBe("1");
    expect(find(el, ".block-wizard__step-description")).toBeNull();
    expect(status(el).textContent).toBe("Step 2 of 3: Profile");
    expect(indicator().step).toBe(1);
    expect(disabled(el)).toEqual([null, null, "true"]);
    const [back, forward] = buttons(el);
    expect(back!.getAttribute("type")).toBe("button");
    expect(back!.className).toContain("btn--secondary");
    expect(back!.textContent).toBe("Back");
    expect(back!.disabled).toBe(false);
    expect(forward!.textContent).toBe("Continue");

    await submit(el);
    expect(buttons(el)[1]!.textContent).toBe("Create account");
    expect(status(el).textContent).toBe("Step 3 of 3: Review");
    expect(disabled(el)).toEqual([null, null, null]);
    // The last step completes, and never moves.
    await submit(el);
    expect(onComplete).toHaveBeenCalledOnce();
    expect(onStep.mock.calls).toEqual([["profile"], ["review"]]);
    expect(stepTitle(el).textContent).toBe("Review");

    buttons(el)[0]!.click();
    await settle();
    expect(onStep.mock.calls.at(-1)).toEqual(["profile"]);
    expect(status(el).textContent).toBe("Step 2 of 3: Profile");
    expect(disabled(el)).toEqual([null, null, "true"]);
  });

  it("a linear wizard's indicator goes back, and a press on a step ahead does nothing", async () => {
    const onStep = vi.fn();
    const validateStep = vi.fn(() => true);
    const el = render(Wizard, {
      steps: STEPS,
      ...LABELS,
      defaultStep: "profile",
      validateStep,
      onStepChange: onStep,
    });
    await settle();
    expect(stepTitle(el).textContent).toBe("Profile");
    expect(disabled(el)).toEqual([null, null, "true"]);
    triggers(el)[2]!.click();
    indicator().onStepChange(2);
    indicator().onStepChange(1);
    indicator().onStepChange(7);
    await settle();
    expect(onStep).not.toHaveBeenCalled();
    expect(validateStep).not.toHaveBeenCalled();
    expect(stepTitle(el).textContent).toBe("Profile");
    // Back at once, without asking.
    indicator().onStepChange(0);
    await settle();
    expect(onStep.mock.calls).toEqual([["account"]]);
    expect(validateStep).not.toHaveBeenCalled();
    expect(stepTitle(el).textContent).toBe("Account");
  });

  it("linear false: no class, no marks, and a jump ahead asks about the current step first", async () => {
    const answers = { value: false };
    const validateStep = vi.fn(() => answers.value);
    const el = render(Wizard, { steps: STEPS, ...LABELS, linear: false, validateStep });
    await settle();
    expect(el.className).not.toContain("block-wizard--linear");
    expect(disabled(el)).toEqual([null, null, null]);
    indicator().onStepChange(2);
    await settle();
    expect(validateStep.mock.calls).toEqual([["account", "next"]]);
    expect(stepTitle(el).textContent).toBe("Account");
    answers.value = true;
    indicator().onStepChange(2);
    await settle();
    expect(stepTitle(el).textContent).toBe("Review");
    expect(disabled(el)).toEqual([null, null, null]);
  });

  it("validateStep: false stays, and it is asked `next`, then `complete` on the last step", async () => {
    const answers = { value: false };
    const validateStep = vi.fn(() => answers.value);
    const onStep = vi.fn();
    const onComplete = vi.fn();
    const el = render(Wizard, {
      steps: STEPS.slice(0, 2),
      ...LABELS,
      validateStep,
      onStepChange: onStep,
      onWizardComplete: onComplete,
    });
    await submit(el);
    expect(validateStep.mock.calls).toEqual([["account", "next"]]);
    expect(onStep).not.toHaveBeenCalled();
    expect(status(el).textContent).toBe("");
    answers.value = true;
    await submit(el);
    expect(stepTitle(el).textContent).toBe("Profile");
    answers.value = false;
    await submit(el);
    expect(validateStep.mock.calls.at(-1)).toEqual(["profile", "complete"]);
    expect(onComplete).not.toHaveBeenCalled();
    // Going back never asks.
    const asked = validateStep.mock.calls.length;
    buttons(el)[0]!.click();
    await settle();
    expect(validateStep).toHaveBeenCalledTimes(asked);
    expect(stepTitle(el).textContent).toBe("Account");
  });

  it("a pending answer: the forward button loading, Back disabled, and everything held", async () => {
    let answer!: (ok: boolean) => void;
    const validateStep = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const onStep = vi.fn();
    const el = render(Wizard, {
      steps: STEPS,
      ...LABELS,
      defaultStep: "profile",
      validateStep,
      onStepChange: onStep,
    });
    await submit(el);
    const [back, forward] = buttons(el);
    expect(forward!.getAttribute("aria-busy")).toBe("true");
    expect(forward!.getAttribute("aria-disabled")).toBe("true");
    expect(back!.disabled).toBe(true);
    await submit(el);
    indicator().onStepChange(0);
    back!.click();
    await settle();
    expect(validateStep).toHaveBeenCalledOnce();
    expect(onStep).not.toHaveBeenCalled();
    answer(true);
    await settle();
    expect(onStep.mock.calls).toEqual([["review"]]);
    expect(buttons(el)[1]!.hasAttribute("aria-busy")).toBe(false);
    expect(buttons(el)[0]!.disabled).toBe(false);
  });

  it("a promise that rejects, or answers false, stays", async () => {
    const answers: Promise<boolean>[] = [
      Promise.reject(new Error("offline")),
      Promise.resolve(false),
    ];
    const onStep = vi.fn();
    const el = render(Wizard, {
      steps: STEPS,
      ...LABELS,
      validateStep: () => answers.shift()!,
      onStepChange: onStep,
    });
    await submit(el);
    await submit(el);
    expect(onStep).not.toHaveBeenCalled();
    expect(buttons(el)[0]!.hasAttribute("aria-busy")).toBe(false);
  });

  it("a late answer about a step the caller has since left moves nothing", async () => {
    let answer!: (ok: boolean) => void;
    const step = ref("account");
    const onStep = vi.fn();
    const el = renderWith(() =>
      h(Wizard, {
        steps: STEPS,
        ...LABELS,
        step: step.value,
        validateStep: () => new Promise<boolean>((resolve) => (answer = resolve)),
        onStepChange: onStep,
      }),
    );
    await submit(el);
    step.value = "review";
    await settle();
    answer(true);
    await settle();
    expect(onStep).not.toHaveBeenCalled();
    expect(stepTitle(el).textContent).toBe("Review");
    // Unmounted before it answers: nothing to do, and nothing thrown.
    await submit(el);
    app!.unmount();
    app = undefined;
    answer(true);
    await settle();
  });

  it("controlled: `step` holds until the caller moves it, which is announced too", async () => {
    const step = ref("account");
    const onStep = vi.fn();
    const el = renderWith(() =>
      h(Wizard, {
        steps: STEPS,
        ...LABELS,
        step: step.value,
        defaultStep: "review",
        onStepChange: onStep,
      }),
    );
    await submit(el);
    expect(onStep.mock.calls).toEqual([["profile"]]);
    expect(stepTitle(el).textContent).toBe("Account");
    expect(status(el).textContent).toBe("");
    step.value = "review";
    await settle();
    expect(stepTitle(el).textContent).toBe("Review");
    expect(status(el).textContent).toBe("Step 3 of 3: Review");
    expect(document.activeElement).toBe(stepTitle(el));
    expect(disabled(el)).toEqual([null, null, null]);
  });

  it("completing: the forward button loading, and the wizard held still", async () => {
    const onComplete = vi.fn();
    const onStep = vi.fn();
    const el = render(Wizard, {
      steps: STEPS,
      ...LABELS,
      defaultStep: "review",
      completing: true,
      onWizardComplete: onComplete,
      onStepChange: onStep,
    });
    const [back, forward] = buttons(el);
    expect(forward!.getAttribute("aria-busy")).toBe("true");
    expect(back!.disabled).toBe(true);
    await submit(el);
    indicator().onStepChange(0);
    await settle();
    expect(onComplete).not.toHaveBeenCalled();
    expect(onStep).not.toHaveBeenCalled();
  });

  it("defaultStep starts it; an id it doesn't have shows the first step; no steps, no body", () => {
    const el = render(Wizard, { steps: STEPS, ...LABELS, defaultStep: "review" });
    expect(stepTitle(el).textContent).toBe("Review");
    expect(buttons(el).map((button) => button.textContent)).toEqual(["Back", "Create account"]);
    app!.unmount();
    const unknown = render(Wizard, { steps: STEPS, ...LABELS, step: "billing" });
    expect(stepTitle(unknown).textContent).toBe("Account");
    app!.unmount();
    const empty = render(Wizard, { title: "T", steps: [], ...LABELS });
    expect(classesOf(find(empty, ".block-wizard__layout"))).toEqual([
      "section-header section-header--lg",
    ]);
    app!.unmount();
    const single = render(Wizard, { steps: STEPS.slice(0, 1), ...LABELS });
    expect(buttons(single).map((button) => button.textContent)).toEqual(["Create account"]);
  });

  it("layout, align, headingLevel, and the labels", async () => {
    const el = render(Wizard, {
      title: "T",
      steps: STEPS,
      ...LABELS,
      layout: "sidebar",
      align: "center",
      headingLevel: 6,
      stepLabel: "{current}/{total}",
      optionalLabel: "If you like",
    });
    expect(el.className).toContain("block-wizard--sidebar block-wizard--align-center");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(stepTitle(el).tagName).toBe("H6");
    expect(find(el, ".steps__description")!.textContent).toBe("If you like");
    // The stylesheet turns the list; the indicator stays horizontal.
    expect(find(el, ".steps")!.className).toContain("steps--horizontal");
    await submit(el);
    expect(status(el).textContent).toBe("2/3: Profile");
  });

  it("without a title the step's heading is at the section's level, and nothing names the section", () => {
    const el = render(Wizard, { steps: STEPS, ...LABELS, headingLevel: 3 });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".section-header")).toBeNull();
    expect(stepTitle(el).tagName).toBe("H3");
    app!.unmount();
    const named = render(Wizard, {
      title: "T",
      steps: STEPS,
      ...LABELS,
      "aria-labelledby": "mine",
    });
    expect(named.getAttribute("aria-labelledby")).toBe("mine");
  });

  it("slots: actions in the heading and footer beside the buttons, or neither", () => {
    const el = render(
      Wizard,
      { title: "T", steps: STEPS, ...LABELS },
      { actions: slot("actions"), footer: slot("footer") },
    );
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-wizard__footer"))).toEqual([
      "block-wizard__extra",
      "block-wizard__buttons",
    ]);
    expect(find(el, ".block-wizard__extra > .slot")!.dataset.slot).toBe("footer");
    app!.unmount();
    const bare = render(Wizard, { title: "T", steps: STEPS, ...LABELS });
    expect(find(bare, ".section-header__actions")).toBeNull();
    expect(find(bare, ".block-wizard__extra")).toBeNull();
    expect(find(bare, ".block-wizard__content")!.innerHTML).toBe("");
  });

  it("the server renders no marks and an empty live region, and hydrates without a mismatch", async () => {
    const view = () =>
      createSSRApp({
        render: () =>
          h(
            Wizard,
            { title: "T", steps: STEPS, ...LABELS },
            { "step-content": content, footer: slot("footer") },
          ),
      });
    const { html, warn, error, host: root } = await hydrate(view);
    expect(html).not.toContain("aria-disabled");
    expect(html).toContain('<p class="block-wizard__status" role="status"></p>');
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(disabled(root)).toEqual([null, "true", "true"]);
    expect(root.contains(document.activeElement)).toBe(false);
  });
});

describe("CookieConsent", () => {
  const CATEGORIES: ConsentCategory[] = [
    { id: "necessary", label: "Necessary", description: "The site needs them.", required: true },
    { id: "analytics", label: "Analytics", description: "How the site is used." },
    { id: "marketing", label: "Marketing" },
  ];
  const LABELS = {
    acceptLabel: "Accept all",
    rejectLabel: "Reject all",
    customizeLabel: "Customize",
    saveLabel: "Save choices",
    preferencesTitle: "Cookie preferences",
  };
  const message = slot("message");
  const block = (el: Element) => find(el, ".block-cookie-consent");
  const choices = (root: Element) => [
    ...root.querySelectorAll<HTMLButtonElement>(".block-cookie-consent__choices > button"),
  ];
  const more = (root: Element) => find(root, ".block-cookie-consent__more");
  const preferences = () =>
    document.querySelector<HTMLElement>(".block-cookie-consent__preferences");
  const dialog = () => document.querySelector<HTMLElement>(".block-cookie-consent__dialog");
  const toggles = () => handedAll((props) => "onCheckedChange" in props && "label" in props);
  /** Every component handed props `match` accepts, in document order. */
  function handedAll(match: (props: Record<string, any>) => boolean): Record<string, any>[] {
    const out: Record<string, any>[] = [];
    const walk = (vnode: any) => {
      if (!vnode || typeof vnode !== "object") return;
      if (vnode.component && vnode.props && match(camelKeys(vnode.props))) {
        out.push(camelKeys(vnode.props));
        return;
      }
      if (vnode.component) return walk(vnode.component.subTree);
      if (Array.isArray(vnode.children)) vnode.children.forEach(walk);
    };
    walk(app!._instance!.subTree);
    return out;
  }
  const spies = () => ({
    onConsentSave: vi.fn(),
    onConsentChange: vi.fn(),
    "onUpdate:consent": vi.fn(),
    onOpenChange: vi.fn(),
    "onUpdate:open": vi.fn(),
  });

  it("defaults: a banner, a region named Cookie consent, reject and accept the same Button", () => {
    const root = renderWith(() =>
      h(CookieConsent, { title: "Cookies", categories: CATEGORIES, ...LABELS }, { message }),
    );
    const el = block(root)!;
    expect(root.firstElementChild).toBe(el);
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe("block-cookie-consent block-cookie-consent--banner");
    expect(el.getAttribute("role")).toBe("region");
    expect(el.getAttribute("aria-label")).toBe("Cookie consent");
    expect(classesOf(el)).toEqual(["block-cookie-consent__panel"]);
    expect(classesOf(find(el, ".block-cookie-consent__layout"))).toEqual([
      "block-cookie-consent__text",
      "block-cookie-consent__actions",
    ]);
    const title = find(el, ".block-cookie-consent__title")!;
    expect(title.tagName).toBe("P");
    expect(title.className).toBe("block-cookie-consent__title text-strong-body-large");
    expect(title.textContent!.trim()).toBe("Cookies");
    const text = find(el, "div.block-cookie-consent__message")!;
    expect(text.className).toBe("block-cookie-consent__message text-default-body-medium");
    expect(find(text, ":scope > .slot")!.dataset.slot).toBe("message");
    const customize = more(el)!;
    expect(customize.tagName).toBe("BUTTON");
    expect(customize.className).toContain("btn--tertiary");
    expect(customize.getAttribute("aria-haspopup")).toBe("dialog");
    expect(customize.textContent).toBe("Customize");
    expect(customize.nextElementSibling!.className).toBe("block-cookie-consent__choices");
    const [reject, accept] = choices(el);
    expect(reject!.textContent).toBe("Reject all");
    expect(accept!.textContent).toBe("Accept all");
    expect(reject!.className).toBe(accept!.className);
    expect(reject!.className).toContain("btn--primary");
    expect(reject!.className).toContain("btn--md");
    expect(preferences()).toBeNull();
    expect(el.querySelector(".switch")).toBeNull();
  });

  it("no title, no customize label, or nothing optional: no title, no customize button", () => {
    const root = renderWith(() =>
      h(
        CookieConsent,
        { categories: CATEGORIES, ...LABELS, customizeLabel: undefined },
        { message },
      ),
    );
    expect(find(root, ".block-cookie-consent__title")).toBeNull();
    expect(more(root)).toBeNull();
    app!.unmount();
    const required = renderWith(() =>
      h(CookieConsent, { categories: CATEGORIES.slice(0, 1), ...LABELS }, { message }),
    );
    expect(more(required)).toBeNull();
    expect(choices(required)).toHaveLength(2);
    app!.unmount();
    const none = renderWith(() => h(CookieConsent, { categories: [], ...LABELS }, { message }));
    expect(more(none)).toBeNull();
  });

  it("regionLabel names the region, unless the caller does; `as`, class and attributes land on it", () => {
    const root = renderWith(() =>
      h(CookieConsent, { categories: [], ...LABELS, regionLabel: "Cookies" }, { message }),
    );
    expect(block(root)!.getAttribute("aria-label")).toBe("Cookies");
    app!.unmount();
    const named = renderWith(() =>
      h(
        CookieConsent,
        {
          categories: [],
          ...LABELS,
          as: "aside",
          class: "mine",
          id: "consent",
          role: "note",
          "aria-label": "Your privacy",
        },
        { message },
      ),
    );
    const el = block(named)!;
    expect(el.tagName).toBe("ASIDE");
    expect(el.className).toBe("block-cookie-consent block-cookie-consent--banner mine");
    expect(el.id).toBe("consent");
    expect(el.getAttribute("aria-label")).toBe("Your privacy");
    // The block's own role wins.
    expect(el.getAttribute("role")).toBe("region");
    app!.unmount();
    const labelled = renderWith(() =>
      h(CookieConsent, { categories: [], ...LABELS, "aria-labelledby": "heading" }, { message }),
    );
    expect(block(labelled)!.hasAttribute("aria-label")).toBe(false);
  });

  it("accept: every category on, the switches moved, and the block closed", async () => {
    const on = spies();
    const root = renderWith(() =>
      h(CookieConsent, { categories: CATEGORIES, ...LABELS, ...on }, { message }),
    );
    choices(root)[1]!.click();
    await settle();
    const all = { necessary: true, analytics: true, marketing: true };
    expect(on.onConsentSave.mock.calls).toEqual([[all, "accept"]]);
    expect(on.onConsentChange.mock.calls).toEqual([[all]]);
    expect(on["onUpdate:consent"].mock.calls).toEqual([[all]]);
    expect(on.onOpenChange.mock.calls).toEqual([[false]]);
    expect(on["onUpdate:open"].mock.calls).toEqual([[false]]);
    expect(root.querySelectorAll("*")).toHaveLength(0);
  });

  it("reject: the required on and the rest off, which is no change from where a visitor starts", async () => {
    const on = spies();
    const root = renderWith(() =>
      h(CookieConsent, { categories: CATEGORIES, ...LABELS, ...on }, { message }),
    );
    choices(root)[0]!.click();
    await settle();
    expect(on.onConsentSave.mock.calls).toEqual([
      [{ necessary: true, analytics: false, marketing: false }, "reject"],
    ]);
    expect(on.onConsentChange).not.toHaveBeenCalled();
    expect(on.onOpenChange.mock.calls).toEqual([[false]]);
    expect(block(root)).toBeNull();
  });

  it("customize opens the switches: required ones on and disabled, each with what it is for", async () => {
    const on = spies();
    const root = renderWith(() =>
      h(
        CookieConsent,
        {
          categories: CATEGORIES,
          ...LABELS,
          defaultConsent: { marketing: true, other: true },
          ...on,
        },
        { message },
      ),
    );
    more(root)!.click();
    await settle();
    const popup = preferences()!;
    expect(popup.getAttribute("role")).toBe("dialog");
    expect(popup.className).toContain("block-cookie-consent__dialog");
    expect(popup.hasAttribute("aria-label")).toBe(false);
    const heading = find(popup, ".dialog__title")!;
    expect(heading.textContent).toBe("Cookie preferences");
    expect(popup.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(find(popup, ".dialog__close")).not.toBeNull();
    expect(classesOf(popup).slice(1)).toEqual([
      "dialog__title text-strong-heading-small",
      "block-cookie-consent__categories",
      expect.stringContaining("block-cookie-consent__actions"),
    ]);
    const rows = [...popup.querySelectorAll<HTMLElement>(".block-cookie-consent__category")];
    expect(rows).toHaveLength(3);
    expect(find(rows[0]!, ".switch__label")!.textContent!.trim()).toBe("Necessary");
    const about = find(rows[0]!, "p")!;
    expect(about.className).toBe(
      "block-cookie-consent__category-description text-default-body-small",
    );
    expect(about.textContent!.trim()).toBe("The site needs them.");
    expect(find(rows[2]!, "p")).toBeNull();
    expect(toggles().map((props) => [props.label, props.checked, props.disabled])).toEqual([
      ["Necessary", true, true],
      ["Analytics", false, false],
      ["Marketing", true, false],
    ]);
    const footer = find(popup, ".dialog__footer.block-cookie-consent__actions")!;
    const save = find(footer, "button")!;
    expect(save.textContent).toBe("Save choices");
    expect(save.className).toContain("btn--primary");

    // A switch: every category's choice, required ones true, unknown ids dropped.
    toggles()[1]!.onCheckedChange(true);
    await settle();
    const flipped = { necessary: true, analytics: true, marketing: true };
    expect(on.onConsentChange.mock.calls).toEqual([[flipped]]);
    expect(toggles()[1]!.checked).toBe(true);
    // A required one can't be turned off.
    toggles()[0]!.onCheckedChange(false);
    await settle();
    expect(on.onConsentChange.mock.calls.at(-1)).toEqual([flipped]);
    toggles()[2]!.onCheckedChange(false);
    await settle();
    save.click();
    await settle();
    const saved = { necessary: true, analytics: true, marketing: false };
    expect(on.onConsentSave.mock.calls).toEqual([[saved, "save"]]);
    // Nothing changed by saving, so no further change is reported.
    expect(on.onConsentChange).toHaveBeenCalledTimes(3);
    expect(on.onOpenChange.mock.calls).toEqual([[false]]);
    expect(preferences()).toBeNull();
    expect(block(root)).toBeNull();
  });

  it("the preferences closed without saving: the banner stays, what was flipped is kept, focus returns", async () => {
    const on = spies();
    const root = renderWith(() =>
      h(
        CookieConsent,
        { categories: CATEGORIES, ...LABELS, preferencesTitle: undefined, ...on },
        { message },
      ),
    );
    const customize = more(root)!;
    customize.focus();
    customize.click();
    await settle();
    // No heading: named by regionLabel.
    expect(preferences()!.getAttribute("aria-label")).toBe("Cookie consent");
    expect(find(preferences()!, ".dialog__title")).toBeNull();
    toggles()[1]!.onCheckedChange(true);
    await settle();
    (document.activeElement as HTMLElement | null)?.blur();
    handedWhere((props) => props.open === true && "onOpenChange" in props).onOpenChange(false);
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(preferences()).toBeNull();
    expect(block(root)).not.toBeNull();
    expect(on.onConsentSave).not.toHaveBeenCalled();
    expect(on.onOpenChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(customize);
    customize.click();
    await settle();
    expect(toggles().map((props) => props.checked)).toEqual([true, true, false]);
  });

  it("controlled: `open` and `consent` hold until the caller moves them", async () => {
    const open = ref(true);
    const consent = ref<Record<string, boolean>>({ analytics: true });
    const on = spies();
    const root = renderWith(() =>
      h(
        CookieConsent,
        { categories: CATEGORIES, ...LABELS, open: open.value, consent: consent.value, ...on },
        { message },
      ),
    );
    more(root)!.click();
    await settle();
    expect(toggles().map((props) => props.checked)).toEqual([true, true, false]);
    toggles()[2]!.onCheckedChange(true);
    await settle();
    expect(on.onConsentChange.mock.calls).toEqual([
      [{ necessary: true, analytics: true, marketing: true }],
    ]);
    expect(toggles().map((props) => props.checked)).toEqual([true, true, false]);
    find(preferences()!, ".dialog__footer button")!.click();
    await settle();
    expect(on.onConsentSave.mock.calls).toEqual([
      [{ necessary: true, analytics: true, marketing: false }, "save"],
    ]);
    expect(on.onOpenChange.mock.calls).toEqual([[false]]);
    // Nobody answered: still showing, with the preferences closed.
    expect(block(root)).not.toBeNull();
    expect(preferences()).toBeNull();
    open.value = false;
    await settle();
    expect(root.querySelectorAll("*")).toHaveLength(0);
  });

  it("closed, it renders nothing at all", () => {
    const root = renderWith(() =>
      h(CookieConsent, { categories: CATEGORIES, ...LABELS, defaultOpen: false }, { message }),
    );
    expect(root.querySelectorAll("*")).toHaveLength(0);
    app!.unmount();
    const controlled = renderWith(() =>
      h(
        CookieConsent,
        { categories: CATEGORIES, ...LABELS, open: false, variant: "dialog" },
        { message },
      ),
    );
    expect(controlled.querySelectorAll("*")).toHaveLength(0);
    expect(dialog()).toBeNull();
  });

  describe("dialog", () => {
    it("renders nothing on the server, and a modal dialog of the switches once mounted", async () => {
      const view = () =>
        createSSRApp({
          render: () =>
            h(
              CookieConsent,
              {
                variant: "dialog",
                title: "Cookies",
                categories: CATEGORIES,
                ...LABELS,
                class: "mine",
                id: "consent",
              },
              { message },
            ),
        });
      const { html, warn, error, host: root } = await hydrate(view);
      expect(html.replace(/<!--.*?-->/g, "")).toBe("");
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect(root.querySelectorAll("*")).toHaveLength(0);
      const popup = dialog()!;
      expect(popup.getAttribute("role")).toBe("dialog");
      expect(popup.hasAttribute("aria-label")).toBe(false);
      expect(find(popup, ".dialog__close")).toBeNull();
      expect(popup.classList.contains("block-cookie-consent__preferences")).toBe(false);
      const body = find(popup, ":scope > .block-cookie-consent")!;
      expect(body.tagName).toBe("DIV");
      expect(body.className).toBe("block-cookie-consent block-cookie-consent--dialog mine");
      expect(body.id).toBe("consent");
      expect(body.hasAttribute("role")).toBe(false);
      expect(body.hasAttribute("aria-label")).toBe(false);
      expect(classesOf(body)).toEqual([
        "block-cookie-consent__text",
        "block-cookie-consent__categories",
        expect.stringContaining("block-cookie-consent__actions"),
      ]);
      const title = find(body, ".block-cookie-consent__title")!;
      expect(title.classList.contains("dialog__title")).toBe(true);
      expect(popup.getAttribute("aria-labelledby")).toBe(title.id);
      const text = find(body, ".block-cookie-consent__message")!;
      expect(text.classList.contains("dialog__description")).toBe(true);
      expect(text.tagName).toBe("DIV");
      expect(find(text, ":scope > .slot")!.dataset.slot).toBe("message");
      expect(body.querySelectorAll(".block-cookie-consent__category")).toHaveLength(3);
      const footer = find(body, ".dialog__footer")!;
      expect(classesOf(footer)[1]).toBe("block-cookie-consent__choices");
      const save = more(footer)!;
      expect(save.className).toContain("btn--tertiary");
      expect(save.textContent).toBe("Save choices");
      expect(save.hasAttribute("aria-haspopup")).toBe(false);
      expect(choices(footer).map((button) => button.textContent)).toEqual([
        "Reject all",
        "Accept all",
      ]);
    });

    it("no title: named by regionLabel; no save label, or nothing optional: no save button", async () => {
      renderWith(() =>
        h(
          CookieConsent,
          {
            variant: "dialog",
            categories: CATEGORIES,
            ...LABELS,
            saveLabel: undefined,
            regionLabel: "Cookies",
          },
          { message },
        ),
      );
      await settle();
      expect(dialog()!.getAttribute("aria-label")).toBe("Cookies");
      expect(find(dialog()!, ".dialog__title")).toBeNull();
      expect(more(dialog()!)).toBeNull();
      app!.unmount();
      renderWith(() =>
        h(CookieConsent, { variant: "dialog", categories: [], ...LABELS }, { message }),
      );
      await settle();
      expect(more(dialog()!)).toBeNull();
      expect(find(dialog()!, ".block-cookie-consent__categories")).toBeNull();
    });

    it("only a choice closes it: nothing listens for the dialog asking to close", async () => {
      const on = spies();
      const root = renderWith(() =>
        h(
          CookieConsent,
          { variant: "dialog", categories: CATEGORIES, ...LABELS, ...on },
          { message },
        ),
      );
      await settle();
      const handed = handedWhere((props) => props.open === true || props.open === "");
      expect(handed.onOpenChange).toBeUndefined();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await settle();
      expect(dialog()).not.toBeNull();
      toggles()[1]!.onCheckedChange(true);
      await settle();
      more(dialog()!)!.click();
      await settle();
      expect(on.onConsentSave.mock.calls).toEqual([
        [{ necessary: true, analytics: true, marketing: false }, "save"],
      ]);
      expect(on.onOpenChange.mock.calls).toEqual([[false]]);
      expect(dialog()).toBeNull();
      expect(root.querySelectorAll("*")).toHaveLength(0);
    });
  });
});

describe("StatusPage", () => {
  const LG = "block-section block-section--default block-section--padding-lg";

  it("defaults: not found, centred, an h1 that names the section, and no role", () => {
    const el = render(StatusPage, { title: "Page not found" });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      `${LG} ${blockStatusPageStyles({ layout: "centered", status: "not-found", align: "center" })}`,
    );
    expect(el.className).toContain(
      "block-status-page--centered block-status-page--not-found block-status-page--align-center",
    );
    expect(el.hasAttribute("role")).toBe(false);
    const label = labelOf(el)!;
    expect(label.tagName).toBe("SPAN");
    expect(label.textContent).toBe("Page not found");
    expect(label.parentElement!.tagName).toBe("H1");
    expect(classesOf(find(el, ".block-status-page__layout"))).toEqual(["block-status-page__body"]);
    expect(classesOf(find(el, ".block-status-page__body"))).toEqual([
      "block-status-page__icon",
      "section-header section-header--lg section-header--center",
    ]);
    const icon = find(el, ".block-status-page__icon > .featured-icon")!;
    expect(icon.className).toContain("featured-icon--neutral");
    expect(icon.className).toContain("featured-icon--xl");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
  });

  it.each([
    ["not-found", "neutral", null],
    ["error", "error", "alert"],
    ["success", "success", "status"],
    ["maintenance", "caution", null],
  ] as const)("status %s: a %s icon and role %s", (status, color, role) => {
    const el = render(StatusPage, { title: "T", status });
    expect(el.className).toContain(`block-status-page--${status}`);
    expect(find(el, ".featured-icon")!.className).toContain(`featured-icon--${color}`);
    expect(el.getAttribute("role")).toBe(role);
    app!.unmount();
    // A caller's role is for the statuses that have none of their own.
    const told = render(StatusPage, { title: "T", status, role: "main" });
    expect(told.getAttribute("role")).toBe(role ?? "main");
  });

  it("an icon of the caller's keeps the status's colour", () => {
    const el = render(StatusPage, { title: "T", status: "error", icon: StubIcon });
    const icon = find(el, ".featured-icon")!;
    expect(icon.className).toContain("featured-icon--error");
    expect(find(icon, "svg")).not.toBeNull();
  });

  it("code, description and headingLevel", () => {
    const el = render(StatusPage, {
      title: "Not found",
      code: "404",
      description: "It may have moved.",
      headingLevel: 2,
    });
    const code = find(el, ".block-status-page__icon + p")!;
    expect(code.className).toBe("block-status-page__code text-strong-display-large");
    expect(code.getAttribute("aria-hidden")).toBe("true");
    expect(code.textContent!.trim()).toBe("404");
    expect(code.nextElementSibling!.classList.contains("section-header")).toBe(true);
    expect(find(el, ".section-header__description")!.textContent!.trim()).toBe(
      "It may have moved.",
    );
    expect(find(el, ".section-header__title")!.tagName).toBe("H2");
    expect(find(el, ".section-header__actions")).toBeNull();
  });

  it("split starts at the edge and puts media beside the text; centred ignores it", () => {
    const el = render(StatusPage, { title: "T", layout: "split" }, { media: slot("media") });
    expect(el.className).toContain("block-status-page--split");
    expect(el.className).toContain("block-status-page--align-start");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(false);
    expect(classesOf(find(el, ".block-status-page__layout"))).toEqual([
      "block-status-page__body",
      "block-status-page__media",
    ]);
    expect(find(el, ".block-status-page__media > .slot")!.dataset.slot).toBe("media");
    app!.unmount();
    const centred = render(StatusPage, { title: "T" }, { media: slot("media") });
    expect(find(centred, ".block-status-page__media")).toBeNull();
    app!.unmount();
    const bare = render(StatusPage, { title: "T", layout: "split", align: "center" });
    expect(find(bare, ".block-status-page__media")).toBeNull();
    expect(bare.className).toContain("block-status-page--align-center");
    app!.unmount();
    const start = render(StatusPage, { title: "T", align: "start" });
    expect(start.className).toContain("block-status-page--centered block-status-page--not-found");
    expect(start.className).toContain("block-status-page--align-start");
  });

  it("actions: large buttons, the first primary and the rest secondary unless they say", () => {
    const el = render(StatusPage, {
      title: "T",
      actions: [
        { label: "Home", href: "#home" },
        { label: "Status", href: "#status" },
        { label: "Report it", href: "#report", intent: "ghost" },
      ],
    });
    const actions = find(el, ".section-header + .block-status-page__actions")!;
    const links = [...actions.querySelectorAll<HTMLAnchorElement>(":scope > a")];
    expect(links.map((link) => link.textContent)).toEqual(["Home", "Status", "Report it"]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#home", "#status", "#report"]);
    for (const [at, intent] of ["primary", "secondary", "ghost"].entries()) {
      expect(links[at]!.classList.contains(`btn--${intent}`), intent).toBe(true);
      expect(links[at]!.classList.contains("btn--lg")).toBe(true);
      expect(links[at]!.hasAttribute("data-block-link")).toBe(true);
    }
    app!.unmount();
    const none = render(StatusPage, { title: "T", actions: [] });
    expect(find(none, ".block-status-page__actions")).toBeNull();
  });

  it("renders an action with a `to` through linkAs", () => {
    const el = render(StatusPage, {
      title: "T",
      linkAs: RouterLink,
      actions: [{ label: "Home", to: "/" }],
    });
    const link = find(el, ".block-status-page__actions > a")!;
    expect(link.getAttribute("href")).toBe("/app/");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("btn--primary")).toBe(true);
  });

  it("the default slot goes under the actions, or nowhere", () => {
    const el = render(
      StatusPage,
      { title: "T", actions: [{ label: "Home", href: "#" }] },
      { default: slot("children") },
    );
    const content = find(el, ".block-status-page__actions + .block-status-page__content")!;
    expect(find(content, ":scope > .slot")!.dataset.slot).toBe("children");
    app!.unmount();
    const bare = render(StatusPage, { title: "T" });
    expect(find(bare, ".block-status-page__content")).toBeNull();
  });

  it("a caller's name, another host, and section props", () => {
    const el = render(StatusPage, {
      title: "T",
      as: "main",
      tone: "inverse",
      padding: "sm",
      width: "sm",
      "aria-label": "Not found",
    });
    expect(el.tagName).toBe("MAIN");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Not found");
    // The title keeps its id either way.
    expect(find(el, ".section-header__title > span")!.id).not.toBe("");
    expect(el.className).toContain("block-section--inverse block-section--padding-sm");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(find(el, ".block-section__inner")!.className).toContain("block-container--sm");
  });
});

describe("Reviews", () => {
  const REVIEWS: Review[] = [
    {
      id: "r1",
      author: { name: "Vinny Rossi", description: "Verified buyer" },
      rating: 5,
      title: "Does what it says",
      body: "Set up in an afternoon.",
      date: "3 March 2026",
      dateTime: "2026-03-03",
      badge: "Verified",
    },
    { author: { name: "Jackie Aprile" }, rating: 3.4, body: "Fine." },
  ];
  const SUMMARY = { average: 4.56, count: 128, distribution: [80, 30, 10, 5, 3] };
  const ratings = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-reviews__rating")];
  const stars = () => handedAllStars();
  /** What each RatingGroup was handed, in document order. */
  function handedAllStars(): Record<string, any>[] {
    const out: Record<string, any>[] = [];
    const walk = (vnode: any) => {
      if (!vnode || typeof vnode !== "object") return;
      if (vnode.component && vnode.props && "allow-half" in vnode.props) {
        out.push(camelKeys(vnode.props));
        return;
      }
      if (vnode.component) return walk(vnode.component.subTree);
      if (Array.isArray(vnode.children)) vnode.children.forEach(walk);
    };
    walk(app!._instance!.subTree);
    return out;
  }

  it("defaults: stacked and centred, the summary over a list of articles", () => {
    const el = render(Reviews, { title: "Reviews", summary: SUMMARY, reviews: REVIEWS });
    expect(el.className).toBe(
      `${SECTION} ${blockReviewsStyles({ layout: "stacked", align: "center" })}`,
    );
    expect(el.className).toContain("block-reviews--stacked block-reviews--align-center");
    expect(labelOf(el)!.textContent).toBe("Reviews");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(classesOf(find(el, ".block-reviews__layout"))).toEqual([
      "section-header section-header--lg section-header--center",
      "block-reviews__body",
    ]);
    expect(classesOf(find(el, ".block-reviews__body"))).toEqual([
      "block-reviews__summary",
      "block-reviews__main",
    ]);
    expect(classesOf(find(el, ".block-reviews__summary"))).toEqual([
      "block-reviews__score",
      "block-reviews__distribution",
    ]);
    // The average, to one decimal, hidden beside the words that say it.
    const score = find(el, ".block-reviews__score")!;
    expect(classesOf(score)).toEqual(["block-reviews__average", "block-reviews__rating"]);
    const average = find(score, ".block-reviews__average")!;
    expect(average.textContent).toBe("4.6");
    expect(average.getAttribute("aria-hidden")).toBe("true");
    const [summary, first, second] = ratings(el);
    expect(classesOf(summary)).toEqual(["block-reviews__stars", "block-reviews__sr"]);
    expect(find(summary!, ".block-reviews__sr")!.textContent).toBe("4.6 out of 5 stars");
    expect(find(first!, ".block-reviews__sr")!.textContent).toBe("5 out of 5 stars");
    expect(find(second!, ".block-reviews__sr")!.textContent).toBe("3.5 out of 5 stars");
    // The stars are a picture: out of the tree, and out of the tab order.
    for (const rating of ratings(el)) {
      const picture = find(rating, ".block-reviews__stars")!;
      expect(picture.tagName).toBe("SPAN");
      expect(picture.getAttribute("aria-hidden")).toBe("true");
      expect(picture.getAttribute("inert")).toBe("");
    }
    expect(
      stars().map((props) => [
        props.modelValue,
        props.count,
        props.size,
        props.readOnly,
        props.allowHalf,
      ]),
    ).toEqual([
      [4.5, 5, "lg", "", ""],
      [5, 5, "sm", "", ""],
      [3.5, 5, "sm", "", ""],
    ]);

    // Five rows, the highest score first, each a meter named for its score.
    const rows = [...el.querySelectorAll<HTMLElement>(".block-reviews__row")];
    expect(rows).toHaveLength(5);
    expect(classesOf(rows[0])).toEqual([
      "block-reviews__row-label text-default-body-small",
      expect.stringContaining("block-reviews__bar"),
      "block-reviews__row-count text-default-body-small",
    ]);
    const label = find(rows[0]!, ".block-reviews__row-label")!;
    expect(label.textContent).toBe("5-star");
    expect(label.getAttribute("aria-hidden")).toBe("true");
    const meter = find(rows[0]!, '[role="meter"]')!;
    expect(meter.className).toContain("meter--sm");
    expect(meter.getAttribute("aria-label")).toBe("5-star");
    expect(meter.getAttribute("aria-valuenow")).toBe("63");
    const count = find(rows[0]!, ".block-reviews__row-count")!;
    expect(count.textContent).toBe("80");
    expect(count.hasAttribute("aria-hidden")).toBe(false);
    expect(rows.map((row) => find(row, ".block-reviews__row-label")!.textContent)).toEqual([
      "5-star",
      "4-star",
      "3-star",
      "2-star",
      "1-star",
    ]);

    const items = [...el.querySelectorAll<HTMLElement>(".block-reviews__list > li.block-review")];
    expect(items).toHaveLength(2);
    const article = find(items[0]!, ":scope > article.block-review__article")!;
    expect(classesOf(article)).toEqual([
      "block-review__header",
      "block-review__meta",
      "block-review__title text-strong-body-large",
      "block-review__body text-default-body-medium",
    ]);
    const author = find(article, ".block-review__header > .block-review__author")!;
    expect(author.textContent).toContain("Vinny Rossi");
    expect(author.textContent).toContain("Verified buyer");
    const badge = find(article, ".block-review__header > .block-review__badge")!;
    expect(badge.className).toContain("tag--sm");
    expect(badge.textContent!.trim()).toBe("Verified");
    expect(classesOf(find(article, ".block-review__meta"))).toEqual([
      "block-reviews__rating",
      "block-review__date text-default-body-small",
    ]);
    const time = find(article, "time")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(time.textContent).toBe("3 March 2026");
    expect(find(article, ".block-review__title")!.tagName).toBe("H3");
    expect(find(article, ".block-review__body")!.innerHTML).toBe("<p>Set up in an afternoon.</p>");
    // No badge, date or title: none of their elements.
    const plain = find(items[1]!, "article")!;
    expect(classesOf(plain)).toEqual([
      "block-review__header",
      "block-review__meta",
      "block-review__body text-default-body-medium",
    ]);
    expect(classesOf(find(plain, ".block-review__header"))).toHaveLength(1);
    expect(classesOf(find(plain, ".block-review__meta"))).toEqual(["block-reviews__rating"]);
  });

  it("layout, align, and a review's heading one below the title, or at its level without one", () => {
    const el = render(Reviews, {
      title: "T",
      layout: "split",
      align: "start",
      headingLevel: 6,
      reviews: REVIEWS,
    });
    expect(el.className).toContain("block-reviews--split block-reviews--align-start");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(false);
    expect(find(el, ".block-review__title")!.tagName).toBe("H6");
    app!.unmount();
    const bare = render(Reviews, { reviews: REVIEWS, headingLevel: 4 });
    expect(bare.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(bare, ".section-header")).toBeNull();
    expect(find(bare, ".block-review__title")!.tagName).toBe("H4");
    expect(classesOf(find(bare, ".block-reviews__body"))).toEqual(["block-reviews__main"]);
    app!.unmount();
    const named = render(Reviews, {
      title: "T",
      reviews: REVIEWS,
      "aria-label": "What people say",
    });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("max and the label templates", () => {
    const el = render(Reviews, {
      summary: { average: 8, count: 3, distribution: [1, 0, 1] },
      reviews: [{ author: { name: "A B" }, rating: 12, body: "Good." }],
      max: 10,
      ratingLabel: "Rated {rating} of {max}",
      distributionLabel: "{stars} points",
      summaryLabel: "Based on 3 reviews",
    });
    const [summary, review] = ratings(el);
    expect(find(summary!, ".block-reviews__sr")!.textContent).toBe("Rated 8.0 of 10");
    // A rating past the scale is held to it.
    expect(find(review!, ".block-reviews__sr")!.textContent).toBe("Rated 10 of 10");
    expect(stars().map((props) => [props.modelValue, props.count])).toEqual([
      [8, 10],
      [10, 10],
    ]);
    const count = find(el, ".block-reviews__score > .block-reviews__count")!;
    expect(count.className).toBe("block-reviews__count text-default-body-medium");
    expect(count.textContent!.trim()).toBe("Based on 3 reviews");
    const rows = [...el.querySelectorAll<HTMLElement>(".block-reviews__row")];
    expect(rows).toHaveLength(10);
    expect(find(rows[0]!, '[role="meter"]')!.getAttribute("aria-label")).toBe("10 points");
    // The bars share the distribution's own total, whatever `count` says.
    expect(rows.map((row) => find(row, '[role="meter"]')!.getAttribute("aria-valuenow"))).toEqual([
      "50",
      "0",
      "50",
      ...Array(7).fill("0"),
    ]);
  });

  it("a summary without a distribution draws no rows; no summary, no summary column or action", () => {
    const el = render(
      Reviews,
      { summary: { average: 4, count: 2 }, reviews: REVIEWS },
      { action: slot("action") },
    );
    expect(classesOf(find(el, ".block-reviews__summary"))).toEqual([
      "block-reviews__score",
      "block-reviews__action",
    ]);
    expect(find(el, ".block-reviews__average")!.textContent).toBe("4.0");
    expect(find(el, ".block-reviews__action > .slot")!.dataset.slot).toBe("action");
    expect(find(el, ".block-reviews__count")).toBeNull();
    app!.unmount();
    const none = render(Reviews, { reviews: REVIEWS }, { action: slot("action") });
    expect(find(none, ".block-reviews__summary")).toBeNull();
    expect(find(none, ".block-reviews__action")).toBeNull();
  });

  it("slots: actions, footer under the list, and no-reviews only in an empty list's place", () => {
    const slots = { actions: slot("actions"), footer: slot("footer"), "no-reviews": slot("none") };
    const el = render(Reviews, { title: "T", reviews: REVIEWS }, slots);
    expect(find(el, ".section-header__actions > .slot")!.dataset.slot).toBe("actions");
    expect(classesOf(find(el, ".block-reviews__main"))).toEqual([
      "block-reviews__list",
      "block-reviews__footer",
    ]);
    expect(find(el, ".block-reviews__footer > .slot")!.dataset.slot).toBe("footer");
    expect(find(el, ".block-reviews__empty")).toBeNull();
    app!.unmount();
    const empty = render(Reviews, { title: "T", reviews: [] }, slots);
    expect(classesOf(find(empty, ".block-reviews__main"))).toEqual([
      "block-reviews__empty",
      "block-reviews__footer",
    ]);
    expect(find(empty, ".block-reviews__empty > .slot")!.dataset.slot).toBe("none");
    app!.unmount();
    // Nothing to put in the list's column: no column.
    const nothing = render(Reviews, { title: "T", summary: SUMMARY, reviews: [] });
    expect(classesOf(find(nothing, ".block-reviews__body"))).toEqual(["block-reviews__summary"]);
    app!.unmount();
    const bare = render(Reviews, { title: "T", reviews: REVIEWS });
    expect(find(bare, ".section-header__actions")).toBeNull();
    expect(find(bare, ".block-reviews__footer")).toBeNull();
  });
});

// ── Wave 3: content ─────────────────────────────────────────────────────────
//
// CollectionHeader, DetailHeader, BlogPosts, Portfolio, Careers, Events,
// Changelog, LinkPage and PageLoader. The parity gate compares their markup
// with React's; these cover each prop, slot, emit and default, the link
// override, and what a mount changes.

/** The props the block handed its library Tabs. */
const tabsProps = () => handedWhere((props) => Array.isArray(props.tabs));
const tabLabels = () => tabsProps().tabs.map((tab: { label: string }) => tab.label);
const CATEGORIES = [
  { id: "releases", label: "Releases" },
  { id: "field notes", label: "Field notes" },
];

/** Mounts `view` over its own server render, and fails on anything Vue says. */
async function hydratesCleanly(view: () => App) {
  const result = await hydrate(view);
  expect(result.warn).not.toHaveBeenCalled();
  expect(result.error).not.toHaveBeenCalled();
  return result;
}

describe("CollectionHeader", () => {
  it("defaults: an h1 heading alone, named by its title, and no controls", () => {
    const el = render(CollectionHeader, { title: "Notes", description: "D" });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(`${SECTION} ${blockCollectionHeaderStyles({ align: "start" })}`);
    expect(labelOf(el)!.textContent).toBe("Notes");
    expect(find(el, ".section-header__title")!.tagName).toBe("H1");
    expect(classesOf(find(el, ".block-collection-header__layout"))).toEqual([
      "section-header section-header--lg",
    ]);
    expect(find(el, '[role="status"]')).toBeNull();
  });

  it("align, headingLevel, tone and `as`; no title leaves the name to the caller", () => {
    const el = render(CollectionHeader, {
      title: "T",
      align: "center",
      headingLevel: 2,
      tone: "inverse",
      as: "header",
    });
    expect(el.tagName).toBe("HEADER");
    expect(el.className).toContain("block-collection-header--align-center");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(find(el, ".section-header__title")!.tagName).toBe("H2");
    app!.unmount();
    const bare = render(CollectionHeader, { "aria-label": "Blog", search: {} });
    expect(find(bare, ".section-header")).toBeNull();
    expect(bare.hasAttribute("aria-labelledby")).toBe(false);
    expect(bare.getAttribute("aria-label")).toBe("Blog");
    app!.unmount();
    const named = render(CollectionHeader, { title: "T", "aria-labelledby": "x" });
    expect(named.getAttribute("aria-labelledby")).toBe("x");
  });

  it("slots: actions in the header, featured between the heading and the controls", () => {
    const el = render(
      CollectionHeader,
      { title: "T", search: {} },
      { actions: slot("actions"), featured: slot("featured") },
    );
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    expect(classesOf(find(el, ".block-collection-header__layout")).slice(1)).toEqual([
      "block-collection-header__featured",
      "block-collection-header__controls",
    ]);
    expect(find(el, ".block-collection-header__featured > .slot")).not.toBeNull();
    app!.unmount();
    expect(
      find(render(CollectionHeader, { title: "T" }), ".block-collection-header__featured"),
    ).toBeNull();
  });

  it("the filter: Tabs by position in a named group, reporting ids, and ignoring a re-select", async () => {
    const onUpdate = vi.fn();
    const onCategoryChange = vi.fn();
    const el = render(CollectionHeader, {
      title: "T",
      categories: CATEGORIES,
      allLabel: "All posts",
      "onUpdate:category": onUpdate,
      onCategoryChange,
    });
    const group = find(el, ".block-collection-header__filter")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(tabLabels()).toEqual(["All posts", "Releases", "Field notes"]);
    expect(tabsProps().tabs.map((tab: { value: string }) => tab.value)).toEqual(["all", "0", "1"]);
    expect(tabsProps().modelValue).toBe("all");
    expect(
      [...group.querySelectorAll('[role="tabpanel"]')].every((p) => p.textContent === ""),
    ).toBe(true);
    tabsProps().onValueChange("1");
    await settle();
    expect(onUpdate).toHaveBeenCalledWith("field notes");
    expect(onCategoryChange).toHaveBeenCalledWith("field notes");
    expect(tabsProps().modelValue).toBe("1");
    tabsProps().onValueChange("1");
    expect(onUpdate).toHaveBeenCalledOnce();
    tabsProps().onValueChange("all");
    expect(onUpdate.mock.calls[1]).toEqual([null]);
  });

  it("filterLabel, defaultCategory, a controlled category that holds, and an unknown one", async () => {
    const el = render(CollectionHeader, {
      categories: CATEGORIES,
      allLabel: "All",
      filterLabel: "Topic",
      defaultCategory: "releases",
    });
    expect(find(el, ".block-collection-header__filter")!.getAttribute("aria-label")).toBe("Topic");
    expect(tabsProps().modelValue).toBe("0");
    app!.unmount();
    const onCategoryChange = vi.fn();
    render(CollectionHeader, {
      categories: CATEGORIES,
      allLabel: "All",
      category: "field notes",
      onCategoryChange,
    });
    tabsProps().onValueChange("0");
    await settle();
    expect(onCategoryChange).toHaveBeenCalledWith("releases");
    expect(tabsProps().modelValue).toBe("1");
    app!.unmount();
    render(CollectionHeader, { categories: CATEGORIES, allLabel: "All", category: "gone" });
    expect(tabsProps().modelValue).toBe("all");
  });

  it("the search: named Search, reporting each change; controlled, it holds", async () => {
    const onUpdate = vi.fn();
    const onQueryChange = vi.fn();
    const el = render(CollectionHeader, {
      search: { placeholder: "Find a post" },
      defaultQuery: "tok",
      "onUpdate:query": onUpdate,
      onQueryChange,
    });
    const input = find(el, ".block-collection-header__search input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.getAttribute("placeholder")).toBe("Find a post");
    expect(input.value).toBe("tok");
    await type(input, "tokens");
    expect(onUpdate).toHaveBeenCalledWith("tokens");
    expect(onQueryChange).toHaveBeenCalledWith("tokens");
    app!.unmount();
    const held = render(CollectionHeader, { search: { label: "Search posts" }, query: "held" });
    const box = find(held, "input") as HTMLInputElement;
    expect(box.getAttribute("aria-label")).toBe("Search posts");
    expect(box.value).toBe("held");
  });

  it("hydrates its filter and search without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            CollectionHeader,
            { title: "T", categories: CATEGORIES, allLabel: "All", search: {} },
            { featured: slot("featured") },
          ),
      }),
    );
  });
});

describe("DetailHeader", () => {
  const CRUMBS = [
    { label: "Home", href: "/" },
    { label: "Archive" },
    { label: "Blog", href: "/blog" },
    { label: "Post", href: "/blog/post" },
  ];
  const FAR = "2999-01-01T00:00:00Z";

  it("defaults: an h1 title alone, stacked, start, media-end, named by the title", () => {
    const el = render(DetailHeader, { title: "Post" });
    expect(el.className).toBe(
      `${SECTION} ${blockDetailHeaderStyles({ layout: "stacked", align: "start", mediaPosition: "end", media: false })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Post");
    expect(find(el, ".section-header__title")!.tagName).toBe("H1");
    expect(classesOf(find(el, ".block-detail-header__layout"))).toEqual([
      "block-detail-header__body",
    ]);
    expect(classesOf(find(el, ".block-detail-header__body"))).toEqual([
      "block-detail-header__heading",
    ]);
    expect(find(el, ".block-detail-header__body")!.hasAttribute("data-theme")).toBe(false);
    app!.unmount();
    const named = render(DetailHeader, { title: "Post", "aria-label": "Entry" });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("every axis: layout, align, mediaPosition, headingLevel and description", () => {
    const el = render(
      DetailHeader,
      {
        title: "Post",
        description: "Why",
        layout: "split",
        align: "center",
        mediaPosition: "start",
        headingLevel: 2,
      },
      { media: slot("media"), actions: slot("actions") },
    );
    for (const name of ["split", "align-center", "media-start", "has-media"])
      expect(el.classList.contains(`block-detail-header--${name}`)).toBe(true);
    expect(find(el, ".section-header__title")!.tagName).toBe("H2");
    expect(find(el, ".section-header")!.classList.contains("section-header--center")).toBe(true);
    expect(
      find(el, ".block-detail-header__layout > .block-detail-header__media > .slot"),
    ).not.toBeNull();
    expect(
      find(el, ".block-detail-header__body > .block-detail-header__actions > .slot"),
    ).not.toBeNull();
    expect(find(el, ".section-header__actions")).toBeNull();
  });

  it("a cover is dark only with media to cover", () => {
    const el = render(DetailHeader, { title: "P", layout: "cover" }, { media: slot("media") });
    expect(find(el, ".block-detail-header__body")!.getAttribute("data-theme")).toBe("dark");
    app!.unmount();
    const bare = render(DetailHeader, { title: "P", layout: "cover" });
    expect(find(bare, ".block-detail-header__body")!.hasAttribute("data-theme")).toBe(false);
    expect(bare.classList.contains("block-detail-header--has-media")).toBe(false);
  });

  it("the trail: links, plain text, and the last as the current page", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const el = render(DetailHeader, {
      title: "Post",
      breadcrumbLabel: "You are here",
      breadcrumbs: [{ ...CRUMBS[0], onClick }, ...CRUMBS.slice(1)],
    });
    const nav = find(el, "nav")!;
    expect(nav.className).toBe(
      "breadcrumb text-default-body-medium block-detail-header__breadcrumbs",
    );
    expect(nav.getAttribute("aria-label")).toBe("You are here");
    const items = [...nav.querySelectorAll("li.breadcrumb__item")];
    expect(items.map((item) => item.firstElementChild!.tagName)).toEqual([
      "A",
      "SPAN",
      "A",
      "SPAN",
    ]);
    expect(items[0]!.firstElementChild!.getAttribute("href")).toBe("/");
    expect(items[1]!.firstElementChild!.hasAttribute("aria-current")).toBe(false);
    expect(items[3]!.firstElementChild!.getAttribute("aria-current")).toBe("page");
    expect(items.map((item) => item.querySelectorAll(".breadcrumb__separator").length)).toEqual([
      1, 1, 1, 0,
    ]);
    (items[0]!.firstElementChild as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    app!.unmount();
    const none = render(DetailHeader, { title: "P", breadcrumbs: [], tags: [], meta: [] });
    expect(find(none, "nav, ul, dl")).toBeNull();
    expect(find(none, ".block-detail-header__breadcrumbs")).toBeNull();
  });

  it("writes the library Breadcrumb's own markup", async () => {
    const linked = CRUMBS.filter((crumb) => crumb.href != null);
    const normal = (html: string) =>
      html
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/>\s+</g, "><")
        .replace(/>\s+|\s+</g, (m) => m.trim());
    const library = await renderToString(
      createSSRApp({
        render: () => h(Breadcrumb, { items: linked, class: "block-detail-header__breadcrumbs" }),
      }),
    );
    const block = await renderToString(
      createSSRApp({ render: () => h(DetailHeader, { title: "T", breadcrumbs: linked }) }),
    );
    const trail = normal(block).match(/<nav[\s\S]*<\/nav>/)![0];
    const sorted = (html: string) =>
      html.replace(
        /<nav([^>]*)>/,
        (_, attrs: string) =>
          `<nav ${attrs
            .trim()
            .split(/\s(?=[a-z-]+=)/)
            .sort()
            .join(" ")}>`,
      );
    expect(sorted(trail)).toBe(sorted(normal(library)));
  });

  it("a crumb with a `to` is the block's linkAs, with the crumb's class; plain text without one", () => {
    const onClick = vi.fn();
    const crumbs = [{ label: "Blog", to: "/blog", onClick }, { label: "Post" }];
    const el = render(DetailHeader, { title: "P", breadcrumbs: crumbs, linkAs: RouterLink });
    const link = find(el, ".breadcrumb__item > a")!;
    expect(link.getAttribute("href")).toBe("/app/blog");
    expect(link.classList.contains("breadcrumb__link")).toBe(true);
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("btn")).toBe(false);
    expect(link.textContent).toBe("Blog");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated).toEqual(["/blog"]);
    navigated.length = 0;
    app!.unmount();
    const plain = render(DetailHeader, { title: "P", breadcrumbs: crumbs });
    expect(find(plain, ".breadcrumb__item > a")).toBeNull();
    expect(find(plain, ".breadcrumb__item > span.breadcrumb__current")!.textContent).toBe("Blog");
  });

  it("tags, the byline and its published line", () => {
    const el = render(DetailHeader, {
      title: "P",
      tags: ["Guides", "Layout"],
      byline: {
        author: { name: "Vinny Rossi", description: "Design engineer" },
        date: "3 March 2026",
        dateTime: "2026-03-03",
        detail: "6 min read",
      },
    });
    const tags = [...el.querySelectorAll(".block-detail-header__heading > ul > li > .tag")];
    expect(tags.map((tag) => tag.textContent)).toEqual(["Guides", "Layout"]);
    expect(tags[0]!.className).toContain("tag--brand");
    const byline = find(el, ".block-detail-header__byline")!;
    expect(find(byline, ".avatar-label")!.className).toContain("avatar-label--md");
    const time = find(byline, "p.block-detail-header__published > time")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(time.textContent).toBe("3 March 2026");
    expect(find(byline, ".block-detail-header__detail")!.textContent).toBe("6 min read");
    app!.unmount();
    const alone = render(DetailHeader, { title: "P", byline: { author: { name: "Vinny" } } });
    expect(find(alone, ".block-detail-header__published")).toBeNull();
    app!.unmount();
    const detail = render(DetailHeader, {
      title: "P",
      byline: { author: { name: "Vinny" }, detail: "6 min" },
    });
    expect(classesOf(find(detail, ".block-detail-header__published"))).toEqual([
      "block-detail-header__detail",
    ]);
  });

  it("meta: a stacked list of facts, a linked one through the block's link or linkAs", () => {
    const el = render(DetailHeader, {
      title: "P",
      linkAs: RouterLink,
      meta: [
        { label: "Client", value: "Ottermill", href: "#o" },
        { label: "Year", value: "2026" },
        { label: "Studio", value: "Lisbon", to: "/lisbon" },
      ],
    });
    const list = find(el, ".block-detail-header__meta")!;
    expect(list.tagName).toBe("DL");
    const links = [...list.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#o", "/app/lisbon"]);
    expect(links[0]!.className).toContain("btn--link");
    expect(links[0]!.hasAttribute("data-block-link")).toBe(true);
    expect(list.textContent).toContain("2026");
  });

  describe("countdown", () => {
    it("a placeholder on the server; once mounted, a running lg boxed Timer", async () => {
      const html = await ssr(DetailHeader, { title: "P", countdown: { to: FAR } }, {});
      expect(html).toContain("block-detail-header__placeholder");
      const el = render(DetailHeader, { title: "P", countdown: { to: FAR, parts: ["days"] } });
      await settle();
      expect(find(el, ".block-detail-header__placeholder")).toBeNull();
      const timer = find(el, ".block-detail-header__countdown > .timer")!;
      expect(timer.className).toBe("timer timer--lg timer--boxed");
      expect(
        [...timer.querySelectorAll('[data-part="item"]')].map((item) =>
          item.getAttribute("data-type"),
        ),
      ).toEqual(["days"]);
    });

    it("ended on arrival: no countdown, and countdownComplete once", async () => {
      const onCountdownComplete = vi.fn();
      const el = render(DetailHeader, { title: "P", countdown: { to: 0 }, onCountdownComplete });
      await settle();
      expect(find(el, ".block-detail-header__countdown")).toBeNull();
      expect(onCountdownComplete).toHaveBeenCalledOnce();
    });

    it("hydrates the placeholder without a mismatch", async () => {
      const { host: root } = await hydratesCleanly(() =>
        createSSRApp({
          render: () =>
            h(
              DetailHeader,
              { title: "P", countdown: { to: FAR }, breadcrumbs: CRUMBS, layout: "cover" },
              { media: slot("media") },
            ),
        }),
      );
      expect(find(root!, ".block-detail-header__placeholder")).toBeNull();
      expect(find(root!, ".block-detail-header__countdown > .timer")).not.toBeNull();
    });
  });
});

describe("BlogPosts", () => {
  const POSTS: BlogPost[] = [
    {
      title: "Containers",
      href: "#containers",
      excerpt: "Why blocks step at their own width.",
      image: { src: "a.png", alt: "", width: 800, height: 600 },
      tags: ["Guides"],
      author: { name: "Vinny Rossi", description: "Design engineer" },
      date: "3 March 2026",
      dateTime: "2026-03-03",
      detail: "6 min read",
    },
    { id: "plain", title: "Plain", date: "2 March 2026" },
    { title: "Bare" },
  ];
  const entries = (el: Element) => [...el.querySelectorAll<HTMLElement>("article.block-entry")];

  it("defaults: a start-aligned grid of three, each post an article one level down", () => {
    const el = render(BlogPosts, { title: "Blog", posts: POSTS });
    expect(el.className).toBe(
      `${SECTION} ${blockBlogPostsStyles({ variant: "grid", align: "start" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Blog");
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-blog-posts__list",
    );
    const [full, plain, bare] = entries(el);
    expect(full!.className).toBe("block-entry block-entry--stacked block-entry--linked");
    expect(classesOf(find(full!, ".block-entry__card"))).toEqual([
      "block-entry__media",
      "block-entry__body",
    ]);
    const image = find(full!, "img.block-entry__image")!;
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("width")).toBe("800");
    expect(classesOf(find(full!, ".block-entry__body"))).toEqual([
      "block-entry__tags",
      "block-entry__title text-strong-heading-small",
      "block-entry__text text-default-body-medium",
      "block-entry__meta",
    ]);
    const heading = find(full!, ".block-entry__title")!;
    expect(heading.tagName).toBe("H3");
    const link = find(heading, "a")!;
    expect(link.getAttribute("href")).toBe("#containers");
    expect(link.classList.contains("block-entry__link")).toBe(true);
    expect(link.className).toContain("btn--link-neutral");
    expect(find(full!, ".block-entry__author")!.className).toContain("avatar-label--sm");
    expect(find(full!, "time.block-entry__date")!.getAttribute("datetime")).toBe("2026-03-03");
    expect(find(full!, ".block-entry__detail")!.textContent).toBe("6 min read");
    // No machine date: a span. No link: plain text, and no linked class.
    expect(plain!.className).toBe("block-entry block-entry--stacked");
    expect(find(plain!, "span.block-entry__date")!.textContent).toBe("2 March 2026");
    expect(find(plain!, "a")).toBeNull();
    expect(classesOf(find(bare!, ".block-entry__body"))).toEqual([
      "block-entry__title text-strong-heading-small",
    ]);
  });

  it("variant, columns, align and headingLevel", () => {
    const list = render(BlogPosts, { posts: POSTS, variant: "list", headingLevel: 3 });
    expect(list.className).toContain("block-blog-posts--list");
    expect(find(list, "ul")!.className).toBe("block-blog-posts__list");
    expect(entries(list)[0]!.classList.contains("block-entry--row")).toBe(true);
    expect(find(list, ".block-entry__title")!.tagName).toBe("H3");
    expect(list.hasAttribute("aria-labelledby")).toBe(false);
    app!.unmount();
    const featured = render(BlogPosts, {
      title: "T",
      posts: POSTS,
      variant: "featured",
      columns: 2,
      align: "center",
      headingLevel: 6,
    });
    expect(featured.className).toContain(
      "block-blog-posts--featured block-blog-posts--align-center",
    );
    expect(find(featured, "ul")!.className).toContain("block-grid--cols-2");
    const items = [...featured.querySelectorAll("li.block-blog-posts__item")];
    expect(items[0]!.className).toBe("block-blog-posts__item block-blog-posts__item--featured");
    expect(items[1]!.className).toBe("block-blog-posts__item");
    const first = entries(featured)[0]!;
    expect(first.classList.contains("block-entry--feature")).toBe(true);
    expect(find(first, ".block-entry__title")!.className).toContain("text-strong-heading-medium");
    expect(find(first, ".block-entry__title")!.tagName).toBe("H6");
  });

  it("slots: actions, footer, and no-posts only in place of an empty list", () => {
    const slots = { actions: slot("actions"), footer: slot("footer"), "no-posts": slot("noPosts") };
    const el = render(BlogPosts, { title: "T", posts: POSTS }, slots);
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    expect(find(el, ".block-blog-posts__footer > .slot")).not.toBeNull();
    expect(find(el, ".block-blog-posts__empty")).toBeNull();
    app!.unmount();
    const empty = render(BlogPosts, { posts: [] }, slots);
    expect(find(empty, "ul")).toBeNull();
    expect(find(empty, ".block-blog-posts__empty > .slot")).not.toBeNull();
    app!.unmount();
    const bare = render(BlogPosts, { posts: [] });
    expect(classesOf(find(bare, ".block-blog-posts__layout"))).toEqual([]);
  });

  it("a post with a `to` is a link through linkAs, and not a link without one", () => {
    const onClick = vi.fn();
    const posts = [{ title: "Routed", to: "/routed", onClick }];
    const el = render(BlogPosts, { posts, linkAs: RouterLink });
    const link = find(el, ".block-entry__title > a")!;
    expect(link.getAttribute("href")).toBe("/app/routed");
    expect(link.classList.contains("block-entry__link")).toBe(true);
    expect(entries(el)[0]!.classList.contains("block-entry--linked")).toBe(true);
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated).toEqual(["/routed"]);
    navigated.length = 0;
    app!.unmount();
    const plain = render(BlogPosts, { posts });
    expect(find(plain, "a")).toBeNull();
    expect(entries(plain)[0]!.classList.contains("block-entry--linked")).toBe(false);
  });

  it.each(["grid", "list", "featured"] as const)(
    "hydrates %s without a mismatch",
    async (variant) => {
      await hydratesCleanly(() =>
        createSSRApp({ render: () => h(BlogPosts, { title: "T", posts: POSTS, variant }) }),
      );
    },
  );
});

describe("Portfolio", () => {
  const ITEMS: PortfolioItem[] = [
    {
      title: "Ottermill",
      href: "#ottermill",
      description: "Brand and site",
      image: { src: "a.png", alt: "" },
      categories: ["releases"],
      tags: ["2026"],
    },
    { title: "Quill", image: { src: "b.png", alt: "Quill" }, categories: ["field notes"] },
    { title: "Both", image: { src: "c.png", alt: "" }, categories: ["releases", "field notes"] },
  ];
  const FILTER = {
    categories: [...CATEGORIES, { id: "empty", label: "Empty" }],
    allLabel: "All work",
  };
  const titles = (el: Element) =>
    [...el.querySelectorAll(".block-entry__title")].map((title) => title.textContent!.trim());
  const status = (el: Element) => find(el, '.block-portfolio__status[role="status"]');

  it("defaults: a landscape grid of three, no filter and no live region", () => {
    const el = render(Portfolio, { title: "Work", items: ITEMS });
    expect(el.className).toBe(
      `${SECTION} ${blockPortfolioStyles({ variant: "grid", align: "start", aspectRatio: "landscape" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Work");
    expect(find(el, ".block-portfolio__body > ul")!.className).toBe(
      "block-portfolio__list block-portfolio__list--grid block-portfolio__list--cols-3",
    );
    expect(status(el)).toBeNull();
    expect(find(el, '[role="tablist"]')).toBeNull();
    const first = find(el, "article.block-entry")!;
    expect(first.className).toBe("block-entry block-entry--stacked block-entry--linked");
    // A project's tags follow its text.
    expect(classesOf(find(first, ".block-entry__body"))).toEqual([
      "block-entry__title text-strong-heading-small",
      "block-entry__text text-default-body-medium",
      "block-entry__tags",
    ]);
    expect(find(first, ".block-entry__title")!.tagName).toBe("H3");
  });

  it("variant, columns, aspectRatio, align and headingLevel", () => {
    const el = render(Portfolio, {
      items: ITEMS,
      variant: "masonry",
      columns: 2,
      aspectRatio: "square",
      align: "center",
      headingLevel: 4,
    });
    expect(el.className).toContain(
      "block-portfolio--masonry block-portfolio--align-center block-portfolio--aspect-square",
    );
    expect(find(el, "ul")!.className).toBe(
      "block-portfolio__list block-portfolio__list--masonry block-portfolio__list--cols-2",
    );
    expect(find(el, ".block-entry__title")!.tagName).toBe("H4");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("the filter: the list in the chosen tab's panel, a live region only after a change", async () => {
    const onUpdate = vi.fn();
    const onCategoryChange = vi.fn();
    const el = render(
      Portfolio,
      {
        items: ITEMS,
        filter: FILTER,
        "onUpdate:category": onUpdate,
        onCategoryChange,
      },
      { "no-results": slot("noResults") },
    );
    const group = find(el, ".block-portfolio__filter")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(find(group, ".tabs")!.classList.contains("block-portfolio__tabs")).toBe(true);
    expect(tabLabels()).toEqual(["All work", "Releases", "Field notes", "Empty"]);
    expect(titles(el)).toEqual(["Ottermill", "Quill", "Both"]);
    expect(el.querySelectorAll("ul.block-portfolio__list")).toHaveLength(1);
    expect(status(el)!.textContent).toBe("");
    tabsProps().onValueChange("1");
    await settle();
    expect(onUpdate).toHaveBeenCalledWith("field notes");
    expect(onCategoryChange).toHaveBeenCalledWith("field notes");
    expect(titles(el)).toEqual(["Quill", "Both"]);
    expect(status(el)!.textContent).toBe("Results: 2");
    tabsProps().onValueChange("1");
    expect(onUpdate).toHaveBeenCalledOnce();
    tabsProps().onValueChange("2");
    await settle();
    expect(titles(el)).toEqual([]);
    expect(find(el, ".block-portfolio__empty > .slot")).not.toBeNull();
    expect(status(el)!.textContent).toBe("Results: 0");
    tabsProps().onValueChange("all");
    await settle();
    expect(onUpdate.mock.calls.at(-1)).toEqual([null]);
    expect(titles(el)).toHaveLength(3);
  });

  it("filterLabel, resultsLabel, defaultCategory, and a controlled category that holds", async () => {
    const el = render(Portfolio, {
      items: ITEMS,
      filter: FILTER,
      filterLabel: "Kind",
      resultsLabel: "{count} shown",
      defaultCategory: "releases",
    });
    expect(find(el, ".block-portfolio__filter")!.getAttribute("aria-label")).toBe("Kind");
    expect(titles(el)).toEqual(["Ottermill", "Both"]);
    expect(status(el)!.textContent).toBe("");
    tabsProps().onValueChange("all");
    await settle();
    expect(status(el)!.textContent).toBe("3 shown");
    app!.unmount();
    const onCategoryChange = vi.fn();
    const held = render(Portfolio, {
      items: ITEMS,
      filter: FILTER,
      category: "releases",
      onCategoryChange,
    });
    tabsProps().onValueChange("1");
    await settle();
    expect(onCategoryChange).toHaveBeenCalledWith("field notes");
    expect(tabsProps().modelValue).toBe("0");
    expect(titles(held)).toEqual(["Ottermill", "Both"]);
    expect(status(held)!.textContent).toBe("");
  });

  it("a category narrows nothing without the filter; no-results stands in for no items", () => {
    const el = render(Portfolio, { items: ITEMS, defaultCategory: "releases" });
    expect(titles(el)).toHaveLength(3);
    app!.unmount();
    const empty = render(
      Portfolio,
      { items: [] },
      { "no-results": slot("noResults"), actions: slot("actions") },
    );
    expect(find(empty, ".block-portfolio__body > .block-portfolio__empty > .slot")).not.toBeNull();
    app!.unmount();
    const bare = render(Portfolio, { title: "T", items: [] }, { actions: slot("actions") });
    expect(find(bare, ".block-portfolio__empty")).toBeNull();
    expect(find(bare, ".section-header__actions > .slot")).not.toBeNull();
  });

  it("a project with a `to` is a link through linkAs", () => {
    const items = [{ title: "Routed", to: "/routed", image: { src: "a.png", alt: "" } }];
    const el = render(Portfolio, { items, linkAs: RouterLink });
    expect(find(el, ".block-entry__title > a")!.getAttribute("href")).toBe("/app/routed");
    app!.unmount();
    expect(find(render(Portfolio, { items }), "a")).toBeNull();
  });

  it("hydrates a filtered list without a mismatch, its live region empty", async () => {
    const { html } = await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            Portfolio,
            { title: "T", items: ITEMS, filter: FILTER, defaultCategory: "releases" },
            { "no-results": slot("noResults") },
          ),
      }),
    );
    expect(html).toContain('<p class="block-portfolio__status" role="status"></p>');
  });
});

describe("Careers", () => {
  const DEPARTMENTS = [
    { id: "design", label: "Design" },
    { id: "engineering", label: "Engineering" },
    { id: "support", label: "Support" },
  ];
  const JOBS: CareersJob[] = [
    {
      id: "designer",
      title: "Product designer",
      href: "#designer",
      department: "design",
      location: "Lisbon",
      type: "Full-time",
      description: "Shape the flows.",
      tags: ["New"],
    },
    { id: "platform", title: "Platform engineer", href: "#platform", department: "engineering" },
    { id: "writer", title: "Technical writer", department: "engineering", type: "Contract" },
  ];
  const BASE = { jobs: JOBS, departments: DEPARTMENTS, allLabel: "All" };
  const noJobs = { "no-jobs": slot("noJobs") };
  const groups = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-careers__group")];
  const jobTitles = (el: Element) =>
    [...el.querySelectorAll(".block-careers__title")].map((title) => title.textContent!.trim());
  const status = (el: Element) => find(el, '.block-careers__status[role="status"]');

  it("defaults: tabs, the openings in the chosen panel, grouped by department", () => {
    const el = render(Careers, { title: "Open roles", ...BASE }, noJobs);
    expect(el.className).toBe(
      `${SECTION} ${blockCareersStyles({ filter: "tabs", align: "start" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Open roles");
    expect(classesOf(find(el, ".block-careers__body"))[0]).toContain("block-careers__tabs");
    expect(tabLabels()).toEqual(["All", "Design", "Engineering", "Support"]);
    expect(el.querySelectorAll(".block-careers__groups")).toHaveLength(1);
    expect(find(el, '[role="tabpanel"] .block-careers__groups')).not.toBeNull();
    expect(status(el)!.textContent).toBe("");
    const [design, engineering] = groups(el);
    expect(groups(el)).toHaveLength(2);
    const department = find(design!, ".block-careers__department")!;
    expect(department.tagName).toBe("H3");
    expect(department.textContent).toBe("Design");
    const count = find(design!, ".block-careers__count")!;
    expect(find(count, ".tag")!.getAttribute("aria-hidden")).toBe("true");
    expect(find(count, ".tag")!.textContent).toBe("1");
    expect(find(count, ".block-careers__count-label")!.textContent).toBe("Openings: 1");
    expect(find(engineering!, ".block-careers__count-label")!.textContent).toBe("Openings: 2");
    const [linked, , plain] = [...el.querySelectorAll<HTMLElement>(".block-careers__job")];
    expect(linked!.className).toBe("block-careers__job block-careers__job--linked");
    const heading = find(linked!, ".block-careers__title")!;
    expect(heading.tagName).toBe("H4");
    const link = find(heading, "a")!;
    expect(link.getAttribute("href")).toBe("#designer");
    expect(link.classList.contains("block-careers__link")).toBe(true);
    expect(find(linked!, ".block-careers__tags > .tag")!.className).toContain("tag--brand");
    expect(find(linked!, ".block-careers__description")!.textContent).toBe("Shape the flows.");
    expect(classesOf(find(linked!, ".block-careers__facts"))).toEqual([
      "block-careers__fact block-careers__fact--location",
      "block-careers__fact block-careers__fact--type",
    ]);
    expect(plain!.className).toBe("block-careers__job");
    expect(find(plain!, "a")).toBeNull();
    expect(classesOf(find(plain!, ".block-careers__facts"))).toEqual([
      "block-careers__fact block-careers__fact--type",
    ]);
  });

  it("choosing a department narrows, reports and announces; a re-select does nothing", async () => {
    const onUpdate = vi.fn();
    const onDepartmentChange = vi.fn();
    const el = render(
      Careers,
      { ...BASE, "onUpdate:department": onUpdate, onDepartmentChange },
      noJobs,
    );
    tabsProps().onValueChange("1");
    await settle();
    expect(onUpdate).toHaveBeenCalledWith("engineering");
    expect(onDepartmentChange).toHaveBeenCalledWith("engineering");
    expect(jobTitles(el)).toEqual(["Platform engineer", "Technical writer"]);
    expect(status(el)!.textContent).toBe("Results: 2");
    tabsProps().onValueChange("1");
    expect(onUpdate).toHaveBeenCalledOnce();
    tabsProps().onValueChange("2");
    await settle();
    expect(find(el, ".block-careers__empty > .slot")).not.toBeNull();
    expect(status(el)!.textContent).toBe("Results: 0");
    tabsProps().onValueChange("all");
    await settle();
    expect(onUpdate.mock.calls.at(-1)).toEqual([null]);
  });

  it("filter select: a Select named by filterLabel, the openings after it", async () => {
    const onDepartmentChange = vi.fn();
    const el = render(
      Careers,
      {
        ...BASE,
        filter: "select",
        filterLabel: "Team",
        resultsLabel: "{count} left",
        openingsLabel: "{count} open",
        defaultDepartment: "design",
        onDepartmentChange,
      },
      noJobs,
    );
    expect(el.className).toContain("block-careers--filter-select");
    expect(classesOf(find(el, ".block-careers__body"))).toEqual([
      "block-careers__controls",
      "block-careers__status",
      "block-careers__groups",
    ]);
    const select = handedWhere((props) => Array.isArray(props.options));
    expect(select.label).toBe("Team");
    expect(select.modelValue).toBe("0");
    expect(select.options.map((option: { value: string }) => option.value)).toEqual([
      "all",
      "0",
      "1",
      "2",
    ]);
    expect(jobTitles(el)).toEqual(["Product designer"]);
    expect(find(el, ".block-careers__count-label")!.textContent).toBe("1 open");
    select.onValueChange("1");
    await settle();
    expect(onDepartmentChange).toHaveBeenCalledWith("engineering");
    expect(status(el)!.textContent).toBe("2 left");
  });

  it("filter none, and nothing to narrow: no control, no live region, department ignored", () => {
    const el = render(Careers, { ...BASE, filter: "none", department: "design" }, noJobs);
    expect(el.className).toContain("block-careers--filter-none");
    expect(classesOf(find(el, ".block-careers__body"))).toEqual(["block-careers__groups"]);
    expect(jobTitles(el)).toHaveLength(3);
    app!.unmount();
    const empty = render(Careers, { ...BASE, jobs: [] }, noJobs);
    expect(empty.className).toContain("block-careers--filter-none");
    expect(find(empty, ".block-careers__body > .block-careers__empty > .slot")).not.toBeNull();
    app!.unmount();
    const unlisted = render(Careers, { jobs: JOBS, departments: [], allLabel: "All" }, noJobs);
    expect(unlisted.className).toContain("block-careers--filter-none");
  });

  it("an unlisted department's jobs go last, headed by otherLabel or by nothing", () => {
    const jobs = [...JOBS, { title: "Analyst", department: "finance" }];
    const el = render(Careers, { ...BASE, jobs, otherLabel: "Other", headingLevel: 5 }, noJobs);
    const last = groups(el).at(-1)!;
    expect(find(last, ".block-careers__department")!.textContent).toBe("Other");
    expect(find(last, ".block-careers__department")!.tagName).toBe("H5");
    expect(find(last, ".block-careers__title")!.tagName).toBe("H6");
    app!.unmount();
    const bare = render(Careers, { ...BASE, jobs, title: "T" }, noJobs);
    const group = groups(bare).at(-1)!;
    expect(find(group, ".block-careers__group-header")).toBeNull();
    // No heading over it: the job takes the group's level.
    expect(find(group, ".block-careers__title")!.tagName).toBe("H3");
  });

  it("a controlled department holds; align, actions and footer", async () => {
    const onDepartmentChange = vi.fn();
    const el = render(
      Careers,
      { title: "T", ...BASE, align: "center", department: "design", onDepartmentChange },
      { ...noJobs, actions: slot("actions"), footer: slot("footer") },
    );
    expect(el.className).toContain("block-careers--align-center");
    tabsProps().onValueChange("1");
    await settle();
    expect(onDepartmentChange).toHaveBeenCalledWith("engineering");
    expect(tabsProps().modelValue).toBe("0");
    expect(jobTitles(el)).toEqual(["Product designer"]);
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    expect(find(el, ".block-careers__layout > .block-careers__footer > .slot")).not.toBeNull();
    app!.unmount();
    expect(find(render(Careers, BASE, noJobs), ".block-careers__footer")).toBeNull();
  });

  it("a job with a `to` is a link through linkAs, and not a link without one", () => {
    const onClick = vi.fn();
    const jobs = [{ title: "Routed", to: "/routed", department: "design", onClick }];
    const el = render(Careers, { ...BASE, jobs, linkAs: RouterLink }, noJobs);
    const link = find(el, ".block-careers__title > a")!;
    expect(link.getAttribute("href")).toBe("/app/routed");
    expect(link.classList.contains("block-careers__link")).toBe(true);
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    navigated.length = 0;
    app!.unmount();
    const plain = render(Careers, { ...BASE, jobs }, noJobs);
    expect(find(plain, ".block-careers__job a")).toBeNull();
    expect(find(plain, ".block-careers__job")!.className).toBe("block-careers__job");
  });

  it("hydrates its tabs without a mismatch, the live region empty", async () => {
    const { html } = await hydratesCleanly(() =>
      createSSRApp({
        render: () => h(Careers, { title: "T", ...BASE, defaultDepartment: "design" }, noJobs),
      }),
    );
    expect(html).toContain('<p class="block-careers__status" role="status"></p>');
  });
});

describe("Events", () => {
  const EVENTS: EventItem[] = [
    {
      title: "Systems day",
      href: "#systems",
      day: "14",
      month: "Mar",
      date: "14 March 2026, 18:00",
      dateTime: "2026-03-14T18:00",
      location: "Lisbon studio",
      description: "A day on design systems.",
      image: { src: "a.png", alt: "", width: 800, height: 450 },
      tags: ["Workshop"],
      action: { label: "Register", href: "#register" },
    },
    { title: "Office hours", day: "2", month: "Apr", date: "2 April 2026" },
  ];
  const events = (el: Element) => [...el.querySelectorAll<HTMLElement>("article.block-event")];

  it("defaults: rows, each a date block, the details and the action", () => {
    const el = render(Events, { title: "Events", events: EVENTS });
    expect(el.className).toBe(
      `${SECTION} ${blockEventsStyles({ variant: "list", align: "start" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Events");
    expect(find(el, "ul")!.className).toBe("block-events__list");
    const [full, plain] = events(el);
    expect(full!.className).toBe("block-event block-event--linked");
    expect(classesOf(full)).toEqual([
      "block-event__date",
      "block-event__body",
      "block-event__action",
    ]);
    const date = find(full!, ".block-event__date")!;
    expect(date.getAttribute("aria-hidden")).toBe("true");
    expect(date.textContent!.replace(/\s+/g, "")).toBe("14Mar");
    expect(classesOf(find(full!, ".block-event__body"))).toEqual([
      "block-event__title text-strong-body-large",
      "block-event__tags",
      "block-event__facts text-default-body-medium",
      "block-event__description text-default-body-medium",
    ]);
    const heading = find(full!, ".block-event__title")!;
    expect(heading.tagName).toBe("H3");
    expect(find(heading, "a")!.getAttribute("href")).toBe("#systems");
    expect(find(heading, "a")!.classList.contains("block-event__link")).toBe(true);
    expect(find(full!, "time")!.getAttribute("datetime")).toBe("2026-03-14T18:00");
    expect(find(full!, ".block-event__fact--location")!.textContent!.trim()).toBe("Lisbon studio");
    const action = find(full!, ".block-event__action > a")!;
    expect(action.className).toContain("btn--secondary");
    expect(action.className).toContain("btn--sm");
    expect(find(full!, "img")).toBeNull();
    expect(plain!.className).toBe("block-event");
    expect(classesOf(plain)).toEqual(["block-event__date", "block-event__body"]);
    expect(find(plain!, "a")).toBeNull();
    expect(find(plain!, "time")!.hasAttribute("datetime")).toBe(false);
  });

  it("cards: a Card each, the picture and date block in its media; columns, align, headingLevel", () => {
    const el = render(Events, {
      events: EVENTS,
      variant: "cards",
      columns: 2,
      align: "center",
      headingLevel: 4,
    });
    expect(el.className).toContain("block-events--cards block-events--align-center");
    expect(find(el, "ul")!.className).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-md block-events__list",
    );
    const [full, plain] = events(el);
    const card = find(full!, ".block-event__card")!;
    expect(classesOf(card)).toEqual([
      "block-event__media block-event__media--image",
      "block-event__body",
      "block-event__action",
    ]);
    expect(classesOf(find(card, ".block-event__media"))).toEqual([
      "block-event__image",
      "block-event__date",
    ]);
    expect(find(card, "img")!.getAttribute("loading")).toBe("lazy");
    expect(find(plain!, ".block-event__media")!.className).toBe("block-event__media");
    expect(find(full!, ".block-event__title")!.tagName).toBe("H4");
    app!.unmount();
    expect(find(render(Events, { events: EVENTS, variant: "cards" }), "ul")!.className).toContain(
      "block-grid--cols-3",
    );
  });

  it("slots: actions, footer, and no-events only in place of an empty list", () => {
    const slots = {
      actions: slot("actions"),
      footer: slot("footer"),
      "no-events": slot("noEvents"),
    };
    const el = render(Events, { title: "T", events: EVENTS }, slots);
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    expect(find(el, ".block-events__footer > .slot")).not.toBeNull();
    expect(find(el, ".block-events__empty")).toBeNull();
    app!.unmount();
    const empty = render(Events, { events: [] }, slots);
    expect(find(empty, "ul")).toBeNull();
    expect(find(empty, ".block-events__empty > .slot")).not.toBeNull();
    app!.unmount();
    expect(classesOf(find(render(Events, { events: [] }), ".block-events__layout"))).toEqual([]);
  });

  it("an event and its action with a `to` go through linkAs", () => {
    const onClick = vi.fn();
    const routed = [
      {
        title: "Routed",
        to: "/event",
        onClick,
        day: "1",
        month: "May",
        date: "1 May",
        action: { label: "Register", to: "/register" },
      },
    ];
    const el = render(Events, { events: routed, linkAs: RouterLink });
    const link = find(el, ".block-event__title > a")!;
    expect(link.getAttribute("href")).toBe("/app/event");
    expect(find(el, ".block-event__action > a")!.getAttribute("href")).toBe("/app/register");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    navigated.length = 0;
    app!.unmount();
    const plain = render(Events, { events: routed });
    expect(find(plain, ".block-event__title > a")).toBeNull();
    expect(events(plain)[0]!.className).toBe("block-event");
  });

  it.each(["list", "cards"] as const)("hydrates %s without a mismatch", async (variant) => {
    await hydratesCleanly(() =>
      createSSRApp({ render: () => h(Events, { title: "T", events: EVENTS, variant }) }),
    );
  });
});

describe("Changelog", () => {
  const RELEASES: ChangelogRelease[] = [
    {
      version: "3.2.0",
      date: "12 May 2025",
      dateTime: "2025-05-12",
      badge: "Latest",
      title: "Charts",
      summary: "Line and bar.",
      content: "notes",
      changes: [
        { type: "fixed", text: "Menus close.", href: "#409" },
        { type: "added", text: "Charts." },
        { text: "Housekeeping." },
        { type: "added", text: "A palette." },
      ],
    },
    { id: "v3-1", version: "3.1.0" },
  ];
  const contentSlot = ({ release, index }: { release: ChangelogRelease; index: number }) =>
    h("div", { class: "slot", "data-index": index }, String(release.content));
  const releases = (el: Element) => [
    ...el.querySelectorAll<HTMLElement>("article.block-changelog__release"),
  ];

  it("defaults: a rail of releases, each anchored by its version, its changes grouped by kind", () => {
    const el = render(Changelog, { title: "Changelog", releases: RELEASES });
    expect(el.className).toBe(
      `${SECTION} ${blockChangelogStyles({ variant: "rail", align: "start" })}`,
    );
    expect(labelOf(el)!.textContent).toBe("Changelog");
    expect(find(el, ".block-changelog__layout > ol")!.className).toBe("block-changelog__list");
    const [full, bare] = releases(el);
    expect(full!.id).toBe("3.2.0");
    expect(bare!.id).toBe("v3-1");
    const version = find(full!, ".block-changelog__version")!;
    expect(version.tagName).toBe("H3");
    expect(find(version, "a.block-changelog__anchor")!.getAttribute("href")).toBe("#3.2.0");
    expect(classesOf(find(full!, ".block-changelog__meta")).map((c) => c.split(" ")[0])).toEqual([
      "block-changelog__version",
      "tag",
      "block-changelog__date",
    ]);
    expect(find(full!, ".block-changelog__badge")!.textContent).toBe("Latest");
    expect(find(full!, "time")!.getAttribute("datetime")).toBe("2025-05-12");
    // No `#release-content`: no wrapper for it.
    expect(classesOf(find(full!, ".block-changelog__body")).map((c) => c.split(" ")[0])).toEqual([
      "block-changelog__title",
      "block-changelog__summary",
      "block-changelog__groups",
    ]);
    const groups = [...full!.querySelectorAll(".block-changelog__group")];
    expect(
      groups.map((group) => find(group, ".block-changelog__kind")?.textContent ?? null),
    ).toEqual(["Added", "Fixed", null]);
    expect(find(groups[0]!, ".block-changelog__kind")!.className).toContain("tag--success");
    expect(
      [...groups[0]!.querySelectorAll(".block-changelog__change-text")].map((t) => t.textContent),
    ).toEqual(["Charts.", "A palette."]);
    const link = find(groups[1]!, "a.block-changelog__change-link")!;
    expect(link.getAttribute("href")).toBe("#409");
    expect(link.getAttribute("aria-label")).toBe("View change: Menus close.");
    expect(link.className).toContain("btn--ghost");
    expect(link.className).toContain("btn--icon-only");
    expect(classesOf(find(bare!, ".block-changelog__meta")).map((c) => c.split(" ")[0])).toEqual([
      "block-changelog__version",
    ]);
    expect(classesOf(find(bare!, ".block-changelog__body"))).toEqual([]);
  });

  it("groupChanges false keeps the order, a Tag a line; changeLabels and changeLinkLabel", () => {
    const el = render(Changelog, {
      releases: RELEASES,
      groupChanges: false,
      changeLabels: { added: "New" },
      changeLinkLabel: "See",
    });
    const list = find(el, "ul.block-changelog__changes")!;
    expect(list.className).toBe(
      "block-changelog__changes block-changelog__changes--flat text-default-body-medium",
    );
    const lines = [...list.querySelectorAll(":scope > li.block-changelog__change")];
    expect(lines.map((line) => find(line, ".block-changelog__kind")?.textContent ?? null)).toEqual([
      "Fixed",
      "New",
      null,
      "New",
    ]);
    expect(find(lines[0]!, ".block-changelog__change-main > a")!.getAttribute("aria-label")).toBe(
      "See: Menus close.",
    );
    expect(find(el, ".block-changelog__groups")).toBeNull();
  });

  it("variant, align, headingLevel and `as`", () => {
    const el = render(Changelog, {
      releases: RELEASES,
      variant: "list",
      align: "center",
      headingLevel: 4,
      as: "div",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain("block-changelog--list block-changelog--align-center");
    expect(find(el, ".block-changelog__version")!.tagName).toBe("H4");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws #release-content only for releases with content, and #actions and #footer", () => {
    const seen: number[] = [];
    const el = render(
      Changelog,
      { title: "T", releases: RELEASES },
      {
        actions: slot("actions"),
        footer: slot("footer"),
        "release-content": (scope: { release: ChangelogRelease; index: number }) => {
          seen.push(scope.index);
          return contentSlot(scope);
        },
      },
    );
    expect(seen).toEqual([0]);
    expect(
      find(el, ".block-changelog__summary + .block-changelog__content > .slot")!.textContent,
    ).toBe("notes");
    expect(find(el, ".section-header__actions > .slot")).not.toBeNull();
    expect(find(el, ".block-changelog__footer > .slot")).not.toBeNull();
    app!.unmount();
    expect(find(render(Changelog, { releases: RELEASES }), ".block-changelog__footer")).toBeNull();
  });

  it("a change with a `to` links through linkAs, named by the label", () => {
    const releases = [{ version: "1.0.0", changes: [{ text: "Routed.", to: "/pull/1" }] }];
    const el = render(Changelog, { releases, linkAs: RouterLink });
    const link = find(el, "a.block-changelog__change-link")!;
    expect(link.getAttribute("href")).toBe("/app/pull/1");
    expect(link.textContent).toBe("View change: Routed.");
    app!.unmount();
    expect(find(render(Changelog, { releases }), "a.block-changelog__change-link")).toBeNull();
  });

  it("hydrates without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(Changelog, { title: "T", releases: RELEASES }, { "release-content": contentSlot }),
      }),
    );
  });
});

describe("LinkPage", () => {
  const LINKS = [
    { label: "Docs", href: "#docs", featured: true },
    { label: "Builder", href: "#builder", description: "Pick a colour", icon: StubIcon },
    { id: "new", label: "What's new", href: "#new" },
  ];
  const SOCIALS = [
    { label: "Email", href: "#email", icon: StubIcon },
    { label: "Newsletter", href: "#news" },
  ];

  it("defaults: a filled div, the name an h1 under a hidden avatar, the links a nav list", () => {
    const el = render(LinkPage, { name: "Vinny Rossi", links: LINKS });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe(
      "block-link-page block-link-page--tone-default block-link-page--fill",
    );
    expect(el.hasAttribute("data-tone")).toBe(false);
    expect(classesOf(find(el, ".block-link-page__inner"))).toEqual([
      "block-link-page__header",
      "block-link-page__nav",
    ]);
    const avatar = find(el, ".block-link-page__avatar")!;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    const name = find(el, ".block-link-page__name")!;
    expect(name.tagName).toBe("H1");
    expect(name.textContent).toBe("Vinny Rossi");
    expect(find(el, ".block-link-page__description")).toBeNull();
    expect(find(el, "nav")!.getAttribute("aria-label")).toBe("Links");
    const links = [...el.querySelectorAll<HTMLElement>("li.block-link-page__item > a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#docs", "#builder", "#new"]);
    expect(links[0]!.className).toContain("btn--primary");
    expect(links[1]!.className).toContain("btn--secondary");
    expect(links.every((a) => a.classList.contains("block-link-page__link"))).toBe(true);
    expect(links[0]!.className).toContain("btn--lg");
    // An icon before the label, which stays.
    expect(links[1]!.classList.contains("btn--icon-only")).toBe(false);
    expect(classesOf(links[1]).length).toBe(2);
    const [before, text] = [...links[1]!.children];
    expect(before!.matches("svg") || before!.querySelector("svg") != null).toBe(true);
    expect(text!.className).toBe("block-link-page__text");
    expect(classesOf(find(links[1]!, ".block-link-page__text"))).toEqual([
      "block-link-page__label",
      "block-link-page__detail text-default-body-small",
    ]);
    expect(classesOf(find(links[0]!, ".block-link-page__text"))).toEqual([
      "block-link-page__label",
    ]);
    expect(links[1]!.hasAttribute("aria-label")).toBe(false);
  });

  it("tone, fill, headingLevel, labels, description, `as`, and the caller's attributes", () => {
    const el = render(LinkPage, {
      name: "R",
      description: "Design lead.",
      links: LINKS,
      socials: SOCIALS,
      tone: "inverse",
      fill: false,
      headingLevel: 2,
      linksLabel: "Elsewhere",
      socialsLabel: "Profiles",
      as: "main",
      class: "page",
      id: "me",
    });
    expect(el.tagName).toBe("MAIN");
    expect(el.className).toBe("block-link-page block-link-page--tone-inverse page");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(el.id).toBe("me");
    expect(find(el, ".block-link-page__name")!.tagName).toBe("H2");
    expect(find(el, ".block-link-page__description")!.textContent!.trim()).toBe("Design lead.");
    expect(find(el, "nav")!.getAttribute("aria-label")).toBe("Elsewhere");
    expect(find(el, ".block-link-page__socials")!.getAttribute("aria-label")).toBe("Profiles");
  });

  it("socials: an icon named by its label, or a text link; none without links or socials", () => {
    const el = render(
      LinkPage,
      { name: "R", links: LINKS, socials: SOCIALS },
      { footer: slot("footer") },
    );
    const list = find(el, "ul.block-link-page__socials")!;
    expect(list.getAttribute("aria-label")).toBe("Social profiles");
    const [icon, text] = [...list.querySelectorAll<HTMLElement>("li > a")];
    expect(icon!.getAttribute("aria-label")).toBe("Email");
    expect(icon!.className).toContain("btn--ghost");
    expect(icon!.className).toContain("btn--icon-only");
    expect(text!.textContent).toBe("Newsletter");
    expect(text!.className).toContain("btn--link-neutral");
    expect(find(el, ".block-link-page__footer.text-default-body-small > .slot")).not.toBeNull();
    app!.unmount();
    const bare = render(LinkPage, { name: "R", links: [], socials: [] });
    expect(classesOf(find(bare, ".block-link-page__inner"))).toEqual(["block-link-page__header"]);
  });

  it("links with a `to` go through linkAs, and run their onClick", () => {
    const onClick = vi.fn();
    const el = render(LinkPage, {
      name: "R",
      links: [{ label: "Routed", to: "/routed", description: "There", onClick }],
      socials: [{ label: "Feed", to: "/feed" }],
      linkAs: RouterLink,
    });
    const link = find(el, ".block-link-page__item > a")!;
    expect(link.getAttribute("href")).toBe("/app/routed");
    expect(link.classList.contains("block-link-page__link")).toBe(true);
    expect(find(link, ".block-link-page__detail")!.textContent).toBe("There");
    expect(find(el, ".block-link-page__socials a")!.getAttribute("href")).toBe("/app/feed");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(navigated).toEqual(["/routed"]);
    navigated.length = 0;
  });

  it("hydrates without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(LinkPage, { name: "R", links: LINKS, socials: SOCIALS }, { footer: slot("footer") }),
      }),
    );
  });
});

describe("PageLoader", () => {
  /** A loader whose props a test changes after mount. */
  function loader(initial: Record<string, unknown>, slots: SlotFns = {}) {
    const props = ref(initial);
    renderWith(() => h(PageLoader, props.value, slots as unknown as Slots));
    return { props, root: () => host!.firstElementChild as HTMLElement | null };
  }
  const indicator = (el: Element | null) =>
    el ? find(el, ':scope > .block-page-loader__indicator[role="status"]') : null;

  it("defaults: a spinner in a status named Loading, on the first render", () => {
    const el = render(PageLoader);
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--active",
    );
    const status = indicator(el)!;
    expect(status.getAttribute("aria-label")).toBe("Loading");
    const spinner = find(status, ".spinner")!;
    expect(spinner.className).toContain("spinner--xl");
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(find(el, ".block-page-loader__label")).toBeNull();
    expect(find(el, ".block-page-loader__content")).toBeNull();
  });

  it("label, showLabel, variant, fill, `as` and the caller's class", () => {
    const shown = render(PageLoader, { label: "Loading posts", showLabel: true, fill: true });
    expect(shown.className).toContain("block-page-loader--fill");
    expect(indicator(shown)!.hasAttribute("aria-label")).toBe(false);
    expect(find(shown, ".block-page-loader__label")!.textContent).toBe("Loading posts");
    app!.unmount();
    const bar = render(PageLoader, {
      variant: "bar",
      label: "Loading posts",
      showLabel: true,
      as: "main",
      class: "mine",
    });
    expect(bar.tagName).toBe("MAIN");
    expect(bar.className).toBe(
      "block-page-loader block-page-loader--bar block-page-loader--active mine",
    );
    expect(indicator(bar)!.getAttribute("aria-label")).toBe("Loading posts");
    const track = find(bar, ".block-page-loader__bar")!;
    expect(track.getAttribute("aria-hidden")).toBe("true");
    expect(find(track, ".progress")).not.toBeNull();
    expect(find(bar, ".spinner, .block-page-loader__label")).toBeNull();
  });

  it("not loading: nothing alone, the content untouched when wrapping", async () => {
    const alone = loader({ loading: false });
    expect(alone.root()).toBeNull();
    app!.unmount();
    host!.remove();
    const { props, root } = loader({ loading: false }, { default: content });
    expect(root()!.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    const box = find(root()!, ".block-page-loader__content")!;
    expect(box.hasAttribute("aria-busy")).toBe(false);
    expect(box.hasAttribute("inert")).toBe(false);
    expect(indicator(root())).toBeNull();
    props.value = { loading: true };
    await settle();
    expect(root()!.classList.contains("block-page-loader--active")).toBe(true);
    // The same element: the content stays mounted.
    expect(find(root()!, ".block-page-loader__content")).toBe(box);
    expect(box.getAttribute("aria-busy")).toBe("true");
    expect(box.hasAttribute("inert")).toBe(true);
    expect(indicator(root())).not.toBeNull();
    expect(box.textContent).toBe("Content");
  });

  describe("delay", () => {
    it("nothing on the server or the first render; everything together once it passes", async () => {
      vi.useFakeTimers();
      try {
        const html = await ssr(PageLoader, { delay: 200 });
        expect(html).not.toContain("block-page-loader--active");
        expect(html).not.toContain("block-page-loader__indicator");
        expect(html).not.toContain("aria-busy");
        const { root } = loader({ delay: 200 }, { default: content });
        expect(root()!.classList.contains("block-page-loader--active")).toBe(false);
        expect(indicator(root())).toBeNull();
        vi.advanceTimersByTime(199);
        await nextTick();
        expect(indicator(root())).toBeNull();
        vi.advanceTimersByTime(1);
        await nextTick();
        expect(root()!.classList.contains("block-page-loader--active")).toBe(true);
        expect(indicator(root())).not.toBeNull();
        const box = find(root()!, ".block-page-loader__content")!;
        expect(box.getAttribute("aria-busy")).toBe("true");
        expect(box.hasAttribute("inert")).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it("a load that ends inside its delay never shows; a new load waits again", async () => {
      vi.useFakeTimers();
      try {
        const { props, root } = loader({ delay: 200, loading: true }, { default: content });
        vi.advanceTimersByTime(100);
        props.value = { delay: 200, loading: false };
        await nextTick();
        vi.advanceTimersByTime(500);
        await nextTick();
        expect(indicator(root())).toBeNull();
        props.value = { delay: 200, loading: true };
        await nextTick();
        vi.advanceTimersByTime(199);
        await nextTick();
        expect(indicator(root())).toBeNull();
        vi.advanceTimersByTime(1);
        await nextTick();
        expect(indicator(root())).not.toBeNull();
        // A changed delay waits again from the start.
        props.value = { delay: 300, loading: true };
        await nextTick();
        expect(indicator(root())).toBeNull();
        vi.advanceTimersByTime(300);
        await nextTick();
        expect(indicator(root())).not.toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it("clears its timer when it is destroyed", () => {
      vi.useFakeTimers();
      try {
        loader({ delay: 200 });
        expect(vi.getTimerCount()).toBe(1);
        app!.unmount();
        expect(vi.getTimerCount()).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it("hydrates a delayed loader and an immediate one without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({ render: () => h(PageLoader, { delay: 600_000 }, { default: content }) }),
    );
    app!.unmount();
    host!.remove();
    await hydratesCleanly(() =>
      createSSRApp({ render: () => h(PageLoader, { variant: "bar" }, { default: content }) }),
    );
  });
});

// ── Wave 4: commerce ────────────────────────────────────────────────────────
//
// ProductCard, ProductGrid, ProductHeader, CategoryFilters, Cart and Checkout.
// The parity gate compares their markup with React's and the browser scenarios
// drive their state in a real browser; these cover each prop, slot, emit and
// default one at a time, the link override, and what a mount changes.

/** The props handed to every component `match` accepts, in the tree's order. */
function handedAll(match: (props: Record<string, any>) => boolean): Record<string, any>[] {
  const out: Record<string, any>[] = [];
  const walk = (vnode: any): void => {
    if (!vnode || typeof vnode !== "object") return;
    if (vnode.component) {
      if (vnode.props && match(camelKeys(vnode.props))) out.push(camelKeys(vnode.props));
      else walk(vnode.component.subTree);
      return;
    }
    if (Array.isArray(vnode.children)) for (const child of vnode.children) walk(child);
  };
  walk(app!._instance!.subTree);
  return out;
}
/**
 * Mounts `view` over its own server render, and fails on anything Vue says
 * about the block's own markup. One of @ui-organized/vue's components doesn't
 * hydrate cleanly by itself, and its reports are let through: Select teleports
 * its closed popup, which this harness (like HeaderNav's Sheet above) has no
 * server render of in `document.body`.
 */
async function hydratesButForTheLibrary(view: () => App) {
  const result = await hydrate(view);
  const text = (arg: unknown) =>
    arg instanceof Element ? arg.outerHTML : typeof arg === "string" ? arg : "";
  // Every report about the popup names the part it was hydrating.
  const libraries = (call: unknown[]) =>
    /Hydration \w+ mismatch/.test(String(call[0])) &&
    call.map(text).join(" ").includes("<SelectPositioner");
  expect(result.warn.mock.calls.filter((call) => !libraries(call))).toEqual([]);
  expect(
    result.error.mock.calls.filter(
      (call) => call[0] !== "Hydration completed but contains mismatches.",
    ),
  ).toEqual([]);
  return result;
}

/** The library NumberFields a block drew. */
const numberFields = () => handedAll((props) => "min" in props && "onValueChange" in props);
const texts = (el: Element, selector: string) =>
  [...el.querySelectorAll(selector)].map((node) => node.textContent!.trim());
const press = async (el: Element | null | undefined) => {
  (el as HTMLElement).click();
  await settle();
};

const PICTURE = { src: "/mug.png", alt: "A stoneware mug", width: 400, height: 300 };
const MUG: Product = {
  id: "mug",
  title: "Stoneware mug",
  href: "/products/mug",
  description: "Holds 350 ml.",
  image: PICTURE,
  price: { amount: "$24.00", compareAt: "$30.00" },
  rating: { value: 4.5, count: 128 },
  badges: [{ label: "Sale", variant: "success" }, { label: "New" }],
  stock: "In stock",
};
const PLAIN: Product = { id: "plate", title: "Plate", price: { amount: "$12.00" } };

describe("ProductCard", () => {
  const card = (el: Element) => find(el, ".block-product-card__add");

  it("defaults: an article with the image, badges, title link, rating, price and stock", () => {
    const el = render(ProductCard, { product: MUG });
    expect(el.tagName).toBe("ARTICLE");
    expect(el.className).toBe(
      blockProductCardStyles({
        layout: "stacked",
        aspectRatio: "square",
        linked: true,
        media: true,
      }),
    );
    const image = find(el, "img")!;
    expect(image.getAttribute("src")).toBe("/mug.png");
    expect(image.getAttribute("alt")).toBe("A stoneware mug");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect([...el.querySelectorAll(".tag")].map((tag) => tag.textContent!.trim())).toEqual([
      "Sale",
      "New",
    ]);
    expect(find(el, ".tag")!.className).toContain("tag--success");
    const title = find(el, "h3")!;
    expect(title.id).not.toBe("");
    const link = find(title, "a.block-product-card__link")!;
    expect(link.getAttribute("href")).toBe("/products/mug");
    expect(link.textContent!.trim()).toBe("Stoneware mug");
    expect(find(el, ".block-product-card__description")!.textContent!.trim()).toBe("Holds 350 ml.");
    expect(find(el, ".block-product-card__stock")!.textContent!.trim()).toBe("In stock");
    // No addLabel and no actions: no actions row.
    expect(card(el)).toBeNull();
    expect(find(el, ".block-product-card__extra")).toBeNull();
  });

  it("the stars are a picture; the rating and its count are said once, in words", () => {
    const el = render(ProductCard, { product: MUG });
    const rating = find(el, ".block-product__rating")!;
    expect(rating.tagName).toBe("DIV");
    const stars = find(rating, ".block-product__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    expect(find(stars, '[data-scope="rating-group"]')).not.toBeNull();
    expect(texts(rating, ".block-product__sr")).toEqual(["4.5 out of 5 stars", "Reviews: 128"]);
    const count = find(rating, ".block-product__reviews")!;
    expect(count.textContent).toBe("128");
    expect(count.getAttribute("aria-hidden")).toBe("true");
  });

  it("takes its own words for the rating, and leaves the count out without one", () => {
    const el = render(ProductCard, {
      product: { ...PLAIN, rating: { value: 3, max: 10 } },
      ratingLabel: "{value} of {max}",
    });
    expect(texts(el, ".block-product__sr")).toEqual(["3 of 10"]);
    expect(find(el, ".block-product__reviews")).toBeNull();
  });

  it("a reduced price reads as now and was; a plain one is bare", () => {
    const el = render(ProductCard, { product: MUG });
    const price = find(el, ".block-product__price")!;
    expect(price.tagName).toBe("P");
    expect(price.textContent).toBe("Now $24.00Was $30.00");
    expect(find(price, ".block-product__amount")!.textContent).toBe("Now $24.00");
    expect(find(price, "s.block-product__compare")!.textContent).toBe("Was $30.00");
    expect(texts(price, ".block-product__sr")).toEqual(["Now", "Was"]);
    app!.unmount();
    const words = render(ProductCard, { product: MUG, priceLabel: "Sale", compareAtLabel: "" });
    expect(texts(words, ".block-product__price .block-product__sr")).toEqual(["Sale"]);
    app!.unmount();
    const plain = render(ProductCard, { product: PLAIN });
    expect(find(plain, ".block-product__price")!.textContent).toBe("$12.00");
    expect(find(plain, ".block-product__price .block-product__sr")).toBeNull();
    expect(find(plain, ".block-product__compare")).toBeNull();
  });

  it("a product without an href is plain, with no image, badges, rating or stock", () => {
    const el = render(ProductCard, { product: PLAIN });
    expect(el.className).toBe(
      blockProductCardStyles({
        layout: "stacked",
        aspectRatio: "square",
        linked: false,
        media: false,
      }),
    );
    expect(find(el, "a")).toBeNull();
    expect(find(el, "h3")!.textContent).toBe("Plate");
    for (const part of ["img", ".tag", ".block-product__rating", ".block-product-card__stock"]) {
      expect(find(el, part)).toBeNull();
    }
  });

  it("layout, aspectRatio, headingLevel, `as` and a caller's class and attributes", () => {
    const el = render(ProductCard, {
      product: MUG,
      layout: "row",
      aspectRatio: "portrait",
      headingLevel: 2,
      as: "li",
      class: "mine",
      "data-test": "card",
    });
    expect(el.tagName).toBe("LI");
    expect(el.className).toBe(
      `${blockProductCardStyles({ layout: "row", aspectRatio: "portrait", linked: true, media: true })} mine`,
    );
    expect(el.getAttribute("data-test")).toBe("card");
    expect(find(el, "h2")).not.toBeNull();
  });

  it("the add button reports the product's id, and the title describes it", async () => {
    const onProductAdd = vi.fn();
    const el = render(ProductCard, { product: MUG, addLabel: "Add to cart", onProductAdd });
    const add = card(el)!;
    expect(add.textContent!.trim()).toBe("Add to cart");
    expect(add.className).toContain("btn--primary");
    expect(add.className).toContain("btn--sm");
    expect(add.getAttribute("aria-describedby")).toBe(find(el, "h3")!.id);
    await press(add);
    expect(onProductAdd).toHaveBeenCalledWith("mug");
  });

  it("shows the add button pending while adding", () => {
    const el = render(ProductCard, { product: MUG, addLabel: "Add", adding: true });
    expect(card(el)!.getAttribute("aria-busy")).toBe("true");
  });

  it("an unavailable product's button is secondary, disabled, and says so", async () => {
    const onProductAdd = vi.fn();
    const el = render(ProductCard, {
      product: { ...MUG, unavailable: true },
      addLabel: "Add",
      unavailableLabel: "Sold out",
      adding: true,
      onProductAdd,
    });
    const add = card(el) as HTMLButtonElement;
    expect(add.textContent!.trim()).toBe("Sold out");
    expect(add.className).toContain("btn--secondary");
    expect(add.disabled).toBe(true);
    expect(add.getAttribute("aria-busy")).not.toBe("true");
    await press(add);
    expect(onProductAdd).not.toHaveBeenCalled();
    app!.unmount();
    const bare = render(ProductCard, { product: { ...MUG, unavailable: true }, addLabel: "Add" });
    expect(card(bare)!.textContent!.trim()).toBe("Add");
  });

  it("the actions slot sits beside the add button, or alone", () => {
    const el = render(ProductCard, { product: MUG, addLabel: "Add" }, { actions: slot("actions") });
    expect(classesOf(find(el, ".block-product-card__actions"))).toEqual([
      expect.stringContaining("block-product-card__add"),
      "block-product-card__extra",
    ]);
    app!.unmount();
    const alone = render(ProductCard, { product: MUG }, { actions: slot("actions") });
    expect(card(alone)).toBeNull();
    expect(find(alone, ".block-product-card__extra > [data-slot='actions']")).not.toBeNull();
  });

  it("links a product with a `to` through linkAs; without linkAs it stays plain", () => {
    const routed: Product = { ...PLAIN, to: "/plate" };
    const el = render(ProductCard, { product: routed, linkAs: RouterLink });
    const link = find(el, "h3 > a")!;
    expect(link.getAttribute("href")).toBe("/app/plate");
    expect(link.classList.contains("router-link")).toBe(true);
    expect(link.classList.contains("block-product-card__link")).toBe(true);
    expect(el.className).toContain("block-product-card--linked");
    app!.unmount();
    const plain = render(ProductCard, { product: routed });
    expect(find(plain, "a")).toBeNull();
  });

  it("hydrates its server render without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(ProductCard, { product: MUG, addLabel: "Add" }, { actions: slot("actions") }),
      }),
    );
  });
});

describe("ProductGrid", () => {
  const PRODUCTS: ProductGridProduct[] = [MUG, PLAIN, { ...PLAIN, id: "bowl", title: "Bowl" }];
  const SORT = {
    label: "Sort by",
    options: [
      { value: "featured", label: "Featured" },
      { value: "price", label: "Price" },
    ],
  };
  const sortSelect = () => handedWhere((props) => Array.isArray(props.options) && "label" in props);
  const count = (el: Element) => find(el, ".block-product-grid__count");

  it("defaults: a titled section over a grid of cards, three across", () => {
    const el = render(ProductGrid, { title: "Mugs", products: PRODUCTS });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(`${SECTION} ${blockProductGridStyles({ variant: "grid" })}`);
    expect(labelOf(el)!.textContent).toBe("Mugs");
    const list = find(el, "ul.block-product-grid__list")!;
    expect(list.className).toContain("block-grid--cols-3");
    const items = [...list.children];
    expect(items.map((item) => item.tagName)).toEqual(["LI", "LI", "LI"]);
    expect(items.every((item) => item.firstElementChild!.tagName === "ARTICLE")).toBe(true);
    // Under the section's h2, each card's title is an h3.
    expect(texts(el, "h3")).toEqual(["Stoneware mug", "Plate", "Bowl"]);
    expect(find(el, ".block-product-grid__toolbar")).toBeNull();
    expect(find(el, ".block-product-grid__footer")).toBeNull();
  });

  it("variant list is a plain list of horizontal cards; columns 2 and 4", () => {
    const el = render(ProductGrid, { products: PRODUCTS, variant: "list" });
    expect(find(el, ".block-product-grid__list")!.className).toBe("block-product-grid__list");
    expect(find(el, "article")!.className).toContain("block-product-card--row");
    app!.unmount();
    for (const columns of [2, 4] as const) {
      const grid = render(ProductGrid, { products: PRODUCTS, columns });
      expect(find(grid, ".block-product-grid__list")!.className).toContain(
        `block-grid--cols-${columns}`,
      );
      app!.unmount();
    }
  });

  it("without a title the cards take the section's level, and nothing names it", () => {
    const el = render(ProductGrid, { products: PRODUCTS, headingLevel: 3 });
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(texts(el, "h3")).toHaveLength(3);
    app!.unmount();
    const titled = render(ProductGrid, { title: "T", products: PRODUCTS, headingLevel: 3 });
    expect(texts(titled, "h4")).toHaveLength(3);
    app!.unmount();
    const named = render(ProductGrid, { title: "T", products: PRODUCTS, "aria-label": "Mine" });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
    expect(named.getAttribute("aria-label")).toBe("Mine");
  });

  it("gives every card the add button and labels, marks the pending one, and reports an add", async () => {
    const onProductAdd = vi.fn();
    const el = render(ProductGrid, {
      products: [MUG, { ...PLAIN, unavailable: true }],
      addLabel: "Add",
      unavailableLabel: "Sold out",
      addingId: "mug",
      aspectRatio: "landscape",
      ratingLabel: "{value}/{max}",
      onProductAdd,
    });
    const [first, second] = [...el.querySelectorAll<HTMLElement>(".block-product-card__add")];
    expect(first!.getAttribute("aria-busy")).toBe("true");
    expect(second!.textContent!.trim()).toBe("Sold out");
    expect(find(el, "article")!.className).toContain("landscape");
    expect(texts(el, ".block-product__rating .block-product__sr")[0]).toBe("4.5/5");
    app!.unmount();
    const idle = render(ProductGrid, { products: [MUG], addLabel: "Add", onProductAdd });
    await press(find(idle, ".block-product-card__add"));
    expect(onProductAdd).toHaveBeenCalledWith("mug");
  });

  it("runs #product-actions only for the products that carry `actions`", () => {
    const seen: unknown[] = [];
    const el = render(
      ProductGrid,
      { products: [{ ...MUG, actions: "save" }, PLAIN] },
      {
        "product-actions": ((scope: { product: ProductGridProduct; index: number }) => {
          seen.push([scope.product.id, scope.index]);
          return h("button", { class: "save" }, String(scope.product.actions));
        }) as never,
      },
    );
    expect(seen).toEqual([["mug", 0]]);
    const extras = [...el.querySelectorAll(".block-product-card__extra")];
    expect(extras).toHaveLength(1);
    expect(extras[0]!.textContent).toBe("save");
  });

  it("the count is plain text unless announceCount makes it a live region", () => {
    const el = render(ProductGrid, { products: PRODUCTS, countLabel: "3 products" });
    expect(count(el)!.textContent!.trim()).toBe("3 products");
    expect(count(el)!.hasAttribute("role")).toBe(false);
    app!.unmount();
    const live = render(ProductGrid, {
      products: PRODUCTS,
      countLabel: "3 products",
      announceCount: true,
    });
    expect(count(live)!.getAttribute("role")).toBe("status");
  });

  it("builds a toolbar from the count, the slot and the sort", () => {
    const el = render(
      ProductGrid,
      { products: PRODUCTS, countLabel: "3 products", sort: SORT, defaultSortValue: "featured" },
      { toolbar: slot("toolbar") },
    );
    const toolbar = find(el, ".block-product-grid__toolbar")!;
    expect(find(toolbar, ".block-product-grid__count")).not.toBeNull();
    expect(find(toolbar, "[data-slot='toolbar']")).not.toBeNull();
    expect(find(toolbar, ".block-product-grid__sort")).not.toBeNull();
    expect(sortSelect().label).toBe("Sort by");
    expect(sortSelect().size).toBe("sm");
    app!.unmount();
    const slotOnly = render(ProductGrid, { products: PRODUCTS }, { toolbar: slot("toolbar") });
    expect(find(slotOnly, ".block-product-grid__toolbar [data-slot='toolbar']")).not.toBeNull();
    expect(find(slotOnly, ".block-product-grid__count")).toBeNull();
    expect(find(slotOnly, ".block-product-grid__sort")).toBeNull();
  });

  it("reports a chosen order through sortChange and v-model:sortValue", async () => {
    const sortValue = ref("featured");
    const onSortChange = vi.fn();
    renderWith(() =>
      h(ProductGrid, {
        products: PRODUCTS,
        sort: SORT,
        sortValue: sortValue.value,
        "onUpdate:sortValue": (next: string) => (sortValue.value = next),
        onSortChange,
      }),
    );
    expect(sortSelect().modelValue).toBe("featured");
    sortSelect().onValueChange("price");
    await settle();
    expect(onSortChange).toHaveBeenCalledWith("price");
    expect(sortValue.value).toBe("price");
    expect(sortSelect().modelValue).toBe("price");
  });

  it("shows no-products in place of an empty list, and a footer under either", () => {
    const el = render(
      ProductGrid,
      { title: "Mugs", products: [] },
      { "no-products": slot("noProducts"), footer: slot("footer"), actions: slot("actions") },
    );
    expect(find(el, ".block-product-grid__list")).toBeNull();
    expect(find(el, ".block-product-grid__empty > [data-slot='noProducts']")).not.toBeNull();
    expect(find(el, ".block-product-grid__footer > [data-slot='footer']")).not.toBeNull();
    expect(find(el, "[data-slot='actions']")).not.toBeNull();
    app!.unmount();
    const full = render(ProductGrid, { products: PRODUCTS }, { "no-products": slot("noProducts") });
    expect(find(full, ".block-product-grid__empty")).toBeNull();
    app!.unmount();
    const bare = render(ProductGrid, { products: [] });
    expect(find(bare, ".block-product-grid__empty")).toBeNull();
  });

  it("tone, padding, width and `as` reach the section; linkAs reaches each card", () => {
    const el = render(ProductGrid, {
      products: [{ ...PLAIN, to: "/plate" }],
      tone: "inverse",
      padding: "lg",
      width: "xl",
      as: "div",
      linkAs: RouterLink,
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain("block-section--inverse");
    expect(el.className).toContain("block-section--padding-lg");
    expect(find(el, "a.block-product-card__link")!.getAttribute("href")).toBe("/app/plate");
  });

  it("hydrates a toolbar, a sort and every slot; only the library's Select may mismatch", async () => {
    await hydratesButForTheLibrary(() =>
      createSSRApp({
        render: () =>
          h(
            ProductGrid,
            {
              title: "Mugs",
              products: [{ ...MUG, actions: "save" }, PLAIN],
              addLabel: "Add",
              countLabel: "2 products",
              announceCount: true,
              sort: SORT,
              defaultSortValue: "featured",
            },
            {
              actions: slot("actions"),
              toolbar: slot("toolbar"),
              footer: slot("footer"),
              "product-actions": slot("item-actions"),
            },
          ),
      }),
    );
  });
});

describe("ProductHeader", () => {
  const IMAGES = [
    { src: "/a.png", alt: "Front", width: 800, height: 600 },
    { src: "/b.png", alt: "Back" },
    { src: "/c.png", alt: "Side" },
  ];
  const OPTIONS: ProductHeaderOption[] = [
    {
      name: "size",
      label: "Size",
      values: [
        { value: "s", label: "Small", disabled: true },
        { value: "m", label: "Medium" },
        { value: "l", label: "Large" },
      ],
    },
    {
      name: "glaze",
      label: "Glaze",
      type: "swatch",
      values: [
        { value: "white", label: "White", color: "#fff" },
        { value: "blue", label: "Blue", color: "#00f" },
      ],
    },
    {
      name: "saucer",
      label: "Saucer",
      type: "select",
      values: [
        { value: "none", label: "No saucer" },
        { value: "match", label: "Matching saucer" },
      ],
    },
  ];
  const BASE = { title: "Stoneware mug", price: { amount: "$24.00" }, addLabel: "Add to cart" };
  const addButton = (el: Element) => find(el, ".block-product-header__add") as HTMLButtonElement;
  const quantity = () => numberFields()[0]!;
  const segmented = () =>
    handedWhere((props) => Array.isArray(props.items) && "onValueChange" in props);
  const select = () => handedWhere((props) => Array.isArray(props.options) && "label" in props);
  const swatches = (el: Element) => [
    ...el.querySelectorAll<HTMLInputElement>(".block-product-header__swatch-input"),
  ];

  it("defaults: a section named by its h1, the price, a quantity and the add button", () => {
    const el = render(ProductHeader, BASE);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(`${SECTION} ${blockProductHeaderStyles({ mediaPosition: "start" })}`);
    expect(labelOf(el)!.textContent).toBe("Stoneware mug");
    expect(find(el, "h1")).not.toBeNull();
    expect(find(el, ".block-product-header__media")).toBeNull();
    const price = find(el, ".block-product__price")!;
    expect(price.className).toContain("block-product__price--lg");
    expect(price.textContent).toBe("$24.00");
    expect(find(el, "form.block-product-header__buy")).not.toBeNull();
    expect(find(el, ".block-product-header__options")).toBeNull();
    expect(quantity().min).toBe(1);
    expect(quantity().modelValue).toBe(1);
    expect(quantity().size).toBe("lg");
    const add = addButton(el);
    expect(add.type).toBe("submit");
    expect(add.textContent!.trim()).toBe("Add to cart");
    expect(add.className).toContain("btn--lg");
    for (const part of ["badges", "stock", "details", "extra"]) {
      expect(find(el, `.block-product-header__${part}`)).toBeNull();
    }
    expect(find(el, ".block-product__rating")).toBeNull();
  });

  it("headingLevel, mediaPosition, description and a caller's own name", () => {
    const el = render(ProductHeader, {
      ...BASE,
      headingLevel: 2,
      mediaPosition: "end",
      description: "Holds 350 ml.",
      "aria-label": "Mine",
      tone: "inverse",
      as: "div",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain(blockProductHeaderStyles({ mediaPosition: "end" }));
    expect(el.className).toContain("block-section--inverse");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, "h2")!.textContent).toBe("Stoneware mug");
    expect(el.textContent).toContain("Holds 350 ml.");
  });

  it("shows one picture alone, with no carousel", () => {
    const el = render(ProductHeader, { ...BASE, images: IMAGES.slice(0, 1) });
    const media = find(el, ".block-product-header__media")!;
    expect(media.children).toHaveLength(1);
    const image = media.firstElementChild as HTMLImageElement;
    expect(image.className).toBe("block-product-header__image");
    expect(image.getAttribute("alt")).toBe("Front");
    expect(image.getAttribute("width")).toBe("800");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(find(el, ".block-product-header__thumbs")).toBeNull();
  });

  it("shows several pictures in a named carousel, with a thumbnail each", async () => {
    const el = render(ProductHeader, { ...BASE, images: IMAGES });
    const carousel = handedWhere((props) => Array.isArray(props.slides));
    expect(carousel.label).toBe("Product images");
    expect(carousel.page).toBe(0);
    expect(carousel.showIndicators).toBe(false);
    expect(carousel.slides).toHaveLength(3);
    expect(find(el, ".block-product-header__carousel")).not.toBeNull();
    const thumbs = [...el.querySelectorAll<HTMLElement>(".block-product-header__thumb-button")];
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-label"))).toEqual([
      "Show image 1 of 3",
      "Show image 2 of 3",
      "Show image 3 of 3",
    ]);
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-current"))).toEqual(["true", null, null]);
    expect(thumbs[0]!.getAttribute("type")).toBe("button");
    expect(find(thumbs[0]!, "img")!.getAttribute("alt")).toBe("");
    // Only Vue's flush from here, never a macrotask: a page change starts
    // zag's 200ms settling timer, which then snaps to the page nearest the
    // scroll position. jsdom lays nothing out, so that is always page 0, and
    // on a busy machine the timer could land before these assertions.
    thumbs[2]!.click();
    await nextTick();
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-current"))).toEqual([null, null, "true"]);
    expect(handedWhere((props) => Array.isArray(props.slides)).page).toBe(2);
    // The carousel's own page moves the thumbnails too.
    handedWhere((props) => Array.isArray(props.slides)).onPageChange(1);
    await nextTick();
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-current"))).toEqual([null, "true", null]);
  });

  it("names the gallery and its thumbnails in the caller's words", () => {
    const el = render(ProductHeader, {
      ...BASE,
      images: IMAGES.slice(0, 2),
      galleryLabel: "Pictures",
      imageLabel: "{index}/{count}",
    });
    expect(handedWhere((props) => Array.isArray(props.slides)).label).toBe("Pictures");
    expect(
      [...el.querySelectorAll(".block-product-header__thumb-button")].map((thumb) =>
        thumb.getAttribute("aria-label"),
      ),
    ).toEqual(["1/2", "2/2"]);
  });

  it("reads a reduced price in words, the caller's when given", () => {
    const el = render(ProductHeader, { ...BASE, price: { amount: "$24", compareAt: "$30" } });
    expect(find(el, ".block-product__price")!.textContent).toBe("Now $24Was $30");
    app!.unmount();
    const own = render(ProductHeader, {
      ...BASE,
      price: { amount: "$24", compareAt: "$30" },
      priceLabel: "Sale",
      compareAtLabel: "Before",
    });
    expect(texts(own, ".block-product__price .block-product__sr")).toEqual(["Sale", "Before"]);
  });

  it("draws the rating, md, and makes it a link with ratingHref or ratingTo", () => {
    const el = render(ProductHeader, { ...BASE, rating: { value: 4, count: 12 } });
    const rating = find(el, ".block-product__rating")!;
    expect(rating.tagName).toBe("DIV");
    expect(rating.className).toContain("block-product__rating--md");
    expect(texts(rating, ".block-product__sr")).toEqual(["4 out of 5 stars", "Reviews: 12"]);
    app!.unmount();
    const linked = render(ProductHeader, {
      ...BASE,
      rating: { value: 4 },
      ratingHref: "#reviews",
      ratingLabel: "{value} stars",
    });
    const link = find(linked, "a.block-product__rating")!;
    expect(link.getAttribute("href")).toBe("#reviews");
    expect(texts(link, ".block-product__sr")).toEqual(["4 stars"]);
    app!.unmount();
    const routed = render(ProductHeader, {
      ...BASE,
      rating: { value: 4 },
      ratingTo: "/reviews",
      linkAs: RouterLink,
    });
    const router = find(routed, "a.block-product__rating")!;
    expect(router.getAttribute("href")).toBe("/app/reviews");
    expect(router.classList.contains("router-link")).toBe(true);
    app!.unmount();
    // A `to` without a linkAs is no link.
    const plain = render(ProductHeader, { ...BASE, rating: { value: 4 }, ratingTo: "/reviews" });
    expect(find(plain, ".block-product__rating")!.tagName).toBe("DIV");
  });

  it("draws badges as subtle Tags in a list, and the stock line", () => {
    const el = render(ProductHeader, {
      ...BASE,
      badges: [{ label: "Sale", variant: "success" }, { label: "New" }],
      stock: "Ships tomorrow",
    });
    const badges = [...el.querySelectorAll(".block-product-header__badges > li .tag")];
    expect(badges.map((badge) => badge.textContent!.trim())).toEqual(["Sale", "New"]);
    expect(badges[0]!.className).toContain("tag--success");
    expect(find(el, ".block-product-header__stock")!.textContent!.trim()).toBe("Ships tomorrow");
  });

  it("draws each kind of option, defaulting to the first value that isn't disabled", () => {
    const el = render(ProductHeader, { ...BASE, options: OPTIONS });
    expect(classesOf(find(el, ".block-product-header__options"))).toEqual([
      "block-product-header__option block-product-header__option--button",
      "block-product-header__option block-product-header__option--swatch",
      "block-product-header__option block-product-header__option--select",
    ]);
    // Buttons: a SegmentedControl named by the option, its words for the eye.
    expect(segmented()["aria-label"] ?? segmented().ariaLabel).toBe("Size");
    expect(segmented().modelValue).toBe("m");
    expect(segmented().items.map((item: { label: string }) => item.label)).toEqual([
      "Small",
      "Medium",
      "Large",
    ]);
    const eye = find(el, ".block-product-header__option--button > p")!;
    expect(eye.getAttribute("aria-hidden")).toBe("true");
    // Swatches: native radios in a group named by the label, the chosen value beside it.
    const group = find(el, '[role="radiogroup"].block-product-header__swatches')!;
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
      "Glaze",
    );
    const chosen = find(el, ".block-product-header__option-value")!;
    expect(chosen.textContent).toBe("White");
    expect(chosen.getAttribute("aria-hidden")).toBe("true");
    expect(swatches(el).map((input) => [input.name, input.value, input.checked])).toEqual([
      ["glaze", "white", true],
      ["glaze", "blue", false],
    ]);
    expect(
      find(el, ".block-product-header__swatch-chip")!.style.getPropertyValue(
        "--block-product-header-swatch",
      ),
    ).toBe("#fff");
    expect(texts(el, ".block-product-header__swatch .block-product__sr")).toEqual([
      "White",
      "Blue",
    ]);
    // Select: the library's, labelled by the option.
    expect(select().label).toBe("Saucer");
    expect(select().modelValue).toBe("none");
  });

  it("reports the whole selection when an option changes, and holds it", async () => {
    const onSelectionChange = vi.fn();
    const el = render(ProductHeader, { ...BASE, options: OPTIONS, onSelectionChange });
    segmented().onValueChange("l");
    await settle();
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      size: "l",
      glaze: "white",
      saucer: "none",
    });
    expect(segmented().modelValue).toBe("l");
    const blue = swatches(el)[1]!;
    blue.checked = true;
    blue.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      size: "l",
      glaze: "blue",
      saucer: "none",
    });
    expect(find(el, ".block-product-header__option-value")!.textContent).toBe("Blue");
    select().onValueChange("match");
    await settle();
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      size: "l",
      glaze: "blue",
      saucer: "match",
    });
    // The same value again reports nothing.
    onSelectionChange.mockClear();
    segmented().onValueChange("l");
    await settle();
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("starts from defaultSelection, filling in what it leaves out", () => {
    render(ProductHeader, { ...BASE, options: OPTIONS, defaultSelection: { size: "l" } });
    expect(segmented().modelValue).toBe("l");
    expect(select().modelValue).toBe("none");
  });

  it("follows a controlled selection, and changes nothing by itself", async () => {
    const selection = ref<Record<string, string>>({ size: "l", glaze: "blue" });
    const onUpdate = vi.fn();
    const root = renderWith(() =>
      h(ProductHeader, {
        ...BASE,
        options: OPTIONS,
        selection: selection.value,
        "onUpdate:selection": onUpdate,
      }),
    );
    expect(segmented().modelValue).toBe("l");
    const white = swatches(root)[0]!;
    white.checked = true;
    white.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(onUpdate).toHaveBeenCalledWith({ size: "l", glaze: "white", saucer: "none" });
    // The caller kept its own: the radios go back to showing it.
    expect(swatches(root).map((input) => input.checked)).toEqual([false, true]);
    selection.value = { size: "m", glaze: "white" };
    await settle();
    expect(segmented().modelValue).toBe("m");
    expect(swatches(root).map((input) => input.checked)).toEqual([true, false]);
  });

  it("is a form: submitting reports the selection and the quantity, and never navigates", async () => {
    const onAddToCart = vi.fn();
    const el = render(ProductHeader, {
      ...BASE,
      options: OPTIONS.slice(0, 1),
      defaultQuantity: 2,
      onAddToCart,
    });
    const event = await submit(el);
    expect(event.defaultPrevented).toBe(true);
    expect(onAddToCart).toHaveBeenCalledWith({ selection: { size: "m" }, quantity: 2 });
  });

  it("names the quantity field, and holds it between 1 and maxQuantity", async () => {
    const onQuantityChange = vi.fn();
    render(ProductHeader, {
      ...BASE,
      quantityLabel: "Quantity",
      maxQuantity: 5,
      defaultQuantity: 9,
      onQuantityChange,
    });
    expect(quantity().label).toBe("Quantity");
    expect(quantity().max).toBe(5);
    expect(quantity().modelValue).toBe(5);
    quantity().onValueChange(3);
    await settle();
    expect(onQuantityChange).toHaveBeenLastCalledWith(3);
    expect(quantity().modelValue).toBe(3);
    quantity().onValueChange(40);
    await settle();
    expect(onQuantityChange).toHaveBeenLastCalledWith(5);
    // An emptied field stays empty, and the quantity is the last number it held.
    onQuantityChange.mockClear();
    quantity().onValueChange(null);
    await settle();
    expect(quantity().modelValue).toBeNull();
    expect(onQuantityChange).not.toHaveBeenCalled();
  });

  it("follows a controlled quantity through v-model:quantity", async () => {
    const held = ref(2);
    renderWith(() =>
      h(ProductHeader, {
        ...BASE,
        quantity: held.value,
        "onUpdate:quantity": (next: number) => (held.value = next),
      }),
    );
    expect(quantity().modelValue).toBe(2);
    quantity().onValueChange(4);
    await settle();
    expect(held.value).toBe(4);
    expect(quantity().modelValue).toBe(4);
  });

  it("hides the quantity with showQuantity off, and adds one", async () => {
    const onAddToCart = vi.fn();
    const el = render(ProductHeader, { ...BASE, showQuantity: false, onAddToCart });
    expect(numberFields()).toHaveLength(0);
    await submit(el);
    expect(onAddToCart).toHaveBeenCalledWith({ selection: {}, quantity: 1 });
  });

  it("disables the buy box when unavailable, says why, and adds nothing", async () => {
    const onAddToCart = vi.fn();
    const el = render(ProductHeader, {
      ...BASE,
      options: OPTIONS,
      unavailable: true,
      unavailableLabel: "Sold out",
      adding: true,
      onAddToCart,
    });
    const add = addButton(el);
    expect(add.disabled).toBe(true);
    expect(add.textContent!.trim()).toBe("Sold out");
    expect(add.getAttribute("aria-busy")).not.toBe("true");
    expect(quantity().disabled).toBe(true);
    expect(segmented().disabled).toBe(true);
    expect(select().disabled).toBe(true);
    expect(swatches(el).every((input) => input.disabled)).toBe(true);
    await submit(el);
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("shows the add button pending while adding, and adds nothing more", async () => {
    const onAddToCart = vi.fn();
    const el = render(ProductHeader, { ...BASE, adding: true, onAddToCart });
    expect(addButton(el).getAttribute("aria-busy")).toBe("true");
    await submit(el);
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("places the actions beside the add button, the details under the buy box, and the default slot last", () => {
    const el = render(ProductHeader, BASE, {
      actions: slot("actions"),
      details: slot("details"),
      default: slot("children"),
    });
    const actions = find(el, ".block-product-header__actions")!;
    expect(actions.lastElementChild!.getAttribute("data-slot")).toBe("actions");
    expect(find(el, ".block-product-header__info")!.lastElementChild!.className).toBe(
      "block-product-header__details",
    );
    expect(find(el, ".block-product-header__details > [data-slot='details']")).not.toBeNull();
    const extra = find(el, ".block-product-header__extra")!;
    expect(extra.previousElementSibling!.className).toBe("block-product-header__layout");
    expect(find(extra, "[data-slot='children']")).not.toBeNull();
  });

  it("hydrates a gallery, every kind of option and every slot; only the library's Select and NumberField may mismatch", async () => {
    await hydratesButForTheLibrary(() =>
      createSSRApp({
        render: () =>
          h(
            ProductHeader,
            {
              ...BASE,
              images: IMAGES,
              options: OPTIONS,
              rating: { value: 4.5, count: 3 },
              badges: [{ label: "New" }],
              stock: "In stock",
              quantityLabel: "Quantity",
            },
            { actions: slot("actions"), details: slot("details"), default: slot("children") },
          ),
      }),
    );
  });
});

describe("CategoryFilters", () => {
  const GROUPS: CategoryFiltersGroup[] = [
    {
      id: "colour",
      label: "Colour",
      type: "checkbox",
      options: [
        { value: "white", label: "White", count: 12 },
        { value: "blue", label: "Blue", count: 4 },
        { value: "green", label: "Green", disabled: true },
      ],
    },
    {
      id: "size",
      label: "Size",
      type: "radio",
      options: [
        { value: "s", label: "Small" },
        { value: "l", label: "Large" },
      ],
    },
    {
      id: "price",
      label: "Price",
      type: "range",
      min: 0,
      max: 100,
      step: 5,
      valueLabel: "£{value}",
    },
  ];
  const BASE = {
    groups: GROUPS,
    title: "Filters",
    triggerLabel: "Filters",
    applyLabel: "Show results",
    clearLabel: "Clear all",
  };
  const CHOSEN: CategoryFiltersValue = { colour: ["white", "blue"], size: ["l"], price: [10, 60] };
  const panel = (el: Element) => find(el, ".block-category-filters__panel")!;
  const sheet = () => document.querySelector<HTMLElement>(".block-category-filters__sheet");
  const trigger = (el: Element) => find(el, ".block-category-filters__trigger")!;
  const chips = (el: Element) =>
    texts(
      el,
      ".block-category-filters__chip .tag__label, .block-category-filters__chip .tag > span:first-child",
    );
  const chipRemoves = (el: Element) => [
    ...el.querySelectorAll<HTMLElement>(".block-category-filters__chip .tag__remove"),
  ];
  const boxes = () => handedAll((props) => "checked" in props && "onCheckedChange" in props);
  const radios = () =>
    handedWhere((props) => Array.isArray(props.options) && "onValueChange" in props);
  const ranges = () => handedAll((props) => "formatValue" in props && "onValueChange" in props);

  it("defaults: the trigger and the panel, both, for CSS to choose between", () => {
    const el = render(CategoryFilters, BASE);
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe(
      blockCategoryFiltersStyles({ variant: "responsive", content: false }),
    );
    expect(classesOf(find(el, ".block-category-filters__layout"))).toEqual([
      "block-category-filters__bar",
      "block-category-filters__panel",
    ]);
    expect(trigger(el).className).toBe(
      "btn btn--secondary btn--md block-category-filters__trigger",
    );
    expect(trigger(el).textContent!.trim()).toBe("Filters");
    expect(find(el, ".block-category-filters__count")).toBeNull();
    // The Sheet's content is rendered only while it is open.
    expect(sheet()).toBeNull();
  });

  it("names the panel by its title, an h2 that can take focus; headingLevel moves both levels", () => {
    const el = render(CategoryFilters, BASE);
    expect(panel(el).getAttribute("role")).toBe("group");
    const title = labelOf(panel(el))!;
    expect(title.tagName).toBe("H2");
    expect(title.textContent).toBe("Filters");
    expect(title.getAttribute("tabindex")).toBe("-1");
    const accordion = handedWhere((props) => Array.isArray(props.items) && "headingLevel" in props);
    expect(accordion.headingLevel).toBe(3);
    expect(accordion.size).toBe("sm");
    expect(accordion.defaultValue).toEqual(["colour", "size", "price"]);
    expect(accordion.items.map((item: { title: string }) => item.title)).toEqual([
      "Colour",
      "Size",
      "Price",
    ]);
    app!.unmount();
    const deep = render(CategoryFilters, { ...BASE, headingLevel: 6 });
    expect(labelOf(panel(deep))!.tagName).toBe("H6");
    expect(
      handedWhere((props) => Array.isArray(props.items) && "headingLevel" in props).headingLevel,
    ).toBe(6);
  });

  it("draws checkboxes with their counts, a radio group named by its label, and two sliders", () => {
    render(CategoryFilters, BASE);
    expect(boxes().map((box) => [box.label, box.checked, box.disabled ?? false])).toEqual([
      ["White (12)", false, false],
      ["Blue (4)", false, false],
      ["Green", false, true],
    ]);
    expect(radios()["aria-label"] ?? radios().ariaLabel).toBe("Size");
    expect(radios().modelValue).toBe("");
    expect(radios().options.map((option: { label: string }) => option.label)).toEqual([
      "Small",
      "Large",
    ]);
    const [low, high] = ranges();
    expect([low!.modelValue, high!.modelValue]).toEqual([0, 100]);
    expect([low!.min, low!.max, low!.step, low!.size]).toEqual([0, 100, 5, "sm"]);
    expect(low!.formatValue(20)).toBe("£20");
    expect((low!["aria-label"] ?? low!.ariaLabel) as string).toBe("Minimum");
    expect((high!["aria-label"] ?? high!.ariaLabel) as string).toBe("Maximum");
  });

  it("shows nothing chosen as no chips, no count and no clear button", () => {
    const el = render(CategoryFilters, BASE);
    expect(find(el, ".block-category-filters__active")).toBeNull();
    expect(find(el, ".block-category-filters__clear")).toBeNull();
    expect(find(el, ".block-category-filters__status")).toBeNull();
  });

  it("shows what is chosen: ticks, chips in the groups' order, and the count in words", () => {
    const el = render(CategoryFilters, { ...BASE, defaultValue: CHOSEN });
    expect(boxes().map((box) => box.checked)).toEqual([true, true, false]);
    expect(radios().modelValue).toBe("l");
    expect(ranges().map((range) => range.modelValue)).toEqual([10, 60]);
    expect(chipRemoves(panel(el)).map((button) => button.getAttribute("aria-label"))).toEqual([
      "Remove filter: White",
      "Remove filter: Blue",
      "Remove filter: Large",
      "Remove filter: £10 – £60",
    ]);
    const count = find(el, ".block-category-filters__count")!;
    expect(count.className).toContain("tag--brand");
    expect(find(count, "[aria-hidden='true']")!.textContent).toBe("4");
    expect(find(count, ".block-category-filters__sr")!.textContent).toBe("Active filters: 4");
    expect(find(el, ".block-category-filters__clear")!.textContent!.trim()).toBe("Clear all");
  });

  it("takes its screen-reader words from the caller, and hides the chips with showActive off", () => {
    const el = render(CategoryFilters, {
      ...BASE,
      defaultValue: { colour: ["white"], price: [10, 60] },
      removeLabel: "Drop {label}",
      activeCountLabel: "{count} on",
      rangeMinLabel: "From",
      rangeMaxLabel: "To",
    });
    expect(chipRemoves(el)[0]!.getAttribute("aria-label")).toBe("Drop White");
    expect(find(el, ".block-category-filters__sr")!.textContent).toBe("2 on");
    expect(ranges().map((range) => range["aria-label"] ?? range.ariaLabel)).toEqual(["From", "To"]);
    app!.unmount();
    const hidden = render(CategoryFilters, { ...BASE, defaultValue: CHOSEN, showActive: false });
    expect(find(hidden, ".block-category-filters__active")).toBeNull();
    expect(find(hidden, ".block-category-filters__count")).not.toBeNull();
    app!.unmount();
    const noClear = render(CategoryFilters, {
      ...BASE,
      clearLabel: undefined,
      defaultValue: CHOSEN,
    });
    expect(find(noClear, ".block-category-filters__clear")).toBeNull();
  });

  it("reports the whole value when a box is ticked, a radio chosen or a slider moved, and holds it", async () => {
    const onFiltersChange = vi.fn();
    render(CategoryFilters, { ...BASE, onFiltersChange });
    boxes()[1]!.onCheckedChange(true);
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({ colour: ["blue"] });
    expect(boxes()[1]!.checked).toBe(true);
    radios().onValueChange("s");
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({ colour: ["blue"], size: ["s"] });
    ranges()[0]!.onValueChange(20);
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      colour: ["blue"],
      size: ["s"],
      price: [20, 100],
    });
    // The low end stops at the high one.
    ranges()[1]!.onValueChange(10);
    await settle();
    expect(ranges().map((range) => range.modelValue)).toEqual([20, 20]);
    boxes()[1]!.onCheckedChange(false);
    await settle();
    expect(boxes()[1]!.checked).toBe(false);
  });

  it("follows a controlled value through v-model:value, and changes nothing by itself", async () => {
    const value = ref<CategoryFiltersValue>({ colour: ["white"] });
    const onUpdate = vi.fn();
    renderWith(() =>
      h(CategoryFilters, { ...BASE, value: value.value, "onUpdate:value": onUpdate }),
    );
    boxes()[1]!.onCheckedChange(true);
    await settle();
    expect(onUpdate).toHaveBeenCalledWith({ colour: ["white", "blue"] });
    expect(boxes().map((box) => box.checked)).toEqual([true, false, false]);
    value.value = { colour: ["blue"] };
    await settle();
    expect(boxes().map((box) => box.checked)).toEqual([false, true, false]);
  });

  it("removes a chip, and moves focus to the one that took its place, or the title", async () => {
    const onFiltersChange = vi.fn();
    const el = render(CategoryFilters, {
      ...BASE,
      defaultValue: { colour: ["white", "blue"] },
      onFiltersChange,
    });
    await press(chipRemoves(el)[0]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({ colour: ["blue"] });
    expect(chipRemoves(el)).toHaveLength(1);
    expect(document.activeElement).toBe(chipRemoves(el)[0]);
    await press(chipRemoves(el)[0]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(document.activeElement).toBe(labelOf(panel(el)));
  });

  it("clears everything, and moves focus to the title", async () => {
    const onFiltersChange = vi.fn();
    const el = render(CategoryFilters, { ...BASE, defaultValue: CHOSEN, onFiltersChange });
    await press(find(el, ".block-category-filters__clear"));
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(find(el, ".block-category-filters__active")).toBeNull();
    expect(find(el, ".block-category-filters__clear")).toBeNull();
    expect(document.activeElement).toBe(labelOf(panel(el)));
  });

  it("announces resultsLabel after it changes, never at first; no region without one", async () => {
    const label = ref("12 results");
    const root = renderWith(() => h(CategoryFilters, { ...BASE, resultsLabel: label.value }));
    const status = find(root, ".block-category-filters__status")!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("");
    label.value = "4 results";
    await settle();
    expect(status.textContent).toBe("4 results");
  });

  it("opens the Sheet from the trigger: the title, the filters, the results and the buttons", async () => {
    const el = render(CategoryFilters, {
      ...BASE,
      defaultValue: { colour: ["white"] },
      resultsLabel: "12 results",
    });
    await press(trigger(el));
    const content = sheet()!;
    expect(content.className).toBe(
      "sheet__popup sheet__popup--start sheet__popup--sm block-category-filters__sheet",
    );
    const title = find(content, ".block-category-filters__title")!;
    expect(title.textContent).toBe("Filters");
    expect(title.getAttribute("tabindex")).toBe("-1");
    expect(find(content, ".block-category-filters__body")).not.toBeNull();
    expect(chipRemoves(content)).toHaveLength(1);
    const footer = find(content, ".block-category-filters__footer")!;
    const results = find(footer, ".block-category-filters__results")!;
    expect(results.getAttribute("role")).toBe("status");
    expect(results.textContent!.trim()).toBe("12 results");
    expect(find(footer, ".block-category-filters__clear")).not.toBeNull();
    const apply = find(footer, ".block-category-filters__apply")!;
    expect(apply.className).toBe("btn btn--primary btn--md block-category-filters__apply");
    expect(apply.textContent!.trim()).toBe("Show results");
  });

  it("shares one value between the panel and the Sheet, keeps focus in the Sheet, and closes from apply", async () => {
    const el = render(CategoryFilters, { ...BASE, defaultValue: { colour: ["white", "blue"] } });
    await press(trigger(el));
    await press(chipRemoves(sheet()!)[0]);
    expect(chipRemoves(sheet()!)).toHaveLength(1);
    expect(chipRemoves(panel(el))).toHaveLength(1);
    expect(document.activeElement).toBe(chipRemoves(sheet()!)[0]);
    await press(find(sheet()!, ".block-category-filters__apply"));
    await vi.waitFor(() => expect(sheet()).toBeNull());
  });

  it("is only its panel when inline: no trigger, and no Sheet to open", () => {
    const el = render(CategoryFilters, { ...BASE, variant: "inline", defaultValue: CHOSEN });
    expect(el.className).toBe(blockCategoryFiltersStyles({ variant: "inline", content: false }));
    expect(find(el, ".block-category-filters__bar")).toBeNull();
    expect(classesOf(find(el, ".block-category-filters__layout"))).toEqual([
      "block-category-filters__panel",
    ]);
    expect(find(el, "[aria-haspopup='dialog']")).toBeNull();
  });

  it("lays out the default slot beside the panel, and takes `as`, a class and attributes", () => {
    const el = render(
      CategoryFilters,
      { ...BASE, as: "aside", class: "mine", "data-test": "filters" },
      { default: slot("children") },
    );
    expect(el.tagName).toBe("ASIDE");
    expect(el.className).toBe(
      `${blockCategoryFiltersStyles({ variant: "responsive", content: true })} mine`,
    );
    expect(el.getAttribute("data-test")).toBe("filters");
    expect(find(el, ".block-category-filters__content > [data-slot='children']")).not.toBeNull();
  });

  it("hydrates its server render; only the library's teleported Sheet may mismatch", async () => {
    const view = () =>
      createSSRApp({
        render: () =>
          h(
            CategoryFilters,
            { ...BASE, defaultValue: CHOSEN, resultsLabel: "12 results" },
            { default: slot("children") },
          ),
      });
    const { warn, error, html } = await hydrate(view);
    expect(html).not.toContain("block-category-filters__sheet");
    expect(
      warn.mock.calls.filter(
        (call) =>
          !call.some((arg) => typeof arg === "string" && arg.includes('data-scope="dialog"')),
      ),
    ).toEqual([]);
    expect(
      error.mock.calls.filter((call) => call[0] !== "Hydration completed but contains mismatches."),
    ).toEqual([]);
    app!.unmount();
    host!.remove();
    await hydratesCleanly(() =>
      createSSRApp({
        render: () => h(CategoryFilters, { ...BASE, variant: "inline", defaultValue: CHOSEN }),
      }),
    );
  });
});

describe("Cart", () => {
  const LINES: CartLine[] = [
    {
      id: "mug",
      title: "Stoneware mug",
      href: "/products/mug",
      description: "Blue",
      note: "Ships tomorrow",
      image: PICTURE,
      price: { amount: "$24.00", compareAt: "$30.00" },
      quantity: 2,
      maxQuantity: 5,
      total: "$48.00",
    },
    { id: "plate", title: "Plate", price: { amount: "$12.00" }, quantity: 1 },
    { id: "bowl", title: "Bowl", price: { amount: "$9.00" }, quantity: 1 },
  ];
  const SUMMARY = {
    rows: [
      { label: "Subtotal", value: "$69.00" },
      { label: "Shipping", value: "Free" },
    ],
    total: { label: "Total", value: "$69.00" },
  };
  const PAGE = {
    variant: "page" as const,
    title: "Your cart",
    lines: LINES,
    checkoutLabel: "Checkout",
  };
  const lineEls = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-cart__line")];
  const removes = (el: Element) => [...el.querySelectorAll<HTMLElement>(".block-cart__remove")];
  const status = (el: Element) => find(el, '.block-cart__status[role="status"]')!;

  /** A page cart under a caller that holds its lines. */
  function held(extra: Record<string, unknown> = {}, slots: SlotFns = {}, start = LINES) {
    const lines = ref(start);
    const root = renderWith(() =>
      h(
        Cart,
        {
          ...PAGE,
          lines: lines.value,
          onLineRemove: (id: string) => (lines.value = lines.value.filter((l) => l.id !== id)),
          ...extra,
        },
        slots as unknown as Slots,
      ),
    );
    return { root, lines };
  }

  describe("as a page", () => {
    it("renders a section named by its title, with a line per item", () => {
      const el = render(Cart, PAGE);
      expect(el.tagName).toBe("SECTION");
      expect(el.className).toBe(`${SECTION} ${blockCartStyles({ variant: "page" })}`);
      expect(labelOf(el)!.textContent).toBe("Your cart");
      expect(find(el, "h2")).not.toBeNull();
      expect(classesOf(find(el, ".block-cart__body"))).toEqual([
        "block-cart__main",
        "block-cart__aside",
        "block-cart__status",
      ]);
      expect(lineEls(el).map((line) => line.getAttribute("data-cart-line"))).toEqual([
        "mug",
        "plate",
        "bowl",
      ]);
      expect(texts(el, "h3.block-cart__title")).toEqual(["Stoneware mug", "Plate", "Bowl"]);
      const [mug, plate] = lineEls(el);
      expect(find(mug!, ".block-cart__description")!.textContent!.trim()).toBe("Blue");
      expect(find(mug!, ".block-cart__note")!.textContent!.trim()).toBe("Ships tomorrow");
      const image = find(mug!, "img.block-cart__image")!;
      expect(image.getAttribute("width")).toBe("400");
      expect(image.getAttribute("loading")).toBe("lazy");
      for (const part of ["media", "description", "note"]) {
        expect(find(plate!, `.block-cart__${part}`)).toBeNull();
      }
      expect(find(el, ".block-cart__empty")).toBeNull();
    });

    it("follows the heading level, and takes a caller's name, tone and host", () => {
      const el = render(Cart, {
        ...PAGE,
        headingLevel: 3,
        description: "Three items",
        "aria-label": "Mine",
        tone: "inverse",
        as: "div",
        class: "mine",
      });
      expect(el.tagName).toBe("DIV");
      expect(el.className).toContain("block-section--inverse");
      expect(el.className).toContain("mine");
      expect(el.hasAttribute("aria-labelledby")).toBe(false);
      expect(find(el, "h3")!.textContent).toBe("Your cart");
      expect(texts(el, "h4.block-cart__title")).toHaveLength(3);
      expect(el.textContent).toContain("Three items");
    });

    it("names each line's quantity field and remove button by the line's title", () => {
      const el = render(Cart, PAGE);
      expect(numberFields().map((field) => [field.label, field.modelValue, field.max])).toEqual([
        ["Quantity: Stoneware mug", 2, 5],
        ["Quantity: Plate", 1, 99],
        ["Quantity: Bowl", 1, 99],
      ]);
      expect(numberFields()[0]!.min).toBe(1);
      expect(numberFields()[0]!.size).toBe("sm");
      expect(removes(el).map((button) => button.getAttribute("aria-label"))).toEqual([
        "Remove Stoneware mug",
        "Remove Plate",
        "Remove Bowl",
      ]);
      expect(removes(el)[0]!.className).toContain("btn--ghost");
      app!.unmount();
      const own = render(Cart, {
        ...PAGE,
        quantityLabel: "How many {title}",
        removeLabel: "Drop {title}",
      });
      expect(numberFields()[1]!.label).toBe("How many Plate");
      expect(removes(own)[1]!.getAttribute("aria-label")).toBe("Drop Plate");
    });

    it("shows the line's total in the money column with the unit price beside it, or the price alone", () => {
      const el = render(Cart, { ...PAGE, priceLabel: "Sale", compareAtLabel: "Before" });
      const [mug, plate] = lineEls(el);
      const money = find(mug!, "p.block-cart__money")!;
      expect(money.textContent!.trim()).toBe("$48.00");
      const unit = find(mug!, ".block-cart__unit")!;
      expect(unit.className).toContain("block-product__price--sm");
      expect(unit.textContent).toBe("Sale$24.00Before$30.00");
      expect(find(plate!, ".block-cart__unit")).toBeNull();
      const price = find(plate!, ".block-cart__money")!;
      expect(price.className).toContain("block-product__price");
      expect(price.textContent).toBe("$12.00");
    });

    it("links a line's title with an href, through linkAs with a `to`", () => {
      const el = render(Cart, {
        ...PAGE,
        lines: [LINES[0]!, { ...LINES[1]!, to: "/plate" }],
        linkAs: RouterLink,
      });
      const [plain, routed] = [...el.querySelectorAll<HTMLElement>(".block-cart__title > a")];
      expect(plain!.getAttribute("href")).toBe("/products/mug");
      expect(plain!.classList.contains("block-cart__link")).toBe(true);
      expect(routed!.getAttribute("href")).toBe("/app/plate");
      expect(routed!.classList.contains("router-link")).toBe(true);
      app!.unmount();
      const none = render(Cart, { ...PAGE, lines: [{ ...LINES[1]!, to: "/plate" }] });
      expect(find(none, ".block-cart__title > a")).toBeNull();
    });

    it("draws the sums as a list, the total last; none without a summary", () => {
      const el = render(Cart, { ...PAGE, summary: SUMMARY });
      const list = find(el, "dl")!;
      expect(texts(list, "dt")).toEqual(["Subtotal", "Shipping", "Total"]);
      expect(texts(list, "dd")).toEqual(["$69.00", "Free", "$69.00"]);
      expect(list.lastElementChild!.className).toContain("total");
      app!.unmount();
      const bare = render(Cart, PAGE);
      expect(find(bare, "dl")).toBeNull();
    });

    it("draws the slots only when given", () => {
      const el = render(Cart, PAGE, {
        actions: slot("actions"),
        note: slot("note"),
        footer: slot("footer"),
        empty: slot("empty"),
      });
      expect(find(el, "[data-slot='actions']")).not.toBeNull();
      expect(find(el, ".block-cart__note-slot > [data-slot='note']")).not.toBeNull();
      expect(find(el, ".block-cart__footer > [data-slot='footer']")).not.toBeNull();
      expect(find(el, "[data-slot='empty']")).toBeNull();
      app!.unmount();
      const bare = render(Cart, PAGE);
      expect(find(bare, ".block-cart__note-slot")).toBeNull();
      expect(find(bare, ".block-cart__footer")).toBeNull();
    });

    it("reports a new quantity by the line's id, and only one the line may take", async () => {
      const onLineQuantityChange = vi.fn();
      render(Cart, { ...PAGE, onLineQuantityChange });
      numberFields()[0]!.onValueChange(3);
      await settle();
      expect(onLineQuantityChange).toHaveBeenLastCalledWith("mug", 3);
      onLineQuantityChange.mockClear();
      for (const value of [null, 0, 9, 2.5, 2]) {
        numberFields()[0]!.onValueChange(value);
        await settle();
      }
      expect(onLineQuantityChange).not.toHaveBeenCalled();
    });

    it("puts the line's own quantity back when focus leaves an empty field, and follows the caller's", async () => {
      const lines = ref(LINES);
      const root = renderWith(() => h(Cart, { ...PAGE, lines: lines.value }));
      numberFields()[0]!.onValueChange(null);
      await settle();
      expect(numberFields()[0]!.modelValue).toBeNull();
      find(root, ".block-cart__quantity")!.dispatchEvent(
        new FocusEvent("focusout", { bubbles: true }),
      );
      await settle();
      expect(numberFields()[0]!.modelValue).toBe(2);
      lines.value = [{ ...LINES[0]!, quantity: 4 }, ...LINES.slice(1)];
      await settle();
      expect(numberFields()[0]!.modelValue).toBe(4);
    });

    it("moves focus to the next line's remove button once a line is gone, or the previous one's", async () => {
      const onLineRemove = vi.fn();
      const { root, lines } = held();
      await press(removes(root)[0]);
      expect(lines.value.map((line) => line.id)).toEqual(["plate", "bowl"]);
      expect(document.activeElement).toBe(removes(root)[0]);
      expect(removes(root)[0]!.closest("[data-cart-line]")!.getAttribute("data-cart-line")).toBe(
        "plate",
      );
      await press(removes(root)[1]);
      expect(document.activeElement).toBe(removes(root)[0]);
      expect(onLineRemove).not.toHaveBeenCalled();
    });

    it("moves focus to the empty state's first control when the only line is removed, or the region", async () => {
      const { root } = held(
        {},
        { empty: () => h("a", { href: "/shop", class: "shop" }, "Shop") },
        LINES.slice(0, 1),
      );
      await press(removes(root)[0]);
      expect(document.activeElement).toBe(find(root, ".block-cart__empty .shop"));
      app!.unmount();
      host!.remove();
      const bare = held({}, { empty: slot("empty") }, LINES.slice(0, 1));
      await press(removes(bare.root)[0]);
      const region = find(bare.root, ".block-cart__empty")!;
      expect(region.getAttribute("tabindex")).toBe("-1");
      expect(document.activeElement).toBe(region);
    });

    it("leaves focus alone while the caller keeps the line", async () => {
      const onLineRemove = vi.fn();
      const el = render(Cart, { ...PAGE, onLineRemove });
      const button = removes(el)[0]!;
      button.focus();
      await press(button);
      expect(onLineRemove).toHaveBeenCalledWith("mug");
      expect(lineEls(el)).toHaveLength(3);
      expect(document.activeElement).toBe(button);
    });

    it("shows the empty state alone when there are no lines", () => {
      const el = render(Cart, { ...PAGE, lines: [], summary: SUMMARY }, { empty: slot("empty") });
      expect(classesOf(find(el, ".block-cart__body"))).toEqual([
        "block-cart__empty",
        "block-cart__status",
      ]);
      expect(find(el, ".block-cart__empty > [data-slot='empty']")).not.toBeNull();
    });

    it("goes to checkout by a button or a link, and shows it loading", async () => {
      const onCheckout = vi.fn();
      const el = render(Cart, { ...PAGE, onCheckout });
      const button = find(el, ".block-cart__checkout")!;
      expect(button.tagName).toBe("BUTTON");
      expect(button.className).toContain("btn--primary");
      await press(button);
      expect(onCheckout).toHaveBeenCalledTimes(1);
      app!.unmount();
      const loading = render(Cart, { ...PAGE, checkingOut: true });
      expect(find(loading, ".block-cart__checkout")!.getAttribute("aria-busy")).toBe("true");
      app!.unmount();
      const linked = render(Cart, { ...PAGE, checkoutHref: "/checkout", onCheckout });
      const link = find(linked, "a.block-cart__checkout")!;
      expect(link.getAttribute("href")).toBe("/checkout");
      expect(link.className).toContain("btn--primary");
      app!.unmount();
      const routed = render(Cart, { ...PAGE, checkoutTo: "/checkout", linkAs: RouterLink });
      expect(find(routed, "a.block-cart__checkout")!.getAttribute("href")).toBe("/app/checkout");
    });

    it("offers a way back to the shop only with a label: a button, or a link", async () => {
      const onContinue = vi.fn();
      const el = render(Cart, { ...PAGE, onContinue });
      expect(find(el, ".block-cart__continue")).toBeNull();
      app!.unmount();
      const button = render(Cart, { ...PAGE, continueLabel: "Keep shopping", onContinue });
      const back = find(button, "button.block-cart__continue")!;
      expect(back.className).toContain("btn--secondary");
      await press(back);
      expect(onContinue).toHaveBeenCalledTimes(1);
      app!.unmount();
      const linked = render(Cart, {
        ...PAGE,
        continueLabel: "Keep shopping",
        continueHref: "/shop",
      });
      expect(find(linked, "a.block-cart__continue")!.getAttribute("href")).toBe("/shop");
    });

    it("says the caller's status in a polite region that is always there", async () => {
      const label = ref<string | undefined>(undefined);
      const root = renderWith(() => h(Cart, { ...PAGE, statusLabel: label.value }));
      expect(status(root).textContent).toBe("");
      label.value = "Plate removed";
      await settle();
      expect(status(root).textContent).toBe("Plate removed");
    });

    it("hydrates its server render; only the library's NumberField may mismatch", async () => {
      await hydratesButForTheLibrary(() =>
        createSSRApp({
          render: () =>
            h(
              Cart,
              { ...PAGE, summary: SUMMARY, continueLabel: "Keep shopping", statusLabel: "" },
              { actions: slot("actions"), note: slot("note"), footer: slot("footer") },
            ),
        }),
      );
    });
  });

  describe("as a drawer", () => {
    const DRAWER = { title: "Your cart", lines: LINES, checkoutLabel: "Checkout" };
    const triggerSlot = { trigger: () => h("button", { class: "open-cart" }, "Cart") };
    const popup = () => document.querySelector<HTMLElement>(".block-cart");

    it("renders its trigger alone until it is opened", async () => {
      const root = renderWith(() => h(Cart, DRAWER, triggerSlot));
      expect(popup()).toBeNull();
      const trigger = find(root, ".open-cart")!;
      expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
      await press(trigger);
      expect(popup()).not.toBeNull();
    });

    it("is the Sheet's popup, named by its title, holding the cart", async () => {
      renderWith(() =>
        h(
          Cart,
          {
            ...DRAWER,
            defaultOpen: true,
            description: "Three items",
            summary: SUMMARY,
            class: "mine",
          },
          triggerSlot,
        ),
      );
      await settle();
      const content = popup()!;
      expect(content.className).toBe(
        `sheet__popup sheet__popup--end sheet__popup--md ${blockCartStyles({ variant: "drawer" })} mine`,
      );
      expect(content.getAttribute("role")).toBe("dialog");
      const header = find(content, ".block-cart__header")!;
      expect(find(header, ".dialog__title")!.textContent).toBe("Your cart");
      expect(find(header, ".dialog__description")!.textContent).toBe("Three items");
      expect(labelOf(content)!.textContent).toBe("Your cart");
      // Under the Sheet's h2, each line's title is an h3.
      expect(texts(content, "h3.block-cart__title")).toHaveLength(3);
      expect(find(content, "dl")).not.toBeNull();
      expect(find(content, ".block-cart__status")).not.toBeNull();
    });

    it("opens and closes under the caller's control, through v-model:open", async () => {
      const open = ref(false);
      const root = renderWith(() =>
        h(
          Cart,
          { ...DRAWER, open: open.value, "onUpdate:open": (next: boolean) => (open.value = next) },
          triggerSlot,
        ),
      );
      expect(popup()).toBeNull();
      await press(find(root, ".open-cart"));
      expect(open.value).toBe(true);
      expect(popup()).not.toBeNull();
      open.value = false;
      await settle();
      await vi.waitFor(() => expect(popup()).toBeNull());
    });

    it("closes when the way back to the shop is a button, and stays for a link", async () => {
      const onContinue = vi.fn();
      const onOpenChange = vi.fn();
      renderWith(() =>
        h(Cart, {
          ...DRAWER,
          defaultOpen: true,
          continueLabel: "Keep shopping",
          onContinue,
          onOpenChange,
        }),
      );
      await settle();
      await press(find(popup()!, "button.block-cart__continue"));
      expect(onContinue).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      await vi.waitFor(() => expect(popup()).toBeNull());
    });

    it("moves focus after a removal, inside the Sheet", async () => {
      const lines = ref(LINES);
      renderWith(() =>
        h(Cart, {
          ...DRAWER,
          defaultOpen: true,
          lines: lines.value,
          onLineRemove: (id: string) => (lines.value = lines.value.filter((l) => l.id !== id)),
        }),
      );
      await settle();
      await press(removes(popup()!)[2]);
      expect(removes(popup()!)).toHaveLength(2);
      expect(document.activeElement).toBe(removes(popup()!)[1]);
    });

    it("renders no popup on the server while closed", async () => {
      const html = await renderToString(
        createSSRApp({ render: () => h(Cart, DRAWER, triggerSlot) }),
      );
      expect(html).not.toContain("block-cart");
      expect(html).toContain("open-cart");
    });
  });
});

describe("Checkout", () => {
  const SECTIONS: CheckoutSection[] = [
    {
      id: "contact",
      title: "Contact",
      description: "For the receipt.",
      fields: [
        { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
        { name: "first", label: "First name", required: true, width: "half" },
        {
          name: "country",
          label: "Country",
          type: "select",
          width: "half",
          defaultValue: "pt",
          options: [
            { value: "pt", label: "Portugal" },
            { value: "es", label: "Spain" },
          ],
        },
      ],
    },
    {
      id: "delivery",
      title: "Delivery",
      name: "delivery",
      required: true,
      choices: [
        { value: "standard", label: "Standard", description: "3 to 5 days", price: "Free" },
        { value: "express", label: "Express", price: "$9.00" },
      ],
    },
    { id: "payment", title: "Payment", content: "card" },
  ];
  const LINES: CheckoutLine[] = [
    {
      id: "mug",
      title: "Stoneware mug",
      href: "/products/mug",
      description: "Blue",
      note: "Ships tomorrow",
      image: PICTURE,
      price: { amount: "$24.00" },
      quantity: 2,
      total: "$48.00",
    },
    { id: "plate", title: "Plate", price: { amount: "$12.00", compareAt: "$15.00" }, quantity: 1 },
  ];
  const SUMMARY = {
    rows: [{ label: "Subtotal", value: "$60.00" }],
    total: { label: "Total", value: "$60.00" },
  };
  const BASE = {
    title: "Checkout",
    sections: SECTIONS,
    summary: SUMMARY,
    summaryTitle: "Your order",
    submitLabel: "Pay $60.00",
  };
  const control = (el: Element, name: string) =>
    el.querySelector<HTMLElement>(
      `[data-checkout-field="${name}"] .field__control, [data-checkout-field="${name}"] .select-field__trigger`,
    )!;
  const errorOf = (el: Element, name: string) =>
    find(el, `[data-checkout-field="${name}"] .field-error`)?.textContent?.trim();
  const cards = () =>
    handedWhere((props) => props.name === "delivery" && Array.isArray(props.options));
  const submitButton = (el: Element) =>
    find(el, ".block-checkout__submit > button") as HTMLButtonElement;

  it("renders a titled section: the order, then the form", () => {
    const el = render(Checkout, BASE);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(`${SECTION} ${blockCheckoutStyles({ layout: "split" })}`);
    expect(labelOf(el)!.textContent).toBe("Checkout");
    expect(find(el, "h1")).not.toBeNull();
    expect(classesOf(find(el, ".block-checkout__body"))).toEqual([
      "block-checkout__summary",
      "block-checkout__form",
    ]);
    expect(find(el, "form")!.hasAttribute("novalidate")).toBe(true);
    const submitter = submitButton(el);
    expect(submitter.type).toBe("submit");
    expect(submitter.textContent!.trim()).toBe("Pay $60.00");
    expect(submitter.className).toContain("btn--lg");
    for (const part of ["terms", "alert", "summary-note", "lines"]) {
      expect(find(el, `.block-checkout__${part}`)).toBeNull();
    }
  });

  it("names the order by its own heading, one level under the title, or at the section's own", () => {
    const el = render(Checkout, BASE);
    const summary = find(el, ".block-checkout__summary")!;
    expect(summary.getAttribute("role")).toBe("group");
    expect(labelOf(summary)!.tagName).toBe("H2");
    expect(labelOf(summary)!.textContent).toBe("Your order");
    app!.unmount();
    const bare = render(Checkout, { ...BASE, title: undefined, headingLevel: 3 });
    expect(bare.hasAttribute("aria-labelledby")).toBe(false);
    expect(labelOf(find(bare, ".block-checkout__summary")!)!.tagName).toBe("H3");
    expect(find(bare, "h1")).toBeNull();
  });

  it("takes the stacked layout, a tone, a caller's host and name, and the actions slot", () => {
    const el = render(
      Checkout,
      {
        ...BASE,
        layout: "stacked",
        tone: "inverse",
        as: "div",
        "aria-label": "Mine",
        class: "mine",
      },
      { actions: slot("actions") },
    );
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain(blockCheckoutStyles({ layout: "stacked" }));
    expect(el.className).toContain("block-section--inverse");
    expect(el.className).toContain("mine");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, "[data-slot='actions']")).not.toBeNull();
  });

  it("draws the order's lines without controls, and its sums", () => {
    const el = render(Checkout, { ...BASE, lines: LINES }, { "summary-note": slot("summaryNote") });
    const [mug, plate] = [...el.querySelectorAll<HTMLElement>(".block-checkout__line")];
    expect(find(mug!, "img.block-checkout__image")!.getAttribute("alt")).toBe("A stoneware mug");
    const link = find(mug!, ".block-checkout__line-title > a")!;
    expect(link.getAttribute("href")).toBe("/products/mug");
    expect(link.classList.contains("block-checkout__link")).toBe(true);
    expect(find(mug!, ".block-checkout__line-description")!.textContent!.trim()).toBe("Blue");
    expect(find(mug!, ".block-checkout__line-quantity")!.textContent!.trim()).toBe("Quantity: 2");
    expect(find(mug!, ".block-checkout__line-note")!.textContent!.trim()).toBe("Ships tomorrow");
    expect(find(mug!, "p.block-checkout__money")!.textContent!.trim()).toBe("$48.00");
    expect(find(plate!, ".block-checkout__line-title")!.textContent).toBe("Plate");
    expect(find(plate!, ".block-checkout__money")!.textContent).toBe("Now $12.00Was $15.00");
    expect(find(el, ".block-checkout__lines button, .block-checkout__lines input")).toBeNull();
    const summary = find(el, ".block-checkout__summary")!;
    expect(
      find(summary, ".block-checkout__summary-note > [data-slot='summaryNote']"),
    ).not.toBeNull();
    expect(texts(summary, "dt")).toEqual(["Subtotal", "Total"]);
  });

  it("takes the caller's labels, and links a line with a `to` through linkAs", () => {
    const el = render(Checkout, {
      ...BASE,
      lines: [{ ...LINES[1]!, to: "/plate" }],
      lineQuantityLabel: "× {count}",
      priceLabel: "Sale",
      compareAtLabel: "Before",
      choiceLabel: "{label} for {price}",
      linkAs: RouterLink,
    });
    expect(find(el, ".block-checkout__line-quantity")!.textContent!.trim()).toBe("× 1");
    expect(find(el, ".block-checkout__money")!.textContent).toBe("Sale$12.00Before$15.00");
    expect(find(el, ".block-checkout__line-title > a")!.getAttribute("href")).toBe("/app/plate");
    expect(cards().options.map((option: { label: string }) => option.label)).toEqual([
      "Standard for Free",
      "Express for $9.00",
    ]);
  });

  it("makes each section a fieldset named by its legend: fields, choices or the caller's content", () => {
    const seen: unknown[] = [];
    const el = render(Checkout, BASE, {
      "section-content": ((scope: { section: CheckoutSection; index: number }) => {
        seen.push([scope.section.id, scope.index]);
        return h("div", { class: "card-element" }, String(scope.section.content));
      }) as never,
    });
    const sets = [...el.querySelectorAll<HTMLElement>("fieldset.block-checkout__section")];
    expect(sets.map((set) => set.getAttribute("data-checkout-section"))).toEqual([
      "contact",
      "delivery",
      "payment",
    ]);
    expect(texts(el, "legend")).toEqual(["Contact", "Delivery", "Payment"]);
    expect(find(sets[0]!, ".block-checkout__section-description")!.textContent!.trim()).toBe(
      "For the receipt.",
    );
    expect(sets.map((set) => set.lastElementChild!.className)).toEqual([
      "block-checkout__fields",
      "block-checkout__choices",
      "block-checkout__content",
    ]);
    expect(seen).toEqual([["payment", 2]]);
    expect(find(sets[2]!, ".card-element")!.textContent).toBe("card");
    // The block draws no card field of its own.
    expect(find(sets[2]!, "input")).toBeNull();
  });

  it("draws Contact's fields, each with its autofill token and its width", () => {
    const el = render(Checkout, BASE);
    expect(classesOf(find(el, ".block-checkout__fields"))).toEqual([
      "block-checkout__field block-checkout__field--full",
      "block-checkout__field block-checkout__field--half",
      "block-checkout__field block-checkout__field--half",
    ]);
    const email = control(el, "email") as HTMLInputElement;
    expect(email.type).toBe("email");
    expect(email.getAttribute("autocomplete")).toBe("email");
    expect(email.required).toBe(true);
    expect(control(el, "country").className).toContain("select-field__trigger");
  });

  it("draws choices as radio cards, a price part of the option's name", () => {
    const el = render(Checkout, BASE);
    expect(find(el, ".block-checkout__choices")!.getAttribute("data-checkout-field")).toBe(
      "delivery",
    );
    expect(cards().name).toBe("delivery");
    expect(cards().modelValue).toBe("");
    expect(cards().options).toEqual([
      {
        value: "standard",
        label: "Standard, Free",
        description: "3 to 5 days",
        disabled: undefined,
      },
      { value: "express", label: "Express, $9.00", description: undefined, disabled: undefined },
    ]);
  });

  it("starts from each field's default, with the caller's defaults over them", async () => {
    const onCheckoutSubmit = vi.fn();
    const el = render(Checkout, {
      ...BASE,
      defaultValues: { email: "a@b.co", first: "Vinny", delivery: "express" },
      onCheckoutSubmit,
    });
    expect((control(el, "email") as HTMLInputElement).value).toBe("a@b.co");
    expect(cards().modelValue).toBe("express");
    await submit(el);
    expect(onCheckoutSubmit).toHaveBeenCalledWith({
      email: "a@b.co",
      first: "Vinny",
      country: "pt",
      delivery: "express",
    });
  });

  it("reports every value whenever one changes", async () => {
    const onValuesChange = vi.fn();
    const el = render(Checkout, { ...BASE, onValuesChange });
    await type(control(el, "first"), "Vinny");
    expect(onValuesChange).toHaveBeenLastCalledWith({
      email: "",
      first: "Vinny",
      country: "pt",
      delivery: "",
    });
    cards().onValueChange("standard");
    await settle();
    expect(onValuesChange).toHaveBeenLastCalledWith({
      email: "",
      first: "Vinny",
      country: "pt",
      delivery: "standard",
    });
    expect(cards().modelValue).toBe("standard");
  });

  it("shows the caller's values when controlled, through v-model:values", async () => {
    const values = ref<Record<string, string>>({ first: "Vinny" });
    const root = renderWith(() =>
      h(Checkout, {
        ...BASE,
        values: values.value,
        "onUpdate:values": (next: Record<string, string>) => (values.value = next),
      }),
    );
    expect((control(root, "first") as HTMLInputElement).value).toBe("Vinny");
    await type(control(root, "first"), "Tony");
    expect(values.value.first).toBe("Tony");
    values.value = { ...values.value, email: "g@h.co" };
    await settle();
    expect((control(root, "email") as HTMLInputElement).value).toBe("g@h.co");
  });

  it("says what is wrong under each control on submit, and moves focus to the first", async () => {
    const onCheckoutSubmit = vi.fn();
    const el = render(Checkout, { ...BASE, onCheckoutSubmit });
    const event = await submit(el);
    expect(event.defaultPrevented).toBe(true);
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
    expect(errorOf(el, "email")).toBeTruthy();
    expect(errorOf(el, "first")).toBeTruthy();
    expect(cards().error).toBeTruthy();
    expect(document.activeElement).toBe(control(el, "email"));
  });

  it("moves focus to the first radio when the choices are all that is wrong", async () => {
    const el = render(Checkout, { ...BASE, defaultValues: { email: "a@b.co", first: "Vinny" } });
    await submit(el);
    const radio = find(el, '[data-checkout-field="delivery"] input[type="radio"]')!;
    expect(document.activeElement).toBe(radio);
  });

  it("clears a control's error when the control changes", async () => {
    const el = render(Checkout, BASE);
    await submit(el);
    await type(control(el, "first"), "Vinny");
    expect(errorOf(el, "first")).toBeUndefined();
    expect(errorOf(el, "email")).toBeTruthy();
    cards().onValueChange("express");
    await settle();
    expect(cards().error).toBeUndefined();
  });

  it("validates in the caller's words, and shows the caller's errors until the control changes", async () => {
    const el = render(Checkout, {
      ...BASE,
      messages: { required: "Needed", email: "Not an address" },
      errors: { first: "Taken" },
    });
    expect(errorOf(el, "first")).toBe("Taken");
    await submit(el);
    expect(errorOf(el, "email")).toBe("Needed");
    expect(errorOf(el, "first")).toBe("Taken");
    await type(control(el, "email"), "nope");
    await submit(el);
    expect(errorOf(el, "email")).toBe("Not an address");
    await type(control(el, "first"), "Vinny");
    expect(errorOf(el, "first")).toBeUndefined();
  });

  it("hands over the trimmed values once every control is valid", async () => {
    const onCheckoutSubmit = vi.fn();
    const el = render(Checkout, {
      ...BASE,
      defaultValues: { delivery: "standard" },
      onCheckoutSubmit,
    });
    await type(control(el, "email"), "  a@b.co ");
    await type(control(el, "first"), " Vinny ");
    await submit(el);
    expect(onCheckoutSubmit).toHaveBeenCalledWith({
      email: "a@b.co",
      first: "Vinny",
      country: "pt",
      delivery: "standard",
    });
  });

  it("shows the button loading while submitting, the fields still editable, and submits nothing more", async () => {
    const onCheckoutSubmit = vi.fn();
    const el = render(Checkout, {
      ...BASE,
      status: "submitting",
      defaultValues: { email: "a@b.co", first: "Vinny", delivery: "standard" },
      onCheckoutSubmit,
    });
    expect(submitButton(el).getAttribute("aria-busy")).toBe("true");
    expect((control(el, "email") as HTMLInputElement).disabled).toBe(false);
    await submit(el);
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
  });

  it("shows the error message over the button on error, and only with a message", async () => {
    const el = render(
      Checkout,
      { ...BASE, status: "error", defaultValues: { first: "Vinny" } },
      { "error-message": slot("errorMessage"), terms: slot("terms") },
    );
    const alert = find(el, ".block-checkout__alert")!;
    expect(find(alert, ".alert")!.className).toContain("alert--error");
    expect(find(alert, "[data-slot='errorMessage']")).not.toBeNull();
    expect(alert.nextElementSibling!.className).toBe("block-checkout__submit");
    expect(alert.previousElementSibling!.className).toBe("block-checkout__terms");
    // What was typed stays.
    expect((control(el, "first") as HTMLInputElement).value).toBe("Vinny");
    app!.unmount();
    const bare = render(Checkout, { ...BASE, status: "error" });
    expect(find(bare, ".block-checkout__alert")).toBeNull();
    app!.unmount();
    const idle = render(Checkout, BASE, { "error-message": slot("errorMessage") });
    expect(find(idle, ".block-checkout__alert")).toBeNull();
  });

  it("drops a field whose name an earlier one has taken", () => {
    const el = render(Checkout, {
      ...BASE,
      sections: [
        { id: "a", title: "A", fields: [{ name: "email", label: "Email" }] },
        {
          id: "b",
          title: "B",
          fields: [
            { name: "email", label: "Email again" },
            { name: "phone", label: "Phone" },
          ],
        },
      ],
    });
    expect(
      [...el.querySelectorAll("[data-checkout-field]")].map((cell) =>
        cell.getAttribute("data-checkout-field"),
      ),
    ).toEqual(["email", "phone"]);
  });

  it("hydrates radio cards, an Alert and every slot; only the library's Select may mismatch", async () => {
    await hydratesButForTheLibrary(() =>
      createSSRApp({
        render: () =>
          h(
            Checkout,
            { ...BASE, lines: LINES, status: "error", errors: { first: "Taken" } },
            {
              actions: slot("actions"),
              "summary-note": slot("summaryNote"),
              terms: slot("terms"),
              "error-message": slot("errorMessage"),
              "section-content": slot("item-content"),
            },
          ),
      }),
    );
  });
});

// ── Wave 5: app blocks ──────────────────────────────────────────────────────
//
// AuthForm, SettingsSection, BillingOverview, ProfileHeader, DashboardPanel,
// ResourcePage and ServiceStatus. The parity gate compares their markup with
// React's, and the browser scenarios drive their focus and keys; these cover
// each prop, slot, emit and default, the link override, and what a mount
// changes.

/** The block's own emits, heard as `on<Name>` props: what each was called with. */
function listen(...names: string[]) {
  const heard: Record<string, unknown[][]> = {};
  const handlers: Record<string, (...args: unknown[]) => void> = {};
  for (const name of names) {
    heard[name] = [];
    handlers[`on${name[0]!.toUpperCase()}${name.slice(1)}`] = (...args) => heard[name]!.push(args);
  }
  return { heard, handlers };
}

describe("AuthForm", () => {
  const SIGN_IN = {
    mode: "sign-in" as const,
    title: "Sign in",
    labels: { email: "Email", password: "Password" },
    submitLabel: "Sign in",
  };
  const cell = (el: Element, name: string) => find(el, `[data-auth-field="${name}"]`)!;
  const control = (el: Element, name: string) =>
    cell(el, name).querySelector<HTMLInputElement>(".field__control")!;
  const errorOf = (el: Element, name: string) =>
    find(cell(el, name), ".field-error")?.textContent?.trim();
  const submitButton = (el: Element) =>
    find(el, ".block-auth-form__submit > button") as HTMLButtonElement;
  const pin = () => handedWhere((props) => "length" in props && "otp" in props);

  it("renders a titled section with a card in its middle, and nothing it wasn't given", () => {
    const el = render(AuthForm, SIGN_IN);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      `block-section block-section--default block-section--padding-none ${blockAuthFormStyles({ layout: "centered", mode: "sign-in", mediaPosition: "end", fill: false })}`,
    );
    expect(find(el, ".block-section__inner")!.className).toContain("block-container--full");
    expect(labelOf(el)!.textContent).toBe("Sign in");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H1");
    expect(find(el, ".section-header")!.className).toContain("section-header--center");
    const panel = find(el, ".block-auth-form__main > .block-auth-form__panel")!;
    expect(panel.className).toContain("card");
    expect(classesOf(panel)).toEqual(["block-auth-form__header", "block-auth-form__form"]);
    expect(find(el, "form")!.hasAttribute("novalidate")).toBe(true);
    expect(submitButton(el).type).toBe("submit");
    expect(submitButton(el).textContent!.trim()).toBe("Sign in");
    for (const part of ["logo", "alert", "remember", "terms", "providers", "footer", "media"]) {
      expect(find(el, `.block-auth-form__${part}`)).toBeNull();
    }
  });

  it.each([
    ["sign-in", ["email", "password"]],
    ["sign-up", ["name", "email", "password"]],
    ["forgot-password", ["email"]],
    ["reset-password", ["password", "confirm"]],
    ["verify", ["code"]],
  ] as const)("%s has its own fields, labelled by the caller", (mode, names) => {
    const labels = Object.fromEntries(names.map((name) => [name, `L ${name}`]));
    const el = render(AuthForm, { mode, title: "T", labels, submitLabel: "Go" });
    const cells = [...el.querySelectorAll<HTMLElement>("[data-auth-field]")];
    expect(cells.map((c) => c.dataset.authField)).toEqual(names);
    expect(el.className).toContain(`block-auth-form--${mode}`);
    for (const c of cells) expect(c.textContent).toContain(`L ${c.dataset.authField}`);
  });

  it("gives each control its type and autofill token, and a code its boxes", () => {
    const el = render(AuthForm, SIGN_IN);
    expect(control(el, "email").type).toBe("email");
    expect(control(el, "email").getAttribute("autocomplete")).toBe("username");
    expect(control(el, "password").type).toBe("password");
    expect(control(el, "password").getAttribute("autocomplete")).toBe("current-password");
    expect(cell(el, "password").className).toBe(
      "block-auth-form__field block-auth-form__field--password",
    );
    app!.unmount();
    render(AuthForm, { mode: "verify", title: "T", labels: { code: "Code" }, submitLabel: "Go" });
    expect(pin().length).toBe(6);
    expect(pin().otp).toBe(true);
  });

  it("draws the caller's fields instead, relabelled by name", () => {
    const el = render(AuthForm, {
      ...SIGN_IN,
      labels: { handle: "Your handle" },
      fields: [
        { name: "handle", label: "Handle", required: true },
        { name: "pin", label: "PIN", type: "code", length: 4 },
      ],
    });
    expect(cell(el, "handle").textContent).toContain("Your handle");
    expect(cell(el, "pin").className).toContain("block-auth-form__field--code");
    expect(pin().length).toBe(4);
    expect(pin().otp).toBe(false);
  });

  it("shows what is wrong under each field, focuses the first, and submits nothing", async () => {
    const { heard, handlers } = listen("authSubmit");
    const el = render(AuthForm, { ...SIGN_IN, ...handlers });
    await submit(el);
    expect(errorOf(el, "email")).toBe("This field is required.");
    expect(errorOf(el, "password")).toBe("This field is required.");
    expect(document.activeElement).toBe(control(el, "email"));
    expect(heard.authSubmit).toEqual([]);
    await type(control(el, "email"), "nope");
    expect(errorOf(el, "email")).toBeUndefined();
    await submit(el);
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");
  });

  it("hands over the mode and the values, text trimmed and the password as typed", async () => {
    const { heard, handlers } = listen("authSubmit", "valuesChange", "update:values");
    const el = render(AuthForm, {
      mode: "sign-up",
      title: "Join",
      labels: { name: "Name", email: "Email", password: "Password" },
      submitLabel: "Join",
      ...handlers,
    });
    await type(control(el, "name"), "  Vinny ");
    await type(control(el, "email"), "vinny@example.com");
    await type(control(el, "password"), " secret ");
    expect(heard.valuesChange!.at(-1)).toEqual([
      { name: "  Vinny ", email: "vinny@example.com", password: " secret " },
    ]);
    expect(heard["update:values"]).toEqual(heard.valuesChange);
    await submit(el);
    expect(heard.authSubmit).toEqual([
      [
        {
          mode: "sign-up",
          values: { name: "Vinny", email: "vinny@example.com", password: " secret " },
        },
      ],
    ]);
  });

  it("holds a field to its minLength and the confirm field to the password", async () => {
    const el = render(AuthForm, {
      mode: "reset-password",
      title: "T",
      labels: { password: "New", confirm: "Again" },
      fields: [
        { name: "password", label: "", type: "password", required: true, minLength: 8 },
        { name: "confirm", label: "", type: "password", required: true, matches: "password" },
      ],
      submitLabel: "Go",
    });
    await type(control(el, "password"), "short");
    await type(control(el, "confirm"), "other");
    await submit(el);
    expect(errorOf(el, "password")).toBe("Use 8 or more characters.");
    expect(errorOf(el, "confirm")).toBe("The passwords do not match.");
    // `matches` is the block's, never the input's.
    expect(control(el, "confirm").hasAttribute("matches")).toBe(false);
  });

  it("follows the caller's values when it holds them", async () => {
    const values = ref<Record<string, string>>({ email: "a@b.co", password: "pw" });
    const el = renderWith(() =>
      h(AuthForm, {
        ...SIGN_IN,
        values: values.value,
        "onUpdate:values": (next: Record<string, string>) => (values.value = next),
      }),
    ).firstElementChild!;
    await settle();
    expect(control(el, "email").value).toBe("a@b.co");
    expect(control(el, "password").value).toBe("pw");
    values.value = { email: "c@d.co", password: "" };
    await settle();
    expect(control(el, "email").value).toBe("c@d.co");
  });

  it("never writes a password or a code into markup a server renders", async () => {
    const signIn = await ssr(
      AuthForm,
      {
        ...SIGN_IN,
        defaultValues: { email: "vinny@example.com", password: "hunter2" },
      },
      {},
    );
    expect(signIn).toContain("vinny@example.com");
    expect(signIn).not.toContain("hunter2");
    const controlled = await ssr(
      AuthForm,
      {
        ...SIGN_IN,
        values: { email: "x@y.co", password: "hunter2" },
      },
      {},
    );
    expect(controlled).not.toContain("hunter2");
    const code = await ssr(
      AuthForm,
      {
        mode: "verify",
        title: "T",
        labels: { code: "Code" },
        submitLabel: "Go",
        values: { code: "123456" },
      },
      {},
    );
    expect(code).not.toContain("123456");
    expect(code).not.toMatch(/value="\d"/);
  });

  it("shows a controlled password once it has mounted", async () => {
    const el = render(AuthForm, { ...SIGN_IN, values: { email: "x@y.co", password: "pw" } });
    await settle();
    expect(control(el, "password").value).toBe("pw");
  });

  it("shows the caller's errors over its own, until the field changes", async () => {
    const el = render(AuthForm, { ...SIGN_IN, errors: { email: "Unknown account" } });
    expect(errorOf(el, "email")).toBe("Unknown account");
    await submit(el);
    expect(errorOf(el, "email")).toBe("Unknown account");
    await type(control(el, "email"), "a@b.co");
    expect(errorOf(el, "email")).toBeUndefined();
  });

  it("offers to remember a sign-in only, and says whether it was asked to", async () => {
    const { heard, handlers } = listen("authSubmit");
    const el = render(AuthForm, {
      ...SIGN_IN,
      ...handlers,
      remember: { label: "Keep me signed in" },
    });
    const box = find(el, ".block-auth-form__remember input")! as HTMLInputElement;
    expect(box.name).toBe("remember");
    expect(find(el, ".block-auth-form__remember")!.textContent).toContain("Keep me signed in");
    await type(control(el, "email"), "a@b.co");
    await type(control(el, "password"), "pw");
    await submit(el);
    expect((heard.authSubmit![0]![0] as { remember?: boolean }).remember).toBe(false);
    box.click();
    await settle();
    await submit(el);
    expect((heard.authSubmit![1]![0] as { remember?: boolean }).remember).toBe(true);
    app!.unmount();
    const up = render(AuthForm, {
      mode: "sign-up",
      title: "T",
      labels: {},
      submitLabel: "Go",
      remember: { label: "Keep" },
    });
    expect(find(up, ".block-auth-form__remember")).toBeNull();
  });

  it("starts the remember box ticked when asked", () => {
    const el = render(AuthForm, { ...SIGN_IN, remember: { label: "K", defaultChecked: true } });
    expect((find(el, ".block-auth-form__remember input") as HTMLInputElement).checked).toBe(true);
  });

  it("puts the field link in the first password's cell, after its control", () => {
    const el = render(AuthForm, {
      ...SIGN_IN,
      fieldLink: { label: "Forgot password?", href: "/forgot" },
    });
    const linked = cell(el, "password");
    expect(linked.className).toContain("block-auth-form__field--linked");
    expect(classesOf(linked).at(-1)).toBe("block-auth-form__field-link");
    const link = find(linked, ".block-auth-form__field-link > a")!;
    expect(link.getAttribute("href")).toBe("/forgot");
    expect(link.className).toContain("btn--link");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(find(cell(el, "email"), ".block-auth-form__field-link")).toBeNull();
  });

  it("routes its links through linkAs when they have a `to`", () => {
    const el = render(AuthForm, {
      ...SIGN_IN,
      linkAs: RouterLink,
      fieldLink: { label: "Forgot?", to: "/forgot" },
      footerLink: { text: "New here?", link: { label: "Join", to: "/join" } },
    });
    expect(find(el, ".block-auth-form__field-link a")!.getAttribute("href")).toBe("/app/forgot");
    expect(find(el, ".block-auth-form__footer a")!.getAttribute("href")).toBe("/app/join");
    expect(find(el, ".block-auth-form__footer a")!.className).toContain("router-link");
  });

  it("ends with the footer link, its words before it", () => {
    const el = render(AuthForm, {
      ...SIGN_IN,
      footerLink: { text: "New here?", link: { label: "Create an account", href: "/join" } },
    });
    const footer = find(el, ".block-auth-form__panel > p.block-auth-form__footer")!;
    expect(footer.className).toBe("block-auth-form__footer text-default-body-medium");
    expect(classesOf(find(el, ".block-auth-form__panel")).at(-1)).toBe(
      "block-auth-form__footer text-default-body-medium",
    );
    expect(find(footer, ".block-auth-form__footer-text")!.textContent).toBe("New here?");
    expect(find(footer, "a")!.textContent).toBe("Create an account");
    app!.unmount();
    const bare = render(AuthForm, {
      ...SIGN_IN,
      footerLink: { link: { label: "Join", href: "/" } },
    });
    expect(find(bare, ".block-auth-form__footer-text")).toBeNull();
  });

  it("puts the caller's providers under a divider, after the form", () => {
    const el = render(
      AuthForm,
      { ...SIGN_IN, providersLabel: "or" },
      { providers: slot("providers"), logo: slot("logo"), terms: slot("terms") },
    );
    const providers = find(el, ".block-auth-form__providers")!;
    expect(providers.previousElementSibling!.tagName).toBe("FORM");
    expect(providers.firstElementChild!.textContent!.trim()).toBe("or");
    expect(
      find(providers, ".block-auth-form__providers-list [data-slot='providers']"),
    ).not.toBeNull();
    expect(
      find(el, ".block-auth-form__header > .block-auth-form__logo [data-slot='logo']"),
    ).not.toBeNull();
    expect(find(el, "form > .block-auth-form__terms [data-slot='terms']")).not.toBeNull();
    app!.unmount();
    const label = render(AuthForm, { ...SIGN_IN, providersLabel: "or" });
    expect(find(label, ".block-auth-form__providers")).toBeNull();
  });

  it("draws the caller's judgement of a password under a field that asks for it", () => {
    const el = render(AuthForm, {
      mode: "sign-up",
      title: "T",
      labels: { name: "N", email: "E", password: "P" },
      submitLabel: "Go",
      passwordStrength: { score: 2, label: "Fair" },
    });
    const strength = find(cell(el, "password"), ".block-auth-form__strength")!;
    expect(strength.dataset.score).toBe("2");
    const meter = find(strength, "[role='meter']")!;
    expect(meter.getAttribute("aria-label")).toBe("Password strength: Fair");
    const word = find(strength, ".block-auth-form__strength-label")!;
    expect(word.getAttribute("aria-hidden")).toBe("true");
    expect(word.textContent!.trim()).toBe("Fair");
    app!.unmount();
    const custom = render(AuthForm, {
      mode: "sign-up",
      title: "T",
      labels: {},
      submitLabel: "Go",
      passwordStrength: { score: 4, label: "Strong" },
      strengthLabel: "Strength {label}",
    });
    expect(find(custom, "[role='meter']")!.getAttribute("aria-label")).toBe("Strength Strong");
    app!.unmount();
    const signIn = render(AuthForm, { ...SIGN_IN, passwordStrength: { score: 4, label: "S" } });
    expect(find(signIn, ".block-auth-form__strength")).toBeNull();
  });

  it("disables the form and loads the button while submitting, and sends nothing", async () => {
    const { heard, handlers } = listen("authSubmit");
    const el = render(AuthForm, {
      ...SIGN_IN,
      ...handlers,
      status: "submitting",
      defaultValues: { email: "a@b.co" },
      remember: { label: "K" },
    });
    expect(control(el, "email").disabled).toBe(true);
    expect(control(el, "password").disabled).toBe(true);
    expect((find(el, ".block-auth-form__remember input") as HTMLInputElement).disabled).toBe(true);
    expect(submitButton(el).getAttribute("aria-busy")).toBe("true");
    await submit(el);
    expect(heard.authSubmit).toEqual([]);
  });

  it("raises an alert first in the form and keeps what was typed when it fails", async () => {
    const status = ref<"idle" | "error">("idle");
    const el = renderWith(() =>
      h(AuthForm, { ...SIGN_IN, status: status.value }, { "error-message": slot("error") }),
    ).firstElementChild!;
    await type(control(el, "email"), "a@b.co");
    expect(find(el, ".block-auth-form__alert")).toBeNull();
    status.value = "error";
    await settle();
    const alert = find(el, "form > .block-auth-form__alert:first-child")!;
    expect(find(alert, ".alert--error [data-slot='error']")).not.toBeNull();
    expect(control(el, "email").value).toBe("a@b.co");
    app!.unmount();
    const bare = render(AuthForm, { ...SIGN_IN, status: "error" });
    expect(find(bare, ".block-auth-form__alert")).toBeNull();
  });

  it("puts the success message in the form's place, moves focus to it, and forgets the password", async () => {
    const status = ref<"idle" | "success">("idle");
    const el = renderWith(() =>
      h(
        AuthForm,
        { ...SIGN_IN, status: status.value, footerLink: { link: { label: "Back", href: "/" } } },
        { "success-message": slot("success"), providers: slot("providers") },
      ),
    ).firstElementChild!;
    await type(control(el, "email"), "a@b.co");
    await type(control(el, "password"), "pw");
    status.value = "success";
    await settle();
    const result = find(el, ".block-auth-form__result")!;
    expect(result.getAttribute("role")).toBe("status");
    expect(result.getAttribute("tabindex")).toBe("-1");
    expect(find(result, ".alert--success [data-slot='success']")).not.toBeNull();
    expect(document.activeElement).toBe(result);
    expect(find(el, "form")).toBeNull();
    expect(find(el, ".block-auth-form__providers")).toBeNull();
    expect(find(el, ".block-auth-form__footer")).not.toBeNull();
    status.value = "idle";
    await settle();
    expect(control(el, "email").value).toBe("a@b.co");
    expect(control(el, "password").value).toBe("");
  });

  it("does not move focus to a success it starts with, and needs a message for one", () => {
    const el = render(
      AuthForm,
      { ...SIGN_IN, status: "success" },
      { "success-message": slot("s") },
    );
    expect(find(el, ".block-auth-form__result")).not.toBeNull();
    expect(document.activeElement).not.toBe(find(el, ".block-auth-form__result"));
    app!.unmount();
    const bare = render(AuthForm, { ...SIGN_IN, status: "success" });
    expect(find(bare, "form")).not.toBeNull();
  });

  const VERIFY = {
    mode: "verify" as const,
    title: "T",
    labels: { code: "Code" },
    submitLabel: "Go",
  };

  it("submits a code by itself once the reader fills its last box", async () => {
    const { heard, handlers } = listen("authSubmit");
    render(AuthForm, { ...VERIFY, ...handlers });
    pin().onValueChange("12345");
    pin().onValueComplete("123456");
    await settle();
    expect(heard.authSubmit).toEqual([[{ mode: "verify", values: { code: "123456" } }]]);
  });

  it("waits for the button when autoSubmit is off, and wants every box filled", async () => {
    const { heard, handlers } = listen("authSubmit");
    const el = render(AuthForm, { ...VERIFY, ...handlers, autoSubmit: false });
    pin().onValueChange("123");
    await settle();
    await submit(el);
    expect(errorOf(el, "code")).toBe("Enter the whole code.");
    expect(find(cell(el, "code"), ".field-error")!.getAttribute("role")).toBe("alert");
    expect(cell(el, "code").querySelectorAll(".field-error")).toHaveLength(1);
    expect(pin().error).toBe(true);
    pin().onValueChange("123456");
    pin().onValueComplete("123456");
    await settle();
    expect(heard.authSubmit).toEqual([]);
    await submit(el);
    expect(heard.authSubmit).toEqual([[{ mode: "verify", values: { code: "123456" } }]]);
  });

  it("does not submit a code the caller filled in", async () => {
    const { heard, handlers } = listen("authSubmit");
    render(AuthForm, { ...VERIFY, ...handlers, values: { code: "123456" } });
    pin().onValueComplete("123456");
    await settle();
    expect(heard.authSubmit).toEqual([]);
  });

  it("offers a second action under a verify form's code", async () => {
    const { heard, handlers } = listen("resend");
    const el = render(AuthForm, {
      ...VERIFY,
      ...handlers,
      resend: { label: "Send a new code", note: "Wait a minute" },
    });
    const resend = find(cell(el, "code"), ".block-auth-form__resend")!;
    const button = find(resend, "button") as HTMLButtonElement;
    expect(button.type).toBe("button");
    expect(button.className).toContain("btn--link");
    expect(button.textContent!.trim()).toBe("Send a new code");
    expect(find(resend, ".block-auth-form__resend-note")!.textContent!.trim()).toBe(
      "Wait a minute",
    );
    await press(button);
    expect(heard.resend).toEqual([[]]);
    app!.unmount();
    const off = render(AuthForm, { ...VERIFY, resend: { label: "R", disabled: true } });
    expect((find(off, ".block-auth-form__resend button") as HTMLButtonElement).disabled).toBe(true);
    expect(find(off, ".block-auth-form__resend-note")).toBeNull();
    app!.unmount();
    const signIn = render(AuthForm, { ...SIGN_IN, resend: { label: "R" } });
    expect(find(signIn, ".block-auth-form__resend")).toBeNull();
  });

  it("sets the form beside its media when split, with a plain panel, and ignores media centred", () => {
    const el = render(
      AuthForm,
      { ...SIGN_IN, layout: "split", mediaPosition: "start" },
      { media: slot("media") },
    );
    expect(el.className).toContain("block-auth-form--split");
    expect(el.className).toContain("block-auth-form--media-start");
    expect(classesOf(find(el, ".block-auth-form__layout"))).toEqual([
      "block-auth-form__main",
      "block-auth-form__media",
    ]);
    const panel = find(el, ".block-auth-form__panel")!;
    expect(panel.tagName).toBe("DIV");
    expect(panel.className).toBe("block-auth-form__panel");
    expect(find(el, ".section-header")!.className).not.toContain("section-header--center");
    app!.unmount();
    const centred = render(AuthForm, SIGN_IN, { media: slot("media") });
    expect(find(centred, ".block-auth-form__media")).toBeNull();
  });

  it("fills the window when asked, and takes a section's own props and a caller's name", () => {
    const el = render(AuthForm, {
      ...SIGN_IN,
      fill: true,
      tone: "inverse",
      padding: "lg",
      width: "sm",
      as: "div",
      class: "mine",
      "aria-label": "Mine",
      headingLevel: 2,
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain("block-auth-form--fill");
    expect(el.className).toContain("block-section--padding-lg");
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Mine");
    expect(find(el, "h2.section-header__title")).not.toBeNull();
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            AuthForm,
            {
              ...SIGN_IN,
              values: { email: "a@b.co", password: "pw" },
              errors: { email: "Unknown" },
              remember: { label: "K" },
              fieldLink: { label: "Forgot?", href: "/f" },
              footerLink: { text: "New?", link: { label: "Join", href: "/j" } },
              providersLabel: "or",
              status: "error",
            },
            {
              logo: slot("logo"),
              providers: slot("providers"),
              terms: slot("terms"),
              "error-message": slot("error"),
            },
          ),
      }),
    );
    app!.unmount();
    host!.remove();
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(AuthForm, {
            ...VERIFY,
            values: { code: "123456" },
            errors: { code: "Expired" },
            resend: { label: "R", note: "N" },
          }),
      }),
    );
  });
});

describe("SettingsSection", () => {
  const BASE = { title: "Profile", description: "How others see you.", saveLabel: "Save" };
  const buttons = (el: Element) => [
    ...el.querySelectorAll<HTMLButtonElement>(".block-settings-section__buttons > button"),
  ];
  const lines = (el: Element) =>
    [...el.querySelectorAll<HTMLElement>(".block-settings-section__status")].map((p) => [
      p.getAttribute("role"),
      p.textContent!.trim(),
    ]);

  it("renders a section named by its title, its heading before its controls", () => {
    const el = render(SettingsSection, BASE, { actions: slot("actions"), default: content });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(blockSettingsSectionStyles({ variant: "default", layout: "side" }));
    const heading = labelOf(el)!;
    expect(heading.tagName).toBe("H2");
    expect(heading.className).toBe("block-settings-section__title text-strong-heading-small");
    expect(heading.textContent).toBe("Profile");
    const layout = el.firstElementChild!;
    expect(layout.className).toBe("block-settings-section__layout");
    expect(classesOf(layout)).toEqual([
      "block-settings-section__header",
      "block-settings-section__main",
    ]);
    expect(find(el, ".block-settings-section__description")!.textContent!.trim()).toBe(
      "How others see you.",
    );
    expect(find(el, ".block-settings-section__actions [data-slot='actions']")).not.toBeNull();
    expect(find(el, ".block-settings-section__controls")!.textContent).toBe("Content");
    expect(find(el, ".block-settings-section__main")!.tagName).toBe("DIV");
  });

  it("renders only the parts it is given", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({ render: () => h(SettingsSection, { title: "T" }) });
    app.mount(host);
    const el = host.firstElementChild!;
    expect(find(el, ".block-settings-section__description")).toBeNull();
    expect(find(el, ".block-settings-section__actions")).toBeNull();
    expect(find(el, ".block-settings-section__controls")).toBeNull();
    expect(find(el, ".block-settings-section__footer")).toBeNull();
  });

  it.each([
    ["default", "side", false],
    ["card", "stacked", true],
    ["danger", "side", true],
  ] as const)("variant %s, layout %s", (variant, layout, card) => {
    const el = render(SettingsSection, { title: "T", variant, layout, headingLevel: 3 });
    expect(el.className).toBe(blockSettingsSectionStyles({ variant, layout }));
    expect(el.firstElementChild!.classList.contains("card")).toBe(card);
    expect(find(el, "h3")).not.toBeNull();
  });

  it("shows the save footer only with a save label, reset first", () => {
    const el = render(SettingsSection, { ...BASE, resetLabel: "Cancel", status: "dirty" });
    const footer = find(el, ".block-settings-section__main > .block-settings-section__footer")!;
    expect(classesOf(footer)).toEqual([
      "block-settings-section__note",
      "block-settings-section__buttons",
    ]);
    const [reset, save] = buttons(el);
    expect(reset!.textContent!.trim()).toBe("Cancel");
    expect(reset!.type).toBe("button");
    expect(reset!.className).toContain("btn--secondary");
    expect(save!.textContent!.trim()).toBe("Save");
    expect(save!.type).toBe("button");
    app!.unmount();
    const none = render(SettingsSection, { title: "T", resetLabel: "Cancel" });
    expect(find(none, ".block-settings-section__footer")).toBeNull();
  });

  it.each([
    ["idle", true, true, false],
    ["dirty", false, false, false],
    ["saving", true, true, true],
    ["saved", true, false, false],
    ["error", false, false, false],
  ] as const)(
    "status %s: reset disabled %s, save disabled %s, busy %s",
    (status, reset, save, busy) => {
      const el = render(SettingsSection, { ...BASE, resetLabel: "Cancel", status });
      const [resetButton, saveButton] = buttons(el);
      expect(resetButton!.disabled || resetButton!.getAttribute("aria-disabled") === "true").toBe(
        reset,
      );
      expect(saveButton!.disabled || saveButton!.getAttribute("aria-disabled") === "true").toBe(
        save,
      );
      expect(saveButton!.getAttribute("aria-busy") === "true").toBe(busy);
    },
  );

  it("reports a save and a reset, and no save when there is nothing to save", async () => {
    const { heard, handlers } = listen("settingsSave", "settingsReset");
    const status = ref<"idle" | "dirty">("idle");
    const el = renderWith(() =>
      h(SettingsSection, { ...BASE, resetLabel: "Cancel", status: status.value, ...handlers }),
    ).firstElementChild!;
    await press(buttons(el)[1]);
    expect(heard.settingsSave).toEqual([]);
    status.value = "dirty";
    await settle();
    await press(buttons(el)[1]);
    await press(buttons(el)[0]);
    expect(heard.settingsSave).toEqual([[]]);
    expect(heard.settingsReset).toEqual([[]]);
  });

  it("says each status in a live region that is there from the start", async () => {
    const status = ref<"idle" | "dirty" | "saved" | "error" | "saving">("idle");
    const el = renderWith(() =>
      h(SettingsSection, {
        ...BASE,
        status: status.value,
        statusMessages: { dirty: "Unsaved changes", saved: "Saved", error: "Could not save" },
      }),
    ).firstElementChild!;
    const [polite, assertive] = [...el.querySelectorAll(".block-settings-section__status")];
    expect(polite!.className).toBe("block-settings-section__status text-default-body-small");
    expect(assertive!.className).toBe(
      "block-settings-section__status block-settings-section__status--error text-default-body-small",
    );
    expect(lines(el)).toEqual([
      ["status", ""],
      ["alert", ""],
    ]);
    expect(polite!.childNodes.length === 0 || polite!.textContent === "").toBe(true);
    for (const [now, expected] of [
      [
        "dirty",
        [
          ["status", "Unsaved changes"],
          ["alert", ""],
        ],
      ],
      [
        "saving",
        [
          ["status", ""],
          ["alert", ""],
        ],
      ],
      [
        "saved",
        [
          ["status", "Saved"],
          ["alert", ""],
        ],
      ],
      [
        "error",
        [
          ["status", ""],
          ["alert", "Could not save"],
        ],
      ],
    ] as const) {
      status.value = now;
      await settle();
      expect(lines(el)).toEqual(expected);
    }
    // The same two elements throughout.
    expect(el.querySelectorAll(".block-settings-section__status")[0]).toBe(polite);
  });

  it("wraps the controls and footer in a form when asked, so Enter saves", async () => {
    const { heard, handlers } = listen("settingsSave");
    const el = render(SettingsSection, { ...BASE, form: true, status: "dirty", ...handlers });
    const form = find(el, "form.block-settings-section__main")!;
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(buttons(el)[0]!.type).toBe("submit");
    const event = await submit(form);
    expect(event.defaultPrevented).toBe(true);
    expect(heard.settingsSave).toEqual([[]]);
  });

  it("starts the footer with the caller's note, before the status", () => {
    const el = render(SettingsSection, BASE, { footer: slot("footer") });
    expect(classesOf(find(el, ".block-settings-section__note"))).toEqual([
      "block-settings-section__footer-content text-default-body-small",
      "block-settings-section__status text-default-body-small",
      "block-settings-section__status block-settings-section__status--error text-default-body-small",
    ]);
    app!.unmount();
    const alone = render(SettingsSection, { title: "T" }, { footer: slot("footer") });
    expect(classesOf(find(alone, ".block-settings-section__footer"))).toEqual([
      "block-settings-section__note",
    ]);
    expect(find(alone, ".block-settings-section__status")).toBeNull();
  });

  it("gives a danger section its action in the footer, and no save footer", () => {
    const el = render(
      SettingsSection,
      { ...BASE, variant: "danger", resetLabel: "Cancel", status: "dirty" },
      { footer: slot("footer") },
    );
    expect(find(el, ".block-settings-section__buttons")).toBeNull();
    expect(find(el, ".block-settings-section__status")).toBeNull();
    expect(find(el, ".block-settings-section__footer-content [data-slot='footer']")).not.toBeNull();
  });

  it("swaps its host, keeps the caller's class and name", () => {
    const el = render(SettingsSection, { ...BASE, as: "div", class: "mine", "aria-label": "Mine" });
    expect(el.tagName).toBe("DIV");
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            SettingsSection,
            {
              ...BASE,
              variant: "card",
              form: true,
              resetLabel: "Cancel",
              status: "dirty",
              statusMessages: { dirty: "Unsaved" },
            },
            { actions: slot("actions"), footer: slot("footer"), default: slot("children") },
          ),
      }),
    );
  });
});

describe("BillingOverview", () => {
  const PLAN = {
    name: "Team",
    price: "$48",
    period: "per month",
    description: "For small teams.",
    badge: "Current",
    badgeTone: "success" as const,
    features: ["10 seats", "Priority support"],
  };
  const USAGE = [
    {
      id: "seats",
      label: "Seats",
      value: 7,
      max: 10,
      valueLabel: "7 of 10",
      description: "3 left",
    },
    { label: "Storage", value: 120, max: 100, valueLabel: "120 of 100 GB" },
    { label: "Calls", value: 5, valueLabel: "5 calls" },
  ];
  const UPCOMING = {
    title: "Next invoice",
    rows: [{ label: "Team plan", value: "$48.00" }],
    total: { label: "Total", value: "$48.00" },
    note: "Charged on 1 March",
  };

  it("is a section with no padding and no width of its own, named by its title", () => {
    const el = render(BillingOverview, { title: "Billing", plan: PLAN });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      `block-section block-section--default block-section--padding-none ${blockBillingOverviewStyles({ columns: 1 })}`,
    );
    expect(find(el, ".block-section__inner")!.className).toContain("block-container--full");
    expect(labelOf(el)!.textContent).toBe("Billing");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    app!.unmount();
    const untitled = render(BillingOverview, { plan: PLAN });
    expect(untitled.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(untitled, ".section-header")).toBeNull();
  });

  it("draws the plan: its name a heading under the title, a badge, a price and what it includes", () => {
    const el = render(
      BillingOverview,
      { title: "Billing", plan: PLAN },
      { "plan-actions": slot("pa") },
    );
    const plan = find(el, ".block-billing-overview__plan")!;
    expect(plan.className).toContain("card");
    const name = find(plan, ".block-billing-overview__plan-name")!;
    expect(name.tagName).toBe("H3");
    expect(name.textContent).toBe("Team");
    const tag = find(plan, ".block-billing-overview__plan-title .tag")!;
    expect(tag.className).toContain("tag--success");
    expect(tag.textContent!.trim()).toBe("Current");
    expect(find(plan, ".block-billing-overview__amount")!.textContent).toBe("$48");
    expect(find(plan, ".block-billing-overview__period")!.textContent).toBe("per month");
    expect(texts(plan, ".block-billing-overview__feature")).toEqual([
      "10 seats",
      "Priority support",
    ]);
    expect(plan.querySelectorAll(".block-billing-overview__feature-icon svg")).toHaveLength(2);
    expect(find(plan, ".block-billing-overview__actions [data-slot='pa']")).not.toBeNull();
  });

  it("draws a plan of a name alone, with a neutral badge when it has no tone", () => {
    const el = render(BillingOverview, { plan: { name: "Free", badge: "Trial" } });
    const plan = find(el, ".block-billing-overview__plan")!;
    expect(find(plan, ".block-billing-overview__plan-name")!.tagName).toBe("H2");
    expect(find(plan, ".tag")!.className).toContain("tag--neutral");
    for (const part of ["plan-description", "price", "features", "actions"]) {
      expect(find(plan, `.block-billing-overview__${part}`)).toBeNull();
    }
  });

  it("names each meter by its label on a 0 to 100 scale, beside its figure in words", () => {
    const el = render(BillingOverview, { plan: PLAN, usage: USAGE, usageTitle: "Usage" });
    const usage = find(el, ".block-billing-overview__usage")!;
    expect(find(usage, ".block-billing-overview__card-title")!.textContent).toBe("Usage");
    const items = [...usage.querySelectorAll(".block-billing-overview__meter")];
    expect(
      items.map((item) => find(item, ".block-billing-overview__meter-value")!.textContent),
    ).toEqual(["7 of 10", "120 of 100 GB", "5 calls"]);
    const bars = [...usage.querySelectorAll<HTMLElement>("[role='meter']")];
    expect(
      bars.map((bar) => [bar.getAttribute("aria-label"), bar.getAttribute("aria-valuenow")]),
    ).toEqual([
      ["Seats", "70"],
      ["Storage", "100"],
    ]);
    expect(find(items[0]!, ".block-billing-overview__meter-description")!.textContent!.trim()).toBe(
      "3 left",
    );
    app!.unmount();
    const empty = render(BillingOverview, { plan: PLAN, usage: [] });
    expect(find(empty, ".block-billing-overview__usage")).toBeNull();
  });

  it("shows the payment method as text, never a field, with its icon as decoration", () => {
    const el = render(
      BillingOverview,
      {
        plan: PLAN,
        paymentTitle: "Payment",
        paymentMethod: {
          label: "Visa ending 4242",
          detail: "Expires 04/28",
          icon: StubIcon,
          badge: "Default",
        },
      },
      { "payment-actions": slot("update") },
    );
    expect(el.className).toContain("block-billing-overview--cols-2");
    const card = find(el, ".block-billing-overview__payment")!;
    expect(find(card, ".block-billing-overview__card-title")!.textContent).toBe("Payment");
    expect(find(card, ".block-billing-overview__method-icon svg")!.getAttribute("data-size")).toBe(
      "20",
    );
    expect(find(card, ".block-billing-overview__method-label > span")!.textContent).toBe(
      "Visa ending 4242",
    );
    expect(find(card, ".block-billing-overview__method-label .tag")!.className).toContain(
      "tag--neutral",
    );
    expect(find(card, ".block-billing-overview__method-detail")!.textContent!.trim()).toBe(
      "Expires 04/28",
    );
    expect(find(card, ".block-billing-overview__actions [data-slot='update']")).not.toBeNull();
    expect(find(el, "input, select, textarea")).toBeNull();
  });

  it("draws the payment card for its actions alone, with no method yet", () => {
    const el = render(BillingOverview, { plan: PLAN }, { "payment-actions": slot("add") });
    const card = find(el, ".block-billing-overview__payment")!;
    expect(find(card, ".block-billing-overview__method")).toBeNull();
    expect(el.className).toContain("block-billing-overview--cols-2");
  });

  it("draws the next invoice as the order summary, and its note", () => {
    const el = render(BillingOverview, { plan: PLAN, upcoming: UPCOMING });
    const card = find(el, ".block-billing-overview__upcoming")!;
    expect(find(card, ".block-billing-overview__card-title")!.textContent).toBe("Next invoice");
    expect(find(card, "dl.block-order-summary")).not.toBeNull();
    expect(texts(card, "dt")).toEqual(["Team plan", "Total"]);
    expect(find(card, ".block-billing-overview__note")!.textContent!.trim()).toBe(
      "Charged on 1 March",
    );
  });

  it("is one column without a payment method or a next invoice, whatever columns says", () => {
    const el = render(BillingOverview, { plan: PLAN, columns: 2 });
    expect(el.className).toContain("block-billing-overview--cols-1");
    expect(el.querySelectorAll(".block-billing-overview__column")).toHaveLength(1);
    app!.unmount();
    const one = render(BillingOverview, { plan: PLAN, upcoming: UPCOMING, columns: 1 });
    expect(one.className).toContain("block-billing-overview--cols-1");
    expect(one.querySelectorAll(".block-billing-overview__column")).toHaveLength(2);
  });

  it("heads the page's invoices, draws the notice first, and the actions with a title", () => {
    const el = render(
      BillingOverview,
      { title: "Billing", plan: PLAN, invoicesTitle: "Invoices" },
      { invoices: slot("invoices"), notice: slot("notice"), actions: slot("actions") },
    );
    expect(classesOf(find(el, ".block-billing-overview__layout"))).toEqual([
      "section-header section-header--lg",
      "block-billing-overview__notice",
      "block-billing-overview__grid",
      "block-billing-overview__invoices",
    ]);
    const invoices = find(el, ".block-billing-overview__invoices")!;
    expect(find(invoices, "h3.block-billing-overview__card-title")!.textContent).toBe("Invoices");
    expect(find(el, ".section-header__actions [data-slot='actions']")).not.toBeNull();
    app!.unmount();
    const bare = render(BillingOverview, { plan: PLAN, invoicesTitle: "Invoices" });
    expect(find(bare, ".block-billing-overview__invoices")).toBeNull();
  });

  it("steps its cards' headings under a deeper title, and never past h6", () => {
    const el = render(BillingOverview, {
      title: "B",
      headingLevel: 6,
      plan: PLAN,
      usage: USAGE,
      usageTitle: "U",
    });
    expect(find(el, ".block-billing-overview__plan-name")!.tagName).toBe("H6");
    expect(find(el, ".block-billing-overview__card-title")!.tagName).toBe("H6");
  });

  it("takes a Section's padding, width, tone and host, and keeps the caller's class", () => {
    const el = render(BillingOverview, {
      plan: PLAN,
      padding: "lg",
      width: "md",
      tone: "subtle",
      as: "div",
      class: "mine",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toContain("block-section--padding-lg");
    expect(el.className).toContain("block-section--subtle");
    expect(find(el, ".block-section__inner")!.className).toContain("block-container--md");
    expect(el.className.split(" ").at(-1)).toBe("mine");
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            BillingOverview,
            {
              title: "Billing",
              plan: PLAN,
              usage: USAGE,
              usageTitle: "Usage",
              paymentMethod: { label: "Visa", detail: "04/28", badge: "Default" },
              upcoming: UPCOMING,
              invoicesTitle: "Invoices",
            },
            {
              actions: slot("actions"),
              notice: slot("notice"),
              "plan-actions": slot("pa"),
              "payment-actions": slot("pm"),
              invoices: slot("invoices"),
            },
          ),
      }),
    );
  });
});

describe("ProfileHeader", () => {
  const PROFILE = {
    name: "Vinny Rossi",
    handle: "@vinny",
    description: "Analyst",
    bio: "Wrote the first program.",
    badge: "Pro",
    details: [
      { label: "London", icon: StubIcon },
      { label: "vinny.example", href: "https://vinny.example" },
      { label: "London" },
    ],
  };
  const STATS = [
    { label: "Followers", value: "1,284", href: "/followers" },
    { label: "Posts", value: "42" },
  ];

  it("is a plain header at the start edge by default, with nothing it wasn't given", () => {
    const el = render(ProfileHeader, { profile: { name: "Vinny" } });
    expect(el.tagName).toBe("HEADER");
    expect(el.className).toBe(
      blockProfileHeaderStyles({
        layout: "plain",
        align: "start",
        tone: "default",
        avatarSize: "xl",
      }),
    );
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.hasAttribute("data-tone")).toBe(false);
    expect(classesOf(el)).toEqual(["block-profile-header__inner"]);
    expect(classesOf(find(el, ".block-profile-header__inner"))).toEqual([
      "block-profile-header__main",
    ]);
    for (const part of [
      "handle",
      "description",
      "actions",
      "bio",
      "details",
      "stats",
      "tabs",
      "cover",
    ]) {
      expect(find(el, `.block-profile-header__${part}`)).toBeNull();
    }
  });

  it("makes the name the page's h1, beside an avatar hidden from a screen reader", () => {
    const el = render(ProfileHeader, { profile: PROFILE });
    const name = find(el, ".block-profile-header__name")!;
    expect(name.tagName).toBe("H1");
    expect(name.className).toBe("block-profile-header__name text-strong-heading-large");
    expect(name.textContent).toBe("Vinny Rossi");
    const avatar = find(el, ".block-profile-header__avatar")!;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.textContent).toContain("VR");
    expect(find(el, ".block-profile-header__title .tag")!.className).toContain("tag--neutral");
    expect(find(el, ".block-profile-header__handle")!.textContent!.trim()).toBe("@vinny");
    expect(find(el, ".block-profile-header__description")!.textContent!.trim()).toBe("Analyst");
    expect(find(el, ".block-profile-header__bio")!.className).toContain("text-default-body-large");
  });

  it("takes a heading level, an avatar size and a badge tone", () => {
    const el = render(ProfileHeader, {
      profile: { name: "Vinny", badge: "Staff", badgeTone: "info" },
      headingLevel: 2,
      avatarSize: "lg",
    });
    expect(find(el, "h2.block-profile-header__name")).not.toBeNull();
    expect(el.className).toContain("block-profile-header--avatar-lg");
    expect(find(el, ".avatar")!.className).toContain("avatar--lg");
    expect(find(el, ".tag")!.className).toContain("tag--info");
  });

  it("lists the details, each with its icon as decoration, and links the ones that go somewhere", () => {
    const el = render(ProfileHeader, { profile: PROFILE });
    const details = [...el.querySelectorAll(".block-profile-header__detail")];
    expect(details).toHaveLength(3);
    expect(
      find(details[0]!, ".block-profile-header__detail-icon svg")!.getAttribute("data-size"),
    ).toBe("16");
    expect(find(details[0]!, ".block-profile-header__detail-label")!.textContent).toBe("London");
    const link = find(details[1]!, "a.block-profile-header__link")!;
    expect(link.getAttribute("href")).toBe("https://vinny.example");
    expect(link.className).toContain("btn--link-neutral");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(find(details[2]!, ".block-profile-header__detail-icon")).toBeNull();
  });

  it("draws the stats as a description list in a named group, a linked figure named for both", () => {
    const el = render(ProfileHeader, { profile: PROFILE, stats: STATS });
    const group = find(el, ".block-profile-header__stats")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Stats");
    const stats = [...group.querySelectorAll("dl.block-profile-header__stat-list > div")];
    expect(stats.map((stat) => [...stat.children].map((child) => child.tagName))).toEqual([
      ["DT", "DD"],
      ["DT", "DD"],
    ]);
    const link = find(stats[0]!, "dd a.block-profile-header__link")!;
    expect(link.getAttribute("aria-label")).toBe("1,284 Followers");
    expect(link.getAttribute("href")).toBe("/followers");
    expect(link.textContent).toBe("1,284");
    expect(find(stats[1]!, "dd")!.textContent!.trim()).toBe("42");
  });

  it("names the stats as it is told, and draws none for an empty list", () => {
    const el = render(ProfileHeader, { profile: PROFILE, stats: STATS, statsLabel: "Figures" });
    expect(find(el, ".block-profile-header__stats")!.getAttribute("aria-label")).toBe("Figures");
    app!.unmount();
    const empty = render(ProfileHeader, { profile: { ...PROFILE, details: [] }, stats: [] });
    expect(find(empty, ".block-profile-header__stats")).toBeNull();
    expect(find(empty, ".block-profile-header__details")).toBeNull();
  });

  it("routes detail and stat links through linkAs, and runs their onClick", async () => {
    const clicked: string[] = [];
    navigated.length = 0;
    const el = render(ProfileHeader, {
      profile: { name: "Vinny", details: [{ label: "Site", to: "/site" }] },
      stats: [{ label: "Posts", value: "3", to: "/posts", onClick: () => clicked.push("posts") }],
      linkAs: RouterLink,
    });
    const [site, posts] = [
      ...el.querySelectorAll<HTMLAnchorElement>("a.block-profile-header__link"),
    ];
    expect(site!.getAttribute("href")).toBe("/app/site");
    expect(posts!.getAttribute("href")).toBe("/app/posts");
    expect(posts!.getAttribute("aria-label")).toBe("3 Posts");
    await press(posts);
    expect(navigated).toEqual(["/posts"]);
    expect(clicked).toEqual(["posts"]);
    app!.unmount();
    // Without linkAs a `to` goes nowhere, so it is text.
    const plain = render(ProfileHeader, {
      profile: { name: "A", details: [{ label: "S", to: "/s" }] },
    });
    expect(find(plain, "a")).toBeNull();
  });

  it("draws a cover only in the cover layout, with the actions and the tabs in their places", () => {
    const slots = { cover: slot("cover"), actions: slot("actions"), tabs: slot("tabs") };
    const el = render(ProfileHeader, { profile: PROFILE, layout: "cover" }, slots);
    expect(classesOf(el)).toEqual([
      "block-profile-header__cover",
      "block-profile-header__inner",
      "block-profile-header__tabs",
    ]);
    expect(classesOf(find(el, ".block-profile-header__main")).at(-1)).toBe(
      "block-profile-header__actions",
    );
    app!.unmount();
    const plain = render(ProfileHeader, { profile: PROFILE }, slots);
    expect(find(plain, ".block-profile-header__cover")).toBeNull();
  });

  it.each(["default", "subtle", "inverse", "none"] as const)("tone %s", (tone) => {
    const el = render(ProfileHeader, { profile: PROFILE, tone, align: "center" });
    expect(el.className).toBe(
      blockProfileHeaderStyles({ layout: "plain", align: "center", tone, avatarSize: "xl" }),
    );
    expect(el.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
  });

  it("swaps its host and keeps the caller's class and attributes", () => {
    const el = render(ProfileHeader, {
      profile: PROFILE,
      as: "div",
      class: "mine",
      "aria-label": "Profile",
      tone: "inverse",
      "data-tone": "light",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.getAttribute("aria-label")).toBe("Profile");
    expect(el.getAttribute("data-tone")).toBe("inverse");
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            ProfileHeader,
            {
              profile: { ...PROFILE, details: PROFILE.details.slice(1) },
              stats: STATS,
              layout: "cover",
            },
            { cover: slot("cover"), actions: slot("actions"), tabs: slot("tabs") },
          ),
      }),
    );
  });
});

describe("DashboardPanel", () => {
  const RANGE = {
    label: "Period",
    options: [
      { value: "7d", label: "7 days" },
      { value: "30d", label: "30 days" },
      { value: "90d", label: "90 days" },
    ],
  };
  const STATS = [
    { label: "Revenue", value: "$12k", change: "+8%", trend: "up" as const },
    {
      label: "Churn",
      value: "2%",
      change: "-1%",
      trend: "down" as const,
      sentiment: "positive" as const,
    },
    { label: "Seats", value: "40" },
  ];
  const segmented = () => handedWhere((props) => Array.isArray(props.items));
  const select = () => handedWhere((props) => Array.isArray(props.options));
  const stats = () =>
    handedAll((props) => props.variant === "plain" && "label" in props && "value" in props);

  it("is a section named by its title, holding a card, with nothing it wasn't given", () => {
    const el = render(DashboardPanel, { title: "Revenue" }, {});
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(blockDashboardPanelStyles({ state: "ready", padding: "md" }));
    const heading = labelOf(el)!;
    expect(heading.tagName).toBe("H3");
    expect(heading.className).toBe("block-dashboard-panel__title text-strong-body-large");
    const card = el.firstElementChild!;
    expect(el.children).toHaveLength(1);
    expect(card.className).toContain("card");
    expect(card.className).toContain("block-dashboard-panel__card");
    expect(classesOf(card)).toEqual([
      "block-dashboard-panel__header",
      "block-dashboard-panel__body",
    ]);
    const body = find(el, ".block-dashboard-panel__body")!;
    expect(body.hasAttribute("aria-busy")).toBe(false);
    expect(body.children).toHaveLength(0);
    expect(find(el, ".block-dashboard-panel__controls")).toBeNull();
  });

  it("draws its header, stats, body and footer in that order", () => {
    const el = render(
      DashboardPanel,
      { title: "Revenue", description: "Against last month", stats: STATS, range: RANGE },
      { default: slot("body"), actions: slot("actions"), footer: slot("footer") },
    );
    expect(classesOf(el.firstElementChild)).toEqual([
      "block-dashboard-panel__header",
      "block-dashboard-panel__stats",
      "block-dashboard-panel__body",
      "block-dashboard-panel__footer",
    ]);
    expect(find(el, ".block-dashboard-panel__description")!.textContent!.trim()).toBe(
      "Against last month",
    );
    expect(classesOf(find(el, ".block-dashboard-panel__controls"))).toEqual([
      "block-dashboard-panel__range",
      "block-dashboard-panel__actions",
    ]);
    expect(find(el, ".block-dashboard-panel__body [data-slot='body']")).not.toBeNull();
  });

  it("takes a heading level, and a name of its own in place of the title's", () => {
    const el = render(DashboardPanel, { title: "R", headingLevel: 2, "aria-label": "Mine" });
    expect(find(el, "h2")).not.toBeNull();
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("Mine");
  });

  it("draws each stat as a plain small Stat, its change said in a hidden word", () => {
    render(DashboardPanel, { title: "R", stats: STATS, changeLabels: { up: "Rose" } });
    const handed = stats();
    expect(
      handed.map((s) => [s.label, s.value, s.delta, s.trend, s.sentiment, s.trendLabel, s.size]),
    ).toEqual([
      ["Revenue", "$12k", "+8%", "up", undefined, "Rose", "sm"],
      ["Churn", "2%", "-1%", "down", "positive", "Down", "sm"],
      ["Seats", "40", undefined, undefined, undefined, undefined, "sm"],
    ]);
  });

  it("draws the range as a named segmented control, the first option chosen", () => {
    render(DashboardPanel, { title: "R", range: RANGE });
    const control = segmented();
    expect(control.ariaLabel ?? control["aria-label"]).toBe("Period");
    expect(control.size).toBe("sm");
    expect(control.modelValue).toBe("7d");
  });

  it("draws no control for a range with nothing to choose from", () => {
    const el = render(DashboardPanel, { title: "R", range: { label: "P", options: [] } });
    expect(find(el, ".block-dashboard-panel__controls")).toBeNull();
  });

  it("holds the chosen range itself, and reports each change once", async () => {
    const { heard, handlers } = listen("rangeChange", "update:rangeValue");
    render(DashboardPanel, { title: "R", range: RANGE, defaultRangeValue: "30d", ...handlers });
    expect(segmented().modelValue).toBe("30d");
    segmented().onValueChange("30d");
    segmented().onValueChange("90d");
    await settle();
    expect(segmented().modelValue).toBe("90d");
    expect(heard.rangeChange).toEqual([["90d"]]);
    expect(heard["update:rangeValue"]).toEqual([["90d"]]);
  });

  it("follows the page's range when it holds it, and falls back to the first for one it lacks", async () => {
    const { heard, handlers } = listen("rangeChange");
    const value = ref("unknown");
    renderWith(() =>
      h(DashboardPanel, { title: "R", range: RANGE, rangeValue: value.value, ...handlers }),
    );
    expect(segmented().modelValue).toBe("7d");
    segmented().onValueChange("30d");
    await settle();
    expect(heard.rangeChange).toEqual([["30d"]]);
    expect(segmented().modelValue).toBe("7d");
    value.value = "90d";
    await settle();
    expect(segmented().modelValue).toBe("90d");
  });

  it("folds the range into a ghost select named by its label", async () => {
    const { heard, handlers } = listen("rangeChange");
    render(DashboardPanel, { title: "R", range: RANGE, rangeControl: "select", ...handlers });
    const handed = select();
    expect([handed.variant, handed.size, handed.label, handed.modelValue]).toEqual([
      "ghost",
      "sm",
      "Period",
      "7d",
    ]);
    handed.onValueChange("30d");
    await settle();
    expect(heard.rangeChange).toEqual([["30d"]]);
    expect(select().modelValue).toBe("30d");
  });

  it("marks the body busy while loading, with a skeleton in place of the children", () => {
    const el = render(DashboardPanel, { title: "R", state: "loading" }, { default: slot("body") });
    const body = find(el, ".block-dashboard-panel__body")!;
    expect(body.getAttribute("aria-busy")).toBe("true");
    expect(find(body, "[data-slot='body']")).toBeNull();
    const skeleton = find(body, ".skeleton")!;
    expect(skeleton.getAttribute("style")).toContain("15rem");
    app!.unmount();
    const px = render(DashboardPanel, { title: "R", state: "loading", skeletonHeight: 120 });
    expect(find(px, ".skeleton")!.getAttribute("style")).toContain("120px");
    app!.unmount();
    const own = render(
      DashboardPanel,
      { title: "R", state: "loading" },
      { loading: slot("loading") },
    );
    expect(find(own, ".skeleton")).toBeNull();
    expect(find(own, "[data-slot='loading']")).not.toBeNull();
  });

  it.each(["empty", "error"] as const)(
    "draws the %s slot in place of the children, or nothing",
    (state) => {
      const slots = {
        default: slot("body"),
        empty: slot("empty"),
        error: slot("error"),
        loading: slot("loading"),
      };
      const el = render(DashboardPanel, { title: "R", state }, slots);
      const body = find(el, ".block-dashboard-panel__body")!;
      expect([...body.children].map((child) => child.getAttribute("data-slot"))).toEqual([state]);
      expect(el.className).toContain(`block-dashboard-panel--${state}`);
      app!.unmount();
      const none = render(DashboardPanel, { title: "R", state }, { default: slot("body") });
      expect(find(none, ".block-dashboard-panel__body")!.children).toHaveLength(0);
    },
  );

  it("drops the body's padding, swaps its host and keeps the caller's class", () => {
    const el = render(DashboardPanel, { title: "R", padding: "none", as: "div", class: "mine" });
    expect(el.tagName).toBe("DIV");
    expect(el.className).toBe(
      `${blockDashboardPanelStyles({ state: "ready", padding: "none" })} mine`,
    );
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            DashboardPanel,
            { title: "R", description: "D", stats: STATS, range: RANGE },
            { default: slot("body"), actions: slot("actions"), footer: slot("footer") },
          ),
      }),
    );
  });
});

describe("ResourcePage", () => {
  const VIEWS = [
    { id: "all", label: "All", count: 12 },
    { id: "open orders", label: "Open" },
  ];
  const BASE = { title: "Orders" };
  const TABLE = { table: slot("table") };
  const tabs = () => handedWhere((props) => Array.isArray(props.tabs));
  const search = (el: Element) =>
    find(el, ".block-resource-page__search input")! as HTMLInputElement;
  const dialog = (part: "sheet" | "confirm") =>
    document.querySelector<HTMLElement>(`.block-resource-page__${part}`);
  const footerButtons = (part: "sheet" | "confirm") => [
    ...dialog(part)!.querySelectorAll<HTMLButtonElement>(".dialog__footer > button"),
  ];

  it("is a section with no padding and a full-width column, a heading and the table's region", () => {
    const el = render(ResourcePage, BASE, TABLE);
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(
      `block-section block-section--default block-section--padding-none ${blockResourcePageStyles({ state: "ready" })}`,
    );
    expect(find(el, ".block-section__inner")!.className).toContain("block-container--full");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".page-header h1")!.textContent).toBe("Orders");
    const region = find(el, "section.block-resource-page__region")!;
    expect(region.getAttribute("aria-label")).toBe("Orders");
    expect(region.hasAttribute("aria-busy")).toBe(false);
    expect(classesOf(region)).toEqual(["block-resource-page__table"]);
    expect(find(region, "[data-slot='table']")).not.toBeNull();
    for (const part of ["views", "toolbar", "bulk", "footer"]) {
      expect(find(el, `.block-resource-page__${part}`)).toBeNull();
    }
  });

  it("draws the description and the actions, at the heading level asked for", () => {
    const el = render(
      ResourcePage,
      {
        ...BASE,
        description: "Every order",
        headingLevel: 2,
        tableLabel: "All orders",
      },
      { ...TABLE, actions: slot("actions") },
    );
    expect(classesOf(find(el, ".block-resource-page__header"))[0]).toContain("page-header");
    expect(find(el, ".page-header h2")!.textContent).toBe("Orders");
    expect(find(el, ".page-header")!.textContent).toContain("Every order");
    expect(find(el, ".page-header__actions [data-slot='actions']")).not.toBeNull();
    expect(find(el, ".block-resource-page__region")!.getAttribute("aria-label")).toBe("All orders");
  });

  it("draws the views as tabs in a group named Views, the first chosen, by position", () => {
    const el = render(ResourcePage, { ...BASE, views: VIEWS }, TABLE);
    const group = find(el, ".page-header__tabs > .block-resource-page__views")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Views");
    expect(
      tabs().tabs.map((t: { value: string; label: string; count?: number }) => [
        t.value,
        t.label,
        t.count,
      ]),
    ).toEqual([
      ["0", "All", 12],
      ["1", "Open", undefined],
    ]);
    expect(tabs().modelValue).toBe("0");
  });

  it("takes viewsLabel and defaultView, and draws no tabs for an empty list", () => {
    const el = render(
      ResourcePage,
      { ...BASE, views: VIEWS, defaultView: "open orders", viewsLabel: "Saved" },
      TABLE,
    );
    expect(find(el, ".block-resource-page__views")!.getAttribute("aria-label")).toBe("Saved");
    expect(tabs().modelValue).toBe("1");
    app!.unmount();
    const none = render(ResourcePage, { ...BASE, views: [] }, TABLE);
    expect(find(none, ".block-resource-page__views")).toBeNull();
  });

  it("reports a chosen view's id and moves, uncontrolled; a controlled view holds", async () => {
    const { heard, handlers } = listen("viewChange", "update:view");
    render(ResourcePage, { ...BASE, views: VIEWS, ...handlers }, TABLE);
    tabs().onValueChange("0");
    tabs().onValueChange("9");
    tabs().onValueChange("1");
    await settle();
    expect(heard.viewChange).toEqual([["open orders"]]);
    expect(heard["update:view"]).toEqual([["open orders"]]);
    expect(tabs().modelValue).toBe("1");
    app!.unmount();
    const view = ref("all");
    renderWith(() => h(ResourcePage, { ...BASE, views: VIEWS, view: view.value }, TABLE));
    tabs().onValueChange("1");
    await settle();
    expect(tabs().modelValue).toBe("0");
    view.value = "open orders";
    await settle();
    expect(tabs().modelValue).toBe("1");
  });

  it("draws the search before the tools, and only what it was given", () => {
    const el = render(
      ResourcePage,
      { ...BASE, search: { placeholder: "Search orders" } },
      { ...TABLE, toolbar: slot("toolbar") },
    );
    expect(classesOf(find(el, ".block-resource-page__toolbar"))).toEqual([
      "block-resource-page__search",
      "block-resource-page__tools",
    ]);
    expect(search(el).getAttribute("aria-label")).toBe("Search");
    expect(search(el).placeholder).toBe("Search orders");
    app!.unmount();
    const tools = render(ResourcePage, BASE, { ...TABLE, toolbar: slot("toolbar") });
    expect(classesOf(find(tools, ".block-resource-page__toolbar"))).toEqual([
      "block-resource-page__tools",
    ]);
    app!.unmount();
    const label = render(ResourcePage, { ...BASE, search: { label: "Find" } }, TABLE);
    expect(search(label).getAttribute("aria-label")).toBe("Find");
  });

  it("reports the search text, uncontrolled and controlled", async () => {
    const { heard, handlers } = listen("queryChange", "update:query");
    const el = render(
      ResourcePage,
      { ...BASE, search: {}, defaultQuery: "mug", ...handlers },
      TABLE,
    );
    expect(search(el).value).toBe("mug");
    await type(search(el), "plate");
    expect(heard.queryChange).toEqual([["plate"]]);
    expect(heard["update:query"]).toEqual([["plate"]]);
    expect(search(el).value).toBe("plate");
    app!.unmount();
    const query = ref("held");
    const held = renderWith(() =>
      h(ResourcePage, { ...BASE, search: {}, query: query.value }, TABLE),
    );
    expect(search(held).value).toBe("held");
    query.value = "moved";
    await settle();
    expect(search(held).value).toBe("moved");
  });

  it("keeps an empty polite live region at a count of 0", () => {
    const el = render(
      ResourcePage,
      { ...BASE, selectedCount: 0, clearSelectionLabel: "Clear" },
      {
        ...TABLE,
        "bulk-actions": slot("bulk"),
      },
    );
    const bar = find(el, ".block-resource-page__region > div:first-child")!;
    expect(bar.className).toBe(blockResourceBulkStyles({ active: false }));
    expect(classesOf(bar)).toEqual(["block-resource-page__count text-emphasis-body-medium"]);
    const count = find(bar, "p")!;
    expect(count.getAttribute("role")).toBe("status");
    expect(count.textContent).toBe("");
  });

  it("says the count, holds the actions and the clear button once rows are selected", async () => {
    const { heard, handlers } = listen("bulkClear");
    const el = render(
      ResourcePage,
      { ...BASE, selectedCount: 3, clearSelectionLabel: "Clear selection", ...handlers },
      { ...TABLE, "bulk-actions": slot("bulk") },
    );
    const bar = find(el, ".block-resource-page__bulk")!;
    expect(bar.className).toBe(blockResourceBulkStyles({ active: true }));
    expect(find(bar, "p")!.textContent!.trim()).toBe("Selected: 3");
    expect(find(bar, ".block-resource-page__bulk-actions [data-slot='bulk']")).not.toBeNull();
    const clear = find(bar, "button.block-resource-page__clear")!;
    expect(clear.className).toContain("btn--ghost");
    expect(clear.className).toContain("btn--sm");
    await press(clear);
    expect(heard.bulkClear).toEqual([[]]);
  });

  it("takes selectedLabel, and draws no clear button without its label", () => {
    const el = render(
      ResourcePage,
      { ...BASE, selectedCount: 2, selectedLabel: "{count} picked" },
      TABLE,
    );
    expect(find(el, ".block-resource-page__count")!.textContent!.trim()).toBe("2 picked");
    expect(find(el, ".block-resource-page__clear")).toBeNull();
  });

  it.each(["loading", "empty", "error"] as const)(
    "draws the %s slot in place of the table",
    (state) => {
      const el = render(ResourcePage, { ...BASE, state }, { ...TABLE, [state]: slot(state) });
      expect(el.className).toContain(`block-resource-page--${state}`);
      const region = find(el, ".block-resource-page__region")!;
      expect(region.getAttribute("aria-busy")).toBe(state === "loading" ? "true" : null);
      expect(classesOf(region)).toEqual([
        `block-resource-page__state block-resource-page__state--${state}`,
      ]);
      expect(find(region, `[data-slot='${state}']`)).not.toBeNull();
      app!.unmount();
      const bare = render(ResourcePage, { ...BASE, state }, { ...TABLE, footer: slot("footer") });
      const kept = find(bare, ".block-resource-page__region")!;
      expect(classesOf(kept)).toEqual([
        "block-resource-page__table",
        "block-resource-page__footer",
      ]);
      expect(kept.getAttribute("aria-busy")).toBe(state === "loading" ? "true" : null);
    },
  );

  describe("panels", () => {
    const EDIT = {
      title: "Edit order",
      description: "Change it",
      submitLabel: "Save",
      cancelLabel: "Cancel",
    };
    const REMOVE = {
      title: "Delete this order?",
      description: "It can't be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Keep",
    };
    /** A page that holds `panel`, with its own button to open it. */
    function page(extra: Record<string, unknown> = {}) {
      const panel = ref<"none" | "edit" | "delete">("none");
      const { heard, handlers } = listen("editSubmit", "removeConfirm", "panelChange");
      const root = renderWith(() =>
        h(
          ResourcePage,
          {
            ...BASE,
            edit: EDIT,
            remove: REMOVE,
            panel: panel.value,
            ...handlers,
            "onUpdate:panel": (next: "none" | "edit" | "delete") => (panel.value = next),
            ...extra,
          },
          {
            ...TABLE,
            actions: () => h("button", { type: "button", class: "opener" }, "Open"),
            "edit-content": slot("form"),
          },
        ),
      );
      const opener = find(root, ".opener")!;
      const open = async (which: "edit" | "delete") => {
        opener.focus();
        panel.value = which;
        await settle();
        await settle();
      };
      return { panel, heard, opener, open };
    }

    it("renders no panel while closed, and none in server markup even when open", async () => {
      const { panel } = page();
      expect(panel.value).toBe("none");
      expect(dialog("sheet")).toBeNull();
      expect(dialog("confirm")).toBeNull();
      const html = await ssr(ResourcePage, { ...BASE, edit: EDIT, panel: "edit" }, {});
      expect(html).not.toContain("block-resource-page__sheet");
      expect(html).not.toContain('role="dialog"');
    });

    it("opens the edit sheet: a titled dialog around the page's form, with two buttons", async () => {
      const { open } = page();
      await open("edit");
      const sheet = dialog("sheet")!;
      expect(sheet.getAttribute("role")).toBe("dialog");
      expect(find(sheet, ".block-resource-page__sheet-head")!.textContent).toContain("Edit order");
      expect(find(sheet, ".block-resource-page__sheet-head")!.textContent).toContain("Change it");
      expect(find(sheet, ".block-resource-page__sheet-body [data-slot='form']")).not.toBeNull();
      const [cancel, save] = footerButtons("sheet");
      expect(cancel!.textContent!.trim()).toBe("Cancel");
      expect(cancel!.className).toContain("btn--secondary");
      expect(save!.textContent!.trim()).toBe("Save");
      expect(save!.className).toContain("btn--primary");
    });

    it("reports a submit and stays open; the page closes it", async () => {
      const { open, heard, panel } = page();
      await open("edit");
      await press(footerButtons("sheet")[1]);
      expect(heard.editSubmit).toEqual([[]]);
      expect(panel.value).toBe("edit");
      expect(dialog("sheet")).not.toBeNull();
    });

    it("closes the sheet from Cancel, focus back on the opener", async () => {
      const { open, heard, panel, opener } = page();
      await open("edit");
      await press(footerButtons("sheet")[0]);
      expect(heard.panelChange).toEqual([["none"]]);
      expect(panel.value).toBe("none");
      await settle();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(dialog("sheet")).toBeNull();
      expect(document.activeElement).toBe(opener);
    });

    it("opens the delete dialog: an alertdialog with a destructive action", async () => {
      const { open } = page();
      await open("delete");
      const confirm = dialog("confirm")!;
      expect(confirm.getAttribute("role")).toBe("alertdialog");
      expect(confirm.textContent).toContain("Delete this order?");
      expect(confirm.textContent).toContain("It can't be undone.");
      const [keep, del] = footerButtons("confirm");
      expect(keep!.className).toContain("btn--secondary");
      expect(del!.className).toContain("btn--destructive");
    });

    it("reports a confirmed delete, then asks to close", async () => {
      const { open, heard, panel } = page();
      await open("delete");
      await press(footerButtons("confirm")[1]);
      expect(heard.removeConfirm).toEqual([[]]);
      expect(heard.panelChange).toEqual([["none"]]);
      expect(panel.value).toBe("none");
    });

    it("cancels a delete without confirming", async () => {
      const { open, heard } = page();
      await open("delete");
      await press(footerButtons("confirm")[0]);
      expect(heard.removeConfirm).toEqual([]);
      expect(heard.panelChange).toEqual([["none"]]);
    });

    it("marks a busy panel's button", async () => {
      const { open } = page({
        edit: { ...EDIT, submitting: true },
        remove: { ...REMOVE, confirming: true },
      });
      await open("edit");
      expect(footerButtons("sheet")[1]!.getAttribute("aria-busy")).toBe("true");
    });

    it("opens a defaultPanel once mounted, and closes itself uncontrolled", async () => {
      const { heard, handlers } = listen("panelChange");
      render(ResourcePage, { ...BASE, edit: EDIT, defaultPanel: "edit", ...handlers }, TABLE);
      await settle();
      expect(dialog("sheet")).not.toBeNull();
      await press(footerButtons("sheet")[0]);
      await settle();
      expect(heard.panelChange).toEqual([["none"]]);
      expect(dialog("sheet")).toBeNull();
    });

    it("opens nothing for a panel it has no content for", async () => {
      render(ResourcePage, { ...BASE, panel: "delete" }, TABLE);
      await settle();
      expect(dialog("confirm")).toBeNull();
    });
  });

  it("swaps its host, keeps the caller's class, and hands tone on", () => {
    const el = render(
      ResourcePage,
      { ...BASE, as: "div", class: "mine", tone: "inverse", padding: "lg", width: "md" },
      TABLE,
    );
    expect(el.tagName).toBe("DIV");
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(el.className).toContain("block-section--padding-lg");
  });

  it("hydrates its server markup without a mismatch", async () => {
    await hydratesCleanly(() =>
      createSSRApp({
        render: () =>
          h(
            ResourcePage,
            {
              ...BASE,
              description: "D",
              views: VIEWS,
              search: { placeholder: "S" },
              selectedCount: 2,
              clearSelectionLabel: "Clear",
              edit: { title: "E", submitLabel: "S", cancelLabel: "C" },
              defaultPanel: "edit",
            },
            {
              ...TABLE,
              actions: slot("actions"),
              toolbar: slot("toolbar"),
              footer: slot("footer"),
              "bulk-actions": slot("bulk"),
            },
          ),
      }),
    );
  });
});

/**
 * Mounts `view` over its own server render, and fails on anything Vue says
 * about the block's own markup. The library Tooltip teleports its closed
 * positioner to the body, which a server sends apart from the page and this
 * harness has no render of, so the reports about that one part (each names
 * `TooltipPositioner` in its trail) are let through, as HeaderNav's Sheet's
 * are above.
 */
async function hydratesButForTheTooltips(view: () => App) {
  const result = await hydrate(view);
  const tooltip = (call: unknown[]) =>
    call.some((arg) => typeof arg === "string" && arg.includes("at <TooltipPositioner"));
  expect(result.warn.mock.calls.filter((call) => !tooltip(call))).toEqual([]);
  expect(
    result.error.mock.calls.filter(
      (call) => call[0] !== "Hydration completed but contains mismatches.",
    ),
  ).toEqual([]);
  // The block's own markup is untouched by the mount.
  expect(result.host.querySelector(".block-service-status")).not.toBeNull();
}

describe("ServiceStatus", () => {
  const LABELS = {
    operational: "Operational",
    degraded: "Degraded",
    "partial-outage": "Partial outage",
    "major-outage": "Major outage",
    maintenance: "Maintenance",
  };
  const TICKS = [
    { state: "no-data" as const, label: "1 March: no data" },
    { state: "operational" as const, label: "2 March: fine" },
    { state: "degraded" as const, label: "3 March: slow" },
    { state: "operational" as const, label: "4 March: fine" },
  ];
  const SERVICES = [
    {
      id: "api",
      name: "API",
      description: "REST",
      state: "operational" as const,
      uptime: "99.9%",
      ticks: TICKS,
    },
    { id: "web", name: "Website", state: "major-outage" as const },
  ];
  const BASE = { services: SERVICES, stateLabels: LABELS };
  const INCIDENT = {
    id: "i1",
    title: "Slow API",
    state: "degraded" as const,
    status: "Resolved",
    services: ["API", "Website"],
    updates: [
      { status: "Resolved", text: "Fixed.", date: "3 March 10:00", dateTime: "2026-03-03T10:00Z" },
      { status: "Investigating", text: "Looking.", date: "3 March 09:00" },
    ],
  };
  const ticks = (el: Element) => [
    ...el.querySelectorAll<HTMLButtonElement>(".block-service-status__ticks button"),
  ];
  const stops = (el: Element) => ticks(el).map((tick) => tick.getAttribute("tabindex"));
  const key = (el: Element, keyName: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", {
      key: keyName,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    (document.activeElement ?? el).dispatchEvent(event);
    return event;
  };
  const wait = () => new Promise((resolve) => setTimeout(resolve, 5));

  it("is a padded section with the services as a list, and nothing it wasn't given", () => {
    const el = render(ServiceStatus, { services: [SERVICES[1]], stateLabels: LABELS });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(`${SECTION} ${blockServiceStatusStyles()}`);
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(classesOf(find(el, ".block-service-status__layout"))).toEqual([
      "block-service-status__group block-service-status__group--services",
    ]);
    const group = find(el, ".block-service-status__group--services")!;
    expect(classesOf(group)).toEqual(["block-service-status__services"]);
    const service = find(group, ".block-service-status__service")!;
    expect(find(service, ".block-service-status__service-name")!.textContent!.trim()).toBe(
      "Website",
    );
    for (const part of ["service-description", "ticks", "uptime"]) {
      expect(find(service, `.block-service-status__${part}`)).toBeNull();
    }
  });

  it("names the section by its title and steps the group titles one level under it", () => {
    const el = render(
      ServiceStatus,
      {
        ...BASE,
        title: "Status",
        servicesTitle: "Services",
        incidents: [INCIDENT],
        incidentsTitle: "Incidents",
        maintenance: [{ ...INCIDENT, id: "m1", state: "maintenance" }],
      },
      { actions: slot("actions") },
    );
    expect(labelOf(el)!.textContent).toBe("Status");
    expect(labelOf(el)!.parentElement!.tagName).toBe("H2");
    expect(find(el, ".section-header__actions [data-slot='actions']")).not.toBeNull();
    expect(
      find(el, ".block-service-status__group--services > .block-service-status__group-title")!
        .tagName,
    ).toBe("H3");
    expect(
      find(el, ".block-service-status__group--incidents .block-service-status__group-title")!
        .tagName,
    ).toBe("H3");
    expect(
      find(el, ".block-service-status__group--incidents .block-service-status__incident-title")!
        .tagName,
    ).toBe("H4");
    expect(
      find(el, ".block-service-status__group--maintenance .block-service-status__incident-title")!
        .tagName,
    ).toBe("H3");
  });

  it("keeps a caller's own name, and starts at headingLevel without a title", () => {
    const el = render(ServiceStatus, {
      ...BASE,
      "aria-label": "Status",
      headingLevel: 1,
      servicesTitle: "Services",
    });
    expect(el.getAttribute("aria-label")).toBe("Status");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(find(el, ".block-service-status__group-title")!.tagName).toBe("H1");
  });

  it("draws the banner in its state's tone, with an icon, the words and a time", () => {
    const el = render(ServiceStatus, {
      ...BASE,
      overall: {
        state: "partial-outage",
        title: "Some systems down",
        description: "We're on it",
        updated: "2 minutes ago",
        updatedDateTime: "2026-03-03T10:00Z",
      },
    });
    const banner = find(el, ".block-service-status__overall")!;
    expect(banner.className).toBe(blockServiceOverallStyles({ tone: "caution" }));
    expect(find(banner, ".block-service-status__overall-icon svg")!.getAttribute("data-size")).toBe(
      "24",
    );
    expect(find(banner, ".block-service-status__overall-title")!.textContent!.trim()).toBe(
      "Some systems down",
    );
    const time = find(banner, ".block-service-status__updated > time")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03T10:00Z");
    expect(time.textContent).toBe("2 minutes ago");
    app!.unmount();
    const bare = render(ServiceStatus, {
      ...BASE,
      overall: { state: "operational", title: "Fine" },
    });
    expect(find(bare, ".block-service-status__overall")!.className).toBe(
      blockServiceOverallStyles({ tone: "success" }),
    );
    expect(find(bare, ".block-service-status__overall-description")).toBeNull();
    expect(find(bare, ".block-service-status__updated")).toBeNull();
  });

  it("re-exports worstServiceState for a page working out the banner's state", () => {
    expect(worstServiceState(SERVICES)).toBe("major-outage");
  });

  it("says a service's state in words, in a Tag with an icon", () => {
    const el = render(ServiceStatus, BASE);
    const [api, web] = [...el.querySelectorAll(".block-service-status__service-head .tag")];
    expect(api!.className).toContain("tag--success");
    expect(api!.className).toContain("tag--subdued");
    expect(api!.textContent!.trim()).toBe("Operational");
    const handed = handedAll((props) => props.appearance === "subtle" && "icon" in props);
    expect(handed.map((tag) => tag.icon)).toEqual([glyph("check-circle"), glyph("alert-circle")]);
    expect(web!.className).toContain("tag--error");
    expect(web!.textContent!.trim()).toBe("Major outage");
  });

  it("lists a service's history oldest first, each tick a button named by its label", () => {
    const el = render(ServiceStatus, BASE);
    const list = find(el, "ol.block-service-status__ticks")!;
    expect(list.getAttribute("aria-label")).toBe("API");
    expect(
      ticks(el).map((tick) => [tick.type, tick.getAttribute("aria-label"), tick.className]),
    ).toEqual(
      TICKS.map((tick) => ["button", tick.label, blockServiceTickStyles({ state: tick.state })]),
    );
    expect(find(el, ".block-service-status__uptime")!.textContent!.trim()).toBe("99.9%");
  });

  it("is one tab stop, the newest tick, with the arrow keys, Home and End between ticks", async () => {
    const el = render(ServiceStatus, BASE);
    expect(stops(el)).toEqual(["-1", "-1", "-1", "0"]);
    ticks(el)[3]!.focus();
    const left = key(el, "ArrowLeft");
    expect(left.defaultPrevented).toBe(true);
    await wait();
    expect(document.activeElement).toBe(ticks(el)[2]);
    expect(stops(el)).toEqual(["-1", "-1", "0", "-1"]);
    key(el, "Home");
    await wait();
    expect(document.activeElement).toBe(ticks(el)[0]);
    const atEdge = key(el, "ArrowLeft");
    expect(atEdge.defaultPrevented).toBe(false);
    key(el, "ArrowRight");
    await wait();
    expect(document.activeElement).toBe(ticks(el)[1]);
    key(el, "End");
    await wait();
    expect(document.activeElement).toBe(ticks(el)[3]);
    const modified = key(el, "Home", { ctrlKey: true });
    expect(modified.defaultPrevented).toBe(false);
  });

  it("leaves a tick before it arrives at the next, and keeps the stop while between them", async () => {
    const el = render(ServiceStatus, BASE);
    ticks(el)[3]!.focus();
    key(el, "ArrowLeft");
    await nextTick();
    expect(document.activeElement).toBe(document.body);
    expect(stops(el)).toEqual(["-1", "-1", "0", "-1"]);
    await wait();
    expect(document.activeElement).toBe(ticks(el)[2]);
  });

  it("follows a tick that takes focus, and goes back to the newest when focus leaves", async () => {
    const el = render(ServiceStatus, BASE);
    ticks(el)[1]!.focus();
    await settle();
    expect(stops(el)).toEqual(["-1", "0", "-1", "-1"]);
    ticks(el)[1]!.blur();
    await settle();
    expect(stops(el)).toEqual(["-1", "-1", "-1", "0"]);
  });

  it("puts a word beside each colour the ticks use, best first, no data last", () => {
    const el = render(ServiceStatus, { ...BASE, noDataLabel: "No data" });
    const legend = find(
      el,
      ".block-service-status__group--services > ul.block-service-status__legend",
    )!;
    const items = [...legend.querySelectorAll(".block-service-status__legend-item")];
    expect(items.map((item) => item.textContent!.trim())).toEqual([
      "Operational",
      "Degraded",
      "No data",
    ]);
    expect(find(items[2]!, "span")!.className).toBe(blockServiceSwatchStyles({ state: "no-data" }));
    expect(find(items[0]!, "span")!.getAttribute("aria-hidden")).toBe("true");
    app!.unmount();
    const unworded = render(ServiceStatus, BASE);
    expect(texts(unworded, ".block-service-status__legend-item")).toEqual([
      "Operational",
      "Degraded",
    ]);
  });

  it("draws no legend when told, nor when no service has ticks", () => {
    expect(
      find(render(ServiceStatus, { ...BASE, legend: false }), ".block-service-status__legend"),
    ).toBeNull();
    app!.unmount();
    const none = render(ServiceStatus, {
      services: [SERVICES[1]],
      stateLabels: LABELS,
      legend: true,
    });
    expect(find(none, ".block-service-status__legend")).toBeNull();
  });

  it("draws an incident as an article, its updates as Timeline's entries, newest first", () => {
    const el = render(ServiceStatus, { ...BASE, incidents: [INCIDENT] });
    const incident = find(
      el,
      ".block-service-status__incidents > li > article.block-service-status__incident",
    )!;
    expect(find(incident, ".block-service-status__incident-title")!.textContent).toBe("Slow API");
    const tags = [...incident.querySelectorAll(".block-service-status__incident-tags .tag")];
    expect(tags.map((tag) => tag.textContent!.trim())).toEqual(["Degraded", "Resolved"]);
    expect(tags[1]!.className).toContain("tag--outline");
    expect(find(incident, ".block-service-status__incident-services")!.textContent!.trim()).toBe(
      "API, Website",
    );
    const entries = [
      ...incident.querySelectorAll("ol.block-timeline__list > li.block-timeline__entry"),
    ];
    expect(entries.map((entry) => find(entry, ".block-timeline__title")!.textContent)).toEqual([
      "Resolved",
      "Investigating",
    ]);
    expect(find(entries[0]!, ".block-timeline__marker > .block-timeline__dot")).not.toBeNull();
    expect(find(entries[0]!, "time")!.getAttribute("datetime")).toBe("2026-03-03T10:00Z");
    expect(find(entries[1]!, "time")!.hasAttribute("datetime")).toBe(false);
  });

  it("leaves out an incident's status, services and updates when it has none", () => {
    const el = render(ServiceStatus, {
      ...BASE,
      incidents: [{ id: "x", title: "X", state: "operational", updates: [] }],
    });
    expect(el.querySelectorAll(".block-service-status__incident-tags .tag")).toHaveLength(1);
    expect(find(el, ".block-service-status__incident-services")).toBeNull();
    expect(find(el, ".block-timeline__list")).toBeNull();
  });

  it("says there are no incidents in the page's words, or draws no group at all", () => {
    const el = render(
      ServiceStatus,
      { ...BASE, incidents: [], incidentsTitle: "Incidents" },
      {
        "no-incidents": slot("none"),
      },
    );
    const group = find(el, ".block-service-status__group--incidents")!;
    expect(classesOf(group)).toEqual([
      "block-service-status__group-title text-strong-heading-small",
      "block-service-status__empty text-default-body-medium",
    ]);
    expect(find(group, "[data-slot='none']")).not.toBeNull();
    app!.unmount();
    const bare = render(ServiceStatus, { ...BASE, incidents: [], maintenance: [] });
    expect(find(bare, ".block-service-status__group--incidents")).toBeNull();
    expect(find(bare, ".block-service-status__group--maintenance")).toBeNull();
  });

  it("draws maintenance after the incidents, and the footer last", () => {
    const el = render(
      ServiceStatus,
      {
        ...BASE,
        incidents: [INCIDENT],
        maintenance: [{ ...INCIDENT, id: "m" }],
        maintenanceTitle: "Planned",
      },
      { footer: slot("footer") },
    );
    expect(classesOf(find(el, ".block-service-status__layout"))).toEqual([
      "block-service-status__group block-service-status__group--services",
      "block-service-status__group block-service-status__group--incidents",
      "block-service-status__group block-service-status__group--maintenance",
      "block-service-status__footer",
    ]);
  });

  it("takes a Section's props and host, and keeps the caller's class", () => {
    const el = render(ServiceStatus, {
      ...BASE,
      as: "div",
      class: "mine",
      tone: "inverse",
      padding: "sm",
      width: "md",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.className.split(" ").at(-1)).toBe("mine");
    expect(el.getAttribute("data-tone")).toBe("inverse");
    expect(el.className).toContain("block-section--padding-sm");
  });

  it("hydrates its server markup; only the library's teleported Tooltips may mismatch", async () => {
    await hydratesButForTheTooltips(() =>
      createSSRApp({
        render: () =>
          h(
            ServiceStatus,
            {
              ...BASE,
              title: "Status",
              overall: { state: "degraded", title: "Slow", updated: "now" },
              noDataLabel: "No data",
              incidents: [INCIDENT],
              incidentsTitle: "Incidents",
              maintenance: [{ ...INCIDENT, id: "m" }],
            },
            { actions: slot("actions"), footer: slot("footer") },
          ),
      }),
    );
  });
});

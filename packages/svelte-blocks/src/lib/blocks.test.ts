// The Svelte blocks in jsdom, and Section, Container and Grid on the server.
// React's blocks.test.tsx is the twin; the parity gate compares the two
// libraries' markup directly, and renders the marketing blocks (SplitSection
// to Footer) on the server, since a jsdom suite can server-render only a
// component that imports no other `.svelte` file.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { render as renderOnServer } from "svelte/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SectionHeader } from "@ui-organized/svelte";
import { metricsColumns } from "@ui-organized/blocks-core";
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
} from "./index.js";
import BlockHeader from "./internal/BlockHeader.svelte";
import LinkOverride from "./LinkOverride.fixture.svelte";
import StubIcon from "./StubIcon.fixture.svelte";
import type {
  BlockGridColumns,
  BlockLink,
  BlockPadding,
  BlockTone,
  BlockWidth,
  FeatureItem,
  FooterColumn,
  MetricItem,
} from "./types.js";

const TONES: BlockTone[] = ["default", "subtle", "inverse", "none"];
const PADDINGS: BlockPadding[] = ["none", "sm", "md", "lg"];
const WIDTHS: BlockWidth[] = ["sm", "md", "lg", "full"];
const COLUMNS: BlockGridColumns[] = [1, 2, 3, 4];

/** A caller's children: one element of markup, as a snippet. */
const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));

/** An element's child elements, as markup: Svelte's anchor comments aren't content. */
const childElements = (el: Element) => [...el.children].map((child) => child.outerHTML);

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
});

function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  return target.firstElementChild as HTMLElement;
}

describe("Section", () => {
  it("renders a section around a centred inner column", () => {
    const section = render(Section, { children: markup("<p>Body</p>") });
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md",
    );
    expect(section.children).toHaveLength(1);
    const inner = section.firstElementChild!;
    expect(inner.tagName).toBe("DIV");
    expect(inner.className).toBe("block-container block-container--lg block-section__inner");
    expect(childElements(inner)).toEqual(["<p>Body</p>"]);
  });

  it.each(TONES)("takes the %s tone", (tone) => {
    const section = render(Section, { tone });
    expect(section.classList.contains(`block-section--${tone}`)).toBe(true);
  });

  it.each(PADDINGS)("takes the %s padding", (padding) => {
    const section = render(Section, { padding });
    expect(section.className).toBe(
      `block-section block-section--default block-section--padding-${padding}`,
    );
  });

  it.each(WIDTHS)("puts the %s width on its inner column", (width) => {
    const section = render(Section, { width });
    expect(section.firstElementChild!.className).toBe(
      `block-container block-container--${width} block-section__inner`,
    );
  });

  it("renders `as` as the host, keeping its classes and the caller's", () => {
    const footer = render(Section, {
      as: "footer",
      tone: "inverse",
      class: "mine",
      children: markup("<p>Legal</p>"),
    });
    expect(footer.tagName).toBe("FOOTER");
    expect(target!.querySelector("section")).toBeNull();
    expect(footer.className).toBe(
      "block-section block-section--inverse block-section--padding-md mine",
    );
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.querySelector(".block-section__inner")!.textContent).toBe("Legal");
  });

  it("spreads the rest onto the host, handlers included", () => {
    const onclick = vi.fn();
    const section = render(Section, {
      id: "pricing",
      "aria-label": "Pricing",
      "data-testid": "band",
      onclick,
    });
    expect(section.id).toBe("pricing");
    expect(section.getAttribute("aria-label")).toBe("Pricing");
    expect(section.dataset.testid).toBe("band");
    section.click();
    expect(onclick).toHaveBeenCalledOnce();
    expect(section.firstElementChild!.attributes).toHaveLength(1);
  });
});

describe("data-tone", () => {
  it.each(TONES)("is %s's attribute from blockToneAttributes", (tone) => {
    const section = render(Section, { tone });
    expect(section.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
  });

  it("keeps a caller's data-tone unless the tone is inverse, as React's spread does", () => {
    expect(render(Section, { "data-tone": "brand" }).getAttribute("data-tone")).toBe("brand");
    unmount(app!);
    app = undefined;
    const inverse = render(Section, { tone: "inverse", "data-tone": "brand" });
    expect(inverse.getAttribute("data-tone")).toBe("inverse");
  });

  it("is never set by Container or Grid", () => {
    expect(render(Container, {}).hasAttribute("data-tone")).toBe(false);
    unmount(app!);
    app = undefined;
    expect(render(Grid, {}).hasAttribute("data-tone")).toBe(false);
  });
});

describe("Container", () => {
  it("renders an lg div around its children", () => {
    const container = render(Container, { children: markup("<p>Page</p>") });
    expect(container.tagName).toBe("DIV");
    expect(container.className).toBe("block-container block-container--lg");
    expect(childElements(container)).toEqual(["<p>Page</p>"]);
  });

  it.each(WIDTHS)("takes the %s width", (width) => {
    expect(render(Container, { width }).className).toBe(
      `block-container block-container--${width}`,
    );
  });

  it("renders `as` as the host and adds the caller's class", () => {
    const main = render(Container, { as: "main", width: "md", class: "x" });
    expect(main.tagName).toBe("MAIN");
    expect(main.className).toBe("block-container block-container--md x");
  });

  it("spreads the rest onto the host", () => {
    const container = render(Container, { id: "page", role: "region", "aria-label": "Page" });
    expect(container.id).toBe("page");
    expect(container.getAttribute("role")).toBe("region");
    expect(container.getAttribute("aria-label")).toBe("Page");
  });
});

describe("Grid", () => {
  it("defaults to three columns and the md gap", () => {
    const grid = render(Grid, { children: markup("<div>A</div>") });
    expect(grid.tagName).toBe("DIV");
    expect(grid.className).toBe("block-grid block-grid--cols-3 block-grid--gap-md");
    expect(childElements(grid)).toEqual(["<div>A</div>"]);
  });

  it.each(COLUMNS)("takes %i columns", (columns) => {
    expect(render(Grid, { columns }).className).toBe(
      `block-grid block-grid--cols-${columns} block-grid--gap-md`,
    );
  });

  it("takes the lg gap", () => {
    expect(render(Grid, { gap: "lg" }).className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-lg",
    );
  });

  it("renders as a list when asked, and adds the caller's class", () => {
    const list = render(Grid, {
      as: "ul",
      columns: 4,
      gap: "lg",
      class: "plans",
      children: markup("<li>One</li>"),
    });
    expect(list.tagName).toBe("UL");
    expect(list.className).toBe("block-grid block-grid--cols-4 block-grid--gap-lg plans");
    expect(list.querySelectorAll("li")).toHaveLength(1);
  });

  it("spreads the rest onto the host", () => {
    const grid = render(Grid, { id: "plans", "aria-label": "Plans" });
    expect(grid.id).toBe("plans");
    expect(grid.getAttribute("aria-label")).toBe("Plans");
  });
});

// ── The marketing blocks ────────────────────────────────────────────────────

/** A slot's content: one element naming the slot. */
const slot = (name: string): Snippet => markup(`<div data-slot="${name}">${name}</div>`);

/** A snippet with arguments, its markup built from them. */
const markupOf = <Args extends unknown[]>(html: (...args: Args) => string): Snippet<Args> =>
  createRawSnippet<Args>((...getters) => ({
    render: () => html(...(getters.map((get) => get()) as Args)),
  }));

/** Unmount whatever is rendered, for a test that renders twice. */
function reset() {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
}

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const classNames = (els: Iterable<Element>) => [...els].map((el) => el.className);

/** The block's own content: the element inside the section's inner column. */
const layoutOf = (root: Element) => root.querySelector(":scope > .block-section__inner > *")!;

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function titleSpan(root: Element, level = 2): HTMLElement {
  const heading = root.querySelector(`.section-header--lg h${level}.section-header__title`)!;
  expect(heading.className).toBe("section-header__title text-strong-display-medium");
  expect(heading.children).toHaveLength(1);
  const span = heading.firstElementChild as HTMLElement;
  expect(span.tagName).toBe("SPAN");
  expect(span.id).not.toBe("");
  return span;
}

/** A block named by its title: `aria-labelledby` points at the title's text. */
function expectNamedByTitle(root: Element, title: string, level = 2) {
  const span = titleSpan(root, level);
  expect(span.textContent).toBe(title);
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

const LINK_CLASS = "text-default-body-large btn btn--link btn--md";
const FOOTER_LINK_CLASS = "text-default-body-medium btn btn--link-neutral btn--sm";

describe("BlockHeader", () => {
  // The library's SectionHeader takes its title as a string, so the blocks
  // write its markup out with the title's `<span id>`. This holds the copy to
  // the library's: the same markup, but for the span.
  it.each([
    [{}],
    [{ align: "center" }],
    [{ eyebrow: "Analytics", description: "Live totals.", headingLevel: 3 }],
    [{ eyebrow: "Analytics", align: "center", headingLevel: 1 }],
  ] as const)(
    "renders the library's SectionHeader at lg, with the title in a span: %o",
    (props) => {
      const library = render(SectionHeader, {
        ...props,
        size: "lg",
        title: "Built to keep up",
        actions: slot("actions"),
      }).outerHTML;
      reset();
      const header = render(BlockHeader, {
        ...props,
        titleId: "t",
        title: "Built to keep up",
        actions: slot("actions"),
      });
      const span = header.querySelector("span#t")!;
      expect(span.textContent).toBe("Built to keep up");
      span.replaceWith(...span.childNodes);
      const strip = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");
      expect(strip(header.outerHTML)).toBe(strip(library));
    },
  );
});

describe("SplitSection", () => {
  it("renders the text, then the media, named by its title", () => {
    const root = render(SplitSection, { title: "See every order", media: slot("media") });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-split block-split--media-end block-split--align-center",
    );
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-split__layout");
    expect(classNames(layout.children)).toEqual(["block-split__body", "block-split__media"]);
    const body = layout.firstElementChild!;
    expect(classNames(body.children)).toEqual(["section-header section-header--lg"]);
    expectNamedByTitle(root, "See every order");
    // SectionHeader gets no align and no actions.
    expect(body.querySelector(".section-header__actions, .section-header__eyebrow")).toBeNull();
    expect(childElements(layout.lastElementChild!)).toEqual(['<div data-slot="media">media</div>']);
  });

  it.each([
    ["end", ["block-split__body", "block-split__media"]],
    ["start", ["block-split__body", "block-split__media"]],
    ["top", ["block-split__media", "block-split__body"]],
  ] as const)("puts the media at %s, first in the document only at top", (mediaPosition, order) => {
    const root = render(SplitSection, { title: "T", media: slot("media"), mediaPosition });
    expect(root.classList.contains(`block-split--media-${mediaPosition}`)).toBe(true);
    expect(classNames(layoutOf(root).children)).toEqual(order);
  });

  it("renders the media column even without media", () => {
    const root = render(SplitSection, { title: "T" } as never);
    const media = root.querySelector(".block-split__media")!;
    expect(media.children).toHaveLength(0);
  });

  it("puts actions, then children, under the header, each only when given", () => {
    const root = render(SplitSection, {
      eyebrow: "Analytics",
      title: "T",
      description: "Live.",
      media: slot("media"),
      actions: slot("actions"),
      children: slot("children"),
    });
    const body = root.querySelector(".block-split__body")!;
    expect(classNames(body.children)).toEqual([
      "section-header section-header--lg",
      "block-split__actions",
      "block-split__content",
    ]);
    expect(childElements(body.children[1]!)).toEqual(['<div data-slot="actions">actions</div>']);
    expect(childElements(body.children[2]!)).toEqual(['<div data-slot="children">children</div>']);
    expect(text(body.querySelector(".section-header__eyebrow"))).toBe("Analytics");
    expect(text(body.querySelector(".section-header__description"))).toBe("Live.");
    reset();
    const bare = render(SplitSection, { title: "T", media: slot("media"), children: slot("c") });
    expect(classNames(bare.querySelector(".block-split__body")!.children)).toEqual([
      "section-header section-header--lg",
      "block-split__content",
    ]);
  });

  it("takes the start alignment and a heading level", () => {
    const root = render(SplitSection, {
      title: "T",
      media: slot("media"),
      align: "start",
      headingLevel: 3,
    });
    expect(root.classList.contains("block-split--align-start")).toBe(true);
    expectNamedByTitle(root, "T", 3);
  });

  it("leaves the naming to an aria-label or the caller's aria-labelledby", () => {
    const labelled = render(SplitSection, { title: "T", media: slot("m"), "aria-label": "Orders" });
    expect(labelled.getAttribute("aria-label")).toBe("Orders");
    expect(labelled.hasAttribute("aria-labelledby")).toBe(false);
    titleSpan(labelled);
    reset();
    const own = render(SplitSection, { title: "T", media: slot("m"), "aria-labelledby": "mine" });
    expect(own.getAttribute("aria-labelledby")).toBe("mine");
  });

  it("renders `as` as the host, with the tone, padding, width, class and rest", () => {
    const root = render(SplitSection, {
      title: "T",
      media: slot("m"),
      as: "article",
      tone: "inverse",
      padding: "lg",
      width: "md",
      class: "mine",
      id: "orders",
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.id).toBe("orders");
    expect(root.className).toBe(
      "block-section block-section--inverse block-section--padding-lg " +
        "block-split block-split--media-end block-split--align-center mine",
    );
    expect(root.firstElementChild!.className).toBe(
      "block-container block-container--md block-section__inner",
    );
  });

  it("gives each instance its own title id", () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const first = mount(SplitSection, { target, props: { title: "A", media: slot("m") } });
    const second = mount(SplitSection, { target, props: { title: "B", media: slot("m") } });
    flushSync();
    const ids = [...target.querySelectorAll("section")].map((s) =>
      s.getAttribute("aria-labelledby"),
    );
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(target.querySelector(`[id="${id}"]`)).not.toBeNull();
    unmount(first);
    unmount(second);
  });
});

describe("Hero", () => {
  it("renders its title alone at h1, with lg padding, centred", () => {
    const root = render(Hero, { title: "Every order in one place" });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-lg block-hero block-hero--center",
    );
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-hero__layout");
    expect(classNames(layout.children)).toEqual(["block-hero__body"]);
    const heading = layout.querySelector(".block-hero__body > .block-hero__heading")!;
    expect(heading.children).toHaveLength(1);
    const h1 = heading.firstElementChild!;
    expect(h1.tagName).toBe("H1");
    expect(h1.className).toBe("block-hero__title text-strong-display-medium");
    expect(h1.textContent).toBe("Every order in one place");
    expect(root.getAttribute("aria-labelledby")).toBe(h1.id);
    expect(h1.id).not.toBe("");
  });

  it("puts the badge, title and description in the heading, then actions and content, then media", () => {
    const root = render(Hero, {
      title: "T",
      description: "Lead.",
      badge: slot("badge"),
      actions: slot("actions"),
      media: slot("media"),
      children: slot("children"),
    });
    const layout = layoutOf(root);
    expect(classNames(layout.children)).toEqual(["block-hero__body", "block-hero__media"]);
    const body = layout.firstElementChild!;
    expect(classNames(body.children)).toEqual([
      "block-hero__heading",
      "block-hero__actions",
      "block-hero__content",
    ]);
    expect(classNames(body.firstElementChild!.children)).toEqual([
      "block-hero__badge",
      "block-hero__title text-strong-display-medium",
      "block-hero__description text-default-body-large",
    ]);
    expect(text(body.querySelector("p.block-hero__description"))).toBe("Lead.");
    for (const [selector, name] of [
      [".block-hero__badge", "badge"],
      [".block-hero__actions", "actions"],
      [".block-hero__content", "children"],
      [".block-hero__media", "media"],
    ]) {
      expect(childElements(root.querySelector(selector!)!)).toEqual([
        `<div data-slot="${name}">${name}</div>`,
      ]);
    }
  });

  it("takes the start alignment, a heading level and a padding", () => {
    const root = render(Hero, { title: "T", align: "start", headingLevel: 2, padding: "md" });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-hero block-hero--start",
    );
    const title = root.querySelector(".block-hero__title")!;
    expect(title.tagName).toBe("H2");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
  });

  it("leaves the naming to an aria-label, and keeps the title's id", () => {
    const root = render(Hero, { title: "T", "aria-label": "Welcome" });
    expect(root.getAttribute("aria-label")).toBe("Welcome");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector("h1")!.id).not.toBe("");
  });

  it("renders `as` as the host, with the tone and the caller's class", () => {
    const root = render(Hero, { title: "T", as: "header", tone: "inverse", class: "mine" });
    expect(root.tagName).toBe("HEADER");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
  });
});

const TOTALS: FeatureItem = {
  id: "totals",
  title: "Live totals",
  description: "Orders update as they happen.",
  icon: StubIcon,
  action: { label: "How totals work", href: "#totals" },
};
const EXPORTS: FeatureItem = {
  title: "Exports",
  description: "A CSV every morning.",
  action: { label: "Set one up", href: "#exports", current: true },
};
const ALERTS: FeatureItem = { title: "Alerts" };

describe("FeatureGrid", () => {
  it("renders a titled, plain grid of three columns by default", () => {
    const root = render(FeatureGrid, { title: "Features", items: [TOTALS, EXPORTS, ALERTS] });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-feature-grid block-feature-grid--plain block-feature-grid--align-start",
    );
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-feature-grid__layout");
    expect(classNames(layout.children)).toEqual([
      "section-header section-header--lg",
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
    ]);
    expect(layout.children[1]!.tagName).toBe("UL");
    expectNamedByTitle(root, "Features");
    const items = root.querySelectorAll("ul > li");
    expect(classNames(items)).toEqual(["block-feature", "block-feature", "block-feature"]);
    // An item's id is only a key: the title's span is the one element with an id.
    expect([...root.querySelectorAll("[id]")].map((el) => el.tagName)).toEqual(["SPAN"]);
  });

  it("draws each item's icon, title, description and action, in that order", () => {
    const root = render(FeatureGrid, { title: "Features", items: [TOTALS, EXPORTS, ALERTS] });
    const [totals, exports, alerts] = root.querySelectorAll("li.block-feature");
    const body = totals!.firstElementChild!;
    expect(classNames(totals!.children)).toEqual(["block-feature__body"]);
    expect(classNames(body.children)).toEqual([
      "block-feature__icon",
      "block-feature__title text-strong-heading-small",
      "block-feature__description text-default-body-medium",
      "block-feature__action",
    ]);
    const icon = body.querySelector(".block-feature__icon > span")!;
    expect(icon.className).toBe(
      "featured-icon featured-icon--brand featured-icon--subtle featured-icon--circle featured-icon--lg",
    );
    expect(icon.querySelector("[data-stub-icon]")).not.toBeNull();
    expect(body.children[1]!.tagName).toBe("H3");
    expect(text(body.children[1])).toBe("Live totals");
    expect(body.children[2]!.tagName).toBe("P");
    const link = body.querySelector(".block-feature__action > a")!;
    expect(link.className).toBe(LINK_CLASS);
    expect(link.getAttribute("href")).toBe("#totals");
    expect(link.getAttribute("data-block-link")).toBe("");
    expect(link.hasAttribute("aria-current")).toBe(false);
    expect(text(link)).toBe("How totals work");
    // No icon, and a current link.
    expect(classNames(exports!.firstElementChild!.children)).toEqual([
      "block-feature__title text-strong-heading-small",
      "block-feature__description text-default-body-medium",
      "block-feature__action",
    ]);
    expect(exports!.querySelector("a")!.getAttribute("aria-current")).toBe("page");
    // A title alone.
    expect(classNames(alerts!.firstElementChild!.children)).toEqual([
      "block-feature__title text-strong-heading-small",
    ]);
  });

  it("calls a link's onClick", () => {
    const onClick = vi.fn();
    const root = render(FeatureGrid, {
      items: [{ title: "A", action: { label: "Go", href: "#go", onClick } }],
    });
    root.querySelector("a")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders no header and no name without a title, its items at the section's level", () => {
    const root = render(FeatureGrid, { items: [TOTALS], headingLevel: 3, eyebrow: "Unused" });
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(classNames(layoutOf(root).children)).toEqual([
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
    ]);
    expect(root.querySelector(".block-feature__title")!.tagName).toBe("H3");
  });

  it.each([
    [2, "H3"],
    [3, "H4"],
    [6, "H6"],
  ] as const)("puts items one level under a heading level of %i", (headingLevel, tag) => {
    const root = render(FeatureGrid, { title: "T", headingLevel, items: [ALERTS] });
    expectNamedByTitle(root, "T", headingLevel);
    expect(root.querySelector(".block-feature__title")!.tagName).toBe(tag);
  });

  it.each([2, 3, 4] as const)("takes %i columns", (columns) => {
    const root = render(FeatureGrid, { columns, items: [ALERTS] });
    expect(root.querySelector("ul")!.className).toBe(
      `block-grid block-grid--cols-${columns} block-grid--gap-lg block-feature-grid__list`,
    );
  });

  it("puts each item in a Card, with the md gap, for cards", () => {
    const root = render(FeatureGrid, { variant: "cards", items: [TOTALS, ALERTS] });
    expect(root.classList.contains("block-feature-grid--cards")).toBe(true);
    expect(root.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-feature-grid__list",
    );
    for (const li of root.querySelectorAll("li")) {
      expect(li.className).toBe("block-feature");
      expect(classNames(li.children)).toEqual([
        "card card--default card--padding-none block-feature__card",
      ]);
      expect(classNames(li.firstElementChild!.children)).toEqual(["block-feature__body"]);
    }
  });

  it("spans bento items, clamped to the columns, and only in bento", () => {
    const items: FeatureItem[] = [
      { title: "Wide", span: { columns: 2 } },
      { title: "Tall", span: { rows: 2 } },
      { title: "Widest", span: { columns: 4, rows: 2 } },
      { title: "Plain" },
    ];
    const root = render(FeatureGrid, { variant: "bento", columns: 3, items });
    expect(classNames(root.querySelectorAll("li"))).toEqual([
      "block-feature block-feature--span-2",
      "block-feature block-feature--rows-2",
      "block-feature block-feature--span-3 block-feature--rows-2",
      "block-feature",
    ]);
    expect(root.querySelector("li > .block-feature__card")).not.toBeNull();
    reset();
    const cards = render(FeatureGrid, { variant: "cards", items });
    expect(classNames(cards.querySelectorAll("li"))).toEqual(Array(4).fill("block-feature"));
  });

  it("draws an item's media through itemMedia, only for items that have it", () => {
    const itemMedia = vi.fn(
      markupOf((item: FeatureItem, index: number) => {
        return `<img data-index="${index}" alt="${String(item.media)}">`;
      }),
    );
    const root = render(FeatureGrid, {
      variant: "cards",
      items: [{ ...TOTALS, media: "Orders chart" }, ALERTS, { title: "Reports", media: "Revenue" }],
      itemMedia,
    });
    const [totals, alerts, reports] = root.querySelectorAll(".block-feature__card");
    expect(classNames(totals!.children)).toEqual(["block-feature__media", "block-feature__body"]);
    expect(childElements(totals!.firstElementChild!)).toEqual([
      '<img data-index="0" alt="Orders chart">',
    ]);
    expect(classNames(alerts!.children)).toEqual(["block-feature__body"]);
    expect(childElements(reports!.firstElementChild!)).toEqual([
      '<img data-index="2" alt="Revenue">',
    ]);
    expect(itemMedia).toHaveBeenCalledTimes(2);
  });

  it("renders no media wrapper without itemMedia", () => {
    const root = render(FeatureGrid, { items: [{ title: "A", media: "chart" }] });
    expect(root.querySelector(".block-feature__media")).toBeNull();
  });

  it("puts actions in the header, a footer under the grid, and centres both", () => {
    const root = render(FeatureGrid, {
      title: "T",
      eyebrow: "Features",
      description: "All of them.",
      align: "center",
      items: [ALERTS],
      actions: slot("actions"),
      footer: slot("footer"),
    });
    expect(root.classList.contains("block-feature-grid--align-center")).toBe(true);
    const header = root.querySelector(".section-header")!;
    expect(header.className).toBe("section-header section-header--lg section-header--center");
    expect(childElements(header.querySelector(".section-header__actions")!)).toEqual([
      '<div data-slot="actions">actions</div>',
    ]);
    expect(text(header.querySelector(".section-header__eyebrow"))).toBe("Features");
    const footer = layoutOf(root).lastElementChild!;
    expect(footer.className).toBe("block-feature-grid__footer");
    expect(childElements(footer)).toEqual(['<div data-slot="footer">footer</div>']);
  });

  it("leaves the naming to an aria-label, and renders `as` as the host", () => {
    const root = render(FeatureGrid, {
      title: "T",
      items: [ALERTS],
      "aria-label": "Features",
      as: "div",
      tone: "subtle",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("aria-label")).toBe("Features");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.classList.contains("block-section--subtle")).toBe(true);
  });
});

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
  { label: "Countries", value: "140", delta: "0", trend: "flat", trendLabel: "Unchanged" },
];

describe("Metrics", () => {
  // A trend's arrow is one of the library's glyphs, which needs a registered
  // icon set; this suite registers none, and Icon says so once.
  beforeAll(() => {
    const warn = console.warn;
    vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => {
      if (!String(args[0]).includes("<Icon> can't render")) warn(...args);
    });
    return () => vi.mocked(console.warn).mockRestore();
  });

  it("renders a titled, plain row of plain Stats, a column per item", () => {
    const root = render(Metrics, { title: "Built to keep up", items: METRICS });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-metrics block-metrics--plain block-metrics--align-start",
    );
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-metrics__layout");
    expect(classNames(layout.children)).toEqual([
      "section-header section-header--lg",
      "block-grid block-grid--cols-3 block-grid--gap-lg block-metrics__list",
    ]);
    expectNamedByTitle(root, "Built to keep up");
    const items = root.querySelectorAll("ul > li");
    expect(classNames(items)).toEqual(Array(3).fill("block-metrics__item"));
    const stats = [...items].map((li) => li.firstElementChild!);
    expect(classNames(stats)).toEqual(Array(3).fill("stat stat--plain stat--lg"));
    expect(text(stats[0]!.querySelector(".stat__label"))).toBe("Teams");
    expect(text(stats[0]!.querySelector(".stat__value"))).toBe("12,400");
    expect(text(stats[0]!.querySelector(".stat__sr"))).toBe("Increase,");
    expect(text(stats[0]!.querySelector(".stat__delta"))).toContain("+18%");
    expect(text(stats[0]!.querySelector(".stat__description"))).toBe("since last year");
    expect(stats[1]!.querySelector(".stat__footer")).toBeNull();
    expect(text(stats[2]!.querySelector(".stat__sr"))).toBe("Unchanged,");
    expect([...root.querySelectorAll("[id]")].map((el) => el.tagName)).toEqual(["SPAN"]);
  });

  it("puts each number on a card, with the md gap, for cards", () => {
    const root = render(Metrics, { variant: "cards", items: METRICS });
    expect(root.classList.contains("block-metrics--cards")).toBe(true);
    expect(root.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-metrics__list",
    );
    expect(classNames(root.querySelectorAll(".stat"))).toEqual(
      Array(3).fill("card card--default card--padding-lg stat stat--card stat--lg"),
    );
  });

  it.each([1, 2, 3, 4, 6])("takes metricsColumns' columns for %i items", (count) => {
    const items = Array.from({ length: count }, (_, i) => ({ label: `L${i}`, value: `${i}` }));
    const root = render(Metrics, { items });
    expect(
      root.querySelector("ul")!.classList.contains(`block-grid--cols-${metricsColumns(count)}`),
    ).toBe(true);
  });

  it("takes its own columns over the count's", () => {
    const root = render(Metrics, { columns: 2, items: METRICS });
    expect(root.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-lg block-metrics__list",
    );
  });

  it("renders no header and no name without a title", () => {
    const root = render(Metrics, { items: METRICS, eyebrow: "Unused", actions: slot("actions") });
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(classNames(layoutOf(root).children)).toEqual([
      "block-grid block-grid--cols-3 block-grid--gap-lg block-metrics__list",
    ]);
  });

  it("puts actions in the header and a footer under the numbers, centred, at a level", () => {
    const root = render(Metrics, {
      title: "T",
      headingLevel: 3,
      align: "center",
      items: METRICS,
      actions: slot("actions"),
      footer: slot("footer"),
    });
    expect(root.classList.contains("block-metrics--align-center")).toBe(true);
    expect(root.querySelector(".section-header")!.className).toBe(
      "section-header section-header--lg section-header--center",
    );
    expectNamedByTitle(root, "T", 3);
    expect(childElements(root.querySelector(".section-header__actions")!)).toEqual([
      '<div data-slot="actions">actions</div>',
    ]);
    const footer = layoutOf(root).lastElementChild!;
    expect(footer.className).toBe("block-metrics__footer");
    expect(childElements(footer)).toEqual(['<div data-slot="footer">footer</div>']);
  });

  it("leaves the naming to an aria-label, and renders `as` as the host", () => {
    const root = render(Metrics, {
      title: "T",
      items: METRICS,
      "aria-label": "Numbers",
      as: "aside",
    });
    expect(root.tagName).toBe("ASIDE");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("CallToAction", () => {
  it("renders a centred, plain heading with no aside or media by default", () => {
    const root = render(CallToAction, { title: "Start building today" });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-cta block-cta--plain block-cta--align-center",
    );
    const panel = layoutOf(root);
    expect(panel.className).toBe("block-cta__panel");
    expect(classNames(panel.children)).toEqual(["block-cta__layout"]);
    const layout = panel.firstElementChild!;
    expect(classNames(layout.children)).toEqual([
      "section-header section-header--lg section-header--center",
    ]);
    expectNamedByTitle(root, "Start building today");
    // SectionHeader gets no actions: they go in the aside.
    expect(root.querySelector(".section-header__actions")).toBeNull();
  });

  it.each([
    [{ form: true }, ["block-cta__form"]],
    [{ actions: true }, ["block-cta__actions"]],
    [{ form: true, actions: true }, ["block-cta__form", "block-cta__actions"]],
  ])("puts %o in the aside, the form first", (given, parts) => {
    const root = render(CallToAction, {
      title: "T",
      form: "form" in given ? slot("form") : undefined,
      actions: "actions" in given ? slot("actions") : undefined,
    });
    const layout = root.querySelector(".block-cta__layout")!;
    expect(classNames(layout.children)).toEqual([
      "section-header section-header--lg section-header--center",
      "block-cta__aside",
    ]);
    const aside = layout.lastElementChild!;
    expect(classNames(aside.children)).toEqual(parts);
    for (const part of aside.children) {
      const name = part.className.replace("block-cta__", "");
      expect(childElements(part)).toEqual([`<div data-slot="${name}">${name}</div>`]);
    }
  });

  it("puts media after the layout, in the panel", () => {
    const root = render(CallToAction, {
      title: "T",
      media: slot("media"),
      actions: slot("actions"),
    });
    const panel = root.querySelector(".block-cta__panel")!;
    expect(classNames(panel.children)).toEqual(["block-cta__layout", "block-cta__media"]);
    expect(childElements(panel.lastElementChild!)).toEqual(['<div data-slot="media">media</div>']);
  });

  it("takes the card variant, the start alignment, a heading level and the header's text", () => {
    const root = render(CallToAction, {
      title: "T",
      eyebrow: "Get started",
      description: "Free.",
      variant: "card",
      align: "start",
      headingLevel: 3,
    });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md " +
        "block-cta block-cta--card block-cta--align-start",
    );
    expect(root.querySelector(".section-header")!.className).toBe(
      "section-header section-header--lg",
    );
    expectNamedByTitle(root, "T", 3);
    expect(text(root.querySelector(".section-header__eyebrow"))).toBe("Get started");
    expect(text(root.querySelector(".section-header__description"))).toBe("Free.");
  });

  it("leaves the naming to an aria-label, and renders `as` as the host", () => {
    const root = render(CallToAction, {
      title: "T",
      "aria-label": "Sign up",
      as: "aside",
      tone: "inverse",
    });
    expect(root.tagName).toBe("ASIDE");
    expect(root.getAttribute("aria-label")).toBe("Sign up");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("data-tone")).toBe("inverse");
  });
});

describe("Prose", () => {
  const ARTICLE = '<h2>Lead</h2><p>Body <a href="#x">link</a></p>';

  it("renders a md div around its children, which stay its direct children", () => {
    const root = render(Prose, { children: markup(`<div>${ARTICLE}</div>`) });
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-prose block-prose--md");
    expect(root.querySelector(":scope > div > h2")).not.toBeNull();
    expect(root.hasAttribute("data-tone")).toBe(false);
  });

  it("takes the lg size, `as`, the caller's class and the rest", () => {
    const root = render(Prose, {
      size: "lg",
      as: "article",
      class: "mine",
      id: "post",
      "aria-label": "Post",
      children: markup("<p>Body</p>"),
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.className).toBe("block-prose block-prose--lg mine");
    expect(root.id).toBe("post");
    expect(root.getAttribute("aria-label")).toBe("Post");
    expect(childElements(root)).toEqual(["<p>Body</p>"]);
  });
});

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    id: "product",
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing", current: true },
    ],
  },
  { title: "Company", links: [{ id: "about", label: "About", href: "#about" }] },
];
const LINKS: BlockLink[] = [
  { label: "Features", href: "#features" },
  { label: "Docs", href: "#docs", current: true },
];
const LEGAL_LINKS: BlockLink[] = [{ label: "Privacy", href: "#privacy" }];

describe("Footer", () => {
  it("renders a simple <footer> with nothing in it by default", () => {
    const root = render(Footer, {});
    expect(root.tagName).toBe("FOOTER");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-footer block-footer--simple",
    );
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-footer__layout");
    expect(layout.children).toHaveLength(0);
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders columns of links under headings, in a nav, when given columns", () => {
    const root = render(Footer, { columns: FOOTER_COLUMNS, brand: slot("brand") });
    expect(root.classList.contains("block-footer--columns")).toBe(true);
    const layout = layoutOf(root);
    expect(classNames(layout.children)).toEqual(["block-footer__top"]);
    const top = layout.firstElementChild!;
    expect(classNames(top.children)).toEqual(["block-footer__brand", "block-footer__nav"]);
    const nav = top.lastElementChild!;
    expect(nav.tagName).toBe("NAV");
    expect(nav.getAttribute("aria-label")).toBe("Footer");
    expect(classNames(nav.children)).toEqual(["block-footer__columns"]);
    const columns = nav.firstElementChild!.children;
    expect(classNames(columns)).toEqual(["block-footer__column", "block-footer__column"]);
    const [heading, list] = columns[0]!.children;
    expect(heading!.tagName).toBe("H2");
    expect(heading!.className).toBe("block-footer__column-title text-strong-body-medium");
    expect(text(heading)).toBe("Product");
    expect(list!.tagName).toBe("UL");
    expect(list!.className).toBe("block-footer__list");
    const links = list!.querySelectorAll(":scope > li > a");
    expect(classNames(links)).toEqual([FOOTER_LINK_CLASS, FOOTER_LINK_CLASS]);
    expect(links[0]!.getAttribute("href")).toBe("#features");
    expect(links[0]!.getAttribute("data-block-link")).toBe("");
    expect(links[0]!.hasAttribute("aria-current")).toBe(false);
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    // Ids are only keys.
    expect(root.querySelectorAll("[id]")).toHaveLength(0);
  });

  it("takes a nav label and a heading level", () => {
    const root = render(Footer, { columns: FOOTER_COLUMNS, navLabel: "Site", headingLevel: 3 });
    expect(root.querySelector("nav")!.getAttribute("aria-label")).toBe("Site");
    expect([...root.querySelectorAll(".block-footer__column-title")].map((h) => h.tagName)).toEqual(
      ["H3", "H3"],
    );
  });

  it("is still the columns variant with empty columns, but has no nav", () => {
    const root = render(Footer, { columns: [], legal: "© 2026" });
    expect(root.classList.contains("block-footer--columns")).toBe(true);
    expect(root.querySelector("nav")).toBeNull();
    expect(classNames(layoutOf(root).children)).toEqual(["block-footer__bottom"]);
  });

  it("renders a row of links for simple, even when given columns", () => {
    const root = render(Footer, { variant: "simple", columns: FOOTER_COLUMNS, links: LINKS });
    expect(root.classList.contains("block-footer--simple")).toBe(true);
    expect(root.querySelector(".block-footer__columns")).toBeNull();
    const nav = root.querySelector(".block-footer__top > nav.block-footer__nav")!;
    expect(classNames(nav.children)).toEqual(["block-footer__list block-footer__links"]);
    const links = nav.querySelectorAll("li > a");
    expect(links.length).toBe(2);
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    // No brand, tagline or newsletter: no brand column.
    expect(root.querySelector(".block-footer__brand")).toBeNull();
  });

  it("renders the brand column for the brand, tagline and newsletter, in that order", () => {
    const root = render(Footer, {
      brand: slot("brand"),
      tagline: "Plans for small teams.",
      newsletter: slot("newsletter"),
    });
    const top = layoutOf(root).firstElementChild!;
    expect(classNames(layoutOf(root).children)).toEqual(["block-footer__top"]);
    expect(classNames(top.children)).toEqual(["block-footer__brand"]);
    const brand = top.firstElementChild!;
    expect(classNames(brand.children)).toEqual([
      "block-footer__logo",
      "block-footer__tagline text-default-body-medium",
      "block-footer__newsletter",
    ]);
    expect(text(brand.querySelector("p.block-footer__tagline"))).toBe("Plans for small teams.");
    reset();
    // The tagline alone still makes a brand column.
    const tagline = render(Footer, { tagline: "Plans." });
    expect(classNames(tagline.querySelector(".block-footer__brand")!.children)).toEqual([
      "block-footer__tagline text-default-body-medium",
    ]);
  });

  it("renders the legal row for the legal line, legal links or social", () => {
    const root = render(Footer, {
      legal: "© 2026",
      legalLinks: LEGAL_LINKS,
      social: slot("social"),
    });
    expect(classNames(layoutOf(root).children)).toEqual(["block-footer__bottom"]);
    const bottom = layoutOf(root).firstElementChild!;
    expect(classNames(bottom.children)).toEqual([
      "block-footer__legal text-default-body-medium",
      "block-footer__list block-footer__legal-links",
      "block-footer__social",
    ]);
    expect(bottom.querySelector("a")!.className).toBe(FOOTER_LINK_CLASS);
    reset();
    for (const props of [{ legalLinks: [] }, { links: [] }]) {
      const empty = render(Footer, props);
      expect(layoutOf(empty).children).toHaveLength(0);
      reset();
    }
    const social = render(Footer, { social: slot("social") });
    expect(classNames(layoutOf(social).querySelector(".block-footer__bottom")!.children)).toEqual([
      "block-footer__social",
    ]);
  });

  it("puts the logo, nav and legal parts on one row for inline, without tagline or newsletter", () => {
    const root = render(Footer, {
      variant: "inline",
      brand: slot("brand"),
      tagline: "Dropped.",
      newsletter: slot("newsletter"),
      links: LINKS,
      legal: "© 2026",
      legalLinks: LEGAL_LINKS,
      social: slot("social"),
    });
    expect(root.classList.contains("block-footer--inline")).toBe(true);
    expect(classNames(layoutOf(root).children)).toEqual([
      "block-footer__logo",
      "block-footer__nav",
      "block-footer__legal text-default-body-medium",
      "block-footer__list block-footer__legal-links",
      "block-footer__social",
    ]);
    expect(root.querySelector(".block-footer__tagline, .block-footer__newsletter")).toBeNull();
    expect(root.querySelector('[data-slot="newsletter"]')).toBeNull();
  });

  it("calls a link's onClick", () => {
    const onClick = vi.fn();
    const root = render(Footer, { links: [{ label: "Go", href: "#go", onClick }] });
    root.querySelector("a")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders `as` as the host, with the tone, padding and the caller's class", () => {
    const root = render(Footer, {
      as: "div",
      tone: "inverse",
      padding: "sm",
      class: "mine",
      legal: "©",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toBe(
      "block-section block-section--inverse block-section--padding-sm block-footer block-footer--simple mine",
    );
  });
});

describe("the link override", () => {
  it("renders a block's links through its `link` snippet, with the Button's props on the caller's element", () => {
    const onClick = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(LinkOverride, {
      target,
      props: {
        items: [
          {
            title: "Totals",
            action: { label: "How totals work", href: "#totals", current: true, onClick },
          },
          { title: "Exports", action: { label: "Export now" } },
        ],
        links: [{ label: "Docs", href: "#docs" }],
      },
    });
    flushSync();
    const [totals, exportNow] = target.querySelectorAll(".block-feature__action > *");
    // The caller's own element and href, with the Button's classes and marks.
    expect(totals!.tagName).toBe("A");
    expect(totals!.getAttribute("href")).toBe("#routed-totals");
    expect(totals!.hasAttribute("data-router")).toBe(true);
    expect(totals!.className).toBe(LINK_CLASS);
    expect(totals!.getAttribute("aria-current")).toBe("page");
    expect(totals!.getAttribute("data-block-link")).toBe("");
    expect(text(totals)).toBe("How totals work");
    (totals as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    // A link with no href, as a button.
    expect(exportNow!.tagName).toBe("BUTTON");
    expect(exportNow!.className).toBe(LINK_CLASS);
    expect(exportNow!.hasAttribute("aria-current")).toBe(false);
    expect(exportNow!.getAttribute("data-block-link")).toBe("");
    // The Footer's, at its own size.
    const docs = target.querySelector("footer a")!;
    expect(docs.getAttribute("href")).toBe("#routed-docs");
    expect(docs.hasAttribute("data-router")).toBe(true);
    expect(docs.className).toBe(FOOTER_LINK_CLASS);
    expect(docs.getAttribute("data-block-link")).toBe("");
    // Every link went through the snippet.
    expect(target.querySelectorAll("[data-block-link]:not([data-router])")).toHaveLength(0);
  });
});

/**
 * On the server. The imports above are client builds, which svelte/server can't
 * render, so this half asks vite-plugin-svelte for each component's server
 * build (its `direct` query, which compiles one file with the options given;
 * the blocks import no other component, so one file is the whole build).
 * Svelte's `createRawSnippet` has a server twin too, but the package's exports
 * map hands this suite the client one, so the server one comes by path.
 */
describe("server rendering", () => {
  const SERVER_BUILD = `?svelte&direct&type=script&compilerOptions=${encodeURIComponent(
    JSON.stringify({ generate: "server" }),
  )}`;
  const BLOCKS = ["Section", "Container", "Grid"] as const;
  type Block = (typeof BLOCKS)[number];

  const builds = {} as Record<Block, Component<Record<string, unknown>>>;
  let serverSnippet: typeof createRawSnippet;

  beforeAll(async () => {
    for (const name of BLOCKS) {
      const url = `./components/${name}/${name}.svelte${SERVER_BUILD}`;
      builds[name] = (await import(/* @vite-ignore */ url)).default;
    }
    const svelteRoot = dirname(createRequire(import.meta.url).resolve("svelte/package.json"));
    ({ createRawSnippet: serverSnippet } = await import(
      /* @vite-ignore */ join(svelteRoot, "src/index-server.js")
    ));
  });

  /** The server's body for a block, with `children` as its one child element. */
  const serverBody = (name: Block, props: Record<string, unknown>, children?: string) =>
    renderOnServer(builds[name], {
      props: children
        ? { ...props, children: serverSnippet(() => ({ render: () => children })) }
        : props,
    }).body;

  /** Server markup, without Svelte's hydration comments. */
  const ssr = (name: Block, props: Record<string, unknown>, children?: string) =>
    serverBody(name, props, children).replace(/<!--[\s\S]*?-->/g, "");

  it("renders a Section with its defaults", () => {
    expect(ssr("Section", {}, "<p>Body</p>")).toBe(
      '<section class="block-section block-section--default block-section--padding-md">' +
        '<div class="block-container block-container--lg block-section__inner"><p>Body</p></div>' +
        "</section>",
    );
  });

  it("renders an inverse Section as another element, with the rest", () => {
    const html = ssr("Section", { as: "footer", tone: "inverse", id: "legal", class: "mine" });
    const footer = new DOMParser().parseFromString(html, "text/html").body.firstElementChild!;
    expect(footer.tagName).toBe("FOOTER");
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.id).toBe("legal");
    expect(footer.className).toBe(
      "block-section block-section--inverse block-section--padding-md mine",
    );
  });

  it("renders a Container and a Grid with their defaults", () => {
    expect(ssr("Container", {}, "<p>Page</p>")).toBe(
      '<div class="block-container block-container--lg"><p>Page</p></div>',
    );
    expect(ssr("Grid", {}, "<div>A</div>")).toBe(
      '<div class="block-grid block-grid--cols-3 block-grid--gap-md"><div>A</div></div>',
    );
  });

  it("renders a Grid as a list", () => {
    expect(ssr("Grid", { as: "ul", columns: 2, gap: "lg" }, "<li>One</li>")).toBe(
      '<ul class="block-grid block-grid--cols-2 block-grid--gap-lg"><li>One</li></ul>',
    );
  });

  it.each([
    [
      "Section",
      { tone: "inverse", padding: "lg", width: "sm", as: "footer", id: "legal", class: "mine" },
      "<p>Legal</p>",
    ],
    ["Container", { width: "full", as: "main", "aria-label": "Page" }, "<p>Page</p>"],
    ["Grid", { columns: 4, gap: "lg", as: "ul", class: "plans" }, "<li>One</li>"],
  ] as const)("renders %s the same on the server as in the browser", (name, props, children) => {
    const client = { Section, Container, Grid }[name] as Component<Record<string, unknown>>;
    render(client, { ...props, children: markup(children) });
    expect(target!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe(ssr(name, props, children));
  });

  it("hydrates its server markup, adopting the server's elements", () => {
    const props = { tone: "inverse", id: "cta", class: "mine" } as const;
    target = document.createElement("div");
    target.innerHTML = serverBody("Section", props, "<p>Go</p>");
    document.body.appendChild(target);
    const before = target.innerHTML;
    const section = target.querySelector("section")!;
    const onclick = vi.fn();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(Section, {
        target,
        props: { ...props, onclick, children: markup("<p>Go</p>") },
      });
      flushSync();
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    expect(target.innerHTML).toBe(before);
    section.click();
    expect(onclick).toHaveBeenCalledOnce();
  });
});

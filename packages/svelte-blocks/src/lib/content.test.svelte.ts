// Wave 3's content blocks (CollectionHeader, DetailHeader, BlogPosts,
// Portfolio, Careers, Events, Changelog, LinkPage and PageLoader) in jsdom.
// Each imports the library's components, which a jsdom suite can't
// server-render (BLOCKS.md, "Ports"), so the hydration check renders them on
// the server in a child Node process (ssr-render.fixture.mjs, through Vite's
// ssrLoadModule) and hydrates that.
import { execFileSync } from "node:child_process";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  tick,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Breadcrumb } from "@ui-organized/svelte";
import {
  BlogPosts,
  Careers,
  Changelog,
  CollectionHeader,
  DetailHeader,
  Events,
  LinkPage,
  PageLoader,
  Portfolio,
} from "./index.js";
import ContentBound from "./ContentBound.fixture.svelte";
import ContentHeld from "./ContentHeld.fixture.svelte";
import ContentLinkOverride from "./ContentLinkOverride.fixture.svelte";
import PageLoaderSpread from "./PageLoaderSpread.fixture.svelte";
import StubIcon from "./StubIcon.fixture.svelte";
import type {
  BlockCategoryData,
  BlogPost,
  CareersJob,
  ChangelogRelease,
  DetailHeaderBreadcrumb,
  DetailHeaderMetaItem,
  EventItem,
  LinkPageItem,
  LinkPageSocial,
  PortfolioItem,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; Tabs measures with one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
  Element.prototype.scrollIntoView ??= function () {};
  (globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
    escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
  };
});

/** Ark mounts a portal and settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

/**
 * Presses a trigger as a pointer does: focus, then click. zag's tabs take a
 * click only on a focused trigger, and jsdom's `click()` focuses nothing.
 */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  // zag's Tabs measures its indicator a frame after a change, unmounted or
  // not, and Svelte warns when that reads a destroyed component's state. Let
  // the frame pass here, so the warning never lands in the next test's spy.
  if (!vi.isFakeTimers()) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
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

const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));
const slot = (name: string): Snippet => markup(`<div data-slot="${name}">${name}</div>`);
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;
const classes = (el: Element | null | undefined) => [...(el?.classList ?? [])].sort();
const childClasses = (el: Element | null | undefined) =>
  [...(el?.children ?? [])].map((child) => child.className.split(" ")[0]);
const layoutOf = (root: Element) => root.querySelector(":scope > .block-section__inner > *")!;
const strip = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");

/** An element as its tag, its attributes in order of name, and its children or its text. */
const shape = (el: Element): unknown => ({
  tag: el.tagName,
  attributes: [...el.attributes].map((a) => `${a.name}=${a.value}`).sort(),
  children: el.children.length > 0 ? [...el.children].map(shape) : text(el),
});
/** jsdom doesn't reflect the `inert` property Svelte sets to its attribute; a browser does. */
const isInert = (el: Element) => el.hasAttribute("inert") || (el as HTMLElement).inert === true;

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function expectNamedByTitle(root: Element, title: string, level = 2) {
  const span = root.querySelector(`.section-header--lg h${level}.section-header__title > span`)!;
  expect(span.textContent).toBe(title);
  expect(span.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

/** No header, and no name of the block's own. */
function expectUntitled(root: Element) {
  expect(root.querySelector(".section-header")).toBeNull();
  expect(root.hasAttribute("aria-labelledby")).toBe(false);
}

const tabs = (root: ParentNode) => all(root, part("tabs", "trigger"));
const tab = (root: ParentNode, value: string) =>
  root.querySelector(`${part("tabs", "trigger")}[data-value="${value}"]`)!;
const selectedTab = (root: ParentNode) =>
  text(root.querySelector(`${part("tabs", "trigger")}[aria-selected="true"]`));
/** The panel that holds anything: only the chosen tab's does. */
const filledPanels = (root: ParentNode) =>
  all(root, part("tabs", "content")).filter((panel) => panel.children.length > 0);

const CATEGORIES: BlockCategoryData[] = [
  { id: "guides", label: "Guides" },
  { id: "field notes", label: "Field notes" },
  { id: "brand", label: "Brand" },
];

// ── CollectionHeader ────────────────────────────────────────────────────────

describe("CollectionHeader", () => {
  const FILTER = { categories: CATEGORIES, allLabel: "All" };

  it("renders its title as the page's heading, naming the section, and no controls", () => {
    const root = render(CollectionHeader, {
      title: "Notes from the team",
      description: "What we learned.",
    });
    expect(root.tagName).toBe("SECTION");
    expect(classes(root)).toEqual(
      expect.arrayContaining(["block-collection-header", "block-collection-header--align-start"]),
    );
    expectNamedByTitle(root, "Notes from the team", 1);
    expect(layoutOf(root).className).toBe("block-collection-header__layout");
    expect(childClasses(layoutOf(root))).toEqual(["section-header"]);
    expect(root.querySelector(".section-header--center")).toBeNull();
  });

  it("has no header or name without a title, and leaves the name to the caller's", () => {
    expectUntitled(render(CollectionHeader, { search: {} }));
    const labelled = render(CollectionHeader, { title: "Notes", "aria-label": "Journal" });
    expect(labelled.hasAttribute("aria-labelledby")).toBe(false);
    expect(labelled.getAttribute("aria-label")).toBe("Journal");
    const elsewhere = render(CollectionHeader, { title: "Notes", "aria-labelledby": "x" });
    expect(elsewhere.getAttribute("aria-labelledby")).toBe("x");
  });

  it("centres, takes a heading level, a host element, a class and Section's props", () => {
    const root = render(CollectionHeader, {
      title: "Notes",
      align: "center",
      headingLevel: 2,
      as: "header",
      class: "mine",
      tone: "inverse",
      id: "top",
    });
    expect(root.tagName).toBe("HEADER");
    expect(root.id).toBe("top");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(classes(root)).toEqual(
      expect.arrayContaining(["block-collection-header--align-center", "mine"]),
    );
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    expectNamedByTitle(root, "Notes", 2);
  });

  it("draws the actions in the header and the featured entry above the controls", () => {
    const root = render(CollectionHeader, {
      title: "Notes",
      ...FILTER,
      search: {},
      actions: slot("actions"),
      featured: slot("featured"),
    });
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    expect(childClasses(layoutOf(root))).toEqual([
      "section-header",
      "block-collection-header__featured",
      "block-collection-header__controls",
    ]);
    expect(
      root.querySelector(".block-collection-header__featured > [data-slot='featured']"),
    ).not.toBeNull();
    expect(childClasses(root.querySelector(".block-collection-header__controls"))).toEqual([
      "block-collection-header__filter",
      "block-collection-header__search",
    ]);
    const bare = render(CollectionHeader, { title: "Notes" });
    expect(bare.querySelector(".section-header__actions")).toBeNull();
    expect(bare.querySelector(".block-collection-header__featured")).toBeNull();
    expect(bare.querySelector(".block-collection-header__controls")).toBeNull();
  });

  it("names the filter's group and lists a tab for all, then one per category by position", () => {
    const root = render(CollectionHeader, { title: "Notes", ...FILTER });
    const group = root.querySelector(".block-collection-header__filter")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(group.querySelector(":scope > .tabs.tabs--underline")).not.toBeNull();
    expect(tabs(root).map(text)).toEqual(["All", "Guides", "Field notes", "Brand"]);
    expect(tabs(root).map((el) => el.getAttribute("data-value"))).toEqual(["all", "0", "1", "2"]);
    expect(selectedTab(root)).toBe("All");
    // Every panel is empty: the page's own list is what the tabs narrow.
    expect(filledPanels(root)).toEqual([]);
    expect(root.querySelector("[role='status']")).toBeNull();
    expect(
      render(CollectionHeader, { ...FILTER, filterLabel: "Topic" })
        .querySelector("[role='group']")!
        .getAttribute("aria-label"),
    ).toBe("Topic");
  });

  it("reports a chosen category's id, null for all, and nothing for the one already chosen", () => {
    const onCategoryChange = vi.fn();
    const root = render(CollectionHeader, { ...FILTER, onCategoryChange });
    press(tab(root, "1"));
    expect(onCategoryChange).toHaveBeenLastCalledWith("field notes");
    expect(selectedTab(root)).toBe("Field notes");
    press(tab(root, "1"));
    expect(onCategoryChange).toHaveBeenCalledOnce();
    press(tab(root, "all"));
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(selectedTab(root)).toBe("All");
  });

  it("starts at defaultCategory or category, and shows all for an id it doesn't list", () => {
    expect(selectedTab(render(CollectionHeader, { ...FILTER, defaultCategory: "guides" }))).toBe(
      "Guides",
    );
    expect(selectedTab(render(CollectionHeader, { ...FILTER, category: "brand" }))).toBe("Brand");
    expect(selectedTab(render(CollectionHeader, { ...FILTER, category: "gone" }))).toBe("All");
    // `null` is "all", whatever the default says.
    expect(
      selectedTab(
        render(CollectionHeader, { ...FILTER, category: null, defaultCategory: "brand" }),
      ),
    ).toBe("All");
  });

  it("draws a search box named Search, and reports what is typed and a clear", () => {
    const onQueryChange = vi.fn();
    const root = render(CollectionHeader, { title: "Notes", search: {}, onQueryChange });
    expect(root.querySelector(".block-collection-header__filter")).toBeNull();
    const input = root.querySelector<HTMLInputElement>(
      ".block-collection-header__search input[type='search']",
    )!;
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.hasAttribute("placeholder")).toBe(false);
    expect(input.value).toBe("");
    type(input, "tokens");
    expect(onQueryChange).toHaveBeenLastCalledWith("tokens");
    root.querySelector<HTMLElement>("button.input-affix__action")!.click();
    flushSync();
    expect(onQueryChange).toHaveBeenLastCalledWith("");
    expect(onQueryChange).toHaveBeenCalledTimes(2);
    expect(input.value).toBe("");
  });

  it("takes the search's label, placeholder and first text", () => {
    const root = render(CollectionHeader, {
      search: { label: "Search posts", placeholder: "Find a post" },
      defaultQuery: "tokens",
    });
    const input = root.querySelector<HTMLInputElement>("input[type='search']")!;
    expect(input.getAttribute("aria-label")).toBe("Search posts");
    expect(input.getAttribute("placeholder")).toBe("Find a post");
    expect(input.value).toBe("tokens");
    expect(root.querySelector("button.input-affix__action")).not.toBeNull();
    expect(
      render(CollectionHeader, { search: {}, query: "grid" }).querySelector<HTMLInputElement>(
        "input",
      )!.value,
    ).toBe("grid");
  });
});

// ── DetailHeader ────────────────────────────────────────────────────────────

const CRUMBS: DetailHeaderBreadcrumb[] = [
  { label: "Home", href: "#home" },
  { label: "Journal", href: "#journal" },
  { label: "Laying out", href: "#here" },
];
const META: DetailHeaderMetaItem[] = [
  { label: "Client", value: "Ottermill", href: "#ottermill" },
  { label: "Year", value: "2026" },
];
const FAR = "2999-01-01T00:00:00Z";
const timerArea = (root: Element) => root.querySelector(part("timer", "area"));
const timerParts = (root: Element) =>
  all(root, part("timer", "item")).map((el) => el.getAttribute("data-type"));

describe("DetailHeader", () => {
  it("renders its title as the page's heading, always naming the section", () => {
    const root = render(DetailHeader, {
      title: "Laying out",
      description: "Why every block steps.",
    });
    expect(root.tagName).toBe("SECTION");
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-detail-header",
        "block-detail-header--stacked",
        "block-detail-header--align-start",
        "block-detail-header--media-end",
      ]),
    );
    expect(root.classList.contains("block-detail-header--has-media")).toBe(false);
    expectNamedByTitle(root, "Laying out", 1);
    expect(childClasses(layoutOf(root))).toEqual(["block-detail-header__body"]);
    const body = root.querySelector(".block-detail-header__body")!;
    expect(body.hasAttribute("data-theme")).toBe(false);
    expect(childClasses(body)).toEqual(["block-detail-header__heading"]);
    expect(childClasses(body.firstElementChild)).toEqual(["section-header"]);
    expect(root.querySelector(".section-header__actions")).toBeNull();
    const labelled = render(DetailHeader, { title: "t", "aria-label": "Post" });
    expect(labelled.hasAttribute("aria-labelledby")).toBe(false);
    expectNamedByTitle(render(DetailHeader, { title: "t", headingLevel: 2 }), "t", 2);
  });

  // The library's Breadcrumb draws a crumb as a plain `<a href>` only, so the
  // block writes its markup out. This holds the copy to the library's: the
  // same markup, but for the block's own class.
  it.each([[CRUMBS], [[{ label: "Home", href: "#home" }, { label: "Drafts" }, { label: "Here" }]]])(
    "writes the library Breadcrumb's markup, plus its own class: %#",
    (crumbs) => {
      const library = render(Breadcrumb, { items: crumbs });
      const root = render(DetailHeader, { title: "t", breadcrumbs: crumbs });
      const nav = root.querySelector("nav.block-detail-header__breadcrumbs")!;
      expect(nav.parentElement!.className).toBe("block-detail-header__body");
      expect(nav.nextElementSibling!.className).toBe("block-detail-header__heading");
      nav.classList.remove("block-detail-header__breadcrumbs");
      expect(shape(nav)).toEqual(shape(library));
    },
  );

  it("links every crumb but the last, which is the current page, and names the trail", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(DetailHeader, {
      title: "t",
      breadcrumbLabel: "You are here",
      breadcrumbs: [{ label: "Home", href: "#home", onClick }, { label: "Drafts" }, CRUMBS[2]!],
    });
    const nav = root.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("You are here");
    const items = all(nav, "li.breadcrumb__item");
    const link = items[0]!.querySelector<HTMLElement>("a.breadcrumb__link")!;
    expect(link.getAttribute("href")).toBe("#home");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(items[1]!.querySelector("a")).toBeNull();
    expect(items[1]!.querySelector(".breadcrumb__current")!.hasAttribute("aria-current")).toBe(
      false,
    );
    expect(items[2]!.querySelector("a")).toBeNull();
    expect(items[2]!.querySelector(".breadcrumb__current")!.getAttribute("aria-current")).toBe(
      "page",
    );
    expect(items.map((li) => li.querySelector(".breadcrumb__separator") != null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(render(DetailHeader, { title: "t" }).querySelector("nav")).toBeNull();
    expect(
      render(DetailHeader, { title: "t", breadcrumbs: [], tags: [], meta: [] }).querySelector(
        "nav, .block-detail-header__tags, dl",
      ),
    ).toBeNull();
  });

  it("draws tags over the title, the byline, the facts and the slots, in that order", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(DetailHeader, {
      title: "Laying out",
      tags: ["Guide", "Layout"],
      byline: {
        author: { name: "Vinny Rossi", description: "Design lead" },
        date: "3 March 2026",
        dateTime: "2026-03-03",
        detail: "6 min read",
      },
      meta: [{ ...META[0]!, onClick }, META[1]!],
      countdown: { to: FAR },
      actions: slot("actions"),
      media: slot("media"),
    });
    expect(root.classList.contains("block-detail-header--has-media")).toBe(true);
    expect(childClasses(layoutOf(root))).toEqual([
      "block-detail-header__body",
      "block-detail-header__media",
    ]);
    expect(root.querySelector(".block-detail-header__media > [data-slot='media']")).not.toBeNull();
    const body = root.querySelector(".block-detail-header__body")!;
    expect(childClasses(body)).toEqual([
      "block-detail-header__heading",
      "block-detail-header__byline",
      "description-list",
      "block-detail-header__countdown",
      "block-detail-header__actions",
    ]);
    expect(childClasses(body.firstElementChild)).toEqual([
      "block-detail-header__tags",
      "section-header",
    ]);
    const tags = all(root, "ul.block-detail-header__tags > li > .tag");
    expect(tags.map(text)).toEqual(["Guide", "Layout"]);
    expect(tags[0]!.classList.contains("tag--brand")).toBe(true);
    const byline = root.querySelector(".block-detail-header__byline")!;
    expect(byline.querySelector(":scope > .avatar-label.avatar-label--md")).not.toBeNull();
    expect(text(byline.querySelector(".avatar-label__name"))).toBe("Vinny Rossi");
    const published = byline.querySelector("p.block-detail-header__published")!;
    expect(published.className).toBe("block-detail-header__published text-default-body-medium");
    const time = published.querySelector("time.block-detail-header__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(text(time)).toBe("3 March 2026");
    expect(text(published.querySelector("span.block-detail-header__detail"))).toBe("6 min read");
    const list = root.querySelector("dl.block-detail-header__meta")!;
    expect(list.classList.contains("description-list--stacked")).toBe(true);
    expect(all(list, "dt").map(text)).toEqual(["Client", "Year"]);
    const fact = list.querySelector<HTMLElement>("dd > a")!;
    expect(fact.getAttribute("href")).toBe("#ottermill");
    expect(fact.classList.contains("btn--link")).toBe(true);
    expect(fact.hasAttribute("data-block-link")).toBe(true);
    fact.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(all(list, "dd")[1]!.children).toHaveLength(0);
    expect(text(all(list, "dd")[1])).toBe("2026");
    expect(
      root.querySelector(".block-detail-header__actions > [data-slot='actions']"),
    ).not.toBeNull();
  });

  it("draws only the byline's parts it is given", () => {
    const author = { name: "Vinny Rossi" };
    const alone = render(DetailHeader, { title: "t", byline: { author } });
    expect(alone.querySelector(".block-detail-header__published")).toBeNull();
    const dated = render(DetailHeader, { title: "t", byline: { author, date: "3 March" } });
    expect(dated.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(dated.querySelector(".block-detail-header__detail")).toBeNull();
    const detailed = render(DetailHeader, { title: "t", byline: { author, detail: "6 min" } });
    expect(detailed.querySelector("time")).toBeNull();
    expect(text(detailed.querySelector(".block-detail-header__detail"))).toBe("6 min");
  });

  it("names its layout, alignment and media side, and themes a cover's text only over media", () => {
    const split = render(DetailHeader, {
      title: "t",
      layout: "split",
      mediaPosition: "start",
      align: "center",
      media: slot("media"),
    });
    expect(classes(split)).toEqual(
      expect.arrayContaining([
        "block-detail-header--split",
        "block-detail-header--media-start",
        "block-detail-header--align-center",
        "block-detail-header--has-media",
      ]),
    );
    expect(split.querySelector(".section-header--center")).not.toBeNull();
    const cover = render(DetailHeader, { title: "t", layout: "cover", media: slot("media") });
    expect(cover.classList.contains("block-detail-header--cover")).toBe(true);
    expect(cover.querySelector(".block-detail-header__body")!.getAttribute("data-theme")).toBe(
      "dark",
    );
    const bare = render(DetailHeader, { title: "t", layout: "cover" });
    expect(bare.querySelector(".block-detail-header__body")!.hasAttribute("data-theme")).toBe(
      false,
    );
    expect(bare.classList.contains("block-detail-header--has-media")).toBe(false);
    const hosted = render(DetailHeader, { title: "t", as: "header", class: "mine" });
    expect(hosted.tagName).toBe("HEADER");
    expect(hosted.classList.contains("mine")).toBe(true);
  });

  it("starts a large, boxed Timer from the time left once mounted", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2030-01-01T00:00:00Z") });
    const root = render(DetailHeader, { title: "t", countdown: { to: "2030-01-03T04:05:06Z" } });
    const countdown = root.querySelector(".block-detail-header__countdown")!;
    expect(countdown.querySelector(".block-detail-header__placeholder")).toBeNull();
    expect(classes(countdown.querySelector(":scope > .timer"))).toEqual(
      expect.arrayContaining(["timer--lg", "timer--boxed"]),
    );
    expect(timerParts(root)).toEqual(["days", "hours", "minutes", "seconds"]);
    expect(all(root, part("timer", "item")).map(text)).toEqual(["02", "04", "05", "06"]);
    const some = render(DetailHeader, {
      title: "t",
      countdown: { to: FAR, parts: ["hours", "minutes"] },
    });
    expect(timerParts(some)).toEqual(["hours", "minutes"]);
  });

  it("calls onCountdownComplete once, and draws nothing, when the end has passed", () => {
    const onCountdownComplete = vi.fn();
    const props = $state({
      title: "t",
      countdown: { to: 0 as string | number },
      onCountdownComplete,
    });
    const root = render(DetailHeader, props);
    expect(root.querySelector(".block-detail-header__countdown")).toBeNull();
    expect(onCountdownComplete).toHaveBeenCalledOnce();
    // A new callback is not a new end.
    props.onCountdownComplete = vi.fn();
    flushSync();
    expect(props.onCountdownComplete).not.toHaveBeenCalled();
    // A new end is read again.
    props.countdown = { to: FAR };
    flushSync();
    expect(timerArea(root)).not.toBeNull();
  });
});

// ── BlogPosts ───────────────────────────────────────────────────────────────

const POSTS: BlogPost[] = [
  {
    title: "Release notes",
    href: "#releases",
    excerpt: "What shipped.",
    image: { src: "/a.png", alt: "A chart", width: 800, height: 450 },
    tags: ["Product", "News"],
    author: { name: "Vinny Rossi", description: "Design lead" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  },
  { id: "plan", title: "Planning", date: "1 March 2026" },
  { title: "Search", href: "#search", detail: "2 min read" },
];

describe("BlogPosts", () => {
  it("renders a titled grid of posts, each an article one heading level down", () => {
    const root = render(BlogPosts, { title: "Latest", posts: POSTS });
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-blog-posts",
        "block-blog-posts--grid",
        "block-blog-posts--align-start",
      ]),
    );
    expectNamedByTitle(root, "Latest");
    expect(childClasses(layoutOf(root))).toEqual(["section-header", "block-grid"]);
    const list = root.querySelector("ul.block-blog-posts__list")!;
    expect(classes(list)).toEqual(
      ["block-blog-posts__list", "block-grid", "block-grid--cols-3", "block-grid--gap-md"].sort(),
    );
    const items = all(list, ":scope > li");
    expect(items.map((li) => li.className)).toEqual(Array(3).fill("block-blog-posts__item"));
    const first = items[0]!.querySelector(":scope > article")!;
    expect(first.className).toBe("block-entry block-entry--stacked block-entry--linked");
    const card = first.querySelector(":scope > .card.block-entry__card")!;
    expect(childClasses(card)).toEqual(["block-entry__media", "block-entry__body"]);
    const img = card.querySelector("img.block-entry__image")!;
    expect(
      ["src", "alt", "width", "height", "loading", "decoding"].map((n) => img.getAttribute(n)),
    ).toEqual(["/a.png", "A chart", "800", "450", "lazy", "async"]);
    // A post's tags go over its title.
    const body = card.querySelector(".block-entry__body")!;
    expect(childClasses(body)).toEqual([
      "block-entry__tags",
      "block-entry__title",
      "block-entry__text",
      "block-entry__meta",
    ]);
    const tags = all(body, "ul.block-entry__tags > li > .tag");
    expect(tags.map(text)).toEqual(["Product", "News"]);
    expect(classes(tags[0])).toEqual(expect.arrayContaining(["tag--neutral", "tag--sm"]));
    const heading = body.querySelector("h3.block-entry__title")!;
    expect(heading.className).toBe("block-entry__title text-strong-heading-small");
    const link = heading.querySelector(":scope > a")!;
    expect(link.getAttribute("href")).toBe("#releases");
    expect(classes(link)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-entry__link"]),
    );
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(text(link)).toBe("Release notes");
    expect(body.querySelector("p.block-entry__text")!.className).toBe(
      "block-entry__text text-default-body-medium",
    );
  });

  it("draws a byline's author, a machine-readable date and a detail, each only when given", () => {
    const root = render(BlogPosts, { title: "Latest", posts: POSTS });
    const [full, dated, detailed] = all(root, "article");
    const meta = full!.querySelector(".block-entry__meta")!;
    expect(childClasses(meta)).toEqual(["avatar-label", "block-entry__facts"]);
    expect(classes(meta.firstElementChild)).toEqual(
      expect.arrayContaining(["avatar-label--sm", "block-entry__author"]),
    );
    const time = meta.querySelector("time.block-entry__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(text(meta.querySelector("span.block-entry__detail"))).toBe("6 min read");
    // No `dateTime`: the date is plain text. No link: the title is too.
    expect(dated!.className).toBe("block-entry block-entry--stacked");
    expect(dated!.querySelector("a, time, img, .avatar-label, .block-entry__tags")).toBeNull();
    expect(text(dated!.querySelector("h3"))).toBe("Planning");
    expect(text(dated!.querySelector("span.block-entry__date"))).toBe("1 March 2026");
    expect(detailed!.querySelector(".block-entry__date")).toBeNull();
    expect(text(detailed!.querySelector(".block-entry__facts"))).toBe("2 min read");
    const bare = render(BlogPosts, { posts: [{ title: "Bare" }] });
    expect(bare.querySelector(".block-entry__meta")).toBeNull();
  });

  it("gives a list's posts a row each, and a featured block's first post the large card", () => {
    const list = render(BlogPosts, { title: "Latest", variant: "list", posts: POSTS });
    expect(list.classList.contains("block-blog-posts--list")).toBe(true);
    expect(list.querySelector("ul")!.className).toBe("block-blog-posts__list");
    expect(all(list, "article").every((el) => el.classList.contains("block-entry--row"))).toBe(
      true,
    );
    const featured = render(BlogPosts, {
      title: "Latest",
      variant: "featured",
      columns: 2,
      posts: POSTS,
    });
    expect(featured.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    expect(all(featured, "ul.block-blog-posts__list > li").map((li) => li.className)).toEqual([
      "block-blog-posts__item block-blog-posts__item--featured",
      "block-blog-posts__item",
      "block-blog-posts__item",
    ]);
    const [first, second] = all(featured, "article");
    expect(first!.classList.contains("block-entry--feature")).toBe(true);
    expect(first!.querySelector("h3")!.className).toBe(
      "block-entry__title text-strong-heading-medium",
    );
    expect(second!.classList.contains("block-entry--stacked")).toBe(true);
  });

  it("sets the posts' headings at the section's own level without a title", () => {
    const root = render(BlogPosts, { posts: POSTS, headingLevel: 3 });
    expectUntitled(root);
    expect(all(root, "h3.block-entry__title")).toHaveLength(3);
    const deep = render(BlogPosts, { title: "Latest", posts: POSTS, headingLevel: 6 });
    expect(all(deep, "h6.block-entry__title")).toHaveLength(3);
    const centred = render(BlogPosts, { title: "Latest", posts: POSTS, align: "center" });
    expect(centred.classList.contains("block-blog-posts--align-center")).toBe(true);
    expect(centred.querySelector(".section-header--center")).not.toBeNull();
  });

  it("shows noPosts in place of an empty list, and the footer and actions when given", () => {
    const root = render(BlogPosts, {
      title: "Latest",
      posts: [],
      noPosts: slot("noPosts"),
      footer: slot("footer"),
      actions: slot("actions"),
    });
    expect(childClasses(layoutOf(root))).toEqual([
      "section-header",
      "block-blog-posts__empty",
      "block-blog-posts__footer",
    ]);
    expect(root.querySelector(".block-blog-posts__empty > [data-slot='noPosts']")).not.toBeNull();
    expect(root.querySelector(".block-blog-posts__footer > [data-slot='footer']")).not.toBeNull();
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    const none = render(BlogPosts, { title: "Latest", posts: [] });
    expect(childClasses(layoutOf(none))).toEqual(["section-header"]);
    // With posts, `noPosts` is not drawn.
    const some = render(BlogPosts, { posts: POSTS, noPosts: slot("noPosts") });
    expect(some.querySelector(".block-blog-posts__empty")).toBeNull();
  });

  it("runs a post's onClick when its link is followed", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(BlogPosts, { posts: [{ ...POSTS[0]!, onClick }] });
    root.querySelector<HTMLElement>("a.block-entry__link")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

// ── Portfolio ───────────────────────────────────────────────────────────────

const image = (name: string) => ({ src: `/${name}.png`, alt: "", width: 800, height: 600 });
const WORK: PortfolioItem[] = [
  {
    title: "Ottermill",
    href: "#ottermill",
    description: "A new identity.",
    image: image("ottermill"),
    categories: ["brand"],
    tags: ["2026", "Identity"],
  },
  { title: "Quillworks", image: image("quillworks"), categories: ["guides", "brand"] },
  { id: "fern", title: "Fernhollow", href: "#fern", image: image("fern"), categories: ["guides"] },
];
const WORK_FILTER = { categories: CATEGORIES, allLabel: "All work" };
const projects = (root: ParentNode) => all(root, ".block-entry__title").map(text);
const portfolioStatus = (root: Element) => root.querySelector(".block-portfolio__status");

describe("Portfolio", () => {
  it("renders a titled grid of projects, the tags under each one's text", () => {
    const root = render(Portfolio, { title: "Work", items: WORK });
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-portfolio",
        "block-portfolio--grid",
        "block-portfolio--align-start",
        "block-portfolio--aspect-landscape",
      ]),
    );
    expectNamedByTitle(root, "Work");
    expect(childClasses(layoutOf(root))).toEqual(["section-header", "block-portfolio__body"]);
    // No filter: the list alone, with no tabs and no live region.
    const body = root.querySelector(".block-portfolio__body")!;
    expect(childClasses(body)).toEqual(["block-portfolio__list"]);
    expect(body.firstElementChild!.className).toBe(
      "block-portfolio__list block-portfolio__list--grid block-portfolio__list--cols-3",
    );
    expect(all(body, "ul.block-portfolio__list > li.block-portfolio__item")).toHaveLength(3);
    const first = root.querySelector("article")!;
    expect(first.className).toBe("block-entry block-entry--stacked block-entry--linked");
    expect(childClasses(first.querySelector(".block-entry__body"))).toEqual([
      "block-entry__title",
      "block-entry__text",
      "block-entry__tags",
    ]);
    expect(first.querySelector("h3 > a.block-entry__link")!.getAttribute("href")).toBe(
      "#ottermill",
    );
    expect(all(root, "article")[1]!.querySelector("a")).toBeNull();
  });

  it("names its variant, columns and aspect ratio", () => {
    const root = render(Portfolio, {
      items: WORK,
      variant: "masonry",
      columns: 2,
      aspectRatio: "square",
      align: "center",
      headingLevel: 4,
    });
    expectUntitled(root);
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-portfolio--masonry",
        "block-portfolio--aspect-square",
        "block-portfolio--align-center",
      ]),
    );
    expect(root.querySelector("ul")!.className).toBe(
      "block-portfolio__list block-portfolio__list--masonry block-portfolio__list--cols-2",
    );
    expect(all(root, "h4.block-entry__title")).toHaveLength(3);
  });

  it("puts the list in the chosen tab's panel, under a named group, with an empty live region", () => {
    const root = render(Portfolio, {
      title: "Work",
      items: WORK,
      filter: WORK_FILTER,
      noResults: slot("noResults"),
    });
    const body = root.querySelector(".block-portfolio__body")!;
    expect(childClasses(body)).toEqual(["block-portfolio__filter", "block-portfolio__status"]);
    const group = body.firstElementChild!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(group.querySelector(":scope > .tabs.block-portfolio__tabs")).not.toBeNull();
    expect(tabs(root).map(text)).toEqual(["All work", "Guides", "Field notes", "Brand"]);
    expect(selectedTab(root)).toBe("All work");
    const filled = filledPanels(root);
    expect(filled).toHaveLength(1);
    expect(filled[0]!.getAttribute("aria-labelledby")).toBe(tab(root, "all").id);
    expect(projects(root)).toEqual(["Ottermill", "Quillworks", "Fernhollow"]);
    expect(portfolioStatus(root)!.getAttribute("role")).toBe("status");
    expect(portfolioStatus(root)!.textContent).toBe("");
  });

  it("narrows to a chosen category, reports it and says how many are left", () => {
    const onCategoryChange = vi.fn();
    const root = render(Portfolio, {
      items: WORK,
      filter: WORK_FILTER,
      noResults: slot("noResults"),
      filterLabel: "Discipline",
      resultsLabel: "{count} shown",
      onCategoryChange,
    });
    expect(root.querySelector("[role='group']")!.getAttribute("aria-label")).toBe("Discipline");
    press(tab(root, "0"));
    expect(onCategoryChange).toHaveBeenLastCalledWith("guides");
    expect(projects(root)).toEqual(["Quillworks", "Fernhollow"]);
    expect(filledPanels(root)[0]!.getAttribute("aria-labelledby")).toBe(tab(root, "0").id);
    expect(portfolioStatus(root)!.textContent).toBe("2 shown");
    // The one already chosen reports nothing.
    press(tab(root, "0"));
    expect(onCategoryChange).toHaveBeenCalledOnce();
    // A category that holds nothing shows `noResults` in its panel.
    press(tab(root, "1"));
    expect(onCategoryChange).toHaveBeenLastCalledWith("field notes");
    expect(projects(root)).toEqual([]);
    expect(
      filledPanels(root)[0]!.querySelector(".block-portfolio__empty > [data-slot='noResults']"),
    ).not.toBeNull();
    expect(portfolioStatus(root)!.textContent).toBe("0 shown");
    press(tab(root, "all"));
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(projects(root)).toHaveLength(3);
  });

  it("starts at defaultCategory without announcing it, and shows all for an unknown id", () => {
    const root = render(Portfolio, {
      items: WORK,
      filter: WORK_FILTER,
      noResults: slot("noResults"),
      defaultCategory: "brand",
    });
    expect(selectedTab(root)).toBe("Brand");
    expect(projects(root)).toEqual(["Ottermill", "Quillworks"]);
    expect(portfolioStatus(root)!.textContent).toBe("");
    const unknown = render(Portfolio, {
      items: WORK,
      filter: WORK_FILTER,
      noResults: slot("noResults"),
      category: "gone",
    });
    expect(selectedTab(unknown)).toBe("All work");
    expect(projects(unknown)).toHaveLength(3);
  });

  it("narrows nothing without a filter, and shows noResults only for an empty list", () => {
    const root = render(Portfolio, { items: WORK, defaultCategory: "brand", category: "brand" });
    expect(projects(root)).toHaveLength(3);
    expect(root.querySelector("[role='status'], .tabs")).toBeNull();
    const empty = render(Portfolio, { items: [], noResults: slot("noResults") });
    expect(childClasses(empty.querySelector(".block-portfolio__body"))).toEqual([
      "block-portfolio__empty",
    ]);
    expect(
      render(Portfolio, { items: [] }).querySelector(".block-portfolio__body")!.children,
    ).toHaveLength(0);
  });
});

// ── Careers ─────────────────────────────────────────────────────────────────

const DEPARTMENTS: BlockCategoryData[] = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
  { id: "support", label: "Support" },
];
const JOBS: CareersJob[] = [
  {
    title: "Product designer",
    href: "#designer",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
    description: "Shape the builder.",
    tags: ["New"],
  },
  { title: "Frontend engineer", department: "engineering", location: "Remote" },
  { id: "infra", title: "Platform engineer", href: "#platform", department: "engineering" },
];
const jobTitles = (root: ParentNode) => all(root, ".block-careers__title").map(text);
const careersStatus = (root: Element) => root.querySelector(".block-careers__status");
const CAREERS = { jobs: JOBS, departments: DEPARTMENTS, allLabel: "All", noJobs: slot("noJobs") };

describe("Careers", () => {
  it("groups the openings by department in the chosen tab's panel, each with its count", () => {
    const root = render(Careers, { title: "Open roles", ...CAREERS });
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-careers",
        "block-careers--filter-tabs",
        "block-careers--align-start",
      ]),
    );
    expectNamedByTitle(root, "Open roles");
    expect(childClasses(layoutOf(root))).toEqual(["section-header", "block-careers__body"]);
    const body = root.querySelector(".block-careers__body")!;
    expect(childClasses(body)).toEqual(["tabs", "block-careers__status"]);
    expect(body.firstElementChild!.classList.contains("block-careers__tabs")).toBe(true);
    expect(tabs(root).map(text)).toEqual(["All", "Design", "Engineering", "Support"]);
    expect(tabs(root).map((el) => el.getAttribute("data-value"))).toEqual(["all", "0", "1", "2"]);
    expect(careersStatus(root)!.getAttribute("role")).toBe("status");
    expect(careersStatus(root)!.textContent).toBe("");
    const filled = filledPanels(root);
    expect(filled).toHaveLength(1);
    expect(filled[0]!.getAttribute("aria-labelledby")).toBe(tab(root, "all").id);
    // A department with no opening draws no group.
    const groups = all(filled[0]!, ".block-careers__groups > .block-careers__group");
    expect(groups.map((g) => text(g.querySelector("h3.block-careers__department")))).toEqual([
      "Design",
      "Engineering",
    ]);
    expect(groups[0]!.querySelector("h3")!.className).toBe(
      "block-careers__department text-strong-heading-small",
    );
    const count = groups[1]!.querySelector(".block-careers__group-header > .block-careers__count")!;
    const tag = count.querySelector(":scope > .tag")!;
    expect(tag.getAttribute("aria-hidden")).toBe("true");
    expect(classes(tag)).toEqual(expect.arrayContaining(["tag--neutral", "tag--pill", "tag--sm"]));
    expect(text(tag)).toBe("2");
    expect(text(count.querySelector(":scope > .block-careers__count-label"))).toBe("Openings: 2");
    expect(all(groups[1]!, "ul.block-careers__list > li.block-careers__job")).toHaveLength(2);
  });

  it("draws a job's title as its link over the row, with its tags, description and facts", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(Careers, {
      title: "Open roles",
      ...CAREERS,
      jobs: [{ ...JOBS[0]!, onClick }, JOBS[1]!],
    });
    const [linked, plain] = all(root, "li.block-careers__job");
    expect(linked!.className).toBe("block-careers__job block-careers__job--linked");
    expect(childClasses(linked)).toEqual(["block-careers__main", "block-careers__facts"]);
    expect(childClasses(linked!.querySelector(".block-careers__main"))).toEqual([
      "block-careers__heading",
      "block-careers__description",
    ]);
    const heading = linked!.querySelector("h4.block-careers__title")!;
    expect(heading.className).toBe("block-careers__title text-strong-body-large");
    const link = heading.querySelector<HTMLElement>(":scope > a")!;
    expect(link.getAttribute("href")).toBe("#designer");
    expect(classes(link)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-careers__link"]),
    );
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    const tags = all(linked!, ".block-careers__heading > .block-careers__tags > .tag");
    expect(tags.map(text)).toEqual(["New"]);
    expect(classes(tags[0])).toEqual(expect.arrayContaining(["tag--brand", "tag--pill"]));
    expect(all(linked!, "ul.block-careers__facts > li").map((li) => li.className)).toEqual([
      "block-careers__fact block-careers__fact--location",
      "block-careers__fact block-careers__fact--type",
    ]);
    expect(plain!.className).toBe("block-careers__job");
    expect(plain!.querySelector("a, .block-careers__tags, .block-careers__description")).toBeNull();
    expect(all(plain!, "ul.block-careers__facts > li").map(text)).toEqual(["Remote"]);
    const bare = render(Careers, { ...CAREERS, jobs: [JOBS[2]!] });
    expect(bare.querySelector(".block-careers__facts")).toBeNull();
  });

  it("heads the unlisted jobs with otherLabel, or with nothing, and steps the heading levels", () => {
    const jobs = [...JOBS, { title: "Writer", department: "words" }];
    const root = render(Careers, { title: "Open roles", ...CAREERS, jobs, otherLabel: "Other" });
    const groups = all(root, ".block-careers__group");
    expect(text(groups[2]!.querySelector("h3"))).toBe("Other");
    expect(text(groups[2]!.querySelector(".block-careers__count-label"))).toBe("Openings: 1");
    expect(groups[2]!.querySelector("h4.block-careers__title")).not.toBeNull();
    // No label: no header, and its jobs take the group's level.
    const unheaded = render(Careers, { title: "Open roles", ...CAREERS, jobs });
    const last = all(unheaded, ".block-careers__group")[2]!;
    expect(childClasses(last)).toEqual(["block-careers__list"]);
    expect(text(last.querySelector("h3.block-careers__title"))).toBe("Writer");
    // Without a title the groups take the section's level.
    const untitled = render(Careers, {
      ...CAREERS,
      headingLevel: 3,
      openingsLabel: "{count} open",
    });
    expectUntitled(untitled);
    expect(untitled.querySelector("h3.block-careers__department")).not.toBeNull();
    expect(untitled.querySelector("h4.block-careers__title")).not.toBeNull();
    expect(text(untitled.querySelector(".block-careers__count-label"))).toBe("1 open");
    const deep = render(Careers, { title: "t", ...CAREERS, headingLevel: 5 });
    expect(deep.querySelector("h6.block-careers__department")).not.toBeNull();
    expect(deep.querySelector("h6.block-careers__title")).not.toBeNull();
  });

  it("narrows to a chosen department, reports it and says how many openings are left", () => {
    const onDepartmentChange = vi.fn();
    const root = render(Careers, {
      ...CAREERS,
      resultsLabel: "{count} roles",
      onDepartmentChange,
    });
    press(tab(root, "1"));
    expect(onDepartmentChange).toHaveBeenLastCalledWith("engineering");
    expect(jobTitles(root)).toEqual(["Frontend engineer", "Platform engineer"]);
    expect(filledPanels(root)[0]!.getAttribute("aria-labelledby")).toBe(tab(root, "1").id);
    expect(careersStatus(root)!.textContent).toBe("2 roles");
    press(tab(root, "1"));
    expect(onDepartmentChange).toHaveBeenCalledOnce();
    // A department with no opening shows `noJobs` in its panel.
    press(tab(root, "2"));
    expect(onDepartmentChange).toHaveBeenLastCalledWith("support");
    expect(
      filledPanels(root)[0]!.querySelector(".block-careers__empty > [data-slot='noJobs']"),
    ).not.toBeNull();
    expect(careersStatus(root)!.textContent).toBe("0 roles");
    press(tab(root, "all"));
    expect(onDepartmentChange).toHaveBeenLastCalledWith(null);
    expect(jobTitles(root)).toHaveLength(3);
  });

  it("starts at defaultDepartment without announcing it, and shows all for an unknown id", () => {
    const root = render(Careers, { ...CAREERS, defaultDepartment: "design" });
    expect(selectedTab(root)).toBe("Design");
    expect(jobTitles(root)).toEqual(["Product designer"]);
    expect(careersStatus(root)!.textContent).toBe("");
    const unknown = render(Careers, { ...CAREERS, department: "gone" });
    expect(selectedTab(unknown)).toBe("All");
    expect(jobTitles(unknown)).toHaveLength(3);
  });

  it("draws a Select labelled by filterLabel, with the openings under the live region", async () => {
    const root = render(Careers, {
      ...CAREERS,
      filter: "select",
      defaultDepartment: "engineering",
    });
    await settle();
    expect(root.classList.contains("block-careers--filter-select")).toBe(true);
    const body = root.querySelector(".block-careers__body")!;
    expect(childClasses(body)).toEqual([
      "block-careers__controls",
      "block-careers__status",
      "block-careers__groups",
    ]);
    const filter = body.querySelector(".block-careers__controls > .block-careers__filter")!;
    expect(text(filter.querySelector(".field__label"))).toBe("Department");
    expect(text(filter.querySelector(part("select", "trigger")))).toBe("Engineering");
    expect(root.querySelector(".tabs")).toBeNull();
    expect(jobTitles(root)).toEqual(["Frontend engineer", "Platform engineer"]);
    const labelled = render(Careers, { ...CAREERS, filter: "select", filterLabel: "Team" });
    expect(text(labelled.querySelector(".field__label"))).toBe("Team");
  });

  it("draws no filter when told to, or when there is nothing to narrow", () => {
    const none = render(Careers, { ...CAREERS, filter: "none", department: "design" });
    expect(none.classList.contains("block-careers--filter-none")).toBe(true);
    expect(childClasses(none.querySelector(".block-careers__body"))).toEqual([
      "block-careers__groups",
    ]);
    // `department` narrows nothing without a filter.
    expect(jobTitles(none)).toHaveLength(3);
    const unlisted = render(Careers, { ...CAREERS, departments: [] });
    expect(unlisted.classList.contains("block-careers--filter-none")).toBe(true);
    expect(unlisted.querySelector(".tabs, [role='status']")).toBeNull();
    const empty = render(Careers, { ...CAREERS, jobs: [] });
    expect(empty.classList.contains("block-careers--filter-none")).toBe(true);
    expect(childClasses(empty.querySelector(".block-careers__body"))).toEqual([
      "block-careers__empty",
    ]);
    expect(empty.querySelector(".block-careers__empty > [data-slot='noJobs']")).not.toBeNull();
  });

  it("draws the footer and the actions when given, and centres", () => {
    const root = render(Careers, {
      title: "Open roles",
      ...CAREERS,
      align: "center",
      footer: slot("footer"),
      actions: slot("actions"),
    });
    expect(root.classList.contains("block-careers--align-center")).toBe(true);
    expect(childClasses(layoutOf(root))).toEqual([
      "section-header",
      "block-careers__body",
      "block-careers__footer",
    ]);
    expect(root.querySelector(".block-careers__footer > [data-slot='footer']")).not.toBeNull();
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    expect(render(Careers, CAREERS).querySelector(".block-careers__footer")).toBeNull();
  });
});

// ── Events ──────────────────────────────────────────────────────────────────

const EVENTS: EventItem[] = [
  {
    title: "Office hours",
    href: "#hours",
    day: "14",
    month: "Mar",
    date: "14 March 2026, 18:00",
    dateTime: "2026-03-14T18:00",
    location: "Online",
    description: "Bring a question.",
    tags: ["Workshop"],
    image: { src: "/hours.png", alt: "A desk", width: 800, height: 450 },
    action: { label: "Register", href: "#register" },
  },
  { id: "meetup", title: "Meetup", day: "2", month: "Apr", date: "2 April 2026" },
];

describe("Events", () => {
  it("renders a titled list of events, a row each beside its date block", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(Events, {
      title: "Coming up",
      events: [{ ...EVENTS[0]!, onClick }, EVENTS[1]!],
    });
    expect(classes(root)).toEqual(
      expect.arrayContaining(["block-events", "block-events--list", "block-events--align-start"]),
    );
    expectNamedByTitle(root, "Coming up");
    const list = root.querySelector("ul")!;
    expect(list.className).toBe("block-events__list");
    expect(all(list, ":scope > li").map((li) => li.className)).toEqual(
      Array(2).fill("block-events__item"),
    );
    const [first, second] = all(root, "li > article");
    expect(first!.className).toBe("block-event block-event--linked");
    // A list ignores the image.
    expect(childClasses(first)).toEqual([
      "block-event__date",
      "block-event__body",
      "block-event__action",
    ]);
    expect(root.querySelector("img, .card")).toBeNull();
    const date = first!.querySelector(".block-event__date")!;
    expect(date.getAttribute("aria-hidden")).toBe("true");
    expect(all(date, "span").map((el) => el.className)).toEqual([
      "block-event__day text-strong-heading-small",
      "block-event__month text-emphasis-body-small",
    ]);
    expect(text(date)).toBe("14 Mar");
    const body = first!.querySelector(".block-event__body")!;
    expect(childClasses(body)).toEqual([
      "block-event__title",
      "block-event__tags",
      "block-event__facts",
      "block-event__description",
    ]);
    const link = body.querySelector<HTMLElement>("h3.block-event__title > a")!;
    expect(link.getAttribute("href")).toBe("#hours");
    expect(classes(link)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-event__link"]),
    );
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(classes(body.querySelector(".block-event__tags > .tag"))).toEqual(
      expect.arrayContaining(["tag--neutral", "tag--pill", "tag--sm"]),
    );
    const time = body.querySelector(".block-event__fact--date > time")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-14T18:00");
    expect(text(time)).toBe("14 March 2026, 18:00");
    expect(text(body.querySelector(".block-event__fact--location"))).toBe("Online");
    // The action stays a button of its own.
    const action = first!.querySelector(".block-event__action > a")!;
    expect(action.getAttribute("href")).toBe("#register");
    expect(classes(action)).toEqual(expect.arrayContaining(["btn--secondary", "btn--sm"]));
    expect(second!.className).toBe("block-event");
    expect(childClasses(second)).toEqual(["block-event__date", "block-event__body"]);
    expect(childClasses(second!.querySelector(".block-event__body"))).toEqual([
      "block-event__title",
      "block-event__facts",
    ]);
    expect(second!.querySelector("a")).toBeNull();
    expect(second!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(all(second!, ".block-event__fact")).toHaveLength(1);
  });

  it("puts each event in a Card in a grid, its date block over its picture", () => {
    const root = render(Events, { title: "Coming up", variant: "cards", events: EVENTS });
    expect(root.classList.contains("block-events--cards")).toBe(true);
    expect(classes(root.querySelector("ul"))).toEqual(
      ["block-events__list", "block-grid", "block-grid--cols-3", "block-grid--gap-md"].sort(),
    );
    const [first, second] = all(root, "article");
    expect(childClasses(first)).toEqual(["card"]);
    const card = first!.querySelector(":scope > .card.block-event__card")!;
    expect(childClasses(card)).toEqual([
      "block-event__media",
      "block-event__body",
      "block-event__action",
    ]);
    const media = card.querySelector(".block-event__media")!;
    expect(media.className).toBe("block-event__media block-event__media--image");
    expect(childClasses(media)).toEqual(["block-event__image", "block-event__date"]);
    const img = media.querySelector("img")!;
    expect(
      ["src", "alt", "width", "height", "loading", "decoding"].map((n) => img.getAttribute(n)),
    ).toEqual(["/hours.png", "A desk", "800", "450", "lazy", "async"]);
    // No picture: the wrapper stays, for the date block.
    const bare = second!.querySelector(".block-event__media")!;
    expect(bare.className).toBe("block-event__media");
    expect(childClasses(bare)).toEqual(["block-event__date"]);
    expect(
      render(Events, { variant: "cards", columns: 2, events: EVENTS })
        .querySelector("ul")!
        .classList.contains("block-grid--cols-2"),
    ).toBe(true);
  });

  it("shows noEvents in place of an empty list, the footer and actions, and steps its headings", () => {
    const root = render(Events, {
      title: "Coming up",
      events: [],
      align: "center",
      noEvents: slot("noEvents"),
      footer: slot("footer"),
      actions: slot("actions"),
    });
    expect(root.classList.contains("block-events--align-center")).toBe(true);
    expect(childClasses(layoutOf(root))).toEqual([
      "section-header",
      "block-events__empty",
      "block-events__footer",
    ]);
    expect(root.querySelector(".block-events__empty > [data-slot='noEvents']")).not.toBeNull();
    expect(root.querySelector(".block-events__footer > [data-slot='footer']")).not.toBeNull();
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    expect(childClasses(layoutOf(render(Events, { title: "t", events: [] })))).toEqual([
      "section-header",
    ]);
    const untitled = render(Events, {
      events: EVENTS,
      headingLevel: 4,
      noEvents: slot("noEvents"),
    });
    expectUntitled(untitled);
    expect(untitled.querySelector(".block-events__empty")).toBeNull();
    expect(all(untitled, "h4.block-event__title")).toHaveLength(2);
  });
});

// ── Changelog ───────────────────────────────────────────────────────────────

type Release = ChangelogRelease & { content?: string };
const RELEASES: Release[] = [
  {
    version: "6.4.0",
    date: "3 March 2026",
    dateTime: "2026-03-03",
    title: "Charts in every library",
    summary: "Forty-four chart types.",
    badge: "Latest",
    content: "Upgrade notes",
    changes: [
      { type: "fixed", text: "Tabs keep their indicator." },
      { type: "added", text: "Radar chart.", href: "#136" },
      { text: "Housekeeping." },
      { type: "added", text: "Funnel chart." },
    ],
  },
  { id: "six-three", version: "6.3.0", date: "9 February 2026" },
];

describe("Changelog", () => {
  it("renders a titled list of releases, each an article its version links to", () => {
    const root = render(Changelog<Release>, {
      title: "Changelog",
      releases: RELEASES,
      itemContent: createRawSnippet<[Release, number]>((release, index) => ({
        render: () => `<i data-index="${index()}">${release().content}</i>`,
      })),
    });
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "block-changelog",
        "block-changelog--rail",
        "block-changelog--align-start",
      ]),
    );
    expectNamedByTitle(root, "Changelog");
    expect(childClasses(layoutOf(root))).toEqual(["section-header", "block-changelog__list"]);
    const items = all(root, "ol.block-changelog__list > li.block-changelog__item");
    expect(items).toHaveLength(2);
    const first = items[0]!.querySelector(":scope > article.block-changelog__release")!;
    expect(first.id).toBe("6.4.0");
    expect(childClasses(first)).toEqual(["block-changelog__meta", "block-changelog__body"]);
    const meta = first.querySelector(".block-changelog__meta")!;
    expect(childClasses(meta)).toEqual([
      "block-changelog__version",
      "tag",
      "block-changelog__date",
    ]);
    const version = meta.querySelector("h3")!;
    expect(version.className).toBe("block-changelog__version text-strong-heading-small");
    const anchor = version.querySelector(":scope > a.block-changelog__anchor")!;
    expect(anchor.getAttribute("href")).toBe("#6.4.0");
    expect(text(anchor)).toBe("6.4.0");
    expect(classes(meta.querySelector(".tag"))).toEqual(
      expect.arrayContaining(["block-changelog__badge", "tag--brand", "tag--sm"]),
    );
    const time = meta.querySelector("time")!;
    expect(time.className).toBe("block-changelog__date text-default-body-small");
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    const body = first.querySelector(".block-changelog__body")!;
    expect(childClasses(body)).toEqual([
      "block-changelog__title",
      "block-changelog__summary",
      "block-changelog__content",
      "block-changelog__groups",
    ]);
    expect(body.querySelector("p.block-changelog__title")!.className).toBe(
      "block-changelog__title text-strong-body-large",
    );
    expect(body.querySelector(".block-changelog__content > i")!.getAttribute("data-index")).toBe(
      "0",
    );
    expect(text(body.querySelector(".block-changelog__content"))).toBe("Upgrade notes");
    // A release with nothing but its version and date: its own id, an empty body.
    const second = items[1]!.querySelector("article")!;
    expect(second.id).toBe("six-three");
    expect(second.querySelector("a")!.getAttribute("href")).toBe("#six-three");
    expect(second.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(second.querySelector(".tag")).toBeNull();
    expect(second.querySelector(".block-changelog__body")!.children).toHaveLength(0);
  });

  it("gathers a release's changes by kind, in the vocabulary's order, under a Tag each", () => {
    const root = render(Changelog<Release>, { title: "Changelog", releases: RELEASES });
    // No `itemContent`: no content wrapper, though the release has some.
    expect(root.querySelector(".block-changelog__content")).toBeNull();
    const groups = all(root, "ul.block-changelog__groups > li.block-changelog__group");
    expect(groups.map((g) => text(g.querySelector(":scope > .tag.block-changelog__kind")))).toEqual(
      ["Added", "Fixed", ""],
    );
    expect(groups[0]!.querySelector(".tag")!.classList.contains("tag--success")).toBe(true);
    expect(groups[1]!.querySelector(".tag")!.classList.contains("tag--neutral")).toBe(true);
    expect(groups[2]!.querySelector(".tag")).toBeNull();
    const added = groups[0]!.querySelector(":scope > ul")!;
    expect(added.className).toBe("block-changelog__changes text-default-body-medium");
    expect(all(added, ":scope > li.block-changelog__change").map(text)).toEqual([
      "Radar chart.",
      "Funnel chart.",
    ]);
    const change = added.firstElementChild!;
    expect(childClasses(change)).toEqual([
      "block-changelog__change-text",
      "text-default-body-medium",
    ]);
    // The change's link: an icon, named for the change.
    const link = change.querySelector(":scope > a")!;
    expect(link.getAttribute("href")).toBe("#136");
    expect(link.getAttribute("aria-label")).toBe("View change: Radar chart.");
    expect(classes(link)).toEqual(
      expect.arrayContaining([
        "btn--ghost",
        "btn--sm",
        "btn--icon-only",
        "block-changelog__change-link",
      ]),
    );
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(text(link)).toBe("");
    expect(added.lastElementChild!.querySelector("a")).toBeNull();
  });

  it("keeps the given order with a Tag a line when not grouped, and takes its own labels", () => {
    const root = render(Changelog<Release>, {
      releases: RELEASES,
      groupChanges: false,
      changeLabels: { added: "New" },
      changeLinkLabel: "See",
      variant: "list",
      align: "center",
      headingLevel: 3,
    });
    expectUntitled(root);
    expect(classes(root)).toEqual(
      expect.arrayContaining(["block-changelog--list", "block-changelog--align-center"]),
    );
    expect(root.querySelector("h3.block-changelog__version")).not.toBeNull();
    expect(root.querySelector(".block-changelog__groups")).toBeNull();
    const list = root.querySelector("ul.block-changelog__changes")!;
    expect(list.className).toBe(
      "block-changelog__changes block-changelog__changes--flat text-default-body-medium",
    );
    const lines = all(list, ":scope > li.block-changelog__change");
    expect(lines.map((li) => text(li.querySelector(":scope > .block-changelog__kind")))).toEqual([
      "Fixed",
      "New",
      "",
      "New",
    ]);
    expect(
      lines.map((li) => text(li.querySelector(":scope > span.block-changelog__change-main"))),
    ).toEqual(["Tabs keep their indicator.", "Radar chart.", "Housekeeping.", "Funnel chart."]);
    expect(lines[2]!.querySelector(".tag")).toBeNull();
    expect(
      lines[1]!.querySelector(".block-changelog__change-main > a")!.getAttribute("aria-label"),
    ).toBe("See: Radar chart.");
  });

  it("draws an empty list, the footer and the actions", () => {
    const root = render(Changelog, {
      title: "Changelog",
      releases: [],
      footer: slot("footer"),
      actions: slot("actions"),
    });
    expect(childClasses(layoutOf(root))).toEqual([
      "section-header",
      "block-changelog__list",
      "block-changelog__footer",
    ]);
    expect(root.querySelector("ol")!.children).toHaveLength(0);
    expect(root.querySelector(".block-changelog__footer > [data-slot='footer']")).not.toBeNull();
    expect(root.querySelector(".section-header__actions > [data-slot='actions']")).not.toBeNull();
    const hosted = render(Changelog, { releases: [], as: "article", class: "mine" });
    expect(hosted.tagName).toBe("ARTICLE");
    expect(hosted.classList.contains("mine")).toBe(true);
    expect(hosted.querySelector(".block-changelog__footer")).toBeNull();
  });
});

// ── LinkPage ────────────────────────────────────────────────────────────────

const LINKS: LinkPageItem[] = [
  { label: "Read the docs", href: "#docs", featured: true },
  { label: "Theme Builder", href: "#builder", description: "Pick a colour", icon: StubIcon },
  { id: "new", label: "What's new", href: "#changelog" },
];
const SOCIALS: LinkPageSocial[] = [
  { label: "Email", href: "#email", icon: StubIcon },
  { label: "Newsletter", href: "#newsletter" },
];

describe("LinkPage", () => {
  it("renders a page: the avatar, the name as its heading, then the links in a landmark", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(LinkPage, {
      name: "Vinny Rossi",
      description: "Design lead",
      links: [{ ...LINKS[0]!, onClick }, LINKS[1]!, LINKS[2]!],
    });
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe(
      "block-link-page block-link-page--tone-default block-link-page--fill",
    );
    expect(root.hasAttribute("data-tone")).toBe(false);
    const inner = root.querySelector(":scope > .block-link-page__inner")!;
    expect(childClasses(inner)).toEqual(["block-link-page__header", "block-link-page__nav"]);
    const header = inner.querySelector(":scope > header")!;
    expect(childClasses(header)).toEqual([
      "avatar",
      "block-link-page__name",
      "block-link-page__description",
    ]);
    const avatar = header.querySelector(".avatar")!;
    expect(classes(avatar)).toEqual(
      expect.arrayContaining(["avatar--xl", "block-link-page__avatar"]),
    );
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(text(avatar)).toBe("VR");
    expect(header.querySelector("h1")!.className).toBe(
      "block-link-page__name text-strong-heading-medium",
    );
    expect(text(header.querySelector("h1"))).toBe("Vinny Rossi");
    expect(header.querySelector("p")!.className).toBe(
      "block-link-page__description text-default-body-medium",
    );
    const nav = inner.querySelector(":scope > nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Links");
    const links = all(nav, "ul.block-link-page__links > li.block-link-page__item > a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#docs", "#builder", "#changelog"]);
    // The featured link is the primary button; the rest are secondary.
    expect(links.map((a) => a.classList.contains("btn--primary"))).toEqual([true, false, false]);
    expect(links.map((a) => a.classList.contains("btn--secondary"))).toEqual([false, true, true]);
    for (const link of links) {
      expect(classes(link)).toEqual(expect.arrayContaining(["btn--lg", "block-link-page__link"]));
      expect(link.classList.contains("btn--icon-only")).toBe(false);
      expect(link.hasAttribute("data-block-link")).toBe(true);
    }
    expect(childClasses(links[0])).toEqual(["block-link-page__text"]);
    expect(childClasses(links[0]!.firstElementChild)).toEqual(["block-link-page__label"]);
    // An icon goes before the text, and a description under the label.
    expect(childClasses(links[1])).toEqual(["icon", "block-link-page__text"]);
    expect(links[1]!.querySelector(".icon [data-stub-icon]")).not.toBeNull();
    expect(
      links[1]!.querySelector(".block-link-page__text > span.block-link-page__detail")!.className,
    ).toBe("block-link-page__detail text-default-body-small");
    expect(text(links[1])).toBe("Theme Builder Pick a colour");
    (links[0] as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("draws the socials as icons named by their labels, or as text links without one", () => {
    const root = render(LinkPage, {
      name: "Vinny Rossi",
      links: LINKS,
      socials: SOCIALS,
      socialsLabel: "Elsewhere",
      linksLabel: "Pages",
      footer: slot("footer"),
    });
    expect(childClasses(root.firstElementChild)).toEqual([
      "block-link-page__header",
      "block-link-page__nav",
      "block-link-page__socials",
      "block-link-page__footer",
    ]);
    expect(root.querySelector("nav")!.getAttribute("aria-label")).toBe("Pages");
    const list = root.querySelector("ul.block-link-page__socials")!;
    expect(list.getAttribute("aria-label")).toBe("Elsewhere");
    const [icon, plain] = all(list, ":scope > li > a");
    expect(icon!.getAttribute("aria-label")).toBe("Email");
    expect(classes(icon)).toEqual(
      expect.arrayContaining(["btn--ghost", "btn--md", "btn--icon-only"]),
    );
    expect(text(icon)).toBe("");
    expect(icon!.querySelector("[data-stub-icon]")).not.toBeNull();
    expect(plain!.hasAttribute("aria-label")).toBe(false);
    expect(plain!.classList.contains("btn--link-neutral")).toBe(true);
    expect(text(plain)).toBe("Newsletter");
    const footer = root.querySelector(".block-link-page__footer")!;
    expect(footer.className).toBe("block-link-page__footer text-default-body-small");
    expect(footer.querySelector("[data-slot='footer']")).not.toBeNull();
    expect(
      render(LinkPage, { name: "Vinny Rossi", links: LINKS }).querySelector(
        "ul.block-link-page__socials",
      ),
    ).toBeNull();
    expect(
      render(LinkPage, { name: "R", links: LINKS, socials: SOCIALS })
        .querySelector("ul.block-link-page__socials")!
        .getAttribute("aria-label"),
    ).toBe("Social profiles");
  });

  it("draws no landmark without links, and no list for no socials", () => {
    const root = render(LinkPage, { name: "Vinny Rossi", links: [], socials: [] });
    expect(childClasses(root.firstElementChild)).toEqual(["block-link-page__header"]);
    expect(childClasses(root.querySelector("header"))).toEqual(["avatar", "block-link-page__name"]);
  });

  it("takes a tone, a host element, a heading level and a class, and need not fill", () => {
    const root = render(LinkPage, {
      name: "Vinny Rossi",
      links: LINKS,
      tone: "inverse",
      fill: false,
      as: "main",
      headingLevel: 2,
      class: "mine",
      id: "page",
      "data-tone": "theirs",
    } as never);
    expect(root.tagName).toBe("MAIN");
    expect(root.id).toBe("page");
    expect(root.className).toBe("block-link-page block-link-page--tone-inverse mine");
    // The block's own tone wins over a caller's attribute.
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.querySelector("h2.block-link-page__name")).not.toBeNull();
    for (const tone of ["subtle", "none"] as const) {
      const toned = render(LinkPage, { name: "R", links: [], tone });
      expect(toned.classList.contains(`block-link-page--tone-${tone}`)).toBe(true);
      expect(toned.hasAttribute("data-tone")).toBe(false);
    }
  });
});

// ── PageLoader ──────────────────────────────────────────────────────────────

const indicator = (root: ParentNode | null | undefined) =>
  root?.querySelector(".block-page-loader__indicator") ?? null;

describe("PageLoader", () => {
  it("renders a spinner in a status named Loading", () => {
    const root = render(PageLoader, {});
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--active",
    );
    expect(childClasses(root)).toEqual(["block-page-loader__indicator"]);
    const status = indicator(root)!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-label")).toBe("Loading");
    expect(childClasses(status)).toEqual(["spinner"]);
    const spinner = status.firstElementChild!;
    expect(spinner.classList.contains("spinner--xl")).toBe(true);
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(spinner.hasAttribute("role")).toBe(false);
  });

  it("names the status by its label, or shows the label as the status's text", () => {
    const named = render(PageLoader, { label: "Loading posts" });
    expect(indicator(named)!.getAttribute("aria-label")).toBe("Loading posts");
    expect(named.querySelector(".block-page-loader__label")).toBeNull();
    const shown = render(PageLoader, { label: "Loading posts", showLabel: true });
    expect(indicator(shown)!.hasAttribute("aria-label")).toBe(false);
    const label = shown.querySelector("span.block-page-loader__label")!;
    expect(label.className).toBe("block-page-loader__label text-default-body-medium");
    expect(text(label)).toBe("Loading posts");
    expect(label.previousElementSibling!.classList.contains("spinner")).toBe(true);
  });

  it("draws a bar as an indeterminate Progress, which shows no label", () => {
    const root = render(PageLoader, { variant: "bar", label: "Loading posts", showLabel: true });
    expect(root.classList.contains("block-page-loader--bar")).toBe(true);
    const status = indicator(root)!;
    expect(status.getAttribute("aria-label")).toBe("Loading posts");
    expect(childClasses(status)).toEqual(["block-page-loader__bar"]);
    const bar = status.firstElementChild!;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    expect(bar.querySelector(":scope > .progress.progress--sm")).not.toBeNull();
    expect(root.querySelector(".spinner, .block-page-loader__label")).toBeNull();
  });

  it("renders nothing when not loading, unless it wraps children", () => {
    render(PageLoader, { loading: false });
    expect(target!.querySelector("*")).toBeNull();
    const root = render(PageLoader, { loading: false, children: slot("children") });
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    expect(childClasses(root)).toEqual(["block-page-loader__content"]);
    const content = root.firstElementChild!;
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(isInert(content)).toBe(false);
    expect(content.querySelector("[data-slot='children']")).not.toBeNull();
  });

  it("lies over its children while loading, marking them busy and inert, and keeps them mounted", () => {
    const props = $state({ loading: true, children: slot("children") });
    const root = render(PageLoader, props);
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping block-page-loader--active",
    );
    expect(childClasses(root)).toEqual([
      "block-page-loader__content",
      "block-page-loader__indicator",
    ]);
    const content = root.firstElementChild!;
    const child = content.querySelector("[data-slot='children']")!;
    expect(content.getAttribute("aria-busy")).toBe("true");
    expect(isInert(content)).toBe(true);
    props.loading = false;
    flushSync();
    expect(indicator(root)).toBeNull();
    expect(root.classList.contains("block-page-loader--active")).toBe(false);
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(isInert(content)).toBe(false);
    // The same element, in the same place.
    expect(root.querySelector("[data-slot='children']")).toBe(child);
  });

  it("fills the window, takes a host element, a class and attributes", () => {
    const root = render(PageLoader, { fill: true, as: "main", class: "mine", id: "loader" });
    expect(root.tagName).toBe("MAIN");
    expect(root.id).toBe("loader");
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--fill block-page-loader--active mine",
    );
  });

  it("shows nothing until its delay has passed, then everything together", () => {
    vi.useFakeTimers();
    const root = render(PageLoader, { delay: 200, children: slot("children") });
    const content = root.firstElementChild!;
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    expect(indicator(root)).toBeNull();
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(isInert(content)).toBe(false);
    vi.advanceTimersByTime(199);
    flushSync();
    expect(indicator(root)).toBeNull();
    vi.advanceTimersByTime(1);
    flushSync();
    expect(indicator(root)).not.toBeNull();
    expect(root.classList.contains("block-page-loader--active")).toBe(true);
    expect(content.getAttribute("aria-busy")).toBe("true");
    expect(isInert(content)).toBe(true);
    // On its own, a delayed loader is its empty wrapper first.
    const alone = render(PageLoader, { delay: 200 });
    expect(alone.className).toBe("block-page-loader block-page-loader--spinner");
    expect(alone.children).toHaveLength(0);
  });

  it("waits out its delay when given as a spread that keeps changing (#379)", () => {
    // Every change to a spread reaches every prop, and the wait used to start
    // again on each one, so a page that updated faster than the delay never
    // showed the loader.
    vi.useFakeTimers();
    render(PageLoaderSpread, { delay: 400, every: 90 });
    const root = () => target!.firstElementChild as HTMLElement;
    for (let elapsed = 90; elapsed <= 360; elapsed += 90) {
      vi.advanceTimersByTime(90);
      flushSync();
      expect(root().getAttribute("data-tick")).toBe(String(elapsed / 90));
      expect(indicator(root())).toBeNull();
    }
    vi.advanceTimersByTime(90);
    flushSync();
    expect(indicator(root())).not.toBeNull();
    expect(root().classList.contains("block-page-loader--active")).toBe(true);
  });

  it("never shows for a load that ends inside its delay, and waits again for the next", () => {
    vi.useFakeTimers();
    const props = $state({ loading: true, delay: 200, children: slot("children") });
    const root = render(PageLoader, props);
    vi.advanceTimersByTime(150);
    props.loading = false;
    flushSync();
    vi.advanceTimersByTime(500);
    flushSync();
    expect(indicator(root)).toBeNull();
    // A new load waits its own delay.
    props.loading = true;
    flushSync();
    vi.advanceTimersByTime(199);
    flushSync();
    expect(indicator(root)).toBeNull();
    vi.advanceTimersByTime(1);
    flushSync();
    expect(indicator(root)).not.toBeNull();
    // A changed delay hides it and waits again.
    props.delay = 300;
    flushSync();
    expect(indicator(root)).toBeNull();
    vi.advanceTimersByTime(300);
    flushSync();
    expect(indicator(root)).not.toBeNull();
    // No delay: at once.
    props.delay = 0;
    flushSync();
    expect(indicator(root)).not.toBeNull();
  });

  it("calls its wait off when it is destroyed", () => {
    vi.useFakeTimers();
    render(PageLoader, { delay: 200 });
    expect(vi.getTimerCount()).toBe(1);
    unmount(app!);
    app = undefined;
    expect(vi.getTimerCount()).toBe(0);
  });
});

// ── The link override ───────────────────────────────────────────────────────

describe("the link override", () => {
  it("renders crumbs, facts, titles, actions, change links and page links through the block's `link` snippet", async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ContentLinkOverride, {
      target,
      props: {
        crumbs: [{ ...CRUMBS[0]!, onClick }, { label: "Drafts" }, CRUMBS[2]!],
        meta: META,
        posts: POSTS,
        items: WORK,
        jobs: JOBS,
        departments: DEPARTMENTS,
        events: EVENTS,
        releases: RELEASES,
        links: LINKS,
        socials: SOCIALS,
      },
    });
    await settle();
    const routed = (selector: string) =>
      all(target!, selector).map((a) => {
        expect(a.hasAttribute("data-router")).toBe(true);
        return a.getAttribute("href");
      });
    // DetailHeader: a linked crumb is the caller's element with the crumb's
    // class and click, and nothing of a Button's. An unlinked crumb and the
    // current page stay text.
    expect(routed(".breadcrumb a")).toEqual(["#routed-home"]);
    const crumb = target.querySelector<HTMLElement>(".breadcrumb__item > a")!;
    expect(crumb.className).toBe("breadcrumb__link");
    expect(crumb.hasAttribute("data-block-link")).toBe(false);
    expect(text(crumb)).toBe("Home");
    crumb.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(all(target, ".breadcrumb__current").map(text)).toEqual(["Drafts", "Laying out"]);
    // Its linked fact is a Button's link.
    expect(routed("dl.block-detail-header__meta a")).toEqual(["#routed-ottermill"]);
    const fact = target.querySelector("dl.block-detail-header__meta a")!;
    expect(fact.classList.contains("btn--link")).toBe(true);
    expect(fact.hasAttribute("data-block-link")).toBe(true);
    // BlogPosts and Portfolio: the entry card's title.
    expect(routed(".block-blog-posts a.block-entry__link")).toEqual([
      "#routed-releases",
      "#routed-search",
    ]);
    expect(text(target.querySelector(".block-blog-posts a.block-entry__link"))).toBe(
      "Release notes",
    );
    expect(routed(".block-portfolio a.block-entry__link")).toEqual([
      "#routed-ottermill",
      "#routed-fern",
    ]);
    // Careers: a job's title.
    expect(routed(".block-careers a.block-careers__link")).toEqual([
      "#routed-designer",
      "#routed-platform",
    ]);
    // Events: the title and the action.
    expect(routed(".block-events a.block-event__link")).toEqual(["#routed-hours"]);
    expect(routed(".block-events .block-event__action > a")).toEqual(["#routed-register"]);
    expect(
      target
        .querySelector(".block-events .block-event__action > a")!
        .classList.contains("btn--secondary"),
    ).toBe(true);
    // Changelog: a change's icon link keeps its name and its square.
    expect(routed(".block-changelog a.block-changelog__change-link")).toEqual(["#routed-136"]);
    const change = target.querySelector(".block-changelog a.block-changelog__change-link")!;
    expect(change.getAttribute("aria-label")).toBe("View change: Radar chart.");
    expect(change.classList.contains("btn--icon-only")).toBe(true);
    // The version's anchor is the block's own, never the caller's.
    expect(target.querySelector("a.block-changelog__anchor")!.hasAttribute("data-router")).toBe(
      false,
    );
    // LinkPage: a stacked link keeps its icon and its text; a social its icon and name.
    expect(routed(".block-link-page__links a")).toEqual([
      "#routed-docs",
      "#routed-builder",
      "#routed-changelog",
    ]);
    const stacked = all(target, ".block-link-page__links a")[1]!;
    expect(childClasses(stacked)).toEqual(["icon", "block-link-page__text"]);
    expect(stacked.classList.contains("block-link-page__link")).toBe(true);
    expect(routed(".block-link-page__socials a")).toEqual(["#routed-email", "#routed-newsletter"]);
    const social = target.querySelector(".block-link-page__socials a")!;
    expect(social.getAttribute("aria-label")).toBe("Email");
    expect(social.classList.contains("btn--icon-only")).toBe(true);
  });
});

// ── Bindings ────────────────────────────────────────────────────────────────

describe("bindings", () => {
  it("binds CollectionHeader's category and query, Portfolio's category and Careers' department", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ContentBound, {
      target,
      props: { categories: CATEGORIES, items: WORK, jobs: JOBS, departments: DEPARTMENTS },
    });
    await settle();
    const bound = (name: string) => target!.querySelector(`[data-bound="${name}"]`)!.textContent;
    const set = (name: string) => {
      target!.querySelector<HTMLElement>(`[data-set="${name}"]`)!.click();
      flushSync();
    };
    const header = target.querySelector(".block-collection-header")!;
    const portfolio = target.querySelector(".block-portfolio")!;
    const careers = target.querySelector(".block-careers")!;
    // Each starts where the caller's state is.
    expect(selectedTab(header)).toBe("Guides");
    expect(selectedTab(portfolio)).toBe("Brand");
    expect(projects(portfolio)).toEqual(["Ottermill", "Quillworks"]);
    expect(selectedTab(careers)).toBe("Design");
    expect(jobTitles(careers)).toEqual(["Product designer"]);
    // A choice in the block writes the caller's state.
    press(tab(header, "2"));
    expect(bound("topic")).toBe("brand");
    type(header.querySelector<HTMLInputElement>("input[type='search']")!, "grid");
    expect(bound("query")).toBe("grid");
    press(tab(portfolio, "0"));
    expect(bound("category")).toBe("guides");
    expect(projects(portfolio)).toEqual(["Quillworks", "Fernhollow"]);
    press(tab(careers, "1"));
    expect(bound("department")).toBe("engineering");
    expect(jobTitles(careers)).toEqual(["Frontend engineer", "Platform engineer"]);
    // And the caller's state moves the block, which announces the change.
    set("topic");
    expect(selectedTab(header)).toBe("All");
    set("query");
    expect(header.querySelector<HTMLInputElement>("input[type='search']")!.value).toBe("tokens");
    set("category");
    expect(selectedTab(portfolio)).toBe("All work");
    expect(projects(portfolio)).toHaveLength(3);
    expect(portfolioStatus(portfolio)!.textContent).toBe("Results: 3");
    set("department");
    expect(selectedTab(careers)).toBe("All");
    expect(jobTitles(careers)).toHaveLength(3);
    expect(careersStatus(careers)!.textContent).toBe("Results: 3");
  });

  it("holds what the caller holds, whatever is pressed or typed, and still reports it", async () => {
    const onChange = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ContentHeld, {
      target,
      props: {
        categories: CATEGORIES,
        items: WORK,
        jobs: JOBS,
        departments: DEPARTMENTS,
        onChange,
      },
    });
    await settle();
    const header = target.querySelector(".block-collection-header")!;
    const portfolio = target.querySelector(".block-portfolio")!;
    const careers = target.querySelector(".block-careers")!;
    // The library's Tabs keeps a choice in a copy of its own; the block gives
    // its answer again a tick later (internal/held.svelte.ts).
    press(tab(header, "0"));
    expect(onChange).toHaveBeenLastCalledWith("topic", "guides");
    await settle();
    expect(selectedTab(header)).toBe("Brand");
    const input = header.querySelector<HTMLInputElement>("input[type='search']")!;
    expect(input.value).toBe("grid");
    type(input, "grids");
    expect(onChange).toHaveBeenLastCalledWith("query", "grids");
    await settle();
    expect(input.value).toBe("grid");
    press(tab(portfolio, "0"));
    expect(onChange).toHaveBeenLastCalledWith("category", "guides");
    await settle();
    expect(selectedTab(portfolio)).toBe("Brand");
    expect(projects(portfolio)).toEqual(["Ottermill", "Quillworks"]);
    // Nothing changed, so nothing is said.
    expect(portfolioStatus(portfolio)!.textContent).toBe("");
    press(tab(careers, "1"));
    expect(onChange).toHaveBeenLastCalledWith("department", "engineering");
    await settle();
    expect(selectedTab(careers)).toBe("Design");
    expect(jobTitles(careers)).toEqual(["Product designer"]);
    expect(careersStatus(careers)!.textContent).toBe("");
    expect(onChange).toHaveBeenCalledTimes(4);
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const SLOT = (name: string): Spec => ({ html: `<p data-slot="${name}">${name}</p>` });
  // Items go to the server as JSON, so their icons are names here: with no
  // icon set registered, an icon draws nothing on either side.
  const named = <Item extends { icon?: unknown }>(items: Item[]) =>
    items.map((item) => (item.icon == null ? item : { ...item, icon: "check" }));
  const CASES: {
    name: string;
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      name: "CollectionHeader",
      block: "CollectionHeader",
      component: CollectionHeader,
      props: {
        title: "Journal",
        categories: CATEGORIES,
        allLabel: "All",
        search: {},
        defaultCategory: "guides",
        defaultQuery: "tokens",
      },
      snippets: { featured: SLOT("featured"), actions: SLOT("actions") },
    },
    {
      name: "DetailHeader",
      block: "DetailHeader",
      component: DetailHeader,
      props: {
        title: "Laying out",
        layout: "cover",
        breadcrumbs: CRUMBS,
        tags: ["Guide"],
        byline: { author: { name: "Vinny Rossi" }, date: "3 March 2026", detail: "6 min read" },
        meta: META,
      },
      snippets: { media: SLOT("media"), actions: SLOT("actions") },
    },
    {
      name: "BlogPosts",
      block: "BlogPosts",
      component: BlogPosts,
      props: { title: "Latest", variant: "grid", posts: POSTS },
      snippets: { footer: SLOT("footer") },
    },
    {
      name: "BlogPosts as a list",
      block: "BlogPosts",
      component: BlogPosts,
      props: { title: "Latest", variant: "list", posts: POSTS },
    },
    {
      name: "BlogPosts, featured",
      block: "BlogPosts",
      component: BlogPosts,
      props: { title: "Latest", variant: "featured", posts: POSTS },
    },
    {
      name: "Portfolio",
      block: "Portfolio",
      component: Portfolio,
      props: {
        title: "Work",
        items: WORK,
        filter: WORK_FILTER,
        defaultCategory: "brand",
      },
      snippets: { noResults: SLOT("noResults") },
    },
    {
      name: "Careers",
      block: "Careers",
      component: Careers,
      props: {
        title: "Open roles",
        jobs: JOBS,
        departments: DEPARTMENTS,
        allLabel: "All",
        defaultDepartment: "engineering",
      },
      snippets: { noJobs: SLOT("noJobs"), footer: SLOT("footer") },
    },
    {
      name: "Careers with a Select",
      block: "Careers",
      component: Careers,
      props: {
        title: "Open roles",
        jobs: JOBS,
        departments: DEPARTMENTS,
        allLabel: "All",
        filter: "select",
      },
      snippets: { noJobs: SLOT("noJobs") },
    },
    {
      name: "Events",
      block: "Events",
      component: Events,
      props: { title: "Coming up", variant: "cards", events: EVENTS },
    },
    {
      name: "Changelog",
      block: "Changelog",
      component: Changelog,
      props: { title: "Changelog", releases: RELEASES },
      snippets: { itemContent: { field: "content" }, footer: SLOT("footer") },
    },
    {
      name: "LinkPage",
      block: "LinkPage",
      component: LinkPage,
      props: { name: "Vinny Rossi", links: named(LINKS), socials: named(SOCIALS) },
      snippets: { footer: SLOT("footer") },
    },
    {
      name: "PageLoader",
      block: "PageLoader",
      component: PageLoader,
      props: { showLabel: true },
      snippets: { children: SLOT("children") },
    },
    {
      name: "PageLoader as a bar",
      block: "PageLoader",
      component: PageLoader,
      props: { variant: "bar" },
    },
    // The two whose markup changes once mounted: see the tests below.
    {
      name: "DetailHeader with a countdown",
      block: "DetailHeader",
      component: DetailHeader,
      props: { title: "Launch", countdown: { to: FAR, parts: ["hours", "minutes"] } },
    },
    {
      name: "PageLoader with a delay",
      block: "PageLoader",
      component: PageLoader,
      props: { delay: 50 },
      snippets: { children: SLOT("children") },
    },
  ];
  const STABLE = CASES.filter((entry) => !/countdown|delay/.test(entry.name));
  const ROOT = ".block-section, .block-link-page, .block-page-loader";

  let bodies: string[] = [];
  beforeAll(() => {
    const json = execFileSync(
      process.execPath,
      [
        "src/lib/ssr-render.fixture.mjs",
        JSON.stringify(CASES.map(({ component: _c, name: _n, ...rest }) => rest)),
      ],
      { cwd: process.cwd(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    bodies = JSON.parse(json);
  }, 120_000);

  const body = (name: string) => bodies[CASES.findIndex((entry) => entry.name === name)]!;
  const parsed = (name: string) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = body(name);
    return scratch;
  };

  const clientSnippets = (snippets: Record<string, Spec> = {}) =>
    Object.fromEntries(
      Object.entries(snippets).map(([name, spec]) => [
        name,
        createRawSnippet((item: () => Record<string, unknown>) => ({
          render: () => ("html" in spec ? spec.html : `<i>${item()[spec.field]}</i>`),
        })),
      ]),
    );

  /**
   * Markup less what zag rewrites once its machine starts: inline styles (the
   * measured indicator's variables) and the `data-ssr` flag it drops.
   */
  const normalized = (html: string) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = strip(html);
    for (const el of scratch.querySelectorAll("[style], [data-ssr]")) {
      el.removeAttribute("style");
      el.removeAttribute("data-ssr");
    }
    return scratch.innerHTML;
  };

  /** Hydrates a case's server markup, failing on any warning but a missing icon set. */
  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const { component, props, snippets } = CASES.find((entry) => entry.name === name)!;
    target = document.createElement("div");
    target.innerHTML = body(name);
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.querySelector<HTMLElement>(ROOT)!;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(component, {
        target,
        props: { ...props, ...clientSnippets(snippets), ...extra },
      });
      flushSync();
      await settle();
      // The package has no icon set to register (they're the app's optional
      // peers), so the glyphs warn on both sides alike; anything else fails.
      const unregistered = /no icon set registered/;
      expect(warn.mock.calls.map(String).filter((call) => !unregistered.test(call))).toEqual([]);
      expect(error.mock.calls.map(String)).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    // Adopted, not rebuilt.
    expect(target.querySelector(ROOT)).toBe(root);
    return { root, before };
  }

  it.each(STABLE.map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      expect(normalized(target!.innerHTML)).toBe(normalized(before));
    },
  );

  it("renders empty live regions on the server, and the list in the chosen panel", () => {
    expect(body("Portfolio")).toMatch(/<p class="block-portfolio__status" role="status"><\/p>/);
    expect(body("Careers")).toMatch(/<p class="block-careers__status" role="status"><\/p>/);
    expect(body("Careers with a Select")).toMatch(
      /<p class="block-careers__status" role="status"><\/p>/,
    );
    expect(projects(parsed("Portfolio"))).toEqual(["Ottermill", "Quillworks"]);
    expect(jobTitles(parsed("Careers"))).toEqual(["Frontend engineer", "Platform engineer"]);
    // An undelayed loader's indicator is in the server's markup.
    expect(indicator(parsed("PageLoader"))).not.toBeNull();
    expect(indicator(parsed("PageLoader as a bar"))).not.toBeNull();
  });

  it("holds the countdown's place on the server with a hidden Timer at zero, then starts one", async () => {
    const placeholder = parsed("DetailHeader with a countdown").querySelector(
      ".block-detail-header__countdown > span.block-detail-header__placeholder",
    )!;
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    // The size of the parts it will show, never started.
    expect(classes(placeholder.querySelector(":scope > .timer"))).toEqual(
      expect.arrayContaining(["timer--lg", "timer--boxed"]),
    );
    expect(timerParts(placeholder)).toEqual(["hours", "minutes"]);
    expect(all(placeholder, part("timer", "item")).map(text)).toEqual(["00", "00"]);

    const { root } = await hydrated("DetailHeader with a countdown");
    expect(root.querySelector(".block-detail-header__placeholder")).toBeNull();
    expect(timerParts(root)).toEqual(["hours", "minutes"]);
    expect(all(root, part("timer", "item")).map(text)).not.toEqual(["00", "00"]);
  });

  it("renders a delayed loader as its wrapper and untouched children on the server, then shows it", async () => {
    const server = parsed("PageLoader with a delay").querySelector(".block-page-loader")!;
    expect(server.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    expect(childClasses(server)).toEqual(["block-page-loader__content"]);
    expect(server.firstElementChild!.hasAttribute("aria-busy")).toBe(false);
    expect(isInert(server.firstElementChild!)).toBe(false);

    const { root, before } = await hydrated("PageLoader with a delay");
    // The first client render is the server's.
    expect(normalized(target!.innerHTML)).toBe(normalized(before));
    await new Promise((resolve) => setTimeout(resolve, 80));
    flushSync();
    expect(indicator(root)).not.toBeNull();
    expect(root.classList.contains("block-page-loader--active")).toBe(true);
    expect(root.firstElementChild!.getAttribute("aria-busy")).toBe("true");
    expect(isInert(root.firstElementChild!)).toBe(true);
  });

  it("is interactive once hydrated", async () => {
    const onCategoryChange = vi.fn();
    const { root } = await hydrated("Portfolio", { onCategoryChange });
    press(tab(root, "0"));
    expect(onCategoryChange).toHaveBeenCalledWith("guides");
    expect(projects(root)).toEqual(["Quillworks", "Fernhollow"]);
    expect(portfolioStatus(root)!.textContent).toBe("Results: 2");
  });

  it("is interactive once hydrated, with a Select's filter too", async () => {
    const onDepartmentChange = vi.fn();
    const careers = await hydrated("Careers", { onDepartmentChange });
    press(tab(careers.root, "0"));
    expect(onDepartmentChange).toHaveBeenCalledWith("design");
    expect(jobTitles(careers.root)).toEqual(["Product designer"]);
    expect(careersStatus(careers.root)!.textContent).toBe("Results: 1");
  });
});

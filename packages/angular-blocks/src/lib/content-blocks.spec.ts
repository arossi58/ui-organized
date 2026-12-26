/**
 * CollectionHeader, DetailHeader, BlogPosts, Portfolio, Careers, Events,
 * Changelog, LinkPage and PageLoader in jsdom, from the built package, for the
 * reason blocks.spec.ts gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (the filter, the search, the countdown, the loader's wait), its
 * outputs, how a caller names a section, and what each block renders before
 * it has mounted, which is what a server sends and hydration starts from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioBreadcrumb, registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import {
  blockBlogPostsStyles,
  blockCareersStyles,
  blockChangelogStyles,
  blockCollectionHeaderStyles,
  blockDetailHeaderStyles,
  blockEventsStyles,
  blockLinkPageStyles,
  blockPageLoaderStyles,
  blockPortfolioStyles,
} from "@ui-organized/blocks-core";
import {
  UioBanner,
  UioBlockLink,
  UioBlockLinkButton,
  UioBlogPosts,
  UioBlogPostsActions,
  UioBlogPostsFooter,
  UioBlogPostsNoPosts,
  UioCareers,
  UioCareersActions,
  UioCareersFooter,
  UioCareersNoJobs,
  UioChangelog,
  UioChangelogActions,
  UioChangelogFooter,
  UioChangelogItemContent,
  UioCollectionHeader,
  UioCollectionHeaderActions,
  UioCollectionHeaderFeatured,
  UioDetailHeader,
  UioDetailHeaderActions,
  UioDetailHeaderCrumb,
  UioDetailHeaderCrumbLink,
  UioDetailHeaderMedia,
  UioEvents,
  UioEventsActions,
  UioEventsFooter,
  UioEventsNoEvents,
  UioLinkPage,
  UioLinkPageFooter,
  UioPageLoader,
  UioPageLoaderContent,
  UioPortfolio,
  UioPortfolioActions,
  UioPortfolioNoResults,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

// The glyphs the blocks draw (a crumb's chevron, a change link's arrow), and
// the icons the tests name. A name nothing registered renders nothing.
const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { "chevron-right": GLYPH, "arrow-up": GLYPH, close: GLYPH, search: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { globe: GLYPH, mail: GLYPH });

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
  vi.useRealTimers();
});

const IMPORTS = [
  UioBanner,
  UioBlockLink,
  UioBlockLinkButton,
  UioBlogPosts,
  UioBlogPostsActions,
  UioBlogPostsFooter,
  UioBlogPostsNoPosts,
  UioBreadcrumb,
  UioCareers,
  UioCareersActions,
  UioCareersFooter,
  UioCareersNoJobs,
  UioChangelog,
  UioChangelogActions,
  UioChangelogFooter,
  UioChangelogItemContent,
  UioCollectionHeader,
  UioCollectionHeaderActions,
  UioCollectionHeaderFeatured,
  UioDetailHeader,
  UioDetailHeaderActions,
  UioDetailHeaderCrumb,
  UioDetailHeaderCrumbLink,
  UioDetailHeaderMedia,
  UioEvents,
  UioEventsActions,
  UioEventsFooter,
  UioEventsNoEvents,
  UioLinkPage,
  UioLinkPageFooter,
  UioPageLoader,
  UioPageLoaderContent,
  UioPortfolio,
  UioPortfolioActions,
  UioPortfolioNoResults,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. With `before: "mount"` Angular renders as a server does: nothing
 * that waits for the page to load has run.
 */
async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    root: fixture.nativeElement as HTMLElement,
    log: fixture.componentInstance.log,
    v: fixture.componentInstance.v,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
  };
}

/** A second render in one test: a fresh page and a fresh TestBed. */
function again() {
  document.body.innerHTML = "";
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
}

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
const expectClasses = (el: Element, ...classes: string[]) =>
  expect([...el.classList].sort()).toEqual(classSet(classes.join(" ")));
/** `el` carries these classes, among others. */
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}
const SECTION = "block-section block-section--default block-section--padding-md";
const tab = (value: string) => `.tabs__tab[data-value="${value}"]`;
const selectedTab = (all: (selector: string) => HTMLElement[]) =>
  all(".tabs__tab")
    .find((t) => t.getAttribute("aria-selected") === "true")
    ?.getAttribute("data-value");

const CATEGORIES = [
  { id: "releases", label: "Releases" },
  { id: "guides", label: "Guides" },
  { id: "field notes", label: "Field notes" },
];

// ── CollectionHeader ────────────────────────────────────────────────────────

describe("UioCollectionHeader", () => {
  it("renders React's defaults: an h1 that names the section, and no controls", async () => {
    const { el } = await render(
      `<section uioCollectionHeader title="Notes" description="What we shipped."></section>`,
    );
    const host = el("[uioCollectionHeader]");
    expectClasses(host, SECTION, "block-collection-header block-collection-header--align-start");
    expectHasClasses(host, blockCollectionHeaderStyles({ align: "start" }));
    expect(el(".section-header__title").tagName).toBe("H1");
    expect(text(labelOf(host))).toBe("Notes");
    expect(host.hasAttribute("title")).toBe(false);
    expect(el(".block-collection-header__controls")).toBeNull();
    expect(el(".block-collection-header__featured")).toBeNull();
    expect(el(".section-header__actions")).toBeNull();
  });

  it("takes align as an input and leaves no align attribute on its host", async () => {
    // On a div the attribute is HTML's old alignment, which aligned every line
    // of text in the block to its end (#293). Every block with `align` drops it.
    const { el } = await render(`<div uioCollectionHeader title="Notes" align="center"></div>`);
    const host = el("[uioCollectionHeader]");
    expect(host.classList).toContain("block-collection-header--align-center");
    expect(host.hasAttribute("align")).toBe(false);
  });

  it("takes align, headingLevel and the section's inputs", async () => {
    const { el, set } = await render(
      `<section uioCollectionHeader title="Notes" [align]="v.align()" [headingLevel]="v.level()"
         [tone]="v.tone()" padding="lg" width="md"></section>`,
      { align: "center", level: 2, tone: "inverse" },
    );
    const host = el("[uioCollectionHeader]");
    expect(host.classList).toContain("block-collection-header--align-center");
    expect(host.classList).toContain("block-section--padding-lg");
    expect(host.getAttribute("data-tone")).toBe("inverse");
    expect(el(".block-section__inner").classList).toContain("block-container--md");
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(el(".section-header__title").tagName).toBe("H2");
    await set("level", 4);
    await set("align", "start");
    expect(el(".section-header__title").tagName).toBe("H4");
    expect(host.classList).toContain("block-collection-header--align-start");
  });

  it("has no heading without a title, and is named by the caller", async () => {
    const { el } = await render(
      `<section uioCollectionHeader aria-label="Blog" [search]="{}"></section>
       <section id="by" uioCollectionHeader title="Notes" aria-labelledby="elsewhere"></section>
       <section id="named" uioCollectionHeader title="Notes" aria-label="Posts"></section>`,
    );
    const host = el("[uioCollectionHeader]");
    expect(host.querySelector(".section-header")).toBeNull();
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(host.getAttribute("aria-label")).toBe("Blog");
    expect(el("#by").getAttribute("aria-labelledby")).toBe("elsewhere");
    expect(el("#named").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders its slots only when given", async () => {
    const { el, set } = await render(
      `<section uioCollectionHeader title="Notes">
         @if (v.on()) { <button uioCollectionHeaderActions>Subscribe</button> }
         @if (v.on()) { <article uioCollectionHeaderFeatured>Featured post</article> }
       </section>`,
      { on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("Subscribe");
    expect(text(el(".block-collection-header__featured"))).toBe("Featured post");
    // The featured entry sits between the heading and the controls.
    expect(el(".block-collection-header__featured").previousElementSibling?.className).toContain(
      "section-header",
    );
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-collection-header__featured")).toBeNull();
  });

  it("filters by tabs that go by position, in a named group", async () => {
    const { el, all, log, click } = await render(
      `<section uioCollectionHeader title="Notes" [categories]="v.categories()" allLabel="All posts"
         [filterLabel]="v.label()" (categoryChange)="log.push($event)"></section>`,
      { categories: CATEGORIES, label: "Category" },
    );
    const group = el(".block-collection-header__filter");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(texts(all(".tabs__tab"))).toEqual(["All posts", "Releases", "Guides", "Field notes"]);
    expect(all(".tabs__tab").map((t) => t.dataset["value"])).toEqual(["all", "0", "1", "2"]);
    expect(selectedTab(all)).toBe("all");
    // Every panel is empty: the block owns no list.
    expect(all(".tabs__panel").every((panel) => text(panel) === "")).toBe(true);
    expect(el("[role='status']")).toBeNull();

    await click(el(tab("2")));
    expect(selectedTab(all)).toBe("2");
    expect(log).toEqual(["field notes"]);
    // A pick of the chosen tab says nothing.
    await click(el(tab("2")));
    expect(log).toEqual(["field notes"]);
    await click(el(tab("all")));
    expect(log).toEqual(["field notes", null]);
  });

  it("starts from defaultCategory, and shows all for an id it doesn't list", async () => {
    const { all } = await render(
      `<section uioCollectionHeader title="A" [categories]="v.categories()" allLabel="All"
         defaultCategory="guides"></section>`,
      { categories: CATEGORIES },
    );
    expect(selectedTab(all)).toBe("1");
    again();
    const unknown = await render(
      `<section uioCollectionHeader title="A" [categories]="v.categories()" allLabel="All"
         category="gone"></section>`,
      { categories: CATEGORIES },
    );
    expect(selectedTab(unknown.all)).toBe("all");
  });

  it("holds a bound category until the caller answers, and follows [(category)]", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioCollectionHeader title="A" [categories]="v.categories()" allLabel="All"
         [category]="v.category()" (categoryChange)="log.push($event)"></section>`,
      { categories: CATEGORIES, category: "field notes" },
    );
    expect(selectedTab(all)).toBe("2");
    await click(el(tab("0")));
    expect(log).toEqual(["releases"]);
    expect(selectedTab(all)).toBe("2");
    await set("category", "releases");
    expect(selectedTab(all)).toBe("0");

    again();
    const two = await render(
      `<section uioCollectionHeader title="A" [categories]="v.categories()" allLabel="All"
         [(category)]="v.category"></section>`,
      { categories: CATEGORIES, category: null },
    );
    await two.click(two.el(tab("1")));
    expect(two.v["category"]!()).toBe("guides");
    expect(selectedTab(two.all)).toBe("1");
  });

  it("searches: the box's name and placeholder, its text and its change", async () => {
    const { el, log, settle } = await render(
      `<section uioCollectionHeader title="A" [search]="v.search()" defaultQuery="tokens"
         (queryChange)="log.push($event)"></section>`,
      { search: {} },
    );
    const input = el(".block-collection-header__search input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.hasAttribute("placeholder")).toBe(false);
    expect(input.value).toBe("tokens");
    input.value = "grid";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(log).toEqual(["grid"]);
    expect(input.value).toBe("grid");

    again();
    const named = await render(
      `<section uioCollectionHeader title="A" [search]="v.search()" query="held"></section>`,
      { search: { label: "Search posts", placeholder: "Find a post" } },
    );
    const box = named.el(".block-collection-header__search input") as HTMLInputElement;
    expect(box.getAttribute("aria-label")).toBe("Search posts");
    expect(box.getAttribute("placeholder")).toBe("Find a post");
    expect(box.value).toBe("held");
  });
});

// ── DetailHeader ────────────────────────────────────────────────────────────

const CRUMBS = [
  { label: "Home", href: "/" },
  { label: "Blog", href: "/blog" },
  { label: "Laying out", href: "/blog/laying-out" },
];
const BYLINE = {
  author: { name: "Vinny Rossi", description: "Design engineer" },
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "6 min read",
};

describe("UioDetailHeader", () => {
  it("renders React's defaults: stacked, an h1 that names the section, the heading alone", async () => {
    const { el } = await render(`<section uioDetailHeader title="Systems day"></section>`);
    const host = el("[uioDetailHeader]");
    expectClasses(
      host,
      SECTION,
      "block-detail-header block-detail-header--stacked block-detail-header--align-start block-detail-header--media-end",
    );
    expectHasClasses(
      host,
      blockDetailHeaderStyles({
        layout: "stacked",
        align: "start",
        mediaPosition: "end",
        media: false,
      }),
    );
    expect(el(".section-header__title").tagName).toBe("H1");
    expect(text(labelOf(host))).toBe("Systems day");
    expect(host.hasAttribute("title")).toBe(false);
    const body = el(".block-detail-header__body");
    expect(body.hasAttribute("data-theme")).toBe(false);
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-detail-header__heading",
    ]);
    expect(el(".block-detail-header__media")).toBeNull();
  });

  it("takes every layout, align and media position, and a cover's theme needs media", async () => {
    const { el, set } = await render(
      `<section uioDetailHeader title="T" [layout]="v.layout()" [align]="v.align()"
         [mediaPosition]="v.position()" [headingLevel]="3" description="Why.">
         @if (v.media()) { <img uioDetailHeaderMedia alt="" /> }
       </section>`,
      { layout: "split", align: "center", position: "start", media: true },
    );
    const host = el("[uioDetailHeader]");
    expectHasClasses(
      host,
      "block-detail-header--split block-detail-header--align-center block-detail-header--media-start block-detail-header--has-media",
    );
    expect(el(".section-header__title").tagName).toBe("H3");
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(el(".block-detail-header__media img")).not.toBeNull();
    // The text comes first in the document.
    expect(el(".block-detail-header__layout").firstElementChild?.className).toBe(
      "block-detail-header__body",
    );
    expect(el(".block-detail-header__body").hasAttribute("data-theme")).toBe(false);
    await set("layout", "cover");
    expect(host.classList).toContain("block-detail-header--cover");
    expect(el(".block-detail-header__body").getAttribute("data-theme")).toBe("dark");
    await set("media", false);
    expect(el(".block-detail-header__body").hasAttribute("data-theme")).toBe(false);
    expect(host.classList).not.toContain("block-detail-header--has-media");
    expect(el(".block-detail-header__media")).toBeNull();
  });

  it("writes the library Breadcrumb's markup, with its own class beside", async () => {
    const { el } = await render(
      `<section uioDetailHeader title="T" [breadcrumbs]="v.crumbs()"></section>
       <nav id="library" uioBreadcrumb [items]="v.crumbs()"></nav>`,
      { crumbs: CRUMBS },
    );
    const strip = (nav: Element) => {
      const copy = nav.cloneNode(true) as Element;
      copy.removeAttribute("id");
      copy.classList.remove("block-detail-header__breadcrumbs");
      for (const node of [copy, ...copy.querySelectorAll("*")]) {
        // Sorted, so the order two templates write their attributes in is no difference.
        const kept = [...node.attributes].filter((attr) => !/^(uio|ng-|_ng)/.test(attr.name));
        for (const attr of [...node.attributes]) node.removeAttribute(attr.name);
        for (const attr of kept.sort((x, y) => x.name.localeCompare(y.name))) {
          node.setAttribute(attr.name, attr.value);
        }
        if (node.getAttribute("class") != null) {
          node.setAttribute("class", [...node.classList].sort().join(" "));
        }
      }
      return copy.outerHTML
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\s+/g, " ")
        .replace(/> </g, "><")
        .replace(/> /g, ">")
        .replace(/ </g, "<");
    };
    const trail = el(".block-detail-header__breadcrumbs");
    expect(trail.classList).toContain("block-detail-header__breadcrumbs");
    expect(strip(trail)).toBe(strip(el("#library")));
  });

  it("draws each crumb by its kind: a link, plain text, the current page", async () => {
    const clicked: string[] = [];
    const { el, all, click, set } = await render(
      `<section uioDetailHeader title="T" [breadcrumbs]="v.crumbs()" [breadcrumbLabel]="v.label()"></section>`,
      {
        crumbs: [
          { label: "Home", href: "#home", onClick: () => clicked.push("home") },
          { label: "Archive" },
          { label: "Here", href: "#here" },
        ],
        label: "Breadcrumb",
      },
    );
    expect(el("nav.breadcrumb").getAttribute("aria-label")).toBe("Breadcrumb");
    const items = all(".breadcrumb__item");
    expect(items).toHaveLength(3);
    const link = items[0]!.querySelector("a.breadcrumb__link")!;
    expect(link.getAttribute("href")).toBe("#home");
    expect(items[0]!.querySelector(".breadcrumb__separator svg[data-glyph]")).not.toBeNull();
    expect(items[1]!.querySelector("a")).toBeNull();
    expect(items[1]!.querySelector(".breadcrumb__current")!.hasAttribute("aria-current")).toBe(
      false,
    );
    expect(items[1]!.querySelector(".breadcrumb__separator")).not.toBeNull();
    // The last is the current page, never a link, even with an href.
    expect(items[2]!.querySelector("a")).toBeNull();
    expect(items[2]!.querySelector(".breadcrumb__current")!.getAttribute("aria-current")).toBe(
      "page",
    );
    expect(items[2]!.querySelector(".breadcrumb__separator")).toBeNull();
    await click(link as HTMLElement);
    expect(clicked).toEqual(["home"]);
    await set("label", "You are here");
    expect(el("nav.breadcrumb").getAttribute("aria-label")).toBe("You are here");
    await set("crumbs", []);
    expect(el("nav.breadcrumb")).toBeNull();
  });

  it("takes crumbs through ng-template[uioDetailHeaderCrumb], as router links would be", async () => {
    const clicked: string[] = [];
    const { all, click, log } = await render(
      `<section uioDetailHeader title="T" [breadcrumbs]="v.crumbs()">
         <ng-template uioDetailHeaderCrumb let-crumb let-index="index">
           <a uioDetailHeaderCrumbLink class="router" [attr.data-index]="index"
              [attr.href]="'#/app' + crumb.to" (click)="log.push('own')"></a>
         </ng-template>
       </section>`,
      {
        crumbs: [
          { label: "Home", to: "/", onClick: () => clicked.push("crumb") },
          { label: "Blog", to: "/blog" },
          { label: "Here", to: "/blog/here" },
        ],
      },
    );
    const links = all(".breadcrumb__item a");
    // Every crumb but the last is a link, with or without an href.
    expect(links).toHaveLength(2);
    expectClasses(links[0]!, "breadcrumb__link router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#/app/", "#/app/blog"]);
    expect(links.map((a) => a.dataset["index"])).toEqual(["0", "1"]);
    expect(texts(links)).toEqual(["Home", "Blog"]);
    expect(text(all(".breadcrumb__current")[0])).toBe("Here");
    await click(links[0]!);
    // The crumb's handler runs before the element's own.
    expect([...clicked, ...log]).toEqual(["crumb", "own"]);
  });

  it("shows tags, the byline and its parts only when given", async () => {
    const { el, all, set } = await render(
      `<section uioDetailHeader title="T" [tags]="v.tags()" [byline]="v.byline()"></section>`,
      { tags: ["Guides", "Layout"], byline: BYLINE },
    );
    expect(texts(all(".block-detail-header__tags li .tag"))).toEqual(["Guides", "Layout"]);
    expectHasClasses(el(".block-detail-header__tags .tag"), "tag tag--brand tag--md tag--subdued");
    // Tags sit over the title, inside the heading.
    expect(el(".block-detail-header__heading").firstElementChild?.className).toBe(
      "block-detail-header__tags",
    );
    expectHasClasses(el(".block-detail-header__byline .avatar-label"), "avatar-label--md");
    expect(text(el(".avatar-label__name"))).toBe("Vinny Rossi");
    const time = el("time.block-detail-header__date");
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(text(time)).toBe("3 March 2026");
    expect(text(el(".block-detail-header__detail"))).toBe("6 min read");

    await set("byline", { author: { name: "Vinny Rossi" }, date: "3 March 2026" });
    expect(el("time.block-detail-header__date").hasAttribute("datetime")).toBe(false);
    expect(el(".block-detail-header__detail")).toBeNull();
    await set("byline", { author: { name: "Vinny Rossi" } });
    expect(el(".block-detail-header__published")).toBeNull();
    await set("byline", undefined);
    await set("tags", []);
    expect(el(".block-detail-header__byline")).toBeNull();
    expect(el(".block-detail-header__tags")).toBeNull();
  });

  it("lists its facts, linking one with an href, through ng-template[uioBlockLink] too", async () => {
    const clicked: string[] = [];
    const meta = [
      {
        label: "Client",
        value: "Ottermill",
        href: "#ottermill",
        onClick: () => clicked.push("go"),
      },
      { label: "Year", value: "2026" },
    ];
    const { el, all, click, set } = await render(
      `<section uioDetailHeader title="T" [meta]="v.meta()"></section>`,
      { meta },
    );
    expectHasClasses(
      el("dl.block-detail-header__meta"),
      "description-list description-list--stacked description-list--md",
    );
    expect(texts(all(".description-list__term"))).toEqual(["Client", "Year"]);
    const link = el(".description-list__details a");
    expect(link.getAttribute("href")).toBe("#ottermill");
    expectHasClasses(link, "btn btn--link btn--md");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(text(all(".description-list__details")[1])).toBe("2026");
    expect(all(".description-list__details")[1]!.querySelector("a")).toBeNull();
    await click(link);
    expect(clicked).toEqual(["go"]);
    await set("meta", []);
    expect(el(".block-detail-header__meta")).toBeNull();

    again();
    const routed = await render(
      `<section uioDetailHeader title="T" [meta]="v.meta()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
         </ng-template>
       </section>`,
      { meta: [{ label: "Client", value: "Ottermill", href: "ottermill" }] },
    );
    const own = routed.el(".description-list__details a");
    expect(own.getAttribute("href")).toBe("/app/ottermill");
    expectHasClasses(own, "router btn btn--link");
  });

  it("renders its slots only when given", async () => {
    const { el, set } = await render(
      `<section uioDetailHeader title="T">
         @if (v.on()) { <button uioDetailHeaderActions>Register</button> }
       </section>`,
      { on: true },
    );
    expect(text(el(".block-detail-header__actions"))).toBe("Register");
    await set("on", false);
    expect(el(".block-detail-header__actions")).toBeNull();
  });

  it("holds the countdown's place before mount, as the server's markup does", async () => {
    const { el, log } = await render(
      `<section uioDetailHeader title="T" [countdown]="v.countdown()"
         (countdownComplete)="log.push('done')"></section>`,
      { countdown: { to: "2001-01-01T00:00:00Z" } },
      { before: "mount" },
    );
    const placeholder = el(".block-detail-header__countdown > .block-detail-header__placeholder");
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    expectHasClasses(placeholder.querySelector(".timer")!, "timer timer--lg timer--boxed");
    expect(text(placeholder.querySelector("[data-type='days']"))).toBe("00");
    expect(log).toEqual([]);
  });

  it("counts down once mounted, and restarts when the end changes", async () => {
    const { el, all, log, set } = await render(
      `<section uioDetailHeader title="T" [countdown]="v.countdown()"
         (countdownComplete)="log.push('done')"></section>`,
      { countdown: { to: Date.now() + 2.5 * 86_400_000, parts: ["days", "hours"] } },
    );
    expect(el(".block-detail-header__placeholder")).toBeNull();
    expectHasClasses(el(".block-detail-header__countdown > .timer"), "timer--lg timer--boxed");
    expect(
      all(".block-detail-header__countdown [data-part='item']").map((i) => i.dataset["type"]),
    ).toEqual(["days", "hours"]);
    expect(text(el(".block-detail-header__countdown [data-type='days']"))).toBe("02");
    expect(log).toEqual([]);
    // Ended: no wrapper at all, and said once.
    await set("countdown", { to: "2001-01-01T00:00:00Z" });
    expect(el(".block-detail-header__countdown")).toBeNull();
    expect(log).toEqual(["done"]);
    await set("countdown", { to: Date.now() + 86_400_000 * 10.5 });
    expect(text(el(".block-detail-header__countdown [data-type='days']"))).toBe("10");
    await set("countdown", undefined);
    expect(el(".block-detail-header__countdown")).toBeNull();
  });
});

describe("UioBanner's countdown, shared with DetailHeader", () => {
  it("keeps Banner's markup: its wrapper, placeholder and Timer size", async () => {
    const { el } = await render(
      `<div uioBanner message="Ends in" [countdown]="v.countdown()"></div>`,
      { countdown: { to: Date.now() + 86_400_000 } },
      { before: "mount" },
    );
    const wrapper = el(".block-banner__countdown");
    expect(wrapper.tagName).toBe("DIV");
    expectClasses(wrapper, "block-banner__countdown");
    expect(wrapper.hasAttribute("placeholderclass")).toBe(false);
    const placeholder = wrapper.firstElementChild!;
    expect(placeholder.tagName).toBe("SPAN");
    expectClasses(placeholder, "block-banner__placeholder");
    expectHasClasses(placeholder.querySelector(".timer")!, "timer timer--sm timer--default");
  });
});

// ── BlogPosts ───────────────────────────────────────────────────────────────

const POSTS = [
  {
    id: "releases",
    title: "What shipped in March",
    href: "#march",
    excerpt: "Charts in every library.",
    image: { src: "march.png", alt: "", width: 800, height: 450 },
    tags: ["Releases", "Charts"],
    author: { name: "Vinny Rossi", description: "Design engineer" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  },
  { title: "Planning in the open", href: "#planning", date: "1 March 2026" },
  { title: "Bare" },
];

describe("UioBlogPosts", () => {
  it("renders React's defaults: a three-column grid of stacked cards under an h2", async () => {
    const { el, all } = await render(
      `<section uioBlogPosts title="From the blog" [posts]="v.posts()"></section>`,
      { posts: POSTS },
    );
    const host = el("[uioBlogPosts]");
    expectClasses(
      host,
      SECTION,
      "block-blog-posts block-blog-posts--grid block-blog-posts--align-start",
    );
    expectHasClasses(host, blockBlogPostsStyles({ variant: "grid", align: "start" }));
    expect(el(".section-header__title").tagName).toBe("H2");
    expect(text(labelOf(host))).toBe("From the blog");
    expectClasses(
      el("ul.block-blog-posts__list"),
      "block-grid block-grid--cols-3 block-grid--gap-md block-blog-posts__list",
    );
    const cards = all("li.block-blog-posts__item > article.block-entry");
    expect(cards).toHaveLength(3);
    expectClasses(cards[0]!, "block-entry block-entry--stacked block-entry--linked");
    expectClasses(cards[2]!, "block-entry block-entry--stacked");
    expect(cards[0]!.hasAttribute("title")).toBe(false);
    expectHasClasses(cards[0]!.firstElementChild!, "card block-entry__card");
    expect(el(".block-blog-posts__empty")).toBeNull();
    expect(el(".block-blog-posts__footer")).toBeNull();
  });

  it("draws a post: the picture, tags over the title, the link, the excerpt, the byline", async () => {
    const { el, all } = await render(
      `<section uioBlogPosts title="Blog" [posts]="v.posts()"></section>`,
      { posts: POSTS },
    );
    const card = all("article.block-entry")[0]!;
    const img = card.querySelector("img.block-entry__image")!;
    expect(img.getAttribute("src")).toBe("march.png");
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("width")).toBe("800");
    expect(img.getAttribute("height")).toBe("450");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    const body = card.querySelector(".block-entry__body")!;
    expect([...body.children].map((child) => child.classList[0])).toEqual([
      "block-entry__tags",
      "block-entry__title",
      "block-entry__text",
      "block-entry__meta",
    ]);
    expect(texts([...body.querySelectorAll(".block-entry__tags .tag")])).toEqual([
      "Releases",
      "Charts",
    ]);
    expectHasClasses(body.querySelector(".tag")!, "tag tag--neutral tag--sm tag--subdued");
    const title = body.querySelector(".block-entry__title")!;
    expect(title.tagName).toBe("H3");
    expectClasses(title, "block-entry__title text-strong-heading-small");
    const link = title.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("#march");
    expectHasClasses(link, "btn btn--link-neutral block-entry__link");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(text(link)).toBe("What shipped in March");
    expect(card.querySelectorAll("a")).toHaveLength(1);
    expectHasClasses(body.querySelector(".avatar-label")!, "block-entry__author avatar-label--sm");
    expect(body.querySelector("time.block-entry__date")!.getAttribute("datetime")).toBe(
      "2026-03-03",
    );
    expect(text(body.querySelector(".block-entry__detail"))).toBe("6 min read");

    // A date without a machine form is plain text; a bare post is its title alone.
    const dated = all("article.block-entry")[1]!;
    expect(dated.querySelector("span.block-entry__date")).not.toBeNull();
    expect(dated.querySelector("time")).toBeNull();
    expect(dated.querySelector(".block-entry__author")).toBeNull();
    const bare = all("article.block-entry")[2]!;
    expect(bare.querySelector("a")).toBeNull();
    expect(text(bare.querySelector(".block-entry__title"))).toBe("Bare");
    expect([...bare.querySelector(".block-entry__body")!.children]).toHaveLength(1);
    expect(bare.querySelector(".block-entry__media")).toBeNull();
  });

  it("takes every variant, columns, align and headingLevel", async () => {
    const { el, all, set } = await render(
      `<section uioBlogPosts [title]="v.title()" [posts]="v.posts()" [variant]="v.variant()"
         [columns]="v.columns()" [align]="v.align()" [headingLevel]="v.level()"></section>`,
      { posts: POSTS, variant: "list", columns: 2, align: "center", level: 3, title: "Blog" },
    );
    const host = el("[uioBlogPosts]");
    expectHasClasses(host, "block-blog-posts--list block-blog-posts--align-center");
    // A list is no grid, and every post is a row.
    expectClasses(el("ul.block-blog-posts__list"), "block-blog-posts__list");
    expect(all(".block-entry--row")).toHaveLength(3);
    expect(el(".block-entry__title").tagName).toBe("H4");
    await set("variant", "featured");
    expect(host.classList).toContain("block-blog-posts--featured");
    expectHasClasses(el("ul.block-blog-posts__list"), "block-grid block-grid--cols-2");
    const items = all("li.block-blog-posts__item");
    expectClasses(items[0]!, "block-blog-posts__item block-blog-posts__item--featured");
    expectClasses(items[1]!, "block-blog-posts__item");
    expectHasClasses(items[0]!.querySelector("article")!, "block-entry--feature");
    expectHasClasses(items[1]!.querySelector("article")!, "block-entry--stacked");
    expectHasClasses(items[0]!.querySelector(".block-entry__title")!, "text-strong-heading-medium");
    // Without a title a post takes the section's level, and the caller names it.
    await set("level", 6);
    expect(el(".block-entry__title").tagName).toBe("H6");
    await set("title", undefined);
    await set("level", 2);
    expect(el(".section-header")).toBeNull();
    expect(el(".block-entry__title").tagName).toBe("H2");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders its slots only when given, and noPosts only without posts", async () => {
    const { el, set } = await render(
      `<section uioBlogPosts title="Blog" [posts]="v.posts()" aria-label="Posts">
         @if (v.on()) { <button uioBlogPostsActions>All posts</button> }
         @if (v.on()) { <p uioBlogPostsNoPosts>Nothing yet</p> }
         @if (v.on()) { <nav uioBlogPostsFooter>Older</nav> }
       </section>`,
      { posts: POSTS, on: true },
    );
    expect(el("[uioBlogPosts]").hasAttribute("aria-labelledby")).toBe(false);
    expect(text(el(".section-header__actions"))).toBe("All posts");
    expect(text(el(".block-blog-posts__footer"))).toBe("Older");
    expect(el(".block-blog-posts__empty")).toBeNull();
    await set("posts", []);
    expect(el(".block-blog-posts__list")).toBeNull();
    expect(text(el(".block-blog-posts__empty"))).toBe("Nothing yet");
    await set("on", false);
    expect(el(".block-blog-posts__empty")).toBeNull();
    expect(el(".block-blog-posts__footer")).toBeNull();
    expect(el(".section-header__actions")).toBeNull();
  });

  it("runs a post's onClick, and takes links through ng-template[uioBlockLink]", async () => {
    const clicked: string[] = [];
    const { el, click, log } = await render(
      `<section uioBlogPosts title="Blog" [posts]="v.posts()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"
              (click)="log.push('own')"></a>
         </ng-template>
       </section>`,
      { posts: [{ title: "March", href: "march", onClick: () => clicked.push("post") }] },
    );
    const link = el(".block-entry__title a");
    expect(link.getAttribute("href")).toBe("/app/march");
    expectHasClasses(link, "router btn btn--link-neutral block-entry__link");
    expect(text(link)).toBe("March");
    link.addEventListener("click", (event) => event.preventDefault());
    await click(link);
    expect([...clicked, ...log]).toEqual(["post", "own"]);
  });
});

// ── Portfolio ───────────────────────────────────────────────────────────────

const PROJECTS = [
  {
    id: "ottermill",
    title: "Ottermill",
    href: "#ottermill",
    description: "A booking flow.",
    image: { src: "a.png", alt: "", width: 800, height: 600 },
    categories: ["brand", "web"],
    tags: ["2026", "Design"],
  },
  { title: "Harbour", image: { src: "b.png", alt: "Harbour" }, categories: ["web"] },
  { title: "Kiln", image: { src: "c.png", alt: "" }, categories: ["brand"] },
];
const FILTER = {
  allLabel: "All work",
  categories: [
    { id: "brand", label: "Brand" },
    { id: "web", label: "Web" },
    { id: "print", label: "Print" },
  ],
};
const projects = (all: (selector: string) => HTMLElement[]) =>
  texts(all(".block-portfolio__item .block-entry__title"));

describe("UioPortfolio", () => {
  it("renders React's defaults: a three-column landscape grid, no filter", async () => {
    const { el, all } = await render(
      `<section uioPortfolio title="Selected work" [items]="v.items()"></section>`,
      { items: PROJECTS },
    );
    const host = el("[uioPortfolio]");
    expectClasses(
      host,
      SECTION,
      "block-portfolio block-portfolio--grid block-portfolio--align-start block-portfolio--aspect-landscape",
    );
    expectHasClasses(
      host,
      blockPortfolioStyles({ variant: "grid", align: "start", aspectRatio: "landscape" }),
    );
    expect(text(labelOf(host))).toBe("Selected work");
    const list = el(".block-portfolio__body > ul");
    expectClasses(
      list,
      "block-portfolio__list block-portfolio__list--grid block-portfolio__list--cols-3",
    );
    expect(projects(all)).toEqual(["Ottermill", "Harbour", "Kiln"]);
    expect(el(".tabs")).toBeNull();
    expect(el("[role='status']")).toBeNull();
    // A project: stacked, its tags under its text.
    const card = all("article.block-entry")[0]!;
    expectClasses(card, "block-entry block-entry--stacked block-entry--linked");
    expect(
      [...card.querySelector(".block-entry__body")!.children].map((child) => child.classList[0]),
    ).toEqual(["block-entry__title", "block-entry__text", "block-entry__tags"]);
    expect(card.querySelector(".block-entry__title")!.tagName).toBe("H3");
    expectHasClasses(card.querySelector("a")!, "btn--link-neutral block-entry__link");
    expect(all("article.block-entry")[1]!.querySelector("a")).toBeNull();
  });

  it("takes variant, columns, aspectRatio, align and headingLevel", async () => {
    const { el, set } = await render(
      `<section uioPortfolio [title]="v.title()" [items]="v.items()" variant="masonry" [columns]="2"
         aspectRatio="portrait" align="center" [headingLevel]="v.level()" aria-label="Work"></section>`,
      { items: PROJECTS, title: "Work", level: 3 },
    );
    const host = el("[uioPortfolio]");
    expectHasClasses(
      host,
      "block-portfolio--masonry block-portfolio--align-center block-portfolio--aspect-portrait",
    );
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expectClasses(
      el(".block-portfolio__list"),
      "block-portfolio__list block-portfolio__list--masonry block-portfolio__list--cols-2",
    );
    expect(el(".block-entry__title").tagName).toBe("H4");
    await set("title", undefined);
    expect(el(".block-entry__title").tagName).toBe("H3");
  });

  it("filters by tabs: the chosen panel holds the list, and the change is announced", async () => {
    const { el, all, log, click } = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()"
         (categoryChange)="log.push($event)">
         <p uioPortfolioNoResults>Nothing here</p>
       </section>`,
      { items: PROJECTS, filter: FILTER },
    );
    const group = el(".block-portfolio__filter");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(el(".tabs").classList).toContain("block-portfolio__tabs");
    expect(texts(all(".tabs__tab"))).toEqual(["All work", "Brand", "Web", "Print"]);
    expect(selectedTab(all)).toBe("all");
    const status = el("p.block-portfolio__status");
    expect(status.getAttribute("role")).toBe("status");
    expect(text(status)).toBe("");
    // The list is in the selected panel, and nowhere else.
    const panels = all(".tabs__panel");
    expect(panels[0]!.querySelector(".block-portfolio__list")).not.toBeNull();
    expect(all(".block-portfolio__list")).toHaveLength(1);

    await click(el(tab("1")));
    expect(selectedTab(all)).toBe("1");
    expect(projects(all)).toEqual(["Ottermill", "Harbour"]);
    expect(all(".tabs__panel")[2]!.querySelector(".block-portfolio__list")).not.toBeNull();
    expect(all(".tabs__panel")[0]!.children).toHaveLength(0);
    expect(text(status)).toBe("Results: 2");
    expect(log).toEqual(["web"]);

    // An empty category shows what the caller gave in its place.
    await click(el(tab("2")));
    expect(el(".block-portfolio__list")).toBeNull();
    expect(text(el(".block-portfolio__empty"))).toBe("Nothing here");
    expect(text(status)).toBe("Results: 0");
    await click(el(tab("all")));
    expect(projects(all)).toHaveLength(3);
    expect(text(status)).toBe("Results: 3");
    expect(log).toEqual(["web", "print", null]);
  });

  it("starts from defaultCategory without a word, names the filter and words the count", async () => {
    const { el, all, click } = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()"
         defaultCategory="brand" filterLabel="Discipline" resultsLabel="{count} of {count}"></section>`,
      { items: PROJECTS, filter: FILTER },
    );
    expect(el(".block-portfolio__filter").getAttribute("aria-label")).toBe("Discipline");
    expect(selectedTab(all)).toBe("0");
    expect(projects(all)).toEqual(["Ottermill", "Kiln"]);
    expect(text(el(".block-portfolio__status"))).toBe("");
    // Nothing left and nothing to stand in: no list and no empty box.
    await click(el(tab("2")));
    expect(el(".block-portfolio__empty")).toBeNull();
    expect(text(el(".block-portfolio__status"))).toBe("0 of 0");
  });

  it("holds a bound category, follows [(category)], and ignores one without a filter", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()"
         [category]="v.category()" (categoryChange)="log.push($event)"></section>`,
      { items: PROJECTS, filter: FILTER, category: "web" },
    );
    expect(selectedTab(all)).toBe("1");
    await click(el(tab("0")));
    expect(log).toEqual(["brand"]);
    expect(selectedTab(all)).toBe("1");
    expect(projects(all)).toEqual(["Ottermill", "Harbour"]);
    expect(text(el(".block-portfolio__status"))).toBe("");
    await set("category", "gone");
    expect(selectedTab(all)).toBe("all");
    expect(projects(all)).toHaveLength(3);

    again();
    const two = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()"
         [(category)]="v.category"></section>`,
      { items: PROJECTS, filter: FILTER, category: null },
    );
    await two.click(two.el(tab("0")));
    expect(two.v["category"]!()).toBe("brand");
    expect(projects(two.all)).toEqual(["Ottermill", "Kiln"]);

    again();
    const none = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" category="brand"></section>`,
      { items: PROJECTS },
    );
    expect(projects(none.all)).toHaveLength(3);
  });

  it("renders actions when given, and links through ng-template[uioBlockLink]", async () => {
    const clicked: string[] = [];
    const { el, click } = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()">
         <button uioPortfolioActions>Contact</button>
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
         </ng-template>
       </section>`,
      {
        items: [{ ...PROJECTS[0], href: "ottermill", onClick: () => clicked.push("go") }],
        filter: FILTER,
      },
    );
    expect(text(el(".section-header__actions"))).toBe("Contact");
    const link = el(".block-entry__title a");
    expect(link.getAttribute("href")).toBe("/app/ottermill");
    expectHasClasses(link, "router block-entry__link");
    link.addEventListener("click", (event) => event.preventDefault());
    await click(link);
    expect(clicked).toEqual(["go"]);
  });

  it("says nothing before mount, whatever is chosen", async () => {
    const { el, all } = await render(
      `<section uioPortfolio title="Work" [items]="v.items()" [filter]="v.filter()"
         defaultCategory="web"></section>`,
      { items: PROJECTS, filter: FILTER },
      { before: "mount" },
    );
    expect(text(el(".block-portfolio__status"))).toBe("");
    expect(selectedTab(all)).toBe("1");
    expect(projects(all)).toEqual(["Ottermill", "Harbour"]);
  });
});

// ── Careers ─────────────────────────────────────────────────────────────────

const DEPARTMENTS = [
  { id: "design", label: "Design" },
  { id: "eng", label: "Engineering" },
  { id: "support", label: "Support" },
];
const JOBS = [
  {
    id: "pd",
    title: "Product designer",
    href: "#pd",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
    description: "Design the builder.",
    tags: ["New"],
  },
  { title: "Frontend engineer", href: "#fe", department: "eng", location: "Remote" },
  { title: "Platform engineer", department: "eng", type: "Contract" },
  { title: "Office lead", department: "ops" },
];
const jobs = (all: (selector: string) => HTMLElement[]) => texts(all(".block-careers__title"));

describe("UioCareers", () => {
  it("renders React's defaults: tabs, a group a department, the count beside its name", async () => {
    const { el, all } = await render(
      `<section uioCareers title="Open roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All"><p uioCareersNoJobs>No openings</p></section>`,
      { jobs: JOBS, departments: DEPARTMENTS },
    );
    const host = el("[uioCareers]");
    expectClasses(
      host,
      SECTION,
      "block-careers block-careers--filter-tabs block-careers--align-start",
    );
    expectHasClasses(host, blockCareersStyles({ filter: "tabs", align: "start" }));
    expect(text(labelOf(host))).toBe("Open roles");
    // The tabs sit straight in the body, with no group round them.
    expect(el(".block-careers__body > .tabs").classList).toContain("block-careers__tabs");
    expect(texts(all(".tabs__tab"))).toEqual(["All", "Design", "Engineering", "Support"]);
    expect(text(el("p.block-careers__status[role='status']"))).toBe("");
    expect(all(".tabs__panel")[0]!.querySelector(".block-careers__groups")).not.toBeNull();
    expect(all(".block-careers__groups")).toHaveLength(1);

    // Support has no opening and no group; unlisted jobs come last, unheaded.
    const groups = all(".block-careers__group");
    expect(groups).toHaveLength(3);
    expect(texts(all(".block-careers__department"))).toEqual(["Design", "Engineering"]);
    expect(el(".block-careers__department").tagName).toBe("H3");
    const count = groups[1]!.querySelector(".block-careers__count")!;
    expect(text(count.querySelector(".tag"))).toBe("2");
    expect(count.querySelector(".tag")!.getAttribute("aria-hidden")).toBe("true");
    expectHasClasses(count.querySelector(".tag")!, "tag--neutral tag--sm tag--pill tag--subdued");
    expect(text(count.querySelector(".block-careers__count-label"))).toBe("Openings: 2");
    expect(groups[2]!.querySelector(".block-careers__group-header")).toBeNull();
    // A job under a headed group is one level below it; under none, at its level.
    expect(groups[0]!.querySelector(".block-careers__title")!.tagName).toBe("H4");
    expect(groups[2]!.querySelector(".block-careers__title")!.tagName).toBe("H3");
    expect(el(".block-careers__empty")).toBeNull();
  });

  it("draws a job: the link over the row, tags, the description and the facts", async () => {
    const clicked: string[] = [];
    const { all, click } = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All"></section>`,
      {
        jobs: [{ ...JOBS[0], onClick: () => clicked.push("go") }, JOBS[2]],
        departments: DEPARTMENTS,
      },
    );
    const [linked, plain] = all("li.block-careers__job");
    expectClasses(linked!, "block-careers__job block-careers__job--linked");
    expectClasses(plain!, "block-careers__job");
    const link = linked!.querySelector<HTMLElement>(".block-careers__title a")!;
    expect(link.getAttribute("href")).toBe("#pd");
    expectHasClasses(link, "btn btn--link-neutral block-careers__link");
    expectHasClasses(linked!.querySelector(".block-careers__title")!, "text-strong-body-large");
    expectHasClasses(
      linked!.querySelector(".block-careers__tags .tag")!,
      "tag--brand tag--sm tag--pill tag--subdued",
    );
    expect(text(linked!.querySelector(".block-careers__description"))).toBe("Design the builder.");
    // Untrimmed: a space round the text would sit before the separator dot (#292).
    expect(
      [...linked!.querySelectorAll(".block-careers__fact")].map((li) => li.textContent),
    ).toEqual(["Lisbon", "Full-time"]);
    expect(plain!.querySelector("a")).toBeNull();
    expect(plain!.querySelector(".block-careers__tags")).toBeNull();
    expect(plain!.querySelector(".block-careers__description")).toBeNull();
    expectClasses(
      plain!.querySelector(".block-careers__fact")!,
      "block-careers__fact block-careers__fact--type",
    );
    await click(link);
    expect(clicked).toEqual(["go"]);
  });

  it("narrows to a department by tab, and says how many openings are left", async () => {
    const { el, all, log, click } = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All" (departmentChange)="log.push($event)">
         <p uioCareersNoJobs>No openings</p>
       </section>`,
      { jobs: JOBS, departments: DEPARTMENTS },
    );
    await click(el(tab("1")));
    expect(jobs(all)).toEqual(["Frontend engineer", "Platform engineer"]);
    expect(all(".tabs__panel")[2]!.querySelector(".block-careers__groups")).not.toBeNull();
    expect(text(el(".block-careers__status"))).toBe("Results: 2");
    await click(el(tab("1")));
    expect(log).toEqual(["eng"]);
    // A department with no opening shows what stands in for the openings.
    await click(el(tab("2")));
    expect(el(".block-careers__groups")).toBeNull();
    expect(text(el(".block-careers__empty"))).toBe("No openings");
    expect(text(el(".block-careers__status"))).toBe("Results: 0");
    expect(log).toEqual(["eng", "support"]);
  });

  it("filters by a Select, whose label is the filter's", async () => {
    const { el, all, root } = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All" filter="select" filterLabel="Team" align="center" defaultDepartment="design"
         resultsLabel="{count} left" openingsLabel="{count} open"></section>`,
      { jobs: JOBS, departments: DEPARTMENTS },
    );
    const host = el("[uioCareers]");
    expectHasClasses(host, "block-careers--filter-select block-careers--align-center");
    expect(el(".tabs")).toBeNull();
    const field = el(".block-careers__controls > .block-careers__filter > *");
    expect(text(field.querySelector("label"))).toBe("Team");
    const native = root.querySelector("select")!;
    expect([...native.options].map((option) => [option.value, option.text])).toEqual([
      ["all", "All"],
      ["0", "Design"],
      ["1", "Engineering"],
      ["2", "Support"],
    ]);
    expect(text(field.querySelector("[data-part='value-text']"))).toBe("Design");
    // The status, then the openings, after the controls.
    expect([...el(".block-careers__body").children].map((child) => child.classList[0])).toEqual([
      "block-careers__controls",
      "block-careers__status",
      "block-careers__groups",
    ]);
    expect(jobs(all)).toEqual(["Product designer"]);
    expect(text(el(".block-careers__count-label"))).toBe("1 open");
    expect(text(el(".block-careers__status"))).toBe("");
  });

  it("draws no filter for `none`, or with nothing to narrow", async () => {
    const { el, all, set } = await render(
      `<section uioCareers [title]="v.title()" [jobs]="v.jobs()" [departments]="v.departments()"
         [filter]="v.filter()" allLabel="All" department="eng" otherLabel="Other"
         [headingLevel]="3" aria-label="Jobs"></section>`,
      { jobs: JOBS, departments: DEPARTMENTS, filter: "none", title: "Roles" },
    );
    const host = el("[uioCareers]");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(host.classList).toContain("block-careers--filter-none");
    expect(el(".tabs")).toBeNull();
    expect(el(".block-careers__status")).toBeNull();
    // A filter that isn't drawn narrows nothing; the unlisted jobs get a heading.
    expect(jobs(all)).toHaveLength(4);
    expect(texts(all(".block-careers__department"))).toEqual(["Design", "Engineering", "Other"]);
    expect(el(".block-careers__department").tagName).toBe("H4");
    expect(el(".block-careers__title").tagName).toBe("H5");
    await set("title", undefined);
    expect(el(".block-careers__department").tagName).toBe("H3");
    await set("filter", "tabs");
    expect(host.classList).toContain("block-careers--filter-tabs");
    expect(jobs(all)).toEqual(["Frontend engineer", "Platform engineer"]);
    await set("departments", []);
    expect(host.classList).toContain("block-careers--filter-none");
    expect(el(".tabs")).toBeNull();
    await set("jobs", []);
    expect(host.classList).toContain("block-careers--filter-none");
    expect(el(".block-careers__empty")).not.toBeNull();
  });

  it("holds a bound department until the caller answers, and follows [(department)]", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All" [department]="v.department()" (departmentChange)="log.push($event)"></section>`,
      { jobs: JOBS, departments: DEPARTMENTS, department: "eng" },
    );
    expect(selectedTab(all)).toBe("1");
    await click(el(tab("0")));
    expect(log).toEqual(["design"]);
    expect(selectedTab(all)).toBe("1");
    expect(jobs(all)).toEqual(["Frontend engineer", "Platform engineer"]);
    await set("department", "design");
    expect(selectedTab(all)).toBe("0");

    again();
    const two = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All" [(department)]="v.department"></section>`,
      { jobs: JOBS, departments: DEPARTMENTS, department: null },
    );
    await two.click(two.el(tab("0")));
    expect(two.v["department"]!()).toBe("design");
    expect(jobs(two.all)).toEqual(["Product designer"]);
  });

  it("renders its slots when given, and links through ng-template[uioBlockLink]", async () => {
    const { el, set } = await render(
      `<section uioCareers title="Roles" [jobs]="v.jobs()" [departments]="v.departments()"
         allLabel="All">
         @if (v.on()) { <button uioCareersActions>Our values</button> }
         @if (v.on()) { <p uioCareersFooter>Don't see your role?</p> }
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
         </ng-template>
       </section>`,
      {
        jobs: [{ title: "Designer", href: "pd", department: "design" }],
        departments: DEPARTMENTS,
        on: true,
      },
    );
    expect(text(el(".section-header__actions"))).toBe("Our values");
    expect(text(el(".block-careers__footer"))).toBe("Don't see your role?");
    const link = el(".block-careers__title a");
    expect(link.getAttribute("href")).toBe("/app/pd");
    expectHasClasses(link, "router block-careers__link");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-careers__footer")).toBeNull();
  });
});

// ── Events ──────────────────────────────────────────────────────────────────

const EVENTS = [
  {
    id: "systems",
    title: "Systems day",
    href: "#systems",
    day: "14",
    month: "Mar",
    date: "14 March 2026, 18:00",
    dateTime: "2026-03-14T18:00",
    location: "Lisbon studio",
    description: "A day on design systems.",
    image: { src: "day.png", alt: "", width: 640, height: 360 },
    tags: ["Workshop"],
    action: { label: "Register", href: "#register" },
  },
  { title: "Office hours", day: "2", month: "Apr", date: "2 April 2026" },
];

describe("UioEvents", () => {
  it("renders React's defaults: a list of rows beside date blocks", async () => {
    const { el, all } = await render(
      `<section uioEvents title="Upcoming" [events]="v.events()"></section>`,
      { events: EVENTS },
    );
    const host = el("[uioEvents]");
    expectClasses(host, SECTION, "block-events block-events--list block-events--align-start");
    expectHasClasses(host, blockEventsStyles({ variant: "list", align: "start" }));
    expect(text(labelOf(host))).toBe("Upcoming");
    expectClasses(el("ul.block-events__list"), "block-events__list");
    const [first, second] = all("li.block-events__item > article");
    expectClasses(first!, "block-event block-event--linked");
    expectClasses(second!, "block-event");
    // A row ignores the picture: the date block, the details, the action.
    expect([...first!.children].map((child) => child.className)).toEqual([
      "block-event__date",
      "block-event__body",
      "block-event__action",
    ]);
    expect(first!.querySelector("img")).toBeNull();
    const date = first!.querySelector(".block-event__date")!;
    expect(date.getAttribute("aria-hidden")).toBe("true");
    expect(text(date.querySelector(".block-event__day"))).toBe("14");
    expect(text(date.querySelector(".block-event__month"))).toBe("Mar");
    const title = first!.querySelector(".block-event__title")!;
    expect(title.tagName).toBe("H3");
    expectHasClasses(title.querySelector("a")!, "btn btn--link-neutral block-event__link");
    expect(title.querySelector("a")!.getAttribute("href")).toBe("#systems");
    expectHasClasses(
      first!.querySelector(".block-event__tags .tag")!,
      "tag--neutral tag--pill tag--sm",
    );
    expect(first!.querySelector("time")!.getAttribute("datetime")).toBe("2026-03-14T18:00");
    // Untrimmed: a leading space would sit between the separator dot and the text.
    expect(first!.querySelector(".block-event__fact--location")!.textContent).toBe("Lisbon studio");
    expect(text(first!.querySelector(".block-event__description"))).toBe(
      "A day on design systems.",
    );
    const action = first!.querySelector(".block-event__action a")!;
    expectHasClasses(action, "btn btn--secondary btn--sm");
    expect(action.getAttribute("href")).toBe("#register");
    // The least an event has.
    expect([...second!.children].map((child) => child.className)).toEqual([
      "block-event__date",
      "block-event__body",
    ]);
    expect(second!.querySelector("a")).toBeNull();
    expect(second!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(second!.querySelectorAll(".block-event__fact")).toHaveLength(1);
  });

  it("puts each event in a Card for `cards`, the picture under the date block", async () => {
    const { el, all, set } = await render(
      `<section uioEvents [title]="v.title()" [events]="v.events()" variant="cards"
         [columns]="v.columns()" align="center" [headingLevel]="3" aria-label="Events"></section>`,
      { events: EVENTS, columns: undefined, title: "Upcoming" },
    );
    const host = el("[uioEvents]");
    expectHasClasses(host, "block-events--cards block-events--align-center");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expectClasses(
      el("ul.block-events__list"),
      "block-grid block-grid--cols-3 block-grid--gap-md block-events__list",
    );
    const [first, second] = all("article.block-event > .block-event__card");
    expectHasClasses(first!, "card");
    expect([...first!.children].map((child) => child.classList[0])).toEqual([
      "block-event__media",
      "block-event__body",
      "block-event__action",
    ]);
    expectClasses(first!.firstElementChild!, "block-event__media block-event__media--image");
    expect([...first!.firstElementChild!.children].map((child) => child.className)).toEqual([
      "block-event__image",
      "block-event__date",
    ]);
    expect(first!.querySelector("img")!.getAttribute("width")).toBe("640");
    // The media wrapper stays without a picture: it holds the date block.
    expectClasses(second!.firstElementChild!, "block-event__media");
    expect(el(".block-event__title").tagName).toBe("H4");
    await set("columns", 2);
    expect(el("ul.block-events__list").classList).toContain("block-grid--cols-2");
    await set("title", undefined);
    expect(el(".block-event__title").tagName).toBe("H3");
  });

  it("renders its slots only when given, and noEvents only without events", async () => {
    const { el, set } = await render(
      `<section uioEvents title="Upcoming" [events]="v.events()">
         @if (v.on()) { <button uioEventsActions>Calendar</button> }
         @if (v.on()) { <p uioEventsNoEvents>Nothing planned</p> }
         @if (v.on()) { <a uioEventsFooter>Past events</a> }
       </section>`,
      { events: EVENTS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("Calendar");
    expect(text(el(".block-events__footer"))).toBe("Past events");
    expect(el(".block-events__empty")).toBeNull();
    await set("events", []);
    expect(el(".block-events__list")).toBeNull();
    expect(text(el(".block-events__empty"))).toBe("Nothing planned");
    await set("on", false);
    expect(el(".block-events__empty")).toBeNull();
    expect(el(".block-events__footer")).toBeNull();
  });

  it("runs each link's onClick, and takes both through ng-template[uioBlockLink]", async () => {
    const clicked: string[] = [];
    const events = [
      {
        ...EVENTS[0],
        href: "systems",
        onClick: () => clicked.push("event"),
        action: { label: "Register", href: "register", onClick: () => clicked.push("action") },
      },
      { ...EVENTS[1], action: { label: "Remind me", onClick: () => clicked.push("remind") } },
    ];
    const { all, click } = await render(
      `<section uioEvents title="Upcoming" [events]="v.events()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'#/app/' + link.href"></a>
         </ng-template>
       </section>`,
      { events },
    );
    const links = all(".block-event a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "#/app/systems",
      "#/app/register",
      "#/app/undefined",
    ]);
    expectHasClasses(links[0]!, "router block-event__link btn--link-neutral");
    expectHasClasses(links[1]!, "router btn--secondary btn--sm");
    for (const link of links) await click(link);
    expect(clicked).toEqual(["event", "action", "remind"]);

    // Without the override an action that has no href is a button.
    again();
    const plain = await render(
      `<section uioEvents title="Upcoming" [events]="v.events()"></section>`,
      { events: [events[1]] },
    );
    expect(plain.el(".block-event__action button").getAttribute("type")).toBe("button");
  });
});

// ── Changelog ───────────────────────────────────────────────────────────────

const RELEASES = [
  {
    version: "6.4.0",
    date: "12 December 2026",
    dateTime: "2026-12-12",
    title: "Every chart",
    summary: "Forty-four chart types.",
    badge: "Latest",
    content: "Upgrade notes",
    changes: [
      { type: "fixed", text: "Legend spacing" },
      { type: "added", text: "Radar chart", href: "#pr-136" },
      { text: "Housekeeping" },
      { type: "added", text: "Geo map" },
    ],
  },
  { id: "six-three", version: "6.3.0" },
];

describe("UioChangelog", () => {
  it("renders React's defaults: a rail of releases, each an article with an anchor", async () => {
    const { el, all } = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()"></section>`,
      { releases: RELEASES },
    );
    const host = el("[uioChangelog]");
    expectClasses(
      host,
      SECTION,
      "block-changelog block-changelog--rail block-changelog--align-start",
    );
    expectHasClasses(host, blockChangelogStyles({ variant: "rail", align: "start" }));
    expect(text(labelOf(host))).toBe("Changelog");
    expect(el("ol.block-changelog__list")).not.toBeNull();
    const [first, second] = all("li.block-changelog__item > article.block-changelog__release");
    expect(first!.id).toBe("6.4.0");
    expect(second!.id).toBe("six-three");
    const version = first!.querySelector(".block-changelog__version")!;
    expect(version.tagName).toBe("H3");
    expectClasses(version, "block-changelog__version text-strong-heading-small");
    const anchor = version.querySelector("a.block-changelog__anchor")!;
    expect(anchor.getAttribute("href")).toBe("#6.4.0");
    expect(text(anchor)).toBe("6.4.0");
    expect(second!.querySelector("a")!.getAttribute("href")).toBe("#six-three");
    expectHasClasses(
      first!.querySelector(".block-changelog__badge")!,
      "tag tag--brand tag--sm tag--subdued",
    );
    const time = first!.querySelector("time.block-changelog__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-12-12");
    expect(text(time)).toBe("12 December 2026");
    expect(text(first!.querySelector("p.block-changelog__title"))).toBe("Every chart");
    expect(text(first!.querySelector("p.block-changelog__summary"))).toBe(
      "Forty-four chart types.",
    );
    // No template, no content.
    expect(first!.querySelector(".block-changelog__content")).toBeNull();
    // The least a release has: its version alone.
    expect([...second!.querySelector(".block-changelog__meta")!.children]).toHaveLength(1);
    expect([...second!.querySelector(".block-changelog__body")!.children]).toHaveLength(0);
  });

  it("gathers changes by kind in the vocabulary's order, the unnamed last", async () => {
    const { el, all, set } = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()"
         [changeLabels]="v.labels()"></section>`,
      { releases: RELEASES, labels: undefined },
    );
    const groups = all("ul.block-changelog__groups > li.block-changelog__group");
    expect(groups.map((group) => text(group.querySelector(".block-changelog__kind")))).toEqual([
      "Added",
      "Fixed",
      undefined,
    ]);
    expect(texts([...groups[0]!.querySelectorAll(".block-changelog__change-text")])).toEqual([
      "Radar chart",
      "Geo map",
    ]);
    expectHasClasses(
      groups[0]!.querySelector(".block-changelog__kind")!,
      "tag tag--success tag--sm tag--subdued",
    );
    expectHasClasses(groups[1]!.querySelector(".block-changelog__kind")!, "tag--neutral");
    expectHasClasses(
      groups[0]!.querySelector("ul.block-changelog__changes")!,
      "text-default-body-medium",
    );
    expect(el(".block-changelog__change-main")).toBeNull();
    await set("labels", { added: "New" });
    expect(text(el(".block-changelog__kind"))).toBe("New");
    expect(text(all(".block-changelog__kind")[1])).toBe("Fixed");
  });

  it("keeps the order given with groupChanges off, a Tag a line", async () => {
    const { el, all } = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()" [groupChanges]="false"></section>`,
      { releases: RELEASES },
    );
    expect(el(".block-changelog__groups")).toBeNull();
    expectClasses(
      el("ul.block-changelog__changes"),
      "block-changelog__changes block-changelog__changes--flat text-default-body-medium",
    );
    const lines = all("li.block-changelog__change");
    expect(lines.map((line) => text(line.querySelector(".block-changelog__change-text")))).toEqual([
      "Legend spacing",
      "Radar chart",
      "Housekeeping",
      "Geo map",
    ]);
    expect(lines.map((line) => text(line.querySelector(".block-changelog__kind")))).toEqual([
      "Fixed",
      "Added",
      undefined,
      "Added",
    ]);
    expect([...lines[0]!.children].map((child) => child.classList[0])).toEqual([
      "block-changelog__kind",
      "block-changelog__change-main",
    ]);
    expectHasClasses(lines[0]!.firstElementChild!, "tag tag--neutral tag--sm");
    expect([...lines[2]!.children].map((child) => child.classList[0])).toEqual([
      "block-changelog__change-main",
    ]);
  });

  it("links a change by an icon named by the label and the change's text", async () => {
    const { el, all, set } = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()"
         [changeLinkLabel]="v.label()"></section>`,
      { releases: RELEASES, label: "View change" },
    );
    expect(all(".block-changelog__change a")).toHaveLength(1);
    const link = el("a.block-changelog__change-link");
    expect(link.getAttribute("href")).toBe("#pr-136");
    expect(link.getAttribute("aria-label")).toBe("View change: Radar chart");
    expectHasClasses(link, "btn btn--ghost btn--sm");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(link.querySelector("svg[data-glyph]")).not.toBeNull();
    expect(text(link)).toBe("");
    expect(link.previousElementSibling?.className).toBe("block-changelog__change-text");
    await set("label", "Pull request");
    expect(el("a.block-changelog__change-link").getAttribute("aria-label")).toBe(
      "Pull request: Radar chart",
    );

    again();
    const routed = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
         </ng-template>
       </section>`,
      { releases: [{ version: "1.0.0", changes: [{ text: "First", href: "pr-1" }] }] },
    );
    const own = routed.el(".block-changelog__change a");
    expect(own.getAttribute("href")).toBe("/app/pr-1");
    expectHasClasses(own, "router block-changelog__change-link btn--ghost");
    expect(own.getAttribute("aria-label")).toBe("View change: First");
  });

  it("draws a release's content through ng-template[uioChangelogItemContent]", async () => {
    const { all } = await render(
      `<section uioChangelog title="Changelog" [releases]="v.releases()">
         <ng-template uioChangelogItemContent let-item let-index="index">
           <p class="notes">{{ index }}: {{ item.content }}</p>
         </ng-template>
       </section>`,
      { releases: RELEASES },
    );
    const contents = all(".block-changelog__content");
    // Only the release that has content, between its summary and its changes.
    expect(contents).toHaveLength(1);
    expect(text(contents[0]!.querySelector(".notes"))).toBe("0: Upgrade notes");
    expect(contents[0]!.previousElementSibling?.classList[0]).toBe("block-changelog__summary");
    expect(contents[0]!.nextElementSibling?.classList[0]).toBe("block-changelog__groups");
  });

  it("takes variant, align and headingLevel, and its slots only when given", async () => {
    const { el, set } = await render(
      `<section uioChangelog [title]="v.title()" [releases]="v.releases()" variant="list"
         align="center" [headingLevel]="4" aria-label="Releases">
         @if (v.on()) { <a uioChangelogActions>RSS</a> }
         @if (v.on()) { <nav uioChangelogFooter>Older</nav> }
       </section>`,
      { releases: RELEASES, on: true, title: "Changelog" },
    );
    const host = el("[uioChangelog]");
    expectHasClasses(host, "block-changelog--list block-changelog--align-center");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header__title").tagName).toBe("H4");
    expect(el(".block-changelog__version").tagName).toBe("H5");
    expect(text(el(".section-header__actions"))).toBe("RSS");
    expect(text(el(".block-changelog__footer"))).toBe("Older");
    await set("on", false);
    await set("title", undefined);
    expect(el(".block-changelog__footer")).toBeNull();
    expect(el(".section-header")).toBeNull();
    expect(el(".block-changelog__version").tagName).toBe("H4");
    await set("releases", []);
    expect(el("ol.block-changelog__list").children).toHaveLength(0);
  });
});

// ── LinkPage ────────────────────────────────────────────────────────────────

const LINKS = [
  {
    label: "Read the docs",
    href: "#docs",
    description: "Start here",
    icon: "globe",
    featured: true,
  },
  { id: "mail", label: "Newsletter", href: "#news", target: "_blank", rel: "noreferrer" },
];
const SOCIALS = [
  { label: "Website", href: "#site", icon: "globe" },
  { label: "Email", href: "#mail" },
];

describe("UioLinkPage", () => {
  it("renders React's defaults: a filled page, the name as its h1, the links in a nav", async () => {
    const { el, all } = await render(
      `<main uioLinkPage name="Vinny Rossi" [links]="v.links()"></main>`,
      { links: LINKS },
    );
    const host = el("[uioLinkPage]");
    expectClasses(host, "block-link-page block-link-page--tone-default block-link-page--fill");
    expectClasses(host, blockLinkPageStyles({ tone: "default", fill: true }));
    expect(host.hasAttribute("data-tone")).toBe(false);
    expect(host.classList).not.toContain("block-section");
    expect([...host.children].map((child) => child.className)).toEqual(["block-link-page__inner"]);
    const header = el("header.block-link-page__header");
    const avatar = header.querySelector(".avatar")!;
    expectHasClasses(avatar, "avatar avatar--xl block-link-page__avatar");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(text(avatar)).toBe("VR");
    const name = header.querySelector(".block-link-page__name")!;
    expect(name.tagName).toBe("H1");
    expectClasses(name, "block-link-page__name text-strong-heading-medium");
    expect(text(name)).toBe("Vinny Rossi");
    expect(el(".block-link-page__description")).toBeNull();
    expect(el("nav.block-link-page__nav").getAttribute("aria-label")).toBe("Links");
    expect(all("ul.block-link-page__links > li.block-link-page__item")).toHaveLength(2);
    expect(el(".block-link-page__socials")).toBeNull();
    expect(el(".block-link-page__footer")).toBeNull();
  });

  it("draws each stacked link as a large Button: featured primary, the rest secondary", async () => {
    const clicked: string[] = [];
    const { all, click } = await render(
      `<div uioLinkPage name="Vinny" [links]="v.links()"></div>`,
      {
        links: [{ ...LINKS[0], onClick: () => clicked.push("docs") }, LINKS[1]],
      },
    );
    const [featured, plain] = all(".block-link-page__item > a");
    expectHasClasses(featured!, "btn btn--primary btn--lg block-link-page__link");
    expectHasClasses(plain!, "btn btn--secondary btn--lg block-link-page__link");
    expect(featured!.getAttribute("href")).toBe("#docs");
    expect(featured!.hasAttribute("data-block-link")).toBe(true);
    // The icon, then the text: the label over its line of detail.
    expect(
      featured!.firstElementChild?.querySelector("svg[data-glyph]") ??
        featured!.querySelector("svg[data-glyph]"),
    ).not.toBeNull();
    const words = featured!.querySelector(".block-link-page__text")!;
    expect(featured!.lastElementChild).toBe(words);
    expect(text(words.querySelector(".block-link-page__label"))).toBe("Read the docs");
    expectClasses(
      words.querySelector(".block-link-page__detail")!,
      "block-link-page__detail text-default-body-small",
    );
    expect(text(words.querySelector(".block-link-page__detail"))).toBe("Start here");
    expect(plain!.querySelector("svg")).toBeNull();
    expect(plain!.querySelector(".block-link-page__detail")).toBeNull();
    expect(text(plain)).toBe("Newsletter");
    expect(plain!.getAttribute("target")).toBe("_blank");
    expect(plain!.getAttribute("rel")).toBe("noreferrer");
    expect(featured!.hasAttribute("target")).toBe(false);
    await click(featured!);
    expect(clicked).toEqual(["docs"]);
  });

  it("draws a social as an icon named by its label, or as a text link", async () => {
    const { el, all, set } = await render(
      `<div uioLinkPage name="Vinny" [links]="v.links()" [socials]="v.socials()"
         [socialsLabel]="v.label()" linksLabel="My links"></div>`,
      { links: LINKS, socials: SOCIALS, label: "Social profiles" },
    );
    expect(el("nav.block-link-page__nav").getAttribute("aria-label")).toBe("My links");
    const list = el("ul.block-link-page__socials");
    expect(list.getAttribute("aria-label")).toBe("Social profiles");
    const [icon, words] = all(".block-link-page__socials > li > a");
    expectHasClasses(icon!, "btn btn--ghost btn--md");
    expect(icon!.getAttribute("aria-label")).toBe("Website");
    expect(icon!.querySelector("svg[data-glyph]")).not.toBeNull();
    expect(text(icon)).toBe("");
    expectHasClasses(words!, "btn btn--link-neutral");
    expect(words!.hasAttribute("aria-label")).toBe(false);
    expect(text(words)).toBe("Email");
    await set("label", "Elsewhere");
    expect(list.getAttribute("aria-label")).toBe("Elsewhere");
    await set("socials", []);
    expect(el(".block-link-page__socials")).toBeNull();
    await set("links", []);
    expect(el(".block-link-page__nav")).toBeNull();
  });

  it("takes tone, fill, headingLevel, a description and a caller's class", async () => {
    const { el, set } = await render(
      `<div uioLinkPage class="mine" name="Vinny" description="Design engineer" [links]="[]"
         [tone]="v.tone()" [fill]="v.fill()" [headingLevel]="v.level()"></div>`,
      { tone: "inverse", fill: false, level: 2 },
    );
    const host = el("[uioLinkPage]");
    expectClasses(host, "mine block-link-page block-link-page--tone-inverse");
    expect(host.getAttribute("data-tone")).toBe("inverse");
    expect(el(".block-link-page__name").tagName).toBe("H2");
    expectClasses(
      el("p.block-link-page__description"),
      "block-link-page__description text-default-body-medium",
    );
    for (const tone of ["subtle", "none", "default"]) {
      await set("tone", tone);
      expect(host.classList).toContain(`block-link-page--tone-${tone}`);
      expect(host.hasAttribute("data-tone")).toBe(false);
    }
    await set("fill", true);
    await set("level", 5);
    expect(host.classList).toContain("block-link-page--fill");
    expect(el(".block-link-page__name").tagName).toBe("H5");
  });

  it("renders its footer when given, and links through ng-template[uioBlockLink]", async () => {
    const { el, all, set } = await render(
      `<div uioLinkPage name="Vinny" [links]="v.links()" [socials]="v.socials()">
         @if (v.on()) { <span uioLinkPageFooter>Made with care</span> }
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
         </ng-template>
       </div>`,
      {
        links: [{ label: "Docs", href: "docs", icon: "globe", description: "Start here" }],
        socials: [{ label: "Website", href: "site", icon: "globe" }],
        on: true,
      },
    );
    expectClasses(
      el(".block-link-page__footer"),
      "block-link-page__footer text-default-body-small",
    );
    expect(text(el(".block-link-page__footer"))).toBe("Made with care");
    const links = all("a.router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app/docs", "/app/site"]);
    expectHasClasses(links[0]!, "btn--secondary btn--lg block-link-page__link");
    expect(text(links[0]!.querySelector(".block-link-page__detail"))).toBe("Start here");
    expect(links[1]!.getAttribute("aria-label")).toBe("Website");
    await set("on", false);
    expect(el(".block-link-page__footer")).toBeNull();
  });
});

// ── PageLoader ──────────────────────────────────────────────────────────────

const INDICATOR = ".block-page-loader__indicator";

describe("UioPageLoader", () => {
  it("renders React's defaults: a spinner, a status named Loading, at once", async () => {
    const { el } = await render(`<div uioPageLoader></div>`);
    const host = el("[uioPageLoader]");
    expectClasses(host, "block-page-loader block-page-loader--spinner block-page-loader--active");
    expectClasses(
      host,
      blockPageLoaderStyles({ variant: "spinner", fill: false, wrapping: false, active: true }),
    );
    expect([...host.children].map((child) => child.className)).toEqual([
      "block-page-loader__indicator",
    ]);
    const status = el(INDICATOR);
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-label")).toBe("Loading");
    const spinner = status.querySelector(".spinner")!;
    expectHasClasses(spinner, "spinner--xl");
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(spinner.hasAttribute("role")).toBe(false);
    expect(el(".block-page-loader__label")).toBeNull();
  });

  it("is in the first render too, with no delay to wait out", async () => {
    const { el } = await render(`<div uioPageLoader></div>`, {}, { before: "mount" });
    expect(el("[uioPageLoader]").classList).toContain("block-page-loader--active");
    expect(el(INDICATOR)).not.toBeNull();
  });

  it("shows its label for a spinner, which then names the status itself", async () => {
    const { el, set } = await render(
      `<div uioPageLoader [label]="v.label()" [showLabel]="v.show()" [variant]="v.variant()"
         [fill]="v.fill()"></div>`,
      { label: "Loading posts", show: true, variant: "spinner", fill: true },
    );
    const host = el("[uioPageLoader]");
    expect(host.classList).toContain("block-page-loader--fill");
    expect(el(INDICATOR).hasAttribute("aria-label")).toBe(false);
    expectClasses(
      el("span.block-page-loader__label"),
      "block-page-loader__label text-default-body-medium",
    );
    expect(text(el(".block-page-loader__label"))).toBe("Loading posts");
    await set("show", false);
    expect(el(INDICATOR).getAttribute("aria-label")).toBe("Loading posts");
    expect(el(".block-page-loader__label")).toBeNull();
    // A bar shows no label: it stays the accessible name.
    await set("show", true);
    await set("variant", "bar");
    expect(host.classList).toContain("block-page-loader--bar");
    expect(el(INDICATOR).getAttribute("aria-label")).toBe("Loading posts");
    expect(el(".block-page-loader__label")).toBeNull();
    expect(el(".spinner")).toBeNull();
    const bar = el(".block-page-loader__bar");
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    expectHasClasses(bar.querySelector(".progress")!, "progress--sm progress--linear");
    await set("fill", false);
    expect(host.classList).not.toContain("block-page-loader--fill");
  });

  it("renders nothing at all when it isn't loading and wraps nothing", async () => {
    const { el, set } = await render(
      `<div class="page"><div uioPageLoader [loading]="v.loading()"></div><p>After</p></div>`,
      { loading: false },
    );
    expect(el(".block-page-loader")).toBeNull();
    expect(el(".page").children).toHaveLength(1);
    // The next load puts it back where it was.
    await set("loading", true);
    expect(el(".page").firstElementChild?.classList).toContain("block-page-loader--active");
    expect(el(INDICATOR)).not.toBeNull();
    await set("loading", false);
    expect(el(".block-page-loader")).toBeNull();
  });

  it("stands over its content: busy and inert while it loads, untouched after", async () => {
    const { el, set } = await render(
      `<div uioPageLoader [loading]="v.loading()">
         <div uioPageLoaderContent class="posts"><input id="kept" /></div>
       </div>`,
      { loading: true },
    );
    const host = el("[uioPageLoader]");
    expectHasClasses(host, "block-page-loader--wrapping block-page-loader--active");
    const content = el(".block-page-loader__content");
    expect(content.getAttribute("aria-busy")).toBe("true");
    expect(content.getAttribute("inert")).toBe("");
    expect(content.firstElementChild?.className).toBe("posts");
    // The content first, then the indicator over it.
    expect([...host.children].map((child) => child.className)).toEqual([
      "block-page-loader__content",
      "block-page-loader__indicator",
    ]);
    const kept = el("#kept") as HTMLInputElement;
    kept.value = "draft";
    await set("loading", false);
    expectClasses(host, "block-page-loader block-page-loader--spinner block-page-loader--wrapping");
    expect(el(".block-page-loader__content")).toBe(content);
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(content.hasAttribute("inert")).toBe(false);
    expect(el(INDICATOR)).toBeNull();
    // Nothing the content holds is lost.
    expect(el("#kept")).toBe(kept);
    expect(kept.value).toBe("draft");
  });

  it("shows nothing before mount with a delay: the empty wrapper, the content untouched", async () => {
    const { el } = await render(
      `<div id="alone" uioPageLoader [delay]="200"></div>
       <div id="over" uioPageLoader [delay]="200"><div uioPageLoaderContent>Posts</div></div>`,
      {},
      { before: "mount" },
    );
    expectClasses(el("#alone"), "block-page-loader block-page-loader--spinner");
    expect(el("#alone").children).toHaveLength(0);
    expectClasses(
      el("#over"),
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    const content = el("#over .block-page-loader__content");
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(content.hasAttribute("inert")).toBe(false);
    expect(el(INDICATOR)).toBeNull();
  });

  describe("with a delay", () => {
    const tick = async (ms: number, settle: () => Promise<void>) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      await settle();
    };

    it("shows the indicator, the class and the content's state together once it passes", async () => {
      const { el, settle } = await render(
        `<div uioPageLoader [delay]="60"><div uioPageLoaderContent>Posts</div></div>`,
      );
      const host = el("[uioPageLoader]");
      const content = el(".block-page-loader__content");
      expect(host.classList).not.toContain("block-page-loader--active");
      expect(el(INDICATOR)).toBeNull();
      expect(content.hasAttribute("inert")).toBe(false);
      await tick(90, settle);
      expect(host.classList).toContain("block-page-loader--active");
      expect(el(INDICATOR)).not.toBeNull();
      expect(content.getAttribute("aria-busy")).toBe("true");
      expect(content.getAttribute("inert")).toBe("");
    });

    it("never shows for a load that ends inside it, and waits again for the next", async () => {
      const { el, set, settle } = await render(
        `<div uioPageLoader [loading]="v.loading()" [delay]="v.delay()">
           <div uioPageLoaderContent>Posts</div>
         </div>`,
        { loading: true, delay: 60 },
      );
      await set("loading", false);
      await tick(90, settle);
      expect(el(INDICATOR)).toBeNull();
      await set("loading", true);
      expect(el(INDICATOR)).toBeNull();
      await tick(90, settle);
      expect(el(INDICATOR)).not.toBeNull();
      // A changed delay waits again.
      await set("delay", 80);
      expect(el(INDICATOR)).toBeNull();
      expect(el("[uioPageLoader]").classList).not.toContain("block-page-loader--active");
      await tick(110, settle);
      expect(el(INDICATOR)).not.toBeNull();
      // No delay: at once.
      await set("delay", 0);
      expect(el(INDICATOR)).not.toBeNull();
    });

    it("calls the wait off when it is destroyed", async () => {
      const clear = vi.spyOn(globalThis, "clearTimeout");
      const { set } = await render(`@if (v.on()) { <div uioPageLoader [delay]="600000"></div> }`, {
        on: true,
      });
      const before = clear.mock.calls.length;
      await set("on", false);
      expect(clear.mock.calls.length).toBeGreaterThan(before);
      clear.mockRestore();
    });
  });
});

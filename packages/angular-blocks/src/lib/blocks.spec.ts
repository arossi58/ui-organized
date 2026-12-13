/**
 * The blocks in jsdom, from the built package: Section, Container and Grid,
 * then the marketing blocks.
 *
 * The spec imports `dist/`, not `src/`, for the reason angular-charts' does:
 * the blocks declare their inputs with `input()`, which only the Angular
 * compiler recognises, and this suite runs on JIT with no compiler plugin (see
 * vitest.config.ts). ng-packagr's partial declarations are linked by the JIT
 * compiler at runtime, so what is bound here is exactly what ships. CI's setup
 * step builds every package before any test.
 *
 * Classes are compared as sets. Angular keeps a `[class]` binding's classes in
 * a sorted map, so `tone="subtle"` comes out as `… --padding-md --subtle`
 * where React writes `… --subtle --padding-md`; no stylesheet can tell, and
 * the parity harness sorts them too. They are asserted as literals as well as
 * against blocks-core's recipes: the literals are what React renders, so a
 * recipe that drifted would still fail here rather than move both sides at once.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockGridStyles,
  blockSectionStyles,
  cx,
  type BlockGridColumns,
  type BlockGridGap,
  type BlockPadding,
  type BlockTone,
  type BlockWidth,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioCallToAction,
  UioCallToActionActions,
  UioCallToActionForm,
  UioCallToActionMedia,
  UioContainer,
  UioFeatureGrid,
  UioFeatureGridActions,
  UioFeatureGridFooter,
  UioFeatureGridItemMedia,
  UioFooter,
  UioFooterBrand,
  UioFooterNewsletter,
  UioFooterSocial,
  UioGrid,
  UioHero,
  UioHeroActions,
  UioHeroBadge,
  UioHeroContent,
  UioHeroMedia,
  UioMetrics,
  UioMetricsActions,
  UioMetricsFooter,
  UioProse,
  UioSection,
  UioSplitSection,
  UioSplitSectionActions,
  UioSplitSectionContent,
  UioSplitSectionMedia,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const TONES: BlockTone[] = ["default", "subtle", "inverse", "none"];
const PADDINGS: BlockPadding[] = ["none", "sm", "md", "lg"];
const WIDTHS: BlockWidth[] = ["sm", "md", "lg", "full"];
const COLUMNS: BlockGridColumns[] = [1, 2, 3, 4];
const GAPS: BlockGridGap[] = ["md", "lg"];

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
// Vitest has no TestBed integration of its own, so each test starts a fresh module.
afterEach(() => TestBed.resetTestingModule());

/**
 * Mount `template` in a host whose signals the template can bind. One host
 * class per call, since a template is fixed when its component is compiled.
 */
async function mount(template: string) {
  @Component({
    standalone: true,
    imports: [UioSection, UioContainer, UioGrid],
    template,
  })
  class Host {
    readonly tone = signal<BlockTone>("default");
    readonly padding = signal<BlockPadding>("md");
    readonly width = signal<BlockWidth>("lg");
    readonly columns = signal<BlockGridColumns>(3);
    readonly gap = signal<BlockGridGap>("md");
    readonly flag = signal(false);
  }

  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    state: fixture.componentInstance,
    el: (selector: string) => root.querySelector<HTMLElement>(selector)!,
    async settle() {
      fixture.detectChanges();
      await fixture.whenStable();
    },
  };
}

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
/** `el` carries exactly these classes, in any order. */
const expectClasses = (el: Element, ...classes: string[]) =>
  expect([...el.classList].sort()).toEqual(classSet(classes.join(" ")));

describe("UioSection", () => {
  it("renders React's defaults: tone default, padding md, width lg, no data-tone", async () => {
    const { el } = await mount(`<section id="s" uioSection><p>Content</p></section>`);
    const section = el("#s");
    expectClasses(section, "block-section block-section--default block-section--padding-md");
    expectClasses(section, blockSectionStyles({ tone: "default", padding: "md" }));
    expect(section.hasAttribute("data-tone")).toBe(false);

    // One child, the inner column, holding the projected content.
    expect(section.children).toHaveLength(1);
    const inner = section.firstElementChild as HTMLElement;
    expect(inner.tagName).toBe("DIV");
    expectClasses(inner, "block-container block-container--lg block-section__inner");
    expectClasses(inner, cx(blockContainerStyles({ width: "lg" }), BLOCK_SECTION_INNER_CLASS));
    expect(inner.children).toHaveLength(1);
    expect(inner.firstElementChild!.outerHTML).toBe("<p>Content</p>");
  });

  it("takes every tone, and sets data-tone for inverse alone", async () => {
    const { state, el, settle } = await mount(
      `<section id="s" uioSection [tone]="tone()"><p>Content</p></section>`,
    );
    for (const tone of TONES) {
      state.tone.set(tone);
      await settle();
      const section = el("#s");
      expectClasses(section, `block-section block-section--${tone} block-section--padding-md`);
      expect(section.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
    }
  });

  it("removes data-tone when inverse changes back", async () => {
    const { state, el, settle } = await mount(
      `<section id="s" uioSection [tone]="tone()"><p>Content</p></section>`,
    );
    state.tone.set("inverse");
    await settle();
    expect(el("#s").getAttribute("data-tone")).toBe("inverse");
    state.tone.set("subtle");
    await settle();
    expect(el("#s").hasAttribute("data-tone")).toBe(false);
  });

  it("sets data-tone from a static tone", async () => {
    const { el } = await mount(`<section id="s" uioSection tone="inverse"></section>`);
    expect(el("#s").getAttribute("data-tone")).toBe("inverse");
    expectClasses(el("#s"), blockSectionStyles({ tone: "inverse", padding: "md" }));
  });

  it("takes every padding", async () => {
    const { state, el, settle } = await mount(
      `<section id="s" uioSection [padding]="padding()"><p>Content</p></section>`,
    );
    for (const padding of PADDINGS) {
      state.padding.set(padding);
      await settle();
      expectClasses(
        el("#s"),
        `block-section block-section--default block-section--padding-${padding}`,
      );
    }
  });

  it("puts width on the inner column, never the band", async () => {
    const { state, el, settle } = await mount(
      `<section id="s" uioSection [width]="width()"><p>Content</p></section>`,
    );
    for (const width of WIDTHS) {
      state.width.set(width);
      await settle();
      const section = el("#s");
      expectClasses(section, "block-section block-section--default block-section--padding-md");
      expectClasses(
        section.firstElementChild!,
        `block-container block-container--${width} block-section__inner`,
      );
    }
  });

  it.each(["footer", "main", "aside", "header", "div"])("renders on a <%s> host", async (tag) => {
    const { el } = await mount(`<${tag} id="s" uioSection tone="subtle"><p>Content</p></${tag}>`);
    const host = el("#s");
    expect(host.tagName).toBe(tag.toUpperCase());
    expectClasses(host, "block-section block-section--subtle block-section--padding-md");
    expect(host.children).toHaveLength(1);
    expectClasses(
      host.firstElementChild!,
      "block-container block-container--lg block-section__inner",
    );
    expect(host.querySelector(".block-section__inner > p")!.textContent).toBe("Content");
  });

  it("keeps a caller's class beside its own, through an input change", async () => {
    const { state, el, settle } = await mount(
      `<section id="s" uioSection class="page-hero spaced" [class.is-on]="flag()" [tone]="tone()">
        <p>Content</p>
      </section>`,
    );
    expectClasses(
      el("#s"),
      "page-hero spaced block-section block-section--default block-section--padding-md",
    );

    state.tone.set("inverse");
    state.flag.set(true);
    await settle();
    expectClasses(
      el("#s"),
      "page-hero spaced is-on block-section block-section--inverse block-section--padding-md",
    );
    expect(el("#s").getAttribute("data-tone")).toBe("inverse");
    // The caller's class stays on the band, not the inner column.
    expectClasses(
      el("#s").firstElementChild!,
      "block-container block-container--lg block-section__inner",
    );
  });

  it("holds a Grid in its inner column", async () => {
    const { el } = await mount(`
      <section id="s" uioSection>
        <div uioGrid [columns]="2"><div>One</div><div>Two</div></div>
      </section>
    `);
    const grid = el("#s > .block-section__inner > .block-grid");
    expectClasses(grid, "block-grid block-grid--cols-2 block-grid--gap-md");
    expect(grid.children).toHaveLength(2);
  });
});

describe("UioContainer", () => {
  it("renders React's default: width lg, children in place", async () => {
    const { el } = await mount(`<div id="c" uioContainer><p>Content</p><p>More</p></div>`);
    const container = el("#c");
    expectClasses(container, "block-container block-container--lg");
    expectClasses(container, blockContainerStyles({ width: "lg" }));
    // No wrapper: the caller's children are the column's.
    expect([...container.children].map((child) => child.outerHTML)).toEqual([
      "<p>Content</p>",
      "<p>More</p>",
    ]);
    expect(container.hasAttribute("data-tone")).toBe(false);
  });

  it("takes every width", async () => {
    const { state, el, settle } = await mount(
      `<div id="c" uioContainer [width]="width()"><p>Content</p></div>`,
    );
    for (const width of WIDTHS) {
      state.width.set(width);
      await settle();
      expectClasses(el("#c"), `block-container block-container--${width}`);
    }
  });

  it.each(["section", "main", "article", "nav"])("renders on a <%s> host", async (tag) => {
    const { el } = await mount(`<${tag} id="c" uioContainer width="sm"><p>Content</p></${tag}>`);
    const host = el("#c");
    expect(host.tagName).toBe(tag.toUpperCase());
    expectClasses(host, "block-container block-container--sm");
    expect(host.firstElementChild!.outerHTML).toBe("<p>Content</p>");
  });

  it("keeps a caller's class beside its own, through an input change", async () => {
    const { state, el, settle } = await mount(
      `<div id="c" uioContainer class="narrow-copy" [width]="width()"><p>Content</p></div>`,
    );
    expectClasses(el("#c"), "narrow-copy block-container block-container--lg");
    state.width.set("md");
    await settle();
    expectClasses(el("#c"), "narrow-copy block-container block-container--md");
  });
});

describe("UioGrid", () => {
  it("renders React's defaults: 3 columns, gap md, cells in place", async () => {
    const { el } = await mount(`<div id="g" uioGrid><div>One</div><div>Two</div></div>`);
    const grid = el("#g");
    expectClasses(grid, "block-grid block-grid--cols-3 block-grid--gap-md");
    expectClasses(grid, blockGridStyles({ columns: 3, gap: "md" }));
    expect([...grid.children].map((child) => child.outerHTML)).toEqual([
      "<div>One</div>",
      "<div>Two</div>",
    ]);
  });

  it("takes every column count", async () => {
    const { state, el, settle } = await mount(
      `<div id="g" uioGrid [columns]="columns()"><div>One</div></div>`,
    );
    for (const columns of COLUMNS) {
      state.columns.set(columns);
      await settle();
      expectClasses(el("#g"), `block-grid block-grid--cols-${columns} block-grid--gap-md`);
    }
  });

  it("takes every gap", async () => {
    const { state, el, settle } = await mount(
      `<div id="g" uioGrid [gap]="gap()"><div>One</div></div>`,
    );
    for (const gap of GAPS) {
      state.gap.set(gap);
      await settle();
      expectClasses(el("#g"), `block-grid block-grid--cols-3 block-grid--gap-${gap}`);
    }
  });

  it("renders on a <ul> host, with list items as cells", async () => {
    const { el } = await mount(
      `<ul id="g" uioGrid [columns]="4" gap="lg"><li>One</li><li>Two</li></ul>`,
    );
    const grid = el("#g");
    expect(grid.tagName).toBe("UL");
    expectClasses(grid, "block-grid block-grid--cols-4 block-grid--gap-lg");
    expect([...grid.children].map((child) => child.tagName)).toEqual(["LI", "LI"]);
  });

  it.each(["section", "ol"])("renders on a <%s> host", async (tag) => {
    const { el } = await mount(`<${tag} id="g" uioGrid [columns]="2"></${tag}>`);
    expect(el("#g").tagName).toBe(tag.toUpperCase());
    expectClasses(el("#g"), "block-grid block-grid--cols-2 block-grid--gap-md");
  });

  it("keeps a caller's class beside its own, through an input change", async () => {
    const { state, el, settle } = await mount(
      `<div id="g" uioGrid class="cards" [columns]="columns()"><div>One</div></div>`,
    );
    expectClasses(el("#g"), "cards block-grid block-grid--cols-3 block-grid--gap-md");
    state.columns.set(1);
    await settle();
    expectClasses(el("#g"), "cards block-grid block-grid--cols-1 block-grid--gap-md");
    expect(el("#g").hasAttribute("data-tone")).toBe(false);
  });
});

// ── The marketing blocks ────────────────────────────────────────────────────
//
// The parity cases compare every block's markup with React's element for
// element; these cover what they don't: every value of every input, slots
// arriving after the first render, the link override, and how a caller names
// a section.

const BLOCK_IMPORTS = [
  UioSplitSection,
  UioSplitSectionMedia,
  UioSplitSectionActions,
  UioSplitSectionContent,
  UioHero,
  UioHeroBadge,
  UioHeroActions,
  UioHeroMedia,
  UioHeroContent,
  UioFeatureGrid,
  UioFeatureGridActions,
  UioFeatureGridFooter,
  UioFeatureGridItemMedia,
  UioMetrics,
  UioMetricsActions,
  UioMetricsFooter,
  UioCallToAction,
  UioCallToActionActions,
  UioCallToActionForm,
  UioCallToActionMedia,
  UioProse,
  UioFooter,
  UioFooterBrand,
  UioFooterNewsletter,
  UioFooterSocial,
  UioBlockLink,
  UioBlockLinkButton,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which a `(click)` can push to.
 */
async function render(template: string, init: Record<string, unknown> = {}) {
  @Component({ standalone: true, imports: BLOCK_IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: string[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    root,
    log: fixture.componentInstance.log,
    el: (selector: string) => root.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)],
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      fixture.detectChanges();
      await fixture.whenStable();
    },
  };
}

/** `el`'s children, in order, match these selectors one for one. */
function expectChildren(el: Element, ...selectors: string[]) {
  expect([...el.children].map((child, i) => child.matches(selectors[i] ?? ":not(*)"))).toEqual(
    selectors.map(() => true),
  );
}

/** The element `host`'s `aria-labelledby` names, or null. */
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}

const LEVELS = [1, 2, 3, 4, 5, 6] as const;
const slotText = (el: Element | null) => el?.textContent?.trim();

describe("UioSplitSection", () => {
  it("renders React's defaults: media at the end, centred, an h2 that names it", async () => {
    const { el } = await render(`
      <section id="b" uioSplitSection eyebrow="Analytics" title="See every order" description="Live totals.">
        <div uioSplitSectionMedia>Screenshot</div>
      </section>
    `);
    const host = el("#b");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md",
      "block-split block-split--media-end block-split--align-center",
    );
    expect(host.hasAttribute("data-tone")).toBe(false);
    // `title` is an input: the host never keeps it as a tooltip.
    expect(host.hasAttribute("title")).toBe(false);
    expectChildren(host, "div.block-container.block-container--lg.block-section__inner");
    expectChildren(el(".block-section__inner"), "div.block-split__layout");
    expectChildren(el(".block-split__layout"), ".block-split__body", ".block-split__media");
    // SectionHeader at lg, with no align class (start) and no actions of its own.
    expectChildren(el(".block-split__body"), "div.section-header.section-header--lg");
    expectClasses(el(".section-header"), "section-header section-header--lg");
    expect(slotText(el(".section-header__eyebrow"))).toBe("Analytics");
    expect(slotText(el(".section-header__description"))).toBe("Live totals.");
    const title = el(".section-header__title");
    expect(title.tagName).toBe("H2");
    expectChildren(title, "span[id]");
    expect(labelOf(host)).toBe(title.firstElementChild);
    expect(slotText(labelOf(host))).toBe("See every order");
    expect(slotText(el(".block-split__media"))).toBe("Screenshot");
  });

  it("renders the media column even with no media", async () => {
    const { el } = await render(`<section id="b" uioSplitSection title="T"></section>`);
    expect(el(".block-split__media").childElementCount).toBe(0);
    expect(el(".section-header__eyebrow")).toBeNull();
    expect(el(".section-header__description")).toBeNull();
  });

  it("puts the media first for top alone, and sets every position's class", async () => {
    const { el, set } = await render(
      `<section id="b" uioSplitSection title="T" [mediaPosition]="v.position()"><i uioSplitSectionMedia></i></section>`,
      { position: "end" },
    );
    for (const position of ["start", "top", "end"] as const) {
      await set("position", position);
      expect(el("#b").classList.contains(`block-split--media-${position}`)).toBe(true);
      expectChildren(
        el(".block-split__layout"),
        ...(position === "top"
          ? [".block-split__media", ".block-split__body"]
          : [".block-split__body", ".block-split__media"]),
      );
      // The media moves with its column.
      expect(el(".block-split__media > i")).not.toBeNull();
    }
  });

  it("takes align, every heading level, tone, padding and width", async () => {
    const { el, set } = await render(
      `<section id="b" uioSplitSection title="T" [align]="v.align()" [headingLevel]="v.level()"
         [tone]="v.tone()" [padding]="v.padding()" [width]="v.width()"></section>`,
      { align: "start", level: 2, tone: "inverse", padding: "lg", width: "sm" },
    );
    expectClasses(
      el("#b"),
      "block-section block-section--inverse block-section--padding-lg",
      "block-split block-split--media-end block-split--align-start",
    );
    expect(el("#b").getAttribute("data-tone")).toBe("inverse");
    expectClasses(
      el(".block-section__inner"),
      "block-container block-container--sm block-section__inner",
    );
    for (const level of LEVELS) {
      await set("level", level);
      const title = el(".section-header__title");
      expect(title.tagName).toBe(`H${level}`);
      expect(labelOf(el("#b"))).toBe(title.firstElementChild);
    }
  });

  it("wraps actions and content only when they're there, under the heading", async () => {
    const { el, set } = await render(
      `<section id="b" uioSplitSection title="T">
        @if (v.actions()) { <div uioSplitSectionActions>Start</div> }
        @if (v.content()) { <ul uioSplitSectionContent><li>One</li></ul> }
      </section>`,
      { actions: true, content: true },
    );
    // Present at the first render.
    expectChildren(
      el(".block-split__body"),
      ".section-header",
      ".block-split__actions",
      ".block-split__content",
    );
    expect(slotText(el(".block-split__actions > div"))).toBe("Start");
    expect(el(".block-split__content > ul > li")).not.toBeNull();

    await set("actions", false);
    expectChildren(el(".block-split__body"), ".section-header", ".block-split__content");
    await set("content", false);
    expectChildren(el(".block-split__body"), ".section-header");
    // And back, after the first render.
    await set("actions", true);
    expectChildren(el(".block-split__body"), ".section-header", ".block-split__actions");
    expect(slotText(el(".block-split__actions"))).toBe("Start");
  });

  it("drops aria-labelledby for a static aria-label", async () => {
    const { el } = await render(
      `<section id="b" uioSplitSection title="T" aria-label="Order tracking"></section>`,
    );
    expect(el("#b").getAttribute("aria-label")).toBe("Order tracking");
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("follows a bound [attr.aria-label] as it comes and goes", async () => {
    const { el, set } = await render(
      `<section id="b" uioSplitSection title="T" [attr.aria-label]="v.label()"></section>`,
      { label: null },
    );
    expect(slotText(labelOf(el("#b")))).toBe("T");
    await set("label", "Order tracking");
    expect(el("#b").getAttribute("aria-label")).toBe("Order tracking");
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
    await set("label", null);
    expect(el("#b").hasAttribute("aria-label")).toBe(false);
    expect(slotText(labelOf(el("#b")))).toBe("T");
  });

  it("keeps a caller's own aria-labelledby, static or bound", async () => {
    const { el, set } = await render(
      `<p id="elsewhere">Named here</p>
       <section id="s" uioSplitSection title="T" aria-labelledby="elsewhere"></section>
       <section id="b" uioSplitSection title="T" [attr.aria-labelledby]="v.by()"></section>`,
      { by: "elsewhere" },
    );
    expect(el("#s").getAttribute("aria-labelledby")).toBe("elsewhere");
    expect(el("#b").getAttribute("aria-labelledby")).toBe("elsewhere");
    await set("by", null);
    expect(slotText(labelOf(el("#b")))).toBe("T");
  });

  it("renders on any host, keeping the caller's class", async () => {
    const { el } = await render(`<div id="b" uioSplitSection class="mine" title="T"></div>`);
    expect(el("#b").tagName).toBe("DIV");
    expect(el("#b").classList.contains("mine")).toBe(true);
    expect(el("#b").classList.contains("block-split")).toBe(true);
  });

  it("gives each instance its own title id", async () => {
    const { all } = await render(
      `<section uioSplitSection title="One"></section><section uioSplitSection title="Two"></section>`,
    );
    const [one, two] = all("section");
    expect(one!.getAttribute("aria-labelledby")).not.toBe(two!.getAttribute("aria-labelledby"));
    expect(slotText(labelOf(two!))).toBe("Two");
  });
});

describe("UioHero", () => {
  it("renders React's defaults: centred, padding lg, an h1 that names it", async () => {
    const { el } = await render(
      `<section id="b" uioHero title="Every order in one place"></section>`,
    );
    const host = el("#b");
    // lg, not a Section's md.
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-lg block-hero block-hero--center",
    );
    expect(host.hasAttribute("title")).toBe(false);
    expectChildren(el(".block-section__inner"), "div.block-hero__layout");
    expectChildren(el(".block-hero__layout"), "div.block-hero__body");
    expectChildren(el(".block-hero__body"), "div.block-hero__heading");
    expectChildren(el(".block-hero__heading"), "h1.block-hero__title.text-strong-display-medium");
    expect(labelOf(host)).toBe(el("h1"));
    expect(slotText(el("h1"))).toBe("Every order in one place");
  });

  it("puts every slot in its place: badge, title, lead, actions, content, then media", async () => {
    const { el } = await render(`
      <section id="b" uioHero title="T" description="The lead.">
        <div uioHeroMedia>Screenshot</div>
        <div uioHeroContent>Trusted by 12,000 teams</div>
        <div uioHeroActions>Get started</div>
        <div uioHeroBadge>New</div>
      </section>
    `);
    expectChildren(el(".block-hero__layout"), ".block-hero__body", ".block-hero__media");
    expectChildren(
      el(".block-hero__body"),
      ".block-hero__heading",
      ".block-hero__actions",
      ".block-hero__content",
    );
    expectChildren(
      el(".block-hero__heading"),
      ".block-hero__badge",
      "h1.block-hero__title",
      "p.block-hero__description.text-default-body-large",
    );
    expect(slotText(el(".block-hero__badge"))).toBe("New");
    expect(slotText(el(".block-hero__description"))).toBe("The lead.");
    expect(slotText(el(".block-hero__actions"))).toBe("Get started");
    expect(slotText(el(".block-hero__content"))).toBe("Trusted by 12,000 teams");
    expect(slotText(el(".block-hero__media"))).toBe("Screenshot");
  });

  it("renders each slot's wrapper only while the slot is there", async () => {
    const { el, set } = await render(
      `<section id="b" uioHero title="T">
        @if (v.on()) {
          <span uioHeroBadge>New</span>
        }
        @if (v.on()) {
          <div uioHeroMedia>Shot</div>
        }
      </section>`,
      { on: false },
    );
    expect(el(".block-hero__badge")).toBeNull();
    expect(el(".block-hero__media")).toBeNull();
    await set("on", true);
    expect(slotText(el(".block-hero__badge"))).toBe("New");
    expect(slotText(el(".block-hero__media"))).toBe("Shot");
  });

  it("takes every heading level, align, padding and tone", async () => {
    const { el, set } = await render(
      `<section id="b" uioHero title="T" [headingLevel]="v.level()" [align]="v.align()"
         [padding]="v.padding()" [tone]="v.tone()"></section>`,
      { level: 1, align: "start", padding: "md", tone: "inverse" },
    );
    expectClasses(
      el("#b"),
      "block-section block-section--inverse block-section--padding-md block-hero block-hero--start",
    );
    expect(el("#b").getAttribute("data-tone")).toBe("inverse");
    for (const level of LEVELS) {
      await set("level", level);
      const title = el(".block-hero__title");
      expect(title.tagName).toBe(`H${level}`);
      expect(labelOf(el("#b"))).toBe(title);
    }
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section id="b" uioHero title="T" aria-label="Welcome"></section>`,
    );
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
    // The title keeps its id either way.
    expect(el(".block-hero__title").id).not.toBe("");
  });
});

const FEATURES = [
  {
    title: "Live totals",
    description: "Orders update as they happen.",
    icon: "check",
    action: { label: "How totals work", href: "#totals" },
  },
  {
    id: "exports",
    title: "Scheduled exports",
    icon: "info",
    action: { label: "Set up an export", href: "#exports", current: true },
  },
  { title: "Alerts", description: "A message when a payout fails.", media: "alerts.png" },
];

describe("UioFeatureGrid", () => {
  it("renders React's defaults: plain, three columns, start, h3 items under an h2", async () => {
    const { el, all } = await render(
      `<section id="b" uioFeatureGrid eyebrow="Features" title="Everything" description="In one place." [items]="v.items()"></section>`,
      { items: FEATURES },
    );
    const host = el("#b");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md",
      "block-feature-grid block-feature-grid--plain block-feature-grid--align-start",
    );
    expectChildren(
      el(".block-feature-grid__layout"),
      ".section-header",
      "ul.block-feature-grid__list",
    );
    expectClasses(el(".section-header"), "section-header section-header--lg");
    expect(el(".section-header__title").tagName).toBe("H2");
    expect(labelOf(host)).toBe(el(".section-header__title > span"));
    expectClasses(
      el("ul"),
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
    );
    const items = all("ul > li");
    expect(items).toHaveLength(3);
    for (const li of items) expectClasses(li, "block-feature");
    // No Card in plain.
    expect(el(".block-feature__card")).toBeNull();
    expectChildren(items[0]!, ".block-feature__body");
    expectChildren(
      el(".block-feature__body"),
      "div.block-feature__icon",
      "h3.block-feature__title.text-strong-heading-small",
      "p.block-feature__description.text-default-body-medium",
      "div.block-feature__action",
    );
    expectChildren(
      el(".block-feature__icon"),
      "span.featured-icon.featured-icon--lg.featured-icon--brand.featured-icon--subtle",
    );
    // The second has no description, the third no icon or action.
    expectChildren(
      items[1]!.firstElementChild!,
      ".block-feature__icon",
      "h3",
      ".block-feature__action",
    );
    expectChildren(items[2]!.firstElementChild!, "h3", "p");
  });

  it("renders item actions as link Buttons, current ones marked", async () => {
    const { all } = await render(
      `<section uioFeatureGrid title="T" [items]="v.items()"></section>`,
      {
        items: FEATURES,
      },
    );
    const [totals, exports] = all(".block-feature__action > *");
    expect(totals!.tagName).toBe("A");
    expectClasses(totals!, "btn btn--link btn--md text-default-body-large");
    expect(totals!.getAttribute("href")).toBe("#totals");
    expect(totals!.getAttribute("data-block-link")).toBe("");
    expect(totals!.hasAttribute("aria-current")).toBe(false);
    expect(totals!.hasAttribute("type")).toBe(false);
    expect(slotText(totals!)).toBe("How totals work");
    expect(exports!.getAttribute("aria-current")).toBe("page");
  });

  it("renders a link with no href as a button, and runs its onClick", async () => {
    const clicks: string[] = [];
    const { el } = await render(`<section uioFeatureGrid [items]="v.items()"></section>`, {
      items: [{ title: "T", action: { label: "Open", onClick: () => clicks.push("open") } }],
    });
    const button = el(".block-feature__action > button");
    expect(button.getAttribute("type")).toBe("button");
    expectClasses(button, "btn btn--link btn--md text-default-body-large");
    expect(button.getAttribute("data-block-link")).toBe("");
    button.click();
    expect(clicks).toEqual(["open"]);
  });

  it("without a title renders no heading, no aria-labelledby, and h2 items", async () => {
    const { el, set } = await render(
      `<section id="b" uioFeatureGrid [title]="v.title()" [headingLevel]="v.level()" [items]="v.items()"></section>`,
      { title: undefined, level: 2, items: FEATURES },
    );
    expect(el(".section-header")).toBeNull();
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".block-feature__title").tagName).toBe("H2");
    await set("level", 4);
    expect(el(".block-feature__title").tagName).toBe("H4");
    // A title takes the level; the items go one under it, to h6 at most.
    await set("title", "Everything");
    expect(el(".section-header__title").tagName).toBe("H4");
    expect(el(".block-feature__title").tagName).toBe("H5");
    expect(slotText(labelOf(el("#b")))).toBe("Everything");
    for (const [level, item] of [
      [5, "H6"],
      [6, "H6"],
      [1, "H2"],
    ] as const) {
      await set("level", level);
      expect(el(".block-feature__title").tagName).toBe(item);
    }
  });

  it("puts each item in a Card for cards and bento, with the md gap", async () => {
    const { el, all, set } = await render(
      `<section id="b" uioFeatureGrid title="T" [variant]="v.variant()" [items]="v.items()"></section>`,
      { variant: "cards", items: FEATURES },
    );
    for (const variant of ["cards", "bento"] as const) {
      await set("variant", variant);
      expect(el("#b").classList.contains(`block-feature-grid--${variant}`)).toBe(true);
      expect(el("ul").classList.contains("block-grid--gap-md")).toBe(true);
      for (const li of all("ul > li")) {
        expectChildren(li, "div.card.card--default.card--padding-none.block-feature__card");
      }
      expectChildren(el(".block-feature__card"), ".block-feature__body");
    }
  });

  it("spans bento items, clamped to the columns, and nowhere else", async () => {
    const items = [
      { title: "Wide", span: { columns: 2 } },
      { title: "Tall", span: { rows: 2 } },
      { title: "Widest", span: { columns: 3 } },
      { title: "Plain" },
    ];
    const { all, set, el } = await render(
      `<section uioFeatureGrid [variant]="v.variant()" [columns]="v.columns()" [items]="v.items()"></section>`,
      { variant: "bento", columns: 3, items },
    );
    const classes = () => all("ul > li").map((li) => li.className.split(/\s+/).sort().join(" "));
    expect(classes()).toEqual([
      "block-feature block-feature--span-2",
      "block-feature block-feature--rows-2",
      "block-feature block-feature--span-3",
      "block-feature",
    ]);
    await set("columns", 2);
    expect(el("ul").classList.contains("block-grid--cols-2")).toBe(true);
    expect(classes()[2]).toBe("block-feature block-feature--span-2");
    await set("variant", "cards");
    expect(classes()).toEqual(items.map(() => "block-feature"));
  });

  it("takes four columns and centres the heading", async () => {
    const { el } = await render(
      `<section id="b" uioFeatureGrid title="T" [columns]="4" align="center" [items]="v.items()"></section>`,
      { items: FEATURES },
    );
    expect(el("ul").classList.contains("block-grid--cols-4")).toBe(true);
    expect(el("#b").classList.contains("block-feature-grid--align-center")).toBe(true);
    expectClasses(
      el(".section-header"),
      "section-header section-header--lg section-header--center",
    );
  });

  it("draws media from its template, only for items with media", async () => {
    const { all, el } = await render(
      `<section uioFeatureGrid variant="cards" [items]="v.items()">
        <ng-template uioFeatureGridItemMedia let-item let-index="index">
          <img [attr.src]="item.media" [attr.data-index]="index" alt="" />
        </ng-template>
      </section>`,
      { items: FEATURES },
    );
    const media = all(".block-feature__media");
    expect(media).toHaveLength(1);
    const img = el(".block-feature__media > img");
    expect(img.getAttribute("src")).toBe("alerts.png");
    expect(img.getAttribute("data-index")).toBe("2");
    // Edge to edge: first in the card, before the body.
    expectChildren(
      all(".block-feature__card")[2]!,
      ".block-feature__media",
      ".block-feature__body",
    );
  });

  it("draws no media without a template", async () => {
    const { el } = await render(`<section uioFeatureGrid [items]="v.items()"></section>`, {
      items: FEATURES,
    });
    expect(el(".block-feature__media")).toBeNull();
  });

  it("puts actions beside the heading and a footer under the grid, when there", async () => {
    const { el, set } = await render(
      `<section uioFeatureGrid title="T" [items]="v.items()">
        @if (v.on()) { <a uioFeatureGridActions href="#all">See all</a> }
        @if (v.on()) { <div uioFeatureGridFooter>More</div> }
      </section>`,
      { items: FEATURES, on: true },
    );
    expectChildren(
      el(".section-header"),
      ".section-header__heading",
      "div.section-header__actions",
    );
    expect(slotText(el(".section-header__actions > a"))).toBe("See all");
    expectChildren(
      el(".block-feature-grid__layout"),
      ".section-header",
      "ul",
      "div.block-feature-grid__footer",
    );
    expect(slotText(el(".block-feature-grid__footer"))).toBe("More");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-feature-grid__footer")).toBeNull();
  });

  it("renders its links through an ng-template[uioBlockLink], Button classes and all", async () => {
    const { el, all, log } = await render(
      `<section uioFeatureGrid [items]="v.items()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href" (click)="log.push('caller'); $event.preventDefault()"></a>
        </ng-template>
      </section>`,
      {
        items: [
          FEATURES[0],
          FEATURES[1],
          { title: "Third", action: { label: "Go", href: "go", onClick: () => log.push("link") } },
        ],
      },
    );
    const links = all(".block-feature__action > a");
    expect(links).toHaveLength(3);
    // The caller's element, with its own class and href, is the block's Button.
    expectClasses(links[0]!, "router btn btn--link btn--md text-default-body-large");
    expect(links[0]!.getAttribute("href")).toBe("/app/#totals");
    expect(links[0]!.getAttribute("data-block-link")).toBe("");
    expect(links[0]!.hasAttribute("aria-current")).toBe(false);
    expect(slotText(links[0]!)).toBe("How totals work");
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    // The link's onClick, then the element's own.
    el(".block-feature:nth-child(3) a").click();
    expect(log).toEqual(["link", "caller"]);
  });

  it("drops aria-labelledby for aria-label, title or not", async () => {
    const { el } = await render(
      `<section id="t" uioFeatureGrid title="T" aria-label="Features" [items]="[]"></section>
       <section id="n" uioFeatureGrid aria-label="Features" [items]="[]"></section>`,
    );
    for (const id of ["#t", "#n"]) {
      expect(el(id).getAttribute("aria-label")).toBe("Features");
      expect(el(id).hasAttribute("aria-labelledby")).toBe(false);
    }
  });
});

const METRICS = [
  { label: "Teams", value: "12,400", delta: "+18%", trend: "up", description: "since last year" },
  { id: "uptime", label: "Uptime", value: "99.98%" },
  { label: "Reply", value: "4 min", delta: "-2 min", trend: "down", sentiment: "positive" },
  { label: "Countries", value: "140", delta: "0", trend: "flat", trendLabel: "Unchanged" },
];

describe("UioMetrics", () => {
  it("renders React's defaults: plain, start, a column per item, plain Stats", async () => {
    const { el, all } = await render(
      `<section id="b" uioMetrics eyebrow="By the numbers" title="Built to keep up" [items]="v.items()"></section>`,
      { items: METRICS },
    );
    const host = el("#b");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md",
      "block-metrics block-metrics--plain block-metrics--align-start",
    );
    expectChildren(el(".block-metrics__layout"), ".section-header", "ul.block-metrics__list");
    expect(labelOf(host)).toBe(el(".section-header__title > span"));
    expectClasses(el("ul"), "block-grid block-grid--cols-4 block-grid--gap-lg block-metrics__list");
    const items = all("ul > li.block-metrics__item");
    expect(items).toHaveLength(4);
    for (const li of items) expectChildren(li, "div.stat.stat--plain.stat--lg");
    expect(slotText(el(".stat__label"))).toBe("Teams");
    expect(slotText(el(".stat__value"))).toBe("12,400");
    expect(slotText(el(".stat__description"))).toBe("since last year");
    expect(slotText(items[3]!.querySelector(".stat__sr"))).toBe("Unchanged,");
    expect(items[1]!.querySelector(".stat__footer")).toBeNull();
  });

  it("takes its columns from the count, two to four, unless given", async () => {
    const { el, set } = await render(
      `<section uioMetrics [items]="v.items()" [columns]="v.columns()"></section>`,
      { items: METRICS.slice(0, 1), columns: undefined },
    );
    const cols = () => [...el("ul").classList].find((c) => c.startsWith("block-grid--cols-"));
    expect(cols()).toBe("block-grid--cols-2");
    await set("items", METRICS.slice(0, 3));
    expect(cols()).toBe("block-grid--cols-3");
    await set("items", [...METRICS, { label: "Seats", value: "48" }]);
    expect(cols()).toBe("block-grid--cols-4");
    await set("columns", 2);
    expect(cols()).toBe("block-grid--cols-2");
  });

  it("puts each number in a card Stat for cards, with the md gap", async () => {
    const { el, all } = await render(
      `<section id="b" uioMetrics variant="cards" align="center" title="T" [items]="v.items()"></section>`,
      { items: METRICS },
    );
    expectClasses(
      el("#b"),
      "block-section block-section--default block-section--padding-md",
      "block-metrics block-metrics--cards block-metrics--align-center",
    );
    expect(el("ul").classList.contains("block-grid--gap-md")).toBe(true);
    for (const li of all("ul > li")) expectChildren(li, "div.stat.stat--card.stat--lg");
    expectClasses(
      el(".section-header"),
      "section-header section-header--lg section-header--center",
    );
  });

  it("without a title renders no heading and no aria-labelledby", async () => {
    const { el } = await render(`<section id="b" uioMetrics [items]="v.items()"></section>`, {
      items: METRICS,
    });
    expect(el(".section-header")).toBeNull();
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
    expectChildren(el(".block-metrics__layout"), "ul");
  });

  it("takes heading levels, actions and a footer", async () => {
    const { el, set } = await render(
      `<section id="b" uioMetrics title="T" [headingLevel]="v.level()" [items]="v.items()">
        <a uioMetricsActions href="#customers">See customers</a>
        <p uioMetricsFooter>Source: status page</p>
      </section>`,
      { level: 3, items: METRICS },
    );
    expect(el(".section-header__title").tagName).toBe("H3");
    await set("level", 5);
    expect(el(".section-header__title").tagName).toBe("H5");
    expect(slotText(el(".section-header__actions > a"))).toBe("See customers");
    expectChildren(
      el(".block-metrics__layout"),
      ".section-header",
      "ul",
      "div.block-metrics__footer",
    );
    expect(slotText(el(".block-metrics__footer > p"))).toBe("Source: status page");
  });

  it("drops aria-labelledby for aria-label, and takes tone", async () => {
    const { el } = await render(
      `<section id="b" uioMetrics title="T" tone="inverse" aria-label="Numbers" [items]="[]"></section>`,
    );
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("#b").getAttribute("data-tone")).toBe("inverse");
  });
});

describe("UioCallToAction", () => {
  it("renders React's defaults: plain, centred, an h2 that names it, no aside", async () => {
    const { el } = await render(
      `<section id="b" uioCallToAction eyebrow="Get started" title="Start building" description="Free."></section>`,
    );
    const host = el("#b");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md",
      "block-cta block-cta--plain block-cta--align-center",
    );
    expectChildren(el(".block-section__inner"), "div.block-cta__panel");
    expectChildren(el(".block-cta__panel"), "div.block-cta__layout");
    expectChildren(el(".block-cta__layout"), ".section-header");
    expectClasses(
      el(".section-header"),
      "section-header section-header--lg section-header--center",
    );
    expect(el(".section-header__title").tagName).toBe("H2");
    expect(labelOf(host)).toBe(el(".section-header__title > span"));
    expect(host.hasAttribute("title")).toBe(false);
  });

  it("puts the form above the actions in an aside, and either alone", async () => {
    const { el, set } = await render(
      `<section uioCallToAction title="T">
        @if (v.form()) { <form uioCallToActionForm>Email</form> }
        @if (v.actions()) { <div uioCallToActionActions>Start</div> }
      </section>`,
      { form: true, actions: true },
    );
    expectChildren(el(".block-cta__layout"), ".section-header", "div.block-cta__aside");
    expectChildren(el(".block-cta__aside"), "div.block-cta__form", "div.block-cta__actions");
    expect(slotText(el(".block-cta__form > form"))).toBe("Email");
    expect(slotText(el(".block-cta__actions"))).toBe("Start");
    await set("form", false);
    expectChildren(el(".block-cta__aside"), ".block-cta__actions");
    await set("actions", false);
    expect(el(".block-cta__aside")).toBeNull();
    await set("form", true);
    expectChildren(el(".block-cta__aside"), ".block-cta__form");
  });

  it("puts media in the panel after the layout", async () => {
    const { el } = await render(
      `<section uioCallToAction title="T"><img uioCallToActionMedia alt="" /></section>`,
    );
    expectChildren(el(".block-cta__panel"), ".block-cta__layout", "div.block-cta__media");
    expectChildren(el(".block-cta__media"), "img");
  });

  it("takes variant, align, every heading level and tone", async () => {
    const { el, set } = await render(
      `<section id="b" uioCallToAction title="T" variant="card" align="start" tone="inverse"
         [headingLevel]="v.level()"></section>`,
      { level: 1 },
    );
    expectClasses(
      el("#b"),
      "block-section block-section--inverse block-section--padding-md",
      "block-cta block-cta--card block-cta--align-start",
    );
    expect(el("#b").getAttribute("data-tone")).toBe("inverse");
    expectClasses(el(".section-header"), "section-header section-header--lg");
    for (const level of LEVELS) {
      await set("level", level);
      expect(el(".section-header__title").tagName).toBe(`H${level}`);
    }
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section id="b" uioCallToAction title="T" aria-label="Sign up"></section>`,
    );
    expect(el("#b").hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("UioProse", () => {
  it("renders React's default: md, the caller's children as they stand", async () => {
    const { el } = await render(
      `<div id="b" uioProse><h2>Heading</h2><p>Body <a href="#guide">link</a></p></div>`,
    );
    const host = el("#b");
    expectClasses(host, "block-prose block-prose--md");
    expect(host.innerHTML).toBe('<h2>Heading</h2><p>Body <a href="#guide">link</a></p>');
    // Not a section: no band classes, no tone, no name.
    expect(host.hasAttribute("data-tone")).toBe(false);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("takes every size, on any host, beside the caller's class", async () => {
    const { el, set } = await render(
      `<article id="b" uioProse class="mine" [size]="v.size()"><p>Body</p></article>`,
      { size: "lg" },
    );
    expect(el("#b").tagName).toBe("ARTICLE");
    expectClasses(el("#b"), "mine block-prose block-prose--lg");
    await set("size", "md");
    expectClasses(el("#b"), "mine block-prose block-prose--md");
  });
});

const LINKS = [
  { label: "Features", href: "#features" },
  { id: "pricing", label: "Pricing", href: "#pricing", current: true },
];
const LEGAL_LINKS = [
  { label: "Privacy", href: "#privacy" },
  { label: "Terms", href: "#terms" },
];
const FOOTER_COLUMNS = [
  { title: "Product", links: LINKS },
  { id: "company", title: "Company", links: [{ label: "About", href: "#about" }] },
];

describe("UioFooter", () => {
  it("renders the columns variant when given columns, in a footer", async () => {
    const { el, all } = await render(
      `<footer id="b" uioFooter tagline="Plans for small teams." legal="© 2026" [columns]="v.columns()" [legalLinks]="v.legal()">
        <a uioFooterBrand href="/">Mossway</a>
        <form uioFooterNewsletter>Sign up</form>
        <div uioFooterSocial>Social</div>
      </footer>`,
      { columns: FOOTER_COLUMNS, legal: LEGAL_LINKS },
    );
    const host = el("#b");
    expect(host.tagName).toBe("FOOTER");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-footer block-footer--columns",
    );
    // A footer is named by its landmark, not a title.
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expectChildren(
      el(".block-footer__layout"),
      "div.block-footer__top",
      "div.block-footer__bottom",
    );
    expectChildren(el(".block-footer__top"), "div.block-footer__brand", "nav.block-footer__nav");
    expectChildren(
      el(".block-footer__brand"),
      "div.block-footer__logo",
      "p.block-footer__tagline.text-default-body-medium",
      "div.block-footer__newsletter",
    );
    expect(slotText(el(".block-footer__logo > a"))).toBe("Mossway");
    expect(slotText(el(".block-footer__newsletter > form"))).toBe("Sign up");
    expect(el("nav").getAttribute("aria-label")).toBe("Footer");
    expectChildren(el("nav"), "div.block-footer__columns");
    expectChildren(el(".block-footer__columns"), ".block-footer__column", ".block-footer__column");
    expectChildren(
      el(".block-footer__column"),
      "h2.block-footer__column-title.text-strong-body-medium",
      "ul.block-footer__list",
    );
    expectClasses(el(".block-footer__column ul"), "block-footer__list");
    expectChildren(
      el(".block-footer__bottom"),
      "p.block-footer__legal.text-default-body-medium",
      "ul.block-footer__list.block-footer__legal-links",
      "div.block-footer__social",
    );
    const links = all("a[data-block-link]");
    expect(links.map((a) => slotText(a))).toEqual([
      "Features",
      "Pricing",
      "About",
      "Privacy",
      "Terms",
    ]);
    for (const a of links) {
      expectClasses(a, "btn btn--link-neutral btn--sm text-default-body-medium");
      expect(a.getAttribute("data-block-link")).toBe("");
    }
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    expect(links.filter((a) => a.hasAttribute("aria-current"))).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("#features");
  });

  it("takes navLabel and every column heading level", async () => {
    const { el, all, set } = await render(
      `<footer uioFooter navLabel="Site" [headingLevel]="v.level()" [columns]="v.columns()"></footer>`,
      { level: 2, columns: FOOTER_COLUMNS },
    );
    expect(el("nav").getAttribute("aria-label")).toBe("Site");
    for (const level of LEVELS) {
      await set("level", level);
      expect(all(".block-footer__column-title").map((h) => h.tagName)).toEqual([
        `H${level}`,
        `H${level}`,
      ]);
    }
  });

  it("renders simple without columns: one row of links over the legal row", async () => {
    const { el } = await render(
      `<footer id="b" uioFooter legal="© 2026" [links]="v.links()"><b uioFooterBrand>M</b></footer>`,
      { links: LINKS },
    );
    expect(el("#b").classList.contains("block-footer--simple")).toBe(true);
    expectChildren(el(".block-footer__top"), ".block-footer__brand", "nav");
    expectChildren(el(".block-footer__brand"), ".block-footer__logo");
    expectChildren(el("nav"), "ul.block-footer__list.block-footer__links");
    expectChildren(el(".block-footer__bottom"), ".block-footer__legal");
  });

  it("lets an explicit variant beat the one columns imply", async () => {
    const { el } = await render(
      `<footer id="b" uioFooter variant="simple" [columns]="v.columns()" [links]="v.links()"></footer>`,
      { columns: FOOTER_COLUMNS, links: LINKS },
    );
    expect(el("#b").classList.contains("block-footer--simple")).toBe(true);
    expect(el(".block-footer__columns")).toBeNull();
    expectChildren(el(".block-footer__top"), "nav");
    expectChildren(el("nav"), "ul.block-footer__links");
    expect(el(".block-footer__bottom")).toBeNull();
  });

  it("treats an empty columns as the columns variant, with no nav", async () => {
    const { el } = await render(`<footer id="b" uioFooter tagline="T" [columns]="[]"></footer>`);
    expect(el("#b").classList.contains("block-footer--columns")).toBe(true);
    expect(el("nav")).toBeNull();
    expectChildren(el(".block-footer__top"), ".block-footer__brand");
  });

  it("renders each row only for what's in it", async () => {
    const { el, set } = await render(
      `<footer uioFooter [tagline]="v.tagline()" [legal]="v.legal()" [legalLinks]="v.legalLinks()"></footer>`,
      { tagline: undefined, legal: undefined, legalLinks: undefined },
    );
    expect(el(".block-footer__layout").childElementCount).toBe(0);
    await set("legalLinks", []);
    expect(el(".block-footer__bottom")).toBeNull();
    await set("legalLinks", LEGAL_LINKS);
    expectChildren(el(".block-footer__layout"), ".block-footer__bottom");
    expectChildren(el(".block-footer__bottom"), ".block-footer__legal-links");
    await set("legal", "© 2026");
    expectChildren(
      el(".block-footer__bottom"),
      ".block-footer__legal",
      ".block-footer__legal-links",
    );
    await set("tagline", "Plans.");
    expectChildren(el(".block-footer__layout"), ".block-footer__top", ".block-footer__bottom");
    expectChildren(el(".block-footer__top"), ".block-footer__brand");
    expectChildren(el(".block-footer__brand"), ".block-footer__tagline");
  });

  it("puts inline's parts on one row, without the tagline or newsletter", async () => {
    const { el } = await render(
      `<footer id="b" uioFooter variant="inline" tagline="T" legal="© 2026" [links]="v.links()" [legalLinks]="v.legal()">
        <b uioFooterBrand>M</b>
        <form uioFooterNewsletter>Sign up</form>
        <div uioFooterSocial>Social</div>
      </footer>`,
      { links: LINKS, legal: LEGAL_LINKS },
    );
    expect(el("#b").classList.contains("block-footer--inline")).toBe(true);
    expectChildren(
      el(".block-footer__layout"),
      "div.block-footer__logo",
      "nav.block-footer__nav",
      "p.block-footer__legal",
      "ul.block-footer__legal-links",
      "div.block-footer__social",
    );
    expectChildren(el("nav"), "ul.block-footer__list.block-footer__links");
    expect(el(".block-footer__tagline")).toBeNull();
    expect(el("form")).toBeNull();
  });

  it("moves its slots when the variant changes", async () => {
    const { el, set } = await render(
      `<footer uioFooter [variant]="v.variant()" legal="© 2026">
        <b uioFooterBrand>M</b>
        <div uioFooterSocial>Social</div>
      </footer>`,
      { variant: "simple" },
    );
    expect(slotText(el(".block-footer__brand > .block-footer__logo > b"))).toBe("M");
    expect(slotText(el(".block-footer__bottom > .block-footer__social"))).toBe("Social");
    await set("variant", "inline");
    expect(slotText(el(".block-footer__layout > .block-footer__logo > b"))).toBe("M");
    expect(slotText(el(".block-footer__layout > .block-footer__social"))).toBe("Social");
  });

  it("renders on a div, with tone and padding", async () => {
    const { el } = await render(
      `<div id="b" uioFooter tone="inverse" padding="sm" legal="© 2026"></div>`,
    );
    expect(el("#b").tagName).toBe("DIV");
    expectClasses(
      el("#b"),
      "block-section block-section--inverse block-section--padding-sm block-footer block-footer--simple",
    );
    expect(el("#b").getAttribute("data-tone")).toBe("inverse");
  });

  it("renders every list's links through an ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<footer uioFooter [columns]="v.columns()" [legalLinks]="v.legal()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"><b>{{ link.label }}</b></a>
        </ng-template>
      </footer>`,
      { columns: FOOTER_COLUMNS, legal: LEGAL_LINKS },
    );
    const links = all("a.router");
    expect(links).toHaveLength(5);
    for (const a of links) {
      expectClasses(a, "router btn btn--link-neutral btn--sm text-default-body-medium");
      expect(a.getAttribute("data-block-link")).toBe("");
      expect(a.getAttribute("href")!.startsWith("/app/#")).toBe(true);
      // The caller's own content replaces the label.
      expectChildren(a, "b");
    }
    expect(links.map((a) => a.getAttribute("aria-current"))).toEqual([
      null,
      "page",
      null,
      null,
      null,
    ]);
  });
});

describe("UioBlockLinkButton", () => {
  it("refuses to render outside a block's link template", () => {
    @Component({
      standalone: true,
      imports: [UioBlockLinkButton],
      template: `<a uioBlockLinkButton></a>`,
    })
    class Stray {}
    expect(() => TestBed.createComponent(Stray)).toThrow(/ng-template\[uioBlockLink\]/);
  });
});

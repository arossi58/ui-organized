/**
 * Section, Container and Grid in jsdom, from the built package.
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
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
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
  UioContainer,
  UioGrid,
  UioSection,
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

/**
 * FeatureTabs, Team, Timeline, Gallery, Banner, Awards and Integrations in
 * jsdom, from the built package, for the reason blocks.spec.ts gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (the selected item, the filter and the query, the lightbox, a
 * dismissed banner), its outputs, and how a caller names a section.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import {
  TIMELINE_REVEALED_ATTRIBUTE,
  TIMELINE_REVEALING_ATTRIBUTE,
  blockAwardsStyles,
  blockBannerStyles,
  blockFeatureTabsStyles,
  blockGalleryStyles,
  blockIntegrationsStyles,
  blockTeamStyles,
  blockTimelineStyles,
} from "@ui-organized/blocks-core";
import {
  UioAwards,
  UioAwardsActions,
  UioAwardsItemLogo,
  UioBanner,
  UioBlockLink,
  UioBlockLinkButton,
  UioFeatureTabs,
  UioFeatureTabsActions,
  UioFeatureTabsItemMedia,
  UioGallery,
  UioGalleryActions,
  UioIntegrations,
  UioIntegrationsActions,
  UioIntegrationsItemLogo,
  UioIntegrationsNoResults,
  UioTeam,
  UioTeamActions,
  UioTeamInvite,
  UioTimeline,
  UioTimelineActions,
  UioTimelineItemMedia,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

// A stand-in icon library, with the icons the tests name. An Icon with nothing
// registered renders nothing.
const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { check: GLYPH, close: GLYPH, info: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { check: GLYPH, info: GLYPH });

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  // A Dialog and a Tooltip are portalled to the body; don't let one outlive its test.
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const IMPORTS = [
  UioFeatureTabs,
  UioFeatureTabsActions,
  UioFeatureTabsItemMedia,
  UioTeam,
  UioTeamActions,
  UioTeamInvite,
  UioTimeline,
  UioTimelineActions,
  UioTimelineItemMedia,
  UioGallery,
  UioGalleryActions,
  UioBanner,
  UioAwards,
  UioAwardsActions,
  UioAwardsItemLogo,
  UioIntegrations,
  UioIntegrationsActions,
  UioIntegrationsItemLogo,
  UioIntegrationsNoResults,
  UioBlockLink,
  UioBlockLinkButton,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. Queries run on the whole document, where a Dialog's content goes.
 */
async function render(template: string, init: Record<string, unknown> = {}) {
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

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
const expectClasses = (el: Element, ...classes: string[]) =>
  expect([...el.classList].sort()).toEqual(classSet(classes.join(" ")));
/** `el` carries these classes, among others. */
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}
const SECTION = "block-section block-section--default block-section--padding-md";

// ── FeatureTabs ─────────────────────────────────────────────────────────────

const FEATURES = [
  {
    id: "reports",
    label: "Reports",
    icon: "check",
    title: "Numbers you can act on",
    description: "Totals by day.",
    action: { label: "See a report", href: "#reports" },
    media: "Reports chart",
  },
  {
    id: "tasks",
    label: "Tasks",
    title: "One list",
    description: "Assign a task.",
    media: "Task list",
  },
  { id: "files", label: "Files", description: "Every file." },
];
const tab = (id: number) => `.tabs__tab[data-value="${id}"]`;
const selectedTabs = (all: (selector: string) => HTMLElement[]) =>
  all(".tabs__tab").map((t) => t.getAttribute("aria-selected") === "true");
const openItems = (all: (selector: string) => HTMLElement[]) =>
  all(".accordion__item").map((item) => item.getAttribute("data-state") === "open");

describe("UioFeatureTabs", () => {
  it("renders React's defaults: tabs, the first selected, media after the text", async () => {
    const { el, all } = await render(
      `<section uioFeatureTabs title="One place" [items]="v.items()">
        <ng-template uioFeatureTabsItemMedia let-item let-index="index">
          <i class="media">{{ index }}:{{ item.media }}</i>
        </ng-template>
      </section>`,
      { items: FEATURES },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-feature-tabs block-feature-tabs--tabs block-feature-tabs--media-end block-feature-tabs--align-start",
    );
    expectHasClasses(
      host,
      blockFeatureTabsStyles({ variant: "tabs", mediaPosition: "end", align: "start" }),
    );
    expect(labelOf(host)?.textContent).toBe("One place");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    expect(el(".section-header").classList).not.toContain("section-header--center");
    expectHasClasses(el(".block-feature-tabs__tabs"), "tabs tabs--underline");
    expect(all(".tabs__tab").map(text)).toEqual(["Reports", "Tasks", "Files"]);
    // Each label in its own span, the item's icon before the text when it has one.
    const labels = all(".tabs__tab > .block-feature-tabs__label");
    expect(labels).toHaveLength(3);
    expect(labels.map((l) => l.querySelector("svg[data-glyph]") != null)).toEqual([
      true,
      false,
      false,
    ]);
    expect(selectedTabs(all)).toEqual([true, false, false]);
    const panels = all(".block-feature-tabs__panel");
    expect(panels).toHaveLength(3);
    expect(panels[0]!.querySelector("h3.block-feature-tabs__title")?.textContent?.trim()).toBe(
      "Numbers you can act on",
    );
    expect(text(panels[0]!.querySelector(".block-feature-tabs__description"))).toBe(
      "Totals by day.",
    );
    expect(panels[0]!.querySelector(".block-feature-tabs__action a")?.getAttribute("href")).toBe(
      "#reports",
    );
    // The media template runs only for the items that have media.
    expect(all(".block-feature-tabs__media .media").map(text)).toEqual([
      "0:Reports chart",
      "1:Task list",
    ]);
    expect(panels[2]!.querySelector(".block-feature-tabs__title")).toBeNull();
    expect(panels[1]!.querySelector(".block-feature-tabs__action")).toBeNull();
  });

  it("takes mediaPosition, align, heading levels and tone, and no title", async () => {
    const { el, all, set } = await render(
      `<section uioFeatureTabs [title]="v.title()" [headingLevel]="v.level()" [tone]="v.tone()"
         [mediaPosition]="v.media()" [align]="v.align()" [items]="v.items()"></section>`,
      { title: "T", level: 3, tone: "subtle", media: "start", align: "center", items: FEATURES },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--subtle block-feature-tabs--media-start block-feature-tabs--align-center",
    );
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(all(".block-feature-tabs__title")[0]!.tagName).toBe("H4");
    await set("level", 6);
    expect(all(".block-feature-tabs__title")[0]!.tagName).toBe("H6");
    await set("title", undefined);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header")).toBeNull();
  });

  it("starts at defaultValue, and at the first item for one it doesn't have", async () => {
    const first = await render(
      `<section uioFeatureTabs title="T" defaultValue="tasks" [items]="v.items()"></section>`,
      { items: FEATURES },
    );
    expect(selectedTabs(first.all)).toEqual([false, true, false]);
    document.body.innerHTML = "";
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const second = await render(
      `<section uioFeatureTabs title="T" defaultValue="nope" [items]="v.items()"></section>`,
      { items: FEATURES },
    );
    expect(selectedTabs(second.all)).toEqual([true, false, false]);
  });

  it("names an item by its id, then its label", async () => {
    const { el, log, click } = await render(
      `<section uioFeatureTabs title="T" [items]="v.items()" (valueChange)="log.push($event)"></section>`,
      { items: [{ label: "Reports" }, { label: "Tasks" }, { id: "f", label: "Files" }] },
    );
    await click(el(tab(1)));
    await click(el(tab(2)));
    expect(log).toEqual(["Tasks", "f"]);
  });

  it("selects on click, emits valueChange once, and follows a bound [(value)]", async () => {
    const { el, all, v, log, click, set } = await render(
      `<section uioFeatureTabs title="T" [items]="v.items()" [(value)]="v.value"
         (valueChange)="log.push($event)"></section>`,
      { items: FEATURES, value: "tasks" },
    );
    expect(selectedTabs(all)).toEqual([false, true, false]);
    await click(el(tab(2)));
    expect(selectedTabs(all)).toEqual([false, false, true]);
    expect(v["value"]!()).toBe("files");
    expect(log).toEqual(["files"]);
    await set("value", "reports");
    expect(selectedTabs(all)).toEqual([true, false, false]);
    // Selecting what is selected says nothing.
    await click(el(tab(0)));
    expect(log).toEqual(["files"]);
  });

  it("draws an accordion beside the selected item's media, one item always open", async () => {
    const { el, all, log, click } = await render(
      `<section uioFeatureTabs variant="accordion" title="T" [items]="v.items()"
         (valueChange)="log.push($event)">
        <ng-template uioFeatureTabsItemMedia let-item><i class="media">{{ item.media }}</i></ng-template>
      </section>`,
      { items: FEATURES },
    );
    expect(el("section").classList).toContain("block-feature-tabs--accordion");
    expectHasClasses(el(".block-feature-tabs__accordion"), "accordion accordion--lg");
    expect(el(".tabs__tab")).toBeNull();
    // One level under the section's own heading.
    expect(all(".accordion__header").map((h) => h.tagName)).toEqual(["H3", "H3", "H3"]);
    expect(all(".accordion__title").map(text)).toEqual(["Reports", "Tasks", "Files"]);
    const labels = all(".accordion__title > .block-feature-tabs__label");
    expect(labels).toHaveLength(3);
    expect(labels[0]!.querySelector("svg[data-glyph]")).not.toBeNull();
    expect(labels[1]!.querySelector("svg[data-glyph]")).toBeNull();
    expect(openItems(all)).toEqual([true, false, false]);
    const triggers = all(".accordion__trigger");
    await click(triggers[1]!);
    expect(openItems(all)).toEqual([false, true, false]);
    expect(log).toEqual(["tasks"]);
    // Closing the open item is refused.
    await click(triggers[1]!);
    expect(openItems(all)).toEqual([false, true, false]);
    expect(log).toEqual(["tasks"]);
  });

  it("puts actions in the heading, only when there", async () => {
    const { el, set } = await render(
      `<section uioFeatureTabs title="T" [items]="v.items()">
        @if (v.on()) { <div uioFeatureTabsActions>All features</div> }
      </section>`,
      { items: FEATURES, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("All features");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
  });

  it("takes an item's action through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<section uioFeatureTabs title="T" [items]="v.items()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { items: [{ label: "Reports", action: { label: "See", href: "reports" } }] },
    );
    const link = el(".block-feature-tabs__action a");
    expect(link.classList).toContain("router");
    expectHasClasses(link, "btn btn--link btn--md");
    expect(link.getAttribute("href")).toBe("/app/reports");
    expect(text(link)).toBe("See");
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioFeatureTabs title="T" aria-label="Features" [items]="v.items()"></section>`,
      { items: FEATURES },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Features");
  });
});

// ── Team ────────────────────────────────────────────────────────────────────

const MEMBERS = [
  {
    id: "vinny",
    name: "Vinny Rossi",
    role: "Design lead",
    bio: "Draws the system.",
    avatar: "vinny.png",
    links: [
      { label: "Vinny's site", href: "#vinny", icon: "info" },
      { label: "Write to Vinny", href: "#write" },
    ],
  },
  { name: "Silvio Dante", role: "Engineer", links: [{ label: "No address" }] },
  { name: "Tony Soprano" },
];

describe("UioTeam", () => {
  it("renders React's defaults: a centred grid of avatars, names and roles, no links", async () => {
    const { el, all } = await render(
      `<section uioTeam title="The team" [members]="v.members()"></section>`,
      { members: MEMBERS },
    );
    const host = el("section");
    expectClasses(host, SECTION, "block-team block-team--grid block-team--align-center");
    expectHasClasses(host, blockTeamStyles({ variant: "grid", align: "center" }));
    expect(labelOf(host)?.textContent).toBe("The team");
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(all(".block-team__item")).toHaveLength(3);
    expect(all(".block-team__name").map(text)).toEqual([
      "Vinny Rossi",
      "Silvio Dante",
      "Tony Soprano",
    ]);
    expect(all(".block-team__role").map(text)).toEqual(["Design lead", "Engineer"]);
    const avatars = all(".block-team__avatar");
    expect(avatars.every((a) => a.getAttribute("aria-hidden") === "true")).toBe(true);
    expectHasClasses(avatars[0]!, "avatar avatar--xl");
    expect(el(".block-team__bio")).toBeNull();
    expect(el(".block-team__links")).toBeNull();
    expect(el(".block-team__list").className).toMatch(/block-grid--cols-\d/);
  });

  it("draws cards and a list with bios and links, an icon link named by its label", async () => {
    const clicked: string[] = [];
    const members = [
      {
        ...MEMBERS[0]!,
        links: [
          { ...MEMBERS[0]!.links[0]!, onClick: () => clicked.push("site") },
          MEMBERS[0]!.links[1]!,
        ],
      },
      MEMBERS[1]!,
    ];
    const { el, all, set, click } = await render(
      `<section uioTeam title="T" [variant]="v.variant()" [members]="v.members()"></section>`,
      { variant: "cards", members },
    );
    expect(el("section").classList).toContain("block-team--cards");
    expect(all(".block-team__card")).toHaveLength(2);
    expectHasClasses(all(".block-team__card")[0]!, "card card--padding-none");
    expect(text(el(".block-team__bio"))).toBe("Draws the system.");
    const links = all(".block-team__links a");
    // A link with no href is no link.
    expect(links).toHaveLength(2);
    const [icon, plain] = links;
    expect(icon!.getAttribute("aria-label")).toBe("Vinny's site");
    expect(icon!.getAttribute("href")).toBe("#vinny");
    expectHasClasses(icon!, "btn btn--ghost btn--sm");
    expect(icon!.querySelector("svg[data-glyph]")).not.toBeNull();
    expect(text(icon)).toBe("");
    expect(plain!.hasAttribute("aria-label")).toBe(false);
    expect(text(plain)).toBe("Write to Vinny");
    expect(plain!.querySelector("svg[data-glyph]")).toBeNull();
    await click(icon!);
    expect(clicked).toEqual(["site"]);

    await set("variant", "list");
    expect(el("section").classList).toContain("block-team--list");
    expect(el(".block-team__card")).toBeNull();
    expect(all(".block-team__links a")).toHaveLength(2);
  });

  it("makes a wall of avatars named by the person, following their first link", async () => {
    const { el, all } = await render(
      `<section uioTeam variant="wall" title="T" [members]="v.members()"></section>`,
      { members: MEMBERS },
    );
    expect(el("section").classList).toContain("block-team--wall");
    expect(el(".block-team__name")).toBeNull();
    const [link] = all("a.block-team__wall-link");
    expect(link!.getAttribute("href")).toBe("#vinny");
    expect(link!.getAttribute("aria-label")).toBe("Vinny Rossi");
    expect(link!.getAttribute("data-scope")).toBe("tooltip");
    // Already a Button: no Tooltip trigger styling on it, as in React.
    expect(link!.classList).not.toContain("tooltip__trigger");
    expect(link!.querySelector(".block-team__avatar")).not.toBeNull();
    const pictures = all(".block-team__wall-avatar");
    expect(pictures.map((p) => p.getAttribute("aria-label"))).toEqual([
      "Silvio Dante",
      "Tony Soprano",
    ]);
    expect(pictures.every((p) => p.getAttribute("role") === "img")).toBe(true);
    expect(pictures.every((p) => p.getAttribute("data-scope") === "tooltip")).toBe(true);
    expect(pictures.every((p) => !p.classList.contains("tooltip__trigger"))).toBe(true);
  });

  it("takes columns, align, heading levels and tone, and no title", async () => {
    const { el, set } = await render(
      `<section uioTeam [title]="v.title()" [headingLevel]="3" [columns]="v.columns()"
         [align]="'start'" tone="inverse" [members]="v.members()"></section>`,
      { title: "T", columns: 2, members: MEMBERS },
    );
    const host = el("section");
    expectHasClasses(host, "block-section--inverse block-team--align-start");
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(el(".block-team__list").classList).toContain("block-grid--cols-2");
    await set("columns", 4);
    expect(el(".block-team__list").classList).toContain("block-grid--cols-4");
    await set("title", undefined);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("puts actions in the heading and an invite after the people, only when there", async () => {
    const { el, all, set } = await render(
      `<section uioTeam variant="cards" title="T" [members]="v.members()">
        @if (v.on()) { <div uioTeamActions>All roles</div> }
        @if (v.on()) { <div uioTeamInvite>Join us</div> }
      </section>`,
      { members: MEMBERS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("All roles");
    expect(text(el(".block-team__invite"))).toBe("Join us");
    expect(all(".block-team__list > li")).toHaveLength(4);
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-team__invite")).toBeNull();
    expect(all(".block-team__list > li")).toHaveLength(3);
  });

  it("takes its links through ng-template[uioBlockLink], icon and name kept", async () => {
    const { all } = await render(
      `<section uioTeam variant="cards" title="T" [members]="v.members()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      {
        members: [
          {
            name: "Vinny Rossi",
            links: [
              { label: "Site", href: "site", icon: "info" },
              { label: "Write", href: "write" },
            ],
          },
        ],
      },
    );
    const [icon, plain] = all(".block-team__links a");
    expect(icon!.classList).toContain("router");
    expect(icon!.getAttribute("href")).toBe("/app/site");
    expect(icon!.getAttribute("aria-label")).toBe("Site");
    expect(icon!.querySelector("svg[data-glyph]")).not.toBeNull();
    expect(plain!.getAttribute("href")).toBe("/app/write");
    expect(text(plain)).toBe("Write");
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioTeam title="T" aria-label="People" [members]="v.members()"></section>`,
      { members: MEMBERS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── Timeline ────────────────────────────────────────────────────────────────

const EVENTS = [
  {
    id: "first",
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components.",
    icon: "check",
    media: "shot.png",
  },
  { date: "October 2022", title: "Dark mode" },
  { date: "Today", title: "Blocks", description: "Sections." },
];

describe("UioTimeline", () => {
  it("renders React's defaults: a vertical list from the start, dots and icons", async () => {
    const { el, all } = await render(
      `<section uioTimeline title="So far" [items]="v.items()">
        <ng-template uioTimelineItemMedia let-item let-index="index">
          <img [attr.src]="item.media" [attr.alt]="index" />
        </ng-template>
      </section>`,
      { items: EVENTS },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-timeline block-timeline--vertical block-timeline--align-start",
    );
    expectHasClasses(host, blockTimelineStyles({ orientation: "vertical", align: "start" }));
    expect(labelOf(host)?.textContent).toBe("So far");
    expect(el("ol.block-timeline__list")).not.toBeNull();
    expect(el(".block-timeline__scroller")).toBeNull();
    expect(all(".block-timeline__entry")).toHaveLength(3);
    const markers = all(".block-timeline__marker");
    expect(markers[0]!.querySelector(".featured-icon--sm")).not.toBeNull();
    expect(markers[1]!.querySelector(".block-timeline__dot")).not.toBeNull();
    const dates = all("time.block-timeline__date");
    expect(dates.map(text)).toEqual(["March 2022", "October 2022", "Today"]);
    expect(dates.map((d) => d.getAttribute("datetime"))).toEqual(["2022-03", null, null]);
    expect(all(".block-timeline__title").map((t) => t.tagName)).toEqual(["H3", "H3", "H3"]);
    expect(all(".block-timeline__description").map(text)).toEqual([
      "Twelve components.",
      "Sections.",
    ]);
    // The media template runs only for the entries that have media.
    const media = all(".block-timeline__media img");
    expect(media).toHaveLength(1);
    expect(media[0]!.getAttribute("src")).toBe("shot.png");
    expect(media[0]!.getAttribute("alt")).toBe("0");
    expect(el(".block-timeline__list").hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(false);
    expect(el(`[${TIMELINE_REVEALED_ATTRIBUTE}]`)).toBeNull();
  });

  it("alternates only when vertical, and scrolls sideways in a named, focusable group", async () => {
    const { el, set } = await render(
      `<section uioTimeline [title]="v.title()" [orientation]="v.orientation()" [alternate]="true"
         [label]="v.label()" [items]="v.items()"></section>`,
      { title: "So far", orientation: "vertical", label: "Timeline", items: EVENTS },
    );
    const host = el("section");
    expect(host.classList).toContain("block-timeline--alternate");
    await set("orientation", "horizontal");
    expect(host.classList).toContain("block-timeline--horizontal");
    expect(host.classList).not.toContain("block-timeline--alternate");
    const scroller = el(".block-timeline__scroller");
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    expect(scroller.getAttribute("aria-labelledby")).toBe(host.getAttribute("aria-labelledby"));
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    expect(scroller.querySelector("ol.block-timeline__list")).not.toBeNull();
    await set("title", undefined);
    await set("label", "Releases");
    expect(el(".block-timeline__scroller").getAttribute("aria-label")).toBe("Releases");
    expect(el(".block-timeline__scroller").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("takes align, heading levels and tone, and puts actions in the heading", async () => {
    const { el, all, set } = await render(
      `<section uioTimeline title="T" [headingLevel]="v.level()" align="center" tone="subtle"
         [items]="v.items()">
        @if (v.on()) { <div uioTimelineActions>Changelog</div> }
      </section>`,
      { level: 4, items: EVENTS, on: true },
    );
    expectHasClasses(el("section"), "block-section--subtle block-timeline--align-center");
    expect(all(".block-timeline__title")[0]!.tagName).toBe("H5");
    expect(text(el(".section-header__actions"))).toBe("Changelog");
    await set("level", 6);
    expect(all(".block-timeline__title")[0]!.tagName).toBe("H6");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
  });

  it("reveals what is on screen at once and the rest as it is scrolled to", async () => {
    const observed: Element[] = [];
    let seen: (entries: { isIntersecting: boolean; target: Element }[]) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof seen) {
          seen = callback;
        }
        observe(target: Element) {
          observed.push(target);
        }
        unobserve() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal("innerHeight", 600);
    // The first entry is on screen; the others are below the fold.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const top = this.matches(".block-timeline__entry:first-child") ? 100 : 2000;
      return { top } as DOMRect;
    });

    const { el, all, set } = await render(
      `<section uioTimeline title="T" [reveal]="v.reveal()" [items]="v.items()"></section>`,
      { reveal: true, items: EVENTS },
    );
    const revealed = () =>
      all(".block-timeline__entry").map((e) => e.hasAttribute(TIMELINE_REVEALED_ATTRIBUTE));
    expect(revealed()).toEqual([true, false, false]);
    expect(el(".block-timeline__list").hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(true);
    expect(observed).toHaveLength(2);
    seen([{ isIntersecting: true, target: observed[0]! }]);
    expect(revealed()).toEqual([true, true, false]);
    // Turned off, it stops watching and shows everything.
    await set("reveal", false);
    expect(disconnect).toHaveBeenCalled();
    expect(el(".block-timeline__list").hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(false);
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioTimeline title="T" aria-label="History" [items]="v.items()"></section>`,
      { items: EVENTS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── Gallery ─────────────────────────────────────────────────────────────────

const IMAGES = [
  {
    id: "dawn",
    src: "dawn.png",
    alt: "Hills at dawn",
    caption: "First light",
    width: 400,
    height: 300,
  },
  { src: "noon.png", alt: "Ridges at midday" },
  { src: "dusk.png", alt: "A lake at dusk", caption: "Last light" },
  { src: "night.png", alt: "Stars" },
];
const LIGHTBOX = ".block-gallery__lightbox";
const viewerPage = (el: (selector: string) => HTMLElement) =>
  el(`${LIGHTBOX} [data-part="indicator"][data-current]`)?.getAttribute("data-index");
const key = (target: Element, name: string) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

describe("UioGallery", () => {
  it("renders React's defaults: a centred three-column grid of lazy pictures", async () => {
    const { el, all } = await render(
      `<section uioGallery title="Views" [images]="v.images()"></section>`,
      { images: IMAGES },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-gallery block-gallery--grid block-gallery--aspect-landscape block-gallery--align-center",
    );
    expectHasClasses(
      host,
      blockGalleryStyles({ variant: "grid", aspectRatio: "landscape", align: "center" }),
    );
    expect(labelOf(host)?.textContent).toBe("Views");
    expectHasClasses(
      el("ul.block-gallery__list"),
      "block-gallery__list--grid block-gallery__list--cols-3",
    );
    const pictures = all("img.block-gallery__image");
    expect(pictures.map((p) => p.getAttribute("alt"))).toEqual(IMAGES.map((i) => i.alt));
    expect(pictures[0]!.getAttribute("src")).toBe("dawn.png");
    expect(pictures[0]!.getAttribute("width")).toBe("400");
    expect(pictures[0]!.getAttribute("height")).toBe("300");
    expect(pictures[1]!.hasAttribute("width")).toBe(false);
    expect(pictures.every((p) => p.getAttribute("loading") === "lazy")).toBe(true);
    expect(all(".block-gallery__caption").map(text)).toEqual(["First light", "Last light"]);
    // No lightbox: pictures, not buttons, and no dialog.
    expect(el(".block-gallery__open")).toBeNull();
    expect(el(LIGHTBOX)).toBeNull();
  });

  it("takes masonry, columns, aspect ratio, align, heading levels and tone", async () => {
    const { el, set } = await render(
      `<section uioGallery title="T" [variant]="'masonry'" [columns]="v.columns()"
         [aspectRatio]="v.ratio()" align="start" [headingLevel]="3" tone="inverse"
         [images]="v.images()">
        @if (v.on()) { <div uioGalleryActions>See all</div> }
      </section>`,
      { columns: 4, ratio: "square", images: IMAGES, on: true },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--inverse block-gallery--masonry block-gallery--align-start",
    );
    expectHasClasses(
      el(".block-gallery__list"),
      "block-gallery__list--masonry block-gallery__list--cols-4",
    );
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(text(el(".section-header__actions"))).toBe("See all");
    await set("columns", 2);
    expect(el(".block-gallery__list").classList).toContain("block-gallery__list--cols-2");
    expect(host.classList).toContain("block-gallery--aspect-square");
    await set("ratio", "portrait");
    expect(host.classList).toContain("block-gallery--aspect-portrait");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
  });

  it("puts the pictures in a named carousel", async () => {
    const { el, all } = await render(
      `<section uioGallery variant="carousel" title="T" label="Views" [images]="v.images()"></section>`,
      { images: IMAGES },
    );
    expect(el("section").classList).toContain("block-gallery--carousel");
    const carousel = el(".block-gallery__carousel");
    expectHasClasses(carousel, "carousel");
    expect(carousel.getAttribute("aria-label")).toBe("Views");
    expect(el("ul.block-gallery__list")).toBeNull();
    expect(all(".carousel__item .block-gallery__figure")).toHaveLength(4);
  });

  it("opens a lightbox at the picture pressed, moves by key, and closes onto the one shown", async () => {
    const { el, all, click, settle } = await render(
      `<section uioGallery title="T" [lightbox]="true" lightboxLabel="Viewer" [images]="v.images()"></section>`,
      { images: IMAGES },
    );
    const buttons = all("button.block-gallery__open");
    expect(buttons).toHaveLength(4);
    expect(buttons.every((b) => b.getAttribute("aria-haspopup") === "dialog")).toBe(true);
    expect(buttons.every((b) => b.getAttribute("type") === "button")).toBe(true);
    // Rendered only while open.
    expect(el(LIGHTBOX)).toBeNull();

    await click(buttons[1]!);
    const content = el(LIGHTBOX);
    expect(content).not.toBeNull();
    expect(content.getAttribute("aria-label")).toBe("Viewer");
    expect(content.getAttribute("role")).toBe("dialog");
    expect(all(`${LIGHTBOX} .block-gallery__view`)).toHaveLength(4);
    expect(all(`${LIGHTBOX} img.block-gallery__view-image`)[1]!.getAttribute("alt")).toBe(
      "Ridges at midday",
    );
    expect(all(`${LIGHTBOX} .block-gallery__view-caption`).map(text)).toEqual([
      "First light",
      "Last light",
    ]);
    expect(viewerPage(el)).toBe("1");

    key(el(`${LIGHTBOX} .block-gallery__viewer`), "ArrowRight");
    await settle();
    expect(viewerPage(el)).toBe("2");
    key(el(`${LIGHTBOX} .block-gallery__viewer`), "Home");
    await settle();
    expect(viewerPage(el)).toBe("0");
    key(el(`${LIGHTBOX} .block-gallery__viewer`), "End");
    await settle();
    expect(viewerPage(el)).toBe("3");

    await click(el(`${LIGHTBOX} .dialog__close`));
    await new Promise((resolve) => setTimeout(resolve, 50));
    await settle();
    expect(el(LIGHTBOX)).toBeNull();
    expect(document.activeElement).toBe(all("button.block-gallery__open")[3]);
  });

  it("keeps a carousel's other slides out of the tab order, and follows the lightbox on close", async () => {
    const { el, all, click, settle } = await render(
      `<section uioGallery variant="carousel" title="T" [lightbox]="true" [images]="v.images()"></section>`,
      { images: IMAGES },
    );
    const tabindexes = () =>
      all("button.block-gallery__open").map((b) => b.getAttribute("tabindex"));
    expect(tabindexes()).toEqual([null, "-1", "-1", "-1"]);
    await click(all("button.block-gallery__open")[0]!);
    key(el(`${LIGHTBOX} .block-gallery__viewer`), "ArrowRight");
    await settle();
    key(el(`${LIGHTBOX} .block-gallery__viewer`), "ArrowRight");
    await settle();
    await click(el(`${LIGHTBOX} .dialog__close`));
    await new Promise((resolve) => setTimeout(resolve, 50));
    await settle();
    expect(el(LIGHTBOX)).toBeNull();
    expect(tabindexes()).toEqual(["-1", "-1", null, "-1"]);
  });

  it("is named by its title, or by aria-label", async () => {
    const { el } = await render(
      `<section uioGallery [title]="v.title()" aria-label="Photos" [images]="v.images()"></section>`,
      { title: undefined, images: IMAGES },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Photos");
    expect(el(".section-header")).toBeNull();
  });
});

// ── Banner ──────────────────────────────────────────────────────────────────

describe("UioBanner", () => {
  it("renders React's defaults: a bar, a region named Announcement, the message alone", async () => {
    const { el } = await render(`<div uioBanner message="Charts ship today."></div>`);
    const host = el("[uioBanner]");
    expectClasses(host, "block-banner block-banner--bar block-banner--tone-default");
    expectHasClasses(host, blockBannerStyles({ variant: "bar", tone: "default" }));
    expect(host.getAttribute("role")).toBe("region");
    expect(host.getAttribute("aria-label")).toBe("Announcement");
    expect(text(el(".block-banner__message"))).toBe("Charts ship today.");
    expect(el(".block-banner__title")).toBeNull();
    expect(el(".block-banner__icon")).toBeNull();
    expect(el(".block-banner__action")).toBeNull();
    expect(el(".block-banner__dismiss")).toBeNull();
    expect(el(".block-banner__countdown")).toBeNull();
  });

  it("takes every tone, brand among them", async () => {
    const { el, set } = await render(`<div uioBanner message="M" [tone]="v.tone()"></div>`, {
      tone: "default",
    });
    for (const tone of ["subtle", "inverse", "none", "brand", "default"]) {
      await set("tone", tone);
      expect(el("[uioBanner]").classList).toContain(`block-banner--tone-${tone}`);
    }
  });

  it("leads a bar's message with its title, and heads a card with it", async () => {
    const { el, set } = await render(
      `<div uioBanner message="Charts ship today." title="New" icon="info" [variant]="v.variant()"
         [width]="v.width()" [headingLevel]="v.level()"></div>`,
      { variant: "bar", width: "sm", level: 4 },
    );
    const host = el("[uioBanner]");
    expect(el("strong.block-banner__title")?.closest(".block-banner__message")).not.toBeNull();
    expect(el(".block-banner__icon svg[data-glyph]")).not.toBeNull();
    // A bar spans the page: no width, and no heading.
    expect(host.classList).not.toContain("block-container");
    await set("variant", "floating");
    expect(host.classList).toContain("block-banner--floating");
    await set("variant", "card");
    expect(host.classList).toContain("block-banner--card");
    expectHasClasses(host, "block-container block-container--sm");
    expect(el(".block-banner__title").tagName).toBe("H4");
    expect(text(el(".block-banner__title"))).toBe("New");
    await set("level", 2);
    await set("width", "lg");
    expect(el(".block-banner__title").tagName).toBe("H2");
    expect(host.classList).toContain("block-container--lg");
  });

  it("links its action, and takes it through ng-template[uioBlockLink]", async () => {
    const clicked: string[] = [];
    const { el, click } = await render(`<div uioBanner message="M" [action]="v.action()"></div>`, {
      action: { label: "See what's new", href: "#new", onClick: () => clicked.push("go") },
    });
    const link = el(".block-banner__action a");
    expect(link.getAttribute("href")).toBe("#new");
    expectHasClasses(link, "btn btn--link btn--sm");
    expect(text(link)).toBe("See what's new");
    await click(link);
    expect(clicked).toEqual(["go"]);

    document.body.innerHTML = "";
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const routed = await render(
      `<div uioBanner message="M" [action]="v.action()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </div>`,
      { action: { label: "See", href: "new" } },
    );
    expect(routed.el(".block-banner__action a").getAttribute("href")).toBe("/app/new");
    expect(routed.el(".block-banner__action a").classList).toContain("router");
  });

  it("dismisses: the button's label, one event, and nothing left behind", async () => {
    const { el, log, click } = await render(
      `<div class="page"><div uioBanner message="M" [dismissible]="true" dismissLabel="Close notice"
         (dismiss)="log.push('dismissed')"></div></div>`,
    );
    expect(el("[uioBanner]").classList).toContain("block-banner--dismissible");
    const button = el("button.block-banner__dismiss");
    expect(button.getAttribute("aria-label")).toBe("Close notice");
    expect(button.getAttribute("type")).toBe("button");
    expectHasClasses(button, "btn btn--ghost btn--sm");
    await click(button);
    expect(log).toEqual(["dismissed"]);
    expect(el(".block-banner")).toBeNull();
    expect(el(".page").children).toHaveLength(0);
  });

  it("names its region from regionLabel, aria-label or aria-labelledby", async () => {
    const { el, set } = await render(
      `<div uioBanner message="M" [regionLabel]="v.label()"></div>
       <div uioBanner id="named" message="M" aria-label="Sale"></div>
       <div uioBanner id="by" message="M" aria-labelledby="elsewhere"></div>`,
      { label: "Notice" },
    );
    expect(el("[uioBanner]").getAttribute("aria-label")).toBe("Notice");
    await set("label", "Update");
    expect(el("[uioBanner]").getAttribute("aria-label")).toBe("Update");
    expect(el("#named").getAttribute("aria-label")).toBe("Sale");
    expect(el("#by").hasAttribute("aria-label")).toBe(false);
    expect(el("#by").getAttribute("aria-labelledby")).toBe("elsewhere");
  });

  it("counts down once mounted, with the parts asked for", async () => {
    const { el, all, log } = await render(
      `<div uioBanner message="Ends in" [countdown]="v.countdown()"
         (countdownComplete)="log.push('done')"></div>`,
      { countdown: { to: Date.now() + 2.5 * 86_400_000, parts: ["days", "hours"] } },
    );
    const countdown = el(".block-banner__countdown");
    expect(countdown).not.toBeNull();
    // Mounted: the running Timer, not its placeholder.
    expect(el(".block-banner__placeholder")).toBeNull();
    expectHasClasses(countdown.querySelector(".timer")!, "timer timer--sm");
    expect(
      all(".block-banner__countdown [data-part='item']").map((i) => i.dataset["type"]),
    ).toEqual(["days", "hours"]);
    expect(text(el(".block-banner__countdown [data-type='days']"))).toBe("02");
    expect(log).toEqual([]);
  });

  it("shows no countdown for a time already past, and says so once", async () => {
    const { el, log } = await render(
      `<div uioBanner message="Ended" [countdown]="v.countdown()"
         (countdownComplete)="log.push('done')"></div>`,
      { countdown: { to: "2001-01-01T00:00:00Z" } },
    );
    expect(el(".block-banner__countdown")).toBeNull();
    expect(text(el(".block-banner__message"))).toBe("Ended");
    expect(log).toEqual(["done"]);
  });
});

// ── Awards ──────────────────────────────────────────────────────────────────

const AWARDS = [
  {
    id: "tool",
    title: "Best developer tool",
    issuer: "Product Awards",
    year: "2025",
    href: "#tool",
    logo: "trophy.svg",
  },
  { title: "Design of the year", issuer: "Interface Prize", year: "2024", logo: "medal.svg" },
  { title: "Top 10 to watch" },
];

describe("UioAwards", () => {
  it("renders React's defaults: a centred grid, a column an award", async () => {
    const { el, all } = await render(
      `<section uioAwards title="Recognition" [items]="v.items()">
        <ng-template uioAwardsItemLogo let-item let-index="index">
          <img [attr.src]="item.logo" [attr.alt]="index" />
        </ng-template>
      </section>`,
      { items: AWARDS },
    );
    const host = el("section");
    expectClasses(host, SECTION, "block-awards block-awards--grid block-awards--align-center");
    expectHasClasses(host, blockAwardsStyles({ variant: "grid", align: "center" }));
    expect(labelOf(host)?.textContent).toBe("Recognition");
    expectHasClasses(el("ul.block-awards__list"), "block-awards__list--cols-3");
    const items = all(".block-awards__item");
    expect(items.map((i) => i.classList.contains("block-awards__item--linked"))).toEqual([
      true,
      false,
      false,
    ]);
    // The logo template runs only for the awards that have a logo, and is decoration.
    const logos = all(".block-awards__logo");
    expect(logos).toHaveLength(2);
    expect(logos.every((l) => l.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(logos[0]!.querySelector("img")!.getAttribute("src")).toBe("trophy.svg");
    expect(logos[1]!.querySelector("img")!.getAttribute("alt")).toBe("1");
    expect(all(".block-awards__title").map(text)).toEqual(AWARDS.map((a) => a.title));
    expect(all(".block-awards__issuer").map(text)).toEqual(["Product Awards", "Interface Prize"]);
    expect(all(".block-awards__year").map(text)).toEqual(["2025", "2024"]);
    const link = el(".block-awards__title a.block-awards__link");
    expect(link.getAttribute("href")).toBe("#tool");
    expect(text(link)).toBe("Best developer tool");
    expect(all(".block-awards__title a")).toHaveLength(1);
  });

  it("takes list, columns, align, heading levels and tone, and no title", async () => {
    const { el, set } = await render(
      `<section uioAwards [title]="v.title()" [variant]="v.variant()" [columns]="v.columns()"
         [align]="'start'" [headingLevel]="3" tone="subtle" [items]="v.items()">
        @if (v.on()) { <div uioAwardsActions>Press kit</div> }
      </section>`,
      { title: "T", variant: "grid", columns: 2, items: AWARDS, on: true },
    );
    const host = el("section");
    expectHasClasses(host, "block-section--subtle block-awards--align-start");
    expect(el(".block-awards__list").classList).toContain("block-awards__list--cols-2");
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(text(el(".section-header__actions"))).toBe("Press kit");
    await set("variant", "list");
    expect(host.classList).toContain("block-awards--list");
    // A list is one column: no column count.
    expect(el(".block-awards__list").className).toBe("block-awards__list");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    await set("title", undefined);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("runs an award's onClick, and takes its link through ng-template[uioBlockLink]", async () => {
    const clicked: string[] = [];
    const { el, click } = await render(
      `<section uioAwards title="T" [items]="v.items()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { items: [{ title: "Best tool", href: "tool", onClick: () => clicked.push("tool") }] },
    );
    const link = el(".block-awards__title a");
    expectHasClasses(link, "router block-awards__link");
    expect(link.getAttribute("href")).toBe("/app/tool");
    expect(text(link)).toBe("Best tool");
    link.addEventListener("click", (event) => event.preventDefault());
    await click(link);
    expect(clicked).toEqual(["tool"]);
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioAwards title="T" aria-label="Awards" [items]="v.items()"></section>`,
      { items: AWARDS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── Integrations ────────────────────────────────────────────────────────────

const INTEGRATIONS = [
  {
    id: "email",
    name: "Email",
    description: "A summary on a schedule.",
    categories: ["messages"],
    icon: "check",
    action: { label: "Set up email", href: "#email" },
  },
  { name: "Calendar", description: "Due dates.", categories: ["planning"], logo: "cal.svg" },
  { name: "Chat", categories: ["messages"], action: { label: "Connect chat" } },
  { name: "Sheets", description: "Rows in, rows out.", categories: ["data", "planning"] },
];
const FILTER = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "planning", label: "Planning" },
    { id: "data", label: "Data" },
  ],
};
const shown = (all: (selector: string) => HTMLElement[]) =>
  all(".block-integration__name").map(text);
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("UioIntegrations", () => {
  it("renders React's defaults: a grid of tiles from the start, a link where there's an href", async () => {
    const { el, all } = await render(
      `<section uioIntegrations title="Integrations" [items]="v.items()">
        <ng-template uioIntegrationsItemLogo let-item let-index="index">
          <img [attr.src]="item.logo" [attr.alt]="index" />
        </ng-template>
      </section>`,
      { items: INTEGRATIONS },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-integrations block-integrations--grid block-integrations--align-start",
    );
    expectHasClasses(host, blockIntegrationsStyles({ variant: "grid", align: "start" }));
    expect(labelOf(host)?.textContent).toBe("Integrations");
    expect(el(".block-integrations__list").className).toMatch(/block-integrations__list--cols-\d/);
    expect(shown(all)).toEqual(["Email", "Calendar", "Chat", "Sheets"]);
    const tiles = all(".block-integration__tile");
    // An action is a link with an href and a button without one.
    expect(tiles.map((t) => t.tagName)).toEqual(["A", "DIV", "BUTTON", "DIV"]);
    expect(tiles[0]!.getAttribute("href")).toBe("#email");
    // Its own logo where it has one, its icon otherwise, and neither for the rest.
    const logos = all(".block-integration__logo");
    expect(logos.every((l) => l.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(tiles[0]!.querySelector(".featured-icon")).not.toBeNull();
    expect(tiles[1]!.querySelector("img")!.getAttribute("src")).toBe("cal.svg");
    expect(tiles[1]!.querySelector("img")!.getAttribute("alt")).toBe("1");
    // No filter or search: no controls, and nothing to announce.
    expect(el(".block-integrations__controls")).toBeNull();
    expect(el(".block-integrations__empty")).toBeNull();
  });

  it("draws cards with a heading, a description and an action", async () => {
    const { el, all, set } = await render(
      `<section uioIntegrations variant="cards" title="T" [headingLevel]="v.level()"
         [columns]="v.columns()" align="center" tone="inverse" [items]="v.items()">
        @if (v.on()) { <div uioIntegrationsActions>Request one</div> }
      </section>`,
      { level: 2, columns: undefined, items: INTEGRATIONS, on: true },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--inverse block-integrations--cards block-integrations--align-center",
    );
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(all(".block-integration__card")).toHaveLength(4);
    expect(all(".block-integration__name").map((n) => n.tagName)).toEqual(["H3", "H3", "H3", "H3"]);
    expect(all(".block-integration__description").map(text)).toEqual([
      "A summary on a schedule.",
      "Due dates.",
      "Rows in, rows out.",
    ]);
    // An action is a link with an href and a button without one.
    const actions = all(".block-integration__action > *");
    expect(actions.map((a) => a.tagName)).toEqual(["A", "BUTTON"]);
    expect(actions[0]!.getAttribute("href")).toBe("#email");
    expect(actions.map(text)).toEqual(["Set up email", "Connect chat"]);
    expectHasClasses(actions[0]!, "btn btn--link");
    expect(text(el(".section-header__actions"))).toBe("Request one");
    await set("level", 4);
    expect(all(".block-integration__name")[0]!.tagName).toBe("H5");
    await set("columns", 2);
    expect(el(".block-integrations__list").classList).toContain("block-grid--cols-2");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
  });

  it("filters by category from a named control, and announces the count only once narrowed", async () => {
    const { el, all, log, click } = await render(
      `<section uioIntegrations title="T" [items]="v.items()" [filter]="v.filter()"
         filterLabel="Kind" (categoryChange)="log.push($event)"></section>`,
      { items: INTEGRATIONS, filter: { ...FILTER, allLabel: "Everything" } },
    );
    const group = el(".block-integrations__filter [role='radiogroup']");
    expect(group.getAttribute("aria-label")).toBe("Kind");
    expect(all(".segmented__item-text").map(text)).toEqual([
      "Everything",
      "Messages",
      "Planning",
      "Data",
    ]);
    const status = el(".block-integrations__status");
    expect(status.getAttribute("role")).toBe("status");
    // Empty at first: a live region that speaks on load is noise.
    expect(text(status)).toBe("");
    const radios = all(".block-integrations__filter input[type='radio']") as HTMLInputElement[];
    expect(radios[0]!.checked).toBe(true);

    await click(radios[2]!);
    expect(shown(all)).toEqual(["Calendar", "Sheets"]);
    expect(log).toEqual(["planning"]);
    expect(text(el(".block-integrations__status"))).toBe("Results: 2");

    await click(radios[0]!);
    expect(shown(all)).toHaveLength(4);
    expect(log).toEqual(["planning", null]);
    expect(text(el(".block-integrations__status"))).toBe("Results: 4");
  });

  it("starts at defaultCategory, and follows a bound [(category)]", async () => {
    const first = await render(
      `<section uioIntegrations title="T" [items]="v.items()" [filter]="v.filter()"
         defaultCategory="data"></section>`,
      { items: INTEGRATIONS, filter: FILTER },
    );
    expect(shown(first.all)).toEqual(["Sheets"]);
    expect(text(first.el(".block-integrations__status"))).toBe("");

    document.body.innerHTML = "";
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const { all, v, set, click } = await render(
      `<section uioIntegrations title="T" [items]="v.items()" [filter]="v.filter()"
         [(category)]="v.category"></section>`,
      { items: INTEGRATIONS, filter: FILTER, category: "messages" },
    );
    expect(shown(all)).toEqual(["Email", "Chat"]);
    await set("category", "planning");
    expect(shown(all)).toEqual(["Calendar", "Sheets"]);
    await click(all(".block-integrations__filter input[type='radio']")[3]!);
    expect(v["category"]!()).toBe("data");
    await set("category", null);
    expect(shown(all)).toHaveLength(4);
  });

  it("searches names and descriptions, with its own results label and an empty state", async () => {
    const { el, all, log, v, set, settle } = await render(
      `<section uioIntegrations title="T" [items]="v.items()" [search]="v.search()"
         [(query)]="v.query" (queryChange)="log.push($event)" resultsLabel="{count} found">
        @if (v.on()) { <p uioIntegrationsNoResults>Nothing matches</p> }
      </section>`,
      {
        items: INTEGRATIONS,
        search: { placeholder: "Find a tool", label: "Search tools" },
        query: "",
        on: true,
      },
    );
    const input = el(".block-integrations__search input") as HTMLInputElement;
    expect(input.getAttribute("placeholder")).toBe("Find a tool");
    expect(input.getAttribute("aria-label")).toBe("Search tools");
    expect(el(".block-integrations__filter")).toBeNull();
    expect(text(el(".block-integrations__status"))).toBe("");

    type(input, "rows");
    await settle();
    expect(shown(all)).toEqual(["Sheets"]);
    expect(v["query"]!()).toBe("rows");
    expect(log).toEqual(["rows"]);
    expect(text(el(".block-integrations__status"))).toBe("1 found");

    await set("query", "zzz");
    expect(shown(all)).toEqual([]);
    expect(el(".block-integrations__list")).toBeNull();
    expect(text(el(".block-integrations__empty"))).toBe("Nothing matches");
    expect(text(el(".block-integrations__status"))).toBe("0 found");
    await set("on", false);
    expect(el(".block-integrations__empty")).toBeNull();

    await set("query", "CAL");
    expect(shown(all)).toEqual(["Calendar"]);
  });

  it("starts at defaultQuery", async () => {
    const { el, all } = await render(
      `<section uioIntegrations title="T" [items]="v.items()" [search]="{}" defaultQuery="chat"></section>`,
      { items: INTEGRATIONS },
    );
    expect((el(".block-integrations__search input") as HTMLInputElement).value).toBe("chat");
    expect(shown(all)).toEqual(["Chat"]);
  });

  it("takes a tile's link through ng-template[uioBlockLink], the tile kept inside", async () => {
    const { el } = await render(
      `<section uioIntegrations title="T" [items]="v.items()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { items: [{ name: "Email", icon: "check", action: { label: "Set up", href: "email" } }] },
    );
    const tile = el("a.block-integration__tile");
    expect(tile.classList).toContain("router");
    expect(tile.getAttribute("href")).toBe("/app/email");
    expect(text(tile.querySelector(".block-integration__name"))).toBe("Email");
    expect(tile.querySelector(".block-integration__logo")).not.toBeNull();
  });

  it("drops aria-labelledby for aria-label, and has neither without a title", async () => {
    const { el, set } = await render(
      `<section uioIntegrations [title]="v.title()" [attr.aria-label]="v.name()" [items]="v.items()"></section>`,
      { title: "T", name: "Tools", items: INTEGRATIONS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    await set("title", undefined);
    expect(el(".section-header")).toBeNull();
  });
});

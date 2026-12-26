// Wave 1's showcase blocks (FeatureTabs, Team, Timeline, Gallery, Banner,
// Awards and Integrations) in jsdom. Each imports the library's components,
// which a jsdom suite can't server-render (BLOCKS.md, "Ports"), so the
// hydration check renders them on the server in a child Node process
// (ssr-render.fixture.mjs, through Vite's ssrLoadModule) and hydrates that.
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
import { Timer } from "@ui-organized/svelte";
import {
  awardsColumns,
  TIMELINE_REVEALED_ATTRIBUTE,
  TIMELINE_REVEALING_ATTRIBUTE,
} from "@ui-organized/blocks-core";
import { Awards, Banner, FeatureTabs, Gallery, Integrations, Team, Timeline } from "./index.js";
import ShowcaseBound from "./ShowcaseBound.fixture.svelte";
import ShowcaseLinkOverride from "./ShowcaseLinkOverride.fixture.svelte";
import StubIcon from "./StubIcon.fixture.svelte";
import type {
  AwardItem,
  FeatureTabsItem,
  GalleryImage,
  IntegrationItem,
  IntegrationsFilter,
  TeamMember,
  TimelineItem,
} from "./types.js";

/** What the stub IntersectionObserver was last asked to watch, and how to answer it. */
let observed: {
  targets: Element[];
  fire: (entries: Partial<IntersectionObserverEntry>[]) => void;
}[] = [];

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; Carousel, Tabs and
  // SegmentedControl measure with one as they mount.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // Carousel watches its slides come into view with one, and Timeline's
  // reveal its entries: the tests answer the reveal's by hand.
  globalThis.IntersectionObserver = class {
    targets: Element[] = [];
    constructor(callback: (entries: Partial<IntersectionObserverEntry>[], self: unknown) => void) {
      observed.push({ targets: this.targets, fire: (entries) => callback(entries, this) });
    }
    observe(el: Element) {
      this.targets.push(el);
    }
    unobserve(el: Element) {
      const at = this.targets.indexOf(el);
      if (at !== -1) this.targets.splice(at, 1);
    }
    disconnect() {
      this.targets.length = 0;
    }
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollTo ??= function () {};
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

/** A frame and a task: what `returnGalleryFocus` waits before it moves focus. */
async function afterFocusReturns() {
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  await new Promise((resolve) => setTimeout(resolve, 5));
  flushSync();
}

/**
 * Presses a trigger as a pointer does: focus, then click. zag's accordion and
 * tabs take a click only on a focused trigger, and jsdom's `click()` focuses
 * nothing.
 */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function key(el: Element, name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  el.dispatchEvent(event);
  flushSync();
  return event;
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
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  document.documentElement.removeAttribute("dir");
  observed = [];
  vi.useRealTimers();
  vi.unstubAllGlobals();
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
/** A per-item snippet: `<i data-item="<field>">` holding the item's field and its index. */
const itemSlot = <Item extends object>(field: keyof Item & string): Snippet<[Item, number]> =>
  createRawSnippet<[Item, number]>((item, index) => ({
    render: () => `<i data-item="${field}" data-index="${index()}">${String(item()[field])}</i>`,
  }));
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;
const classes = (el: Element | null | undefined) => [...(el?.classList ?? [])].sort();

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

// ── FeatureTabs ─────────────────────────────────────────────────────────────

type Feature = FeatureTabsItem & { media?: string };

const FEATURES: Feature[] = [
  {
    id: "reports",
    label: "Reports",
    icon: StubIcon,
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
    action: { label: "How tasks work", href: "#tasks" },
    media: "Task list",
  },
  { id: "files", label: "Files", description: "Find any file." },
];

const tabTriggers = (root: Element) => all(root, part("tabs", "trigger"));
const selectedTab = (root: Element) =>
  text(root.querySelector(`${part("tabs", "trigger")}[aria-selected="true"]`));
const accordionTriggers = (root: Element) => all(root, part("accordion", "item-trigger"));
const openItems = (root: Element) =>
  all(root, `${part("accordion", "item-trigger")}[aria-expanded="true"]`).map(text);

describe("FeatureTabs", () => {
  it("renders a titled section of underline Tabs, the first selected, each panel text then media", () => {
    const root = render(FeatureTabs<Feature>, {
      title: "One place",
      description: "Side by side.",
      items: FEATURES,
      itemMedia: itemSlot<Feature>("media"),
    });
    expect(root.tagName).toBe("SECTION");
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-feature-tabs",
        "block-feature-tabs--tabs",
        "block-feature-tabs--media-end",
        "block-feature-tabs--align-start",
      ].sort(),
    );
    expectNamedByTitle(root, "One place");
    expect(root.querySelector(".section-header--center")).toBeNull();
    const tabs = root.querySelector(".block-feature-tabs__layout > .tabs")!;
    expect(tabs.classList.contains("block-feature-tabs__tabs")).toBe(true);
    expect(tabs.classList.contains("tabs--underline")).toBe(true);
    // Keyed by position, never by a value that could hold a space.
    expect(tabTriggers(root).map((t) => t.getAttribute("data-value"))).toEqual(["0", "1", "2"]);
    expect(selectedTab(root)).toBe("Reports");
    const labels = all(root, `${part("tabs", "trigger")} > span.block-feature-tabs__label`);
    expect(labels.map(text)).toEqual(["Reports", "Tasks", "Files"]);
    expect(labels[0]!.querySelector(":scope > .icon [data-stub-icon]")).not.toBeNull();
    expect(labels[1]!.querySelector(".icon")).toBeNull();

    const panels = all(root, `${part("tabs", "content")} > .block-feature-tabs__panel`);
    expect(panels).toHaveLength(3);
    const [first, , last] = panels;
    expect([...first!.children].map((el) => el.className)).toEqual([
      "block-feature-tabs__text",
      "block-feature-tabs__media",
    ]);
    const title = first!.querySelector(".block-feature-tabs__text > h3")!;
    expect(title.className).toBe("block-feature-tabs__title text-strong-heading-medium");
    expect(text(title)).toBe("Numbers you can act on");
    expect(first!.querySelector("p.block-feature-tabs__description")!.className).toContain(
      "text-default-body-large",
    );
    const action = first!.querySelector(".block-feature-tabs__action > a")!;
    expect(action.getAttribute("href")).toBe("#reports");
    expect(action.classList.contains("btn--link")).toBe(true);
    expect(action.hasAttribute("data-block-link")).toBe(true);
    expect(text(first!.querySelector('.block-feature-tabs__media > [data-item="media"]'))).toBe(
      "Reports chart",
    );
    // No title, action or media: none of their wrappers.
    expect([...last!.children].map((el) => el.className)).toEqual(["block-feature-tabs__text"]);
    expect(last!.querySelector("h3, .block-feature-tabs__action")).toBeNull();
  });

  it("takes mediaPosition, align, headingLevel, tone and `as`, and puts actions in the header", () => {
    const root = render(FeatureTabs<Feature>, {
      title: "One place",
      items: FEATURES,
      mediaPosition: "start",
      align: "center",
      headingLevel: 3,
      tone: "inverse",
      as: "article",
      class: "mine",
      actions: slot("actions"),
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("block-feature-tabs--media-start")).toBe(true);
    expect(root.classList.contains("block-feature-tabs--align-center")).toBe(true);
    expectNamedByTitle(root, "One place", 3);
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(root.querySelector(".block-feature-tabs__panel h4")).not.toBeNull();
    // No itemMedia: an item's `media` alone draws nothing.
    expect(root.querySelector(".block-feature-tabs__media")).toBeNull();
  });

  it("has no header and no name without a title, its panel titles at the section's level", () => {
    const root = render(FeatureTabs<Feature>, { items: FEATURES });
    expectUntitled(root);
    expect(root.querySelector(".block-feature-tabs__panel h2")).not.toBeNull();
    const named = render(FeatureTabs<Feature>, {
      title: "One place",
      items: FEATURES,
      "aria-label": "Features",
    });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
    expect(named.getAttribute("aria-label")).toBe("Features");
  });

  it("starts on defaultValue, an id or a label, and on the first for one no item has", () => {
    expect(
      selectedTab(render(FeatureTabs<Feature>, { items: FEATURES, defaultValue: "tasks" })),
    ).toBe("Tasks");
    expect(
      selectedTab(render(FeatureTabs<Feature>, { items: FEATURES, defaultValue: "nope" })),
    ).toBe("Reports");
    const byLabel = FEATURES.map(({ id: _id, ...item }) => item);
    byLabel[1] = { ...byLabel[1]!, label: "Live tasks" };
    const onValueChange = vi.fn();
    const root = render(FeatureTabs<Feature>, {
      items: byLabel,
      defaultValue: "Live tasks",
      onValueChange,
    });
    expect(selectedTab(root)).toBe("Live tasks");
    press(tabTriggers(root)[2]!);
    expect(onValueChange).toHaveBeenCalledWith("Files");
  });

  it("selects a tab on a click and reports its value, once", () => {
    const onValueChange = vi.fn();
    const root = render(FeatureTabs<Feature>, { items: FEATURES, onValueChange });
    press(tabTriggers(root)[1]!);
    expect(selectedTab(root)).toBe("Tasks");
    expect(onValueChange.mock.calls).toEqual([["tasks"]]);
    press(tabTriggers(root)[1]!);
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("follows a controlled value, and writes a bound one back", () => {
    const props = $state({ items: FEATURES, value: "files" });
    const root = render(FeatureTabs<Feature>, props);
    expect(selectedTab(root)).toBe("Files");
    props.value = "tasks";
    flushSync();
    expect(selectedTab(root)).toBe("Tasks");
    unmount(app!);
    target!.remove();

    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ShowcaseBound, {
      target,
      props: { features: FEATURES, integrations: INTEGRATIONS, filter: FILTER },
    });
    flushSync();
    const bound = target.querySelector(".block-feature-tabs")!;
    const out = target.querySelector('[data-bound="value"]')!;
    expect(selectedTab(bound)).toBe("Tasks");
    press(tabTriggers(bound)[0]!);
    expect(out.textContent).toBe("reports");
    target.querySelector<HTMLElement>('[data-set="files"]')!.click();
    flushSync();
    expect(selectedTab(bound)).toBe("Files");
  });

  it("sets an Accordion beside the open item's media, one always open", async () => {
    const onValueChange = vi.fn();
    const root = render(FeatureTabs<Feature>, {
      title: "One place",
      variant: "accordion",
      items: FEATURES,
      itemMedia: itemSlot<Feature>("media"),
      onValueChange,
    });
    expect(root.classList.contains("block-feature-tabs--accordion")).toBe(true);
    const split = root.querySelector(".block-feature-tabs__layout > .block-feature-tabs__split")!;
    expect([...split.children].map((el) => el.classList.contains("accordion"))).toEqual([
      true,
      false,
    ]);
    const accordion = split.querySelector(".accordion")!;
    expect(accordion.classList.contains("block-feature-tabs__accordion")).toBe(true);
    expect(accordion.classList.contains("accordion--lg")).toBe(true);
    // Each trigger in a heading one level under the title, holding the label.
    expect(all(accordion, "h3.accordion__header")).toHaveLength(3);
    expect(
      accordionTriggers(root)[0]!.querySelector(
        ".accordion__title > span.block-feature-tabs__label [data-stub-icon]",
      ),
    ).not.toBeNull();
    expect(openItems(root)).toEqual(["Reports"]);
    // A panel: the description at body-medium, the action, then the media.
    const panel = accordion.querySelector(".accordion__content > .block-feature-tabs__panel")!;
    expect([...panel.children].map((el) => el.className)).toEqual([
      "block-feature-tabs__description text-default-body-medium",
      "block-feature-tabs__action",
      "block-feature-tabs__media",
    ]);
    expect(panel.querySelector("h3, h4")).toBeNull();
    // The aside holds the open item's media, and follows it.
    const aside = split.querySelector(":scope > .block-feature-tabs__aside")!;
    expect(text(aside.querySelector(".block-feature-tabs__media"))).toBe("Reports chart");
    press(accordionTriggers(root)[1]!);
    expect(openItems(root)).toEqual(["Tasks"]);
    expect(onValueChange.mock.calls).toEqual([["tasks"]]);
    expect(text(aside)).toBe("Task list");
    // Closing the open item asks for none, which is ignored.
    press(accordionTriggers(root)[1]!);
    await settle();
    expect(openItems(root)).toEqual(["Tasks"]);
    expect(onValueChange).toHaveBeenCalledOnce();
    // An item without media leaves the aside empty, not gone.
    press(accordionTriggers(root)[2]!);
    expect(openItems(root)).toEqual(["Files"]);
    expect(aside.isConnected).toBe(true);
    expect(aside.children).toHaveLength(0);
  });

  it("has no aside when no item has media, and keeps an untitled level 1 accordion's triggers at h2", () => {
    const root = render(FeatureTabs<Feature>, {
      variant: "accordion",
      headingLevel: 1,
      defaultValue: "files",
      items: FEATURES.map(({ media: _media, ...item }) => item),
      itemMedia: itemSlot<Feature>("media"),
    });
    expectUntitled(root);
    expect(root.querySelector(".block-feature-tabs__aside")).toBeNull();
    expect(all(root, "h2.accordion__header")).toHaveLength(3);
    expect(openItems(root)).toEqual(["Files"]);
  });
});

// ── Team ────────────────────────────────────────────────────────────────────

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
  {
    id: "silvio",
    name: "Silvio Dante",
    role: "Engineer",
    links: [{ label: "Silvio", href: "#silvio" }],
  },
  { name: "Tony Soprano" },
  { name: "Carmela Soprano", links: [{ label: "Carmela" }, { label: "Email", href: "#carmela" }] },
];

describe("Team", () => {
  it("renders a centred, titled grid of hidden avatars over names and roles, four across", () => {
    const root = render(Team, {
      title: "The people",
      description: "A small team.",
      members: MEMBERS,
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-team",
        "block-team--grid",
        "block-team--align-center",
      ].sort(),
    );
    expectNamedByTitle(root, "The people");
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    const list = root.querySelector(".block-team__layout > ul.block-team__list")!;
    expect(classes(list)).toEqual(
      ["block-grid", "block-grid--cols-4", "block-grid--gap-lg", "block-team__list"].sort(),
    );
    const cells = all(list, ":scope > li.block-team__item");
    expect(cells).toHaveLength(4);
    const [vinny, , tony] = cells;
    expect([...vinny!.children].map((el) => el.classList[0])).toEqual([
      "avatar",
      "block-team__text",
    ]);
    const avatar = vinny!.querySelector(".avatar")!;
    expect(avatar.classList.contains("avatar--xl")).toBe(true);
    expect(avatar.classList.contains("block-team__avatar")).toBe(true);
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(text(avatar)).toBe("VR");
    expect(vinny!.querySelector("p.block-team__name")!.className).toContain(
      "text-strong-body-large",
    );
    expect(text(vinny!.querySelector("p.block-team__role"))).toBe("Design lead");
    // No role: no paragraph. A grid draws no bio and no links.
    expect(tony!.querySelector(".block-team__role")).toBeNull();
    expect(
      root.querySelector(".block-team__bio, .block-team__links, .tooltip__trigger"),
    ).toBeNull();
    expect(root.querySelector(".block-team__item--invite")).toBeNull();
  });

  it("puts each person in a Card with their bio and links, three across, the invite in a Card too", () => {
    const root = render(Team, {
      title: "Team",
      variant: "cards",
      align: "start",
      members: MEMBERS,
      invite: slot("invite"),
    });
    expect(root.classList.contains("block-team--cards")).toBe(true);
    expect(root.classList.contains("block-team--align-start")).toBe(true);
    const list = root.querySelector("ul.block-team__list")!;
    expect(classes(list)).toEqual(
      ["block-grid", "block-grid--cols-3", "block-grid--gap-md", "block-team__list"].sort(),
    );
    const body = list.querySelector(
      "li.block-team__item > .card.block-team__card > .block-team__body",
    )!;
    expect([...body.children].map((el) => el.classList[0])).toEqual([
      "avatar",
      "block-team__text",
      "block-team__bio",
      "block-team__links",
    ]);
    const links = all(body, "ul.block-team__links > li > a");
    // An icon link: a small ghost Button, the icon alone, named by its label.
    expect(links[0]!.getAttribute("aria-label")).toBe("Vinny Rossi's site");
    expect(links[0]!.getAttribute("href")).toBe("#vinny");
    expect(classes(links[0])).toEqual(
      expect.arrayContaining(["btn--ghost", "btn--sm", "btn--icon-only"]),
    );
    expect(text(links[0])).toBe("");
    expect(links[0]!.querySelector("[data-stub-icon]")).not.toBeNull();
    // A text link: link-neutral, reading its label.
    expect(text(links[1])).toBe("Writing");
    expect(links[1]!.classList.contains("btn--link-neutral")).toBe(true);
    expect(links[1]!.hasAttribute("aria-label")).toBe(false);
    // No links: no list.
    expect(all(list, "ul.block-team__links")).toHaveLength(3);
    const invite = list.querySelector(":scope > li:last-child")!;
    expect(invite.className).toBe("block-team__item block-team__item--invite");
    expect(
      invite.querySelector(
        ':scope > .card.block-team__card > .block-team__invite > [data-slot="invite"]',
      ),
    ).not.toBeNull();
  });

  it("gives each a row in a list: an AvatarLabel, the bio, then the links", () => {
    const root = render(Team, { variant: "list", members: MEMBERS, invite: slot("invite") });
    expectUntitled(root);
    const list = root.querySelector("ul.block-team__list")!;
    expect(list.className).toBe("block-team__list");
    const row = list.querySelector("li.block-team__item")!;
    expect([...row.children].map((el) => el.classList[0])).toEqual([
      "avatar-label",
      "block-team__bio",
      "block-team__links",
    ]);
    const person = row.querySelector(".avatar-label")!;
    expect(person.classList.contains("block-team__person")).toBe(true);
    expect(person.classList.contains("avatar-label--lg")).toBe(true);
    expect(text(person)).toContain("Vinny Rossi");
    expect(text(person)).toContain("Design lead");
    expect(
      list.querySelector(
        ':scope > li.block-team__item--invite > .block-team__invite > [data-slot="invite"]',
      ),
    ).not.toBeNull();
  });

  it("packs a wall of avatars, each named: a link to a first link that goes somewhere, a picture otherwise", () => {
    const root = render(Team, { title: "Everyone", variant: "wall", members: MEMBERS });
    const list = root.querySelector("ul.block-team__list")!;
    expect(list.className).toBe("block-team__list");
    const [vinny, silvio, tony, carmela] = all(list, ":scope > li.block-team__item");
    for (const [cell, name, href] of [
      [vinny, "Vinny Rossi", "#vinny"],
      [silvio, "Silvio Dante", "#silvio"],
    ] as const) {
      // The link is its Tooltip's trigger itself: nothing wraps it.
      const link = cell!.querySelector(":scope > a.block-team__wall-link")!;
      expect(link.matches(part("tooltip", "trigger"))).toBe(true);
      expect(link.getAttribute("aria-label")).toBe(name);
      expect(link.getAttribute("href")).toBe(href);
      expect(link.classList.contains("btn--link-neutral")).toBe(true);
      expect(
        link.querySelector(':scope > .avatar.block-team__avatar[aria-hidden="true"]'),
      ).not.toBeNull();
    }
    // No links, or a first link with nowhere to go (a later one never stands in).
    for (const [cell, name] of [
      [tony, "Tony Soprano"],
      [carmela, "Carmela Soprano"],
    ] as const) {
      expect(cell!.querySelector("a")).toBeNull();
      expect(cell!.querySelector("button")).toBeNull();
      const picture = cell!.querySelector(":scope > .block-team__wall-avatar")!;
      expect(picture.getAttribute("role")).toBe("img");
      expect(picture.getAttribute("aria-label")).toBe(name);
      expect(picture.hasAttribute("tabindex")).toBe(false);
      expect(picture.querySelector(":scope > .avatar.block-team__avatar")).not.toBeNull();
      // The picture is its Tooltip's trigger, the content the name.
      expect(picture.matches(part("tooltip", "trigger"))).toBe(true);
    }
    expect(root.querySelector(".block-team__text, .block-team__links")).toBeNull();
  });

  it("still reports a wall link's click, beside its Tooltip's own", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(Team, {
      variant: "wall",
      members: [{ name: "Vinny Rossi", links: [{ label: "Site", href: "#vinny", onClick }] }],
    });
    root.querySelector<HTMLElement>("a.block-team__wall-link")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("takes columns for a grid and cards, headingLevel, an aria-label, tone and `as`", () => {
    const grid = render(Team, { title: "Founders", columns: 2, headingLevel: 3, members: MEMBERS });
    expectNamedByTitle(grid, "Founders", 3);
    expect(grid.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    const cards = render(Team, {
      title: "Team",
      variant: "cards",
      columns: 4,
      members: MEMBERS,
      "aria-label": "People",
      tone: "inverse",
      as: "aside",
      class: "mine",
    });
    expect(cards.tagName).toBe("ASIDE");
    expect(cards.getAttribute("data-tone")).toBe("inverse");
    expect(cards.classList.contains("mine")).toBe(true);
    expect(cards.hasAttribute("aria-labelledby")).toBe(false);
    expect(cards.querySelector("ul")!.classList.contains("block-grid--cols-4")).toBe(true);
    // A wall and a list have no columns.
    const wall = render(Team, {
      variant: "wall",
      columns: 2,
      members: MEMBERS,
      invite: slot("invite"),
    });
    expect(wall.querySelector("ul")!.className).toBe("block-team__list");
    expect(
      wall.querySelector(
        'li.block-team__item--invite > .block-team__invite > [data-slot="invite"]',
      ),
    ).not.toBeNull();
  });
});

// ── Timeline ────────────────────────────────────────────────────────────────

type Entry = TimelineItem & { media?: string };

const ENTRIES: Entry[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components.",
    icon: StubIcon,
    media: "Screenshot",
  },
  { date: "October 2022", title: "Dark mode" },
  { id: "second", date: "June 2023", dateTime: "2023-06", title: "A second library" },
];

/** jsdom lays nothing out: put the first entry on screen and the rest below it. */
function belowTheFold() {
  vi.stubGlobal("innerHeight", 800);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const first = this.parentElement?.firstElementChild === this;
    return { top: first ? 200 : 1200 } as DOMRect;
  });
}

describe("Timeline", () => {
  it("renders a titled, start-aligned ordered list of dated entries down the page", () => {
    const root = render(Timeline<Entry>, {
      title: "How we got here",
      description: "Years in entries.",
      items: ENTRIES,
      itemMedia: itemSlot<Entry>("media"),
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-timeline",
        "block-timeline--vertical",
        "block-timeline--align-start",
      ].sort(),
    );
    expectNamedByTitle(root, "How we got here");
    const list = root.querySelector(".block-timeline__layout > ol.block-timeline__list")!;
    const entries = all(list, ":scope > li.block-timeline__entry");
    expect(entries).toHaveLength(3);
    const [first, second] = entries;
    expect([...first!.children].map((el) => el.className)).toEqual([
      "block-timeline__marker",
      "block-timeline__body",
    ]);
    // An icon in a small FeaturedIcon; without one, a dot.
    expect(first!.querySelector(".block-timeline__marker > .featured-icon--sm")).not.toBeNull();
    expect(first!.querySelector(".block-timeline__dot")).toBeNull();
    expect(
      second!.querySelector(".block-timeline__marker > span.block-timeline__dot"),
    ).not.toBeNull();
    const body = first!.querySelector(".block-timeline__body")!;
    expect([...body.children].map((el) => el.tagName)).toEqual(["TIME", "H3", "P", "DIV"]);
    const time = body.querySelector("time")!;
    expect(time.className).toBe("block-timeline__date text-emphasis-body-small");
    expect(time.getAttribute("datetime")).toBe("2022-03");
    expect(text(time)).toBe("March 2022");
    expect(body.querySelector("h3")!.className).toBe(
      "block-timeline__title text-strong-heading-small",
    );
    expect(body.querySelector("p")!.className).toBe(
      "block-timeline__description text-default-body-medium",
    );
    expect(text(body.querySelector('.block-timeline__media > [data-item="media"]'))).toBe(
      "Screenshot",
    );
    // No dateTime, description or media: no attribute and no wrappers.
    expect(second!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(second!.querySelector("p, .block-timeline__media")).toBeNull();
    // No reveal: nothing is watched or marked.
    expect(root.querySelector(`[${TIMELINE_REVEALING_ATTRIBUTE}]`)).toBeNull();
    expect(root.querySelector(".block-timeline__scroller")).toBeNull();
  });

  it("takes alternate, align, headingLevel, actions, tone and `as`", () => {
    const root = render(Timeline<Entry>, {
      title: "How we got here",
      alternate: true,
      align: "center",
      headingLevel: 3,
      items: ENTRIES,
      actions: slot("actions"),
      tone: "inverse",
      as: "article",
      class: "mine",
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("block-timeline--alternate")).toBe(true);
    expect(root.classList.contains("block-timeline--align-center")).toBe(true);
    expectNamedByTitle(root, "How we got here", 3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(all(root, "h4.block-timeline__title")).toHaveLength(3);
    // No itemMedia: an entry's `media` alone draws nothing.
    expect(root.querySelector(".block-timeline__media")).toBeNull();
  });

  it("has no header and no name without a title, its entries at the section's level", () => {
    const root = render(Timeline<Entry>, { headingLevel: 3, items: ENTRIES });
    expectUntitled(root);
    expect(all(root, "h3.block-timeline__title")).toHaveLength(3);
    const named = render(Timeline<Entry>, {
      title: "History",
      items: ENTRIES,
      "aria-label": "Past",
    });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("scrolls a horizontal timeline in a focusable group named by the title, or by its label", () => {
    const root = render(Timeline<Entry>, {
      title: "The road",
      orientation: "horizontal",
      items: ENTRIES,
    });
    expect(root.classList.contains("block-timeline--horizontal")).toBe(true);
    const scroller = root.querySelector(".block-timeline__layout > .block-timeline__scroller")!;
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    expect(scroller.getAttribute("aria-labelledby")).toBe(root.getAttribute("aria-labelledby"));
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    expect(scroller.querySelector(":scope > ol.block-timeline__list")).not.toBeNull();

    const untitled = render(Timeline<Entry>, { orientation: "horizontal", items: ENTRIES });
    const group = untitled.querySelector(".block-timeline__scroller")!;
    expect(group.getAttribute("aria-label")).toBe("Timeline");
    expect(group.hasAttribute("aria-labelledby")).toBe(false);
    const labelled = render(Timeline<Entry>, {
      orientation: "horizontal",
      label: "Milestones",
      items: ENTRIES,
    });
    expect(labelled.querySelector(".block-timeline__scroller")!.getAttribute("aria-label")).toBe(
      "Milestones",
    );
  });

  it("reveals entries as they scroll into view, once mounted, and watches a new one", () => {
    belowTheFold();
    const props = $state({ title: "History", reveal: true, items: ENTRIES });
    const root = render(Timeline<Entry>, props);
    const list = root.querySelector("ol")!;
    const entries = () => all(root, "li.block-timeline__entry");
    const revealed = () => entries().map((li) => li.hasAttribute(TIMELINE_REVEALED_ATTRIBUTE));
    // What is on screen shows at once; the rest wait, and are watched.
    expect(list.hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(true);
    expect(revealed()).toEqual([true, false, false]);
    expect(observed).toHaveLength(1);
    expect(observed[0]!.targets).toEqual(entries().slice(1));
    observed[0]!.fire([{ target: entries()[1]!, isIntersecting: true }]);
    expect(revealed()).toEqual([true, true, false]);
    // A new entry: the old observer is dropped and a new one watches what is
    // still to come. What was seen stays seen.
    props.items = [...ENTRIES, { date: "Today", title: "Blocks" }];
    flushSync();
    expect(observed).toHaveLength(2);
    expect(observed[0]!.targets).toEqual([]);
    expect(observed[1]!.targets).toEqual(entries().slice(2));
    expect(revealed()).toEqual([true, true, false, false]);
    // Turned off, nothing is watched and every entry shows.
    props.reveal = false;
    flushSync();
    expect(observed[1]!.targets).toEqual([]);
    expect(list.hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(false);
  });
});

// ── Gallery ─────────────────────────────────────────────────────────────────

const IMAGES: GalleryImage[] = [
  { src: "/one.jpg", alt: "A harbour at dawn", caption: "The harbour", width: 1600, height: 1200 },
  { id: "two", src: "/two.jpg", alt: "A lighthouse in fog", width: 1200, height: 1600 },
  { src: "/three.jpg", alt: "Boats on a slipway", caption: "The slipway" },
];

const dialog = () => document.querySelector<HTMLElement>(part("dialog", "content"));
const openers = (root: Element) => all(root, "button.block-gallery__open") as HTMLButtonElement[];

describe("Gallery", () => {
  it("lists its images in a centred, three-column landscape grid under a heading that names it", () => {
    const root = render(Gallery, {
      title: "A year in the hills",
      description: "Mornings and nights.",
      images: IMAGES,
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-gallery",
        "block-gallery--grid",
        "block-gallery--align-center",
        "block-gallery--aspect-landscape",
      ].sort(),
    );
    expectNamedByTitle(root, "A year in the hills");
    const list = root.querySelector(".block-gallery__layout > ul")!;
    expect(classes(list)).toEqual(
      ["block-gallery__list", "block-gallery__list--grid", "block-gallery__list--cols-3"].sort(),
    );
    const figures = all(list, ":scope > li.block-gallery__item > figure.block-gallery__figure");
    expect(figures).toHaveLength(3);
    const img = figures[0]!.querySelector(":scope > img.block-gallery__image")!;
    expect(img.getAttribute("src")).toBe("/one.jpg");
    expect(img.getAttribute("alt")).toBe("A harbour at dawn");
    expect(img.getAttribute("width")).toBe("1600");
    expect(img.getAttribute("height")).toBe("1200");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    const caption = figures[0]!.querySelector(":scope > figcaption")!;
    expect(caption.className).toBe("block-gallery__caption text-default-body-small");
    expect(text(caption)).toBe("The harbour");
    // No caption, no figcaption; no lightbox, no button and no dialog.
    expect(figures[1]!.querySelector("figcaption")).toBeNull();
    expect(figures[2]!.querySelector("img")!.hasAttribute("width")).toBe(false);
    expect(root.querySelector("button")).toBeNull();
    expect(dialog()).toBeNull();
  });

  it("takes variant, columns, aspectRatio, align, headingLevel, actions, tone and `as`", () => {
    const root = render(Gallery, {
      title: "Every shape",
      variant: "masonry",
      columns: 4,
      aspectRatio: "square",
      align: "start",
      headingLevel: 3,
      images: IMAGES,
      actions: slot("actions"),
      tone: "inverse",
      as: "article",
      class: "mine",
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(classes(root)).toEqual(
      expect.arrayContaining([
        "mine",
        "block-gallery--masonry",
        "block-gallery--align-start",
        "block-gallery--aspect-square",
      ]),
    );
    expectNamedByTitle(root, "Every shape", 3);
    expect(root.querySelector(".section-header--center")).toBeNull();
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(classes(root.querySelector("ul"))).toEqual(
      ["block-gallery__list", "block-gallery__list--masonry", "block-gallery__list--cols-4"].sort(),
    );
    const untitled = render(Gallery, { images: IMAGES, columns: 2, aspectRatio: "portrait" });
    expectUntitled(untitled);
    expect(untitled.classList.contains("block-gallery--aspect-portrait")).toBe(true);
    expect(untitled.querySelector("ul")!.classList.contains("block-gallery__list--cols-2")).toBe(
      true,
    );
    const named = render(Gallery, { title: "Hills", images: IMAGES, "aria-label": "Pictures" });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("shows a carousel a slide an image, named by its label", () => {
    const root = render(Gallery, { title: "One at a time", variant: "carousel", images: IMAGES });
    expect(root.querySelector("ul.block-gallery__list")).toBeNull();
    const carousel = root.querySelector(`.block-gallery__layout > ${part("carousel", "root")}`)!;
    expect(carousel.classList.contains("block-gallery__carousel")).toBe(true);
    expect(carousel.getAttribute("aria-label")).toBe("Gallery");
    const slides = all(carousel, part("carousel", "item"));
    expect(slides).toHaveLength(3);
    expect(slides.every((s) => s.querySelector("figure.block-gallery__figure > img"))).toBe(true);
    expect(text(slides[0]!.querySelector("figcaption"))).toBe("The harbour");
    const labelled = render(Gallery, { variant: "carousel", label: "Hills", images: IMAGES });
    expect(labelled.querySelector(part("carousel", "root"))!.getAttribute("aria-label")).toBe(
      "Hills",
    );
  });

  describe("with a lightbox", () => {
    it("makes each image a button named by its alt, and renders no dialog until one is pressed", () => {
      const root = render(Gallery, { title: "Hills", lightbox: true, images: IMAGES });
      const buttons = openers(root);
      expect(buttons).toHaveLength(3);
      for (const button of buttons) {
        expect(button.getAttribute("type")).toBe("button");
        expect(button.getAttribute("aria-haspopup")).toBe("dialog");
        expect(button.hasAttribute("tabindex")).toBe(false);
        expect(button.parentElement!.tagName).toBe("FIGURE");
        expect(button.querySelector(":scope > img.block-gallery__image")).not.toBeNull();
      }
      // The caption sits outside the button.
      expect(buttons[0]!.nextElementSibling!.tagName).toBe("FIGCAPTION");
      expect(dialog()).toBeNull();
    });

    it("opens a dialog of every image at the one pressed, named Image viewer", async () => {
      const root = render(Gallery, { title: "Hills", lightbox: true, images: IMAGES });
      press(openers(root)[1]!);
      await settle();
      const content = dialog()!;
      expect(content.getAttribute("aria-label")).toBe("Image viewer");
      expect(content.classList.contains("block-gallery__lightbox")).toBe(true);
      expect(content.classList.contains("dialog__popup--lg")).toBe(true);
      const viewer = content.querySelector(part("carousel", "root"))!;
      expect(viewer.classList.contains("block-gallery__viewer")).toBe(true);
      expect(viewer.hasAttribute("aria-label")).toBe(false);
      const views = all(viewer, `${part("carousel", "item")} > figure.block-gallery__view`);
      expect(views).toHaveLength(3);
      expect(
        views[0]!.querySelector(":scope > img.block-gallery__view-image")!.getAttribute("alt"),
      ).toBe("A harbour at dawn");
      expect(views[0]!.querySelector(":scope > figcaption")!.className).toBe(
        "block-gallery__view-caption text-default-body-medium",
      );
      expect(views[1]!.querySelector("figcaption")).toBeNull();
    });

    // Which slide the carousel shows is measured from its layout, which jsdom
    // doesn't have, so the arrows are followed here by what they report and by
    // where focus lands on closing. The browser scenarios check the slides.
    it("moves with the arrows, stops at the end, and closes onto the button of the image it moved to", async () => {
      const root = render(Gallery, { lightbox: true, lightboxLabel: "Viewer", images: IMAGES });
      const buttons = openers(root);
      press(buttons[0]!);
      await settle();
      expect(dialog()!.getAttribute("aria-label")).toBe("Viewer");
      expect(key(dialog()!, "ArrowRight").defaultPrevented).toBe(true);
      expect(key(dialog()!, "ArrowRight").defaultPrevented).toBe(true);
      // It stops at the end rather than wrapping.
      expect(key(dialog()!, "ArrowRight").defaultPrevented).toBe(false);
      dialog()!.querySelector<HTMLElement>(".dialog__close")!.click();
      await settle();
      // Unmounted, not hidden.
      expect(dialog()).toBeNull();
      await afterFocusReturns();
      expect(document.activeElement).toBe(buttons[2]);
    });

    it("goes to the first and last with Home and End, and closes with Escape", async () => {
      const root = render(Gallery, { lightbox: true, images: IMAGES });
      const buttons = openers(root);
      press(buttons[1]!);
      await settle();
      key(dialog()!, "Home");
      expect(key(dialog()!, "ArrowLeft").defaultPrevented).toBe(false);
      key(dialog()!, "End");
      key(dialog()!, "ArrowLeft");
      key(document.activeElement!, "Escape");
      await settle();
      expect(dialog()).toBeNull();
      await afterFocusReturns();
      expect(document.activeElement).toBe(buttons[1]);
    });

    it("leaves an arrow pressed with a modifier, or one already handled, alone", async () => {
      const root = render(Gallery, { lightbox: true, images: IMAGES });
      const buttons = openers(root);
      press(buttons[0]!);
      await settle();
      expect(key(dialog()!, "ArrowRight", { altKey: true }).defaultPrevented).toBe(false);
      const handled = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      });
      handled.preventDefault();
      dialog()!.dispatchEvent(handled);
      flushSync();
      dialog()!.querySelector<HTMLElement>(".dialog__close")!.click();
      await settle();
      await afterFocusReturns();
      expect(document.activeElement).toBe(buttons[0]);
    });

    it("turns the arrows round right to left", async () => {
      const root = render(Gallery, { lightbox: true, images: IMAGES });
      const buttons = openers(root);
      press(buttons[0]!);
      await settle();
      dialog()!.style.direction = "rtl";
      expect(key(dialog()!, "ArrowRight").defaultPrevented).toBe(false);
      expect(key(dialog()!, "ArrowLeft").defaultPrevented).toBe(true);
      dialog()!.querySelector<HTMLElement>(".dialog__close")!.click();
      await settle();
      await afterFocusReturns();
      expect(document.activeElement).toBe(buttons[1]);
    });

    // Closing leaves the carousel on the image the lightbox closed on, which
    // moves a laid-out track: the browser scenarios check that.
    it("keeps only the showing slide's button in a carousel's tab order", () => {
      const root = render(Gallery, { variant: "carousel", lightbox: true, images: IMAGES });
      expect(openers(root).map((b) => b.getAttribute("tabindex"))).toEqual([null, "-1", "-1"]);
    });

    // #263: closing lands on the button of the image the lightbox closed on
    // after the list changes round it, not on the button now at that image's
    // old place. With ids and without, since an image's id is the key its grid
    // item is drawn under, and a grid moves an item drawn by id.
    const studio = (ids: boolean): GalleryImage[] =>
      [1, 2, 3, 4].map((n) => ({
        ...(ids ? { id: `studio-${n}` } : {}),
        src: `/studio-${n}.jpg`,
        alt: `Studio photo ${n}`,
      }));
    const openerOf = (root: Element, alt: string) =>
      openers(root).find((b) => b.querySelector("img")!.getAttribute("alt") === alt);
    const changes: Record<string, (images: GalleryImage[]) => GalleryImage[]> = {
      "the first image is removed": (images) => images.slice(1),
      "the images are reversed": (images) => [...images].reverse(),
    };

    for (const variant of ["grid", "masonry", "carousel"] as const) {
      for (const [change, apply] of Object.entries(changes)) {
        for (const ids of [true, false]) {
          it(`closes onto the image it closed on after ${change} (${variant}, ${ids ? "with" : "without"} ids)`, async () => {
            target = document.createElement("div");
            document.body.appendChild(target);
            const props = $state({ variant, lightbox: true, images: studio(ids) });
            app = mount(Gallery, { target, props });
            flushSync();
            const root = target.firstElementChild!;
            props.images = apply(props.images);
            flushSync();
            await settle();
            // The image now last: Studio photo 4 once the first is removed,
            // as in the issue, or Studio photo 1 once reversed.
            const last = props.images.at(-1)!.alt;
            const button = openerOf(root, last)!;
            expect(openers(root)).toHaveLength(props.images.length);
            expect(openers(root).at(-1)).toBe(button);
            press(button);
            await settle();
            // jsdom lays nothing out, so a frame or two after it mounts, the
            // viewer's carousel finds a single snap point and reports its
            // first page. Once it has, End puts it back on the image pressed.
            for (let n = 0; n < 2; n++) {
              await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
            }
            flushSync();
            key(dialog()!, "End");
            key(document.activeElement!, "Escape");
            await settle();
            expect(dialog()).toBeNull();
            await afterFocusReturns();
            expect(document.activeElement).toBe(openerOf(root, last));
          });
        }
      }
    }
  });
});

// ── Banner ──────────────────────────────────────────────────────────────────

const FAR = "2999-01-01T00:00:00Z";
const timerArea = (root: Element) => root.querySelector(part("timer", "area"));
const timerParts = (root: Element) =>
  all(root, part("timer", "item")).map((el) => el.getAttribute("data-type"));

describe("Banner", () => {
  it("renders a bar in a region named Announcement, its title bold before the message", () => {
    const root = render(Banner, { title: "New:", message: "Charts ship in every library." });
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-label")).toBe("Announcement");
    expect(root.className).toBe("block-banner block-banner--bar block-banner--tone-default");
    expect(root.hasAttribute("data-tone")).toBe(false);
    const content = root.querySelector(":scope > .block-banner__panel > .block-banner__content")!;
    expect([...content.children].map((el) => el.className)).toEqual(["block-banner__text"]);
    const message = content.querySelector(".block-banner__text > p")!;
    expect(message.className).toBe("block-banner__message text-default-body-medium");
    expect(message.querySelector(":scope > strong.block-banner__title")!.textContent).toBe("New:");
    expect(text(message)).toBe("New: Charts ship in every library.");
    expect(root.querySelector("h2, button, .block-banner__icon")).toBeNull();
    // No title: the message alone.
    const plain = render(Banner, { message: "Charts ship." });
    expect(plain.querySelector("strong")).toBeNull();
    expect(text(plain.querySelector("p"))).toBe("Charts ship.");
  });

  it("lets aria-label, aria-labelledby or regionLabel name the region", () => {
    expect(
      render(Banner, { message: "m", regionLabel: "Release news" }).getAttribute("aria-label"),
    ).toBe("Release news");
    expect(
      render(Banner, { message: "m", regionLabel: "x", "aria-label": "Release" }).getAttribute(
        "aria-label",
      ),
    ).toBe("Release");
    const labelled = render(Banner, { message: "m", "aria-labelledby": "elsewhere" });
    expect(labelled.hasAttribute("aria-label")).toBe(false);
    expect(labelled.getAttribute("aria-labelledby")).toBe("elsewhere");
  });

  it("draws an icon in the message's first line and a small link after it", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(Banner, {
      icon: StubIcon,
      title: "New:",
      message: "Charts ship.",
      action: { label: "See what's new", href: "#new", onClick },
    });
    const message = root.querySelector("p.block-banner__message")!;
    expect([...message.children].map((el) => el.className)).toEqual([
      "block-banner__icon",
      "block-banner__title",
    ]);
    expect(message.querySelector(".block-banner__icon > .icon [data-stub-icon]")).not.toBeNull();
    expect(root.querySelector(".featured-icon")).toBeNull();
    const link = root.querySelector(".block-banner__content > .block-banner__action > a")!;
    expect(link.getAttribute("href")).toBe("#new");
    expect(classes(link)).toEqual(expect.arrayContaining(["btn--link", "btn--sm"]));
    expect(link.hasAttribute("data-block-link")).toBe(true);
    (link as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("sets a card's title as a heading over the message, in a column the card's width", () => {
    const root = render(Banner, {
      variant: "card",
      icon: StubIcon,
      title: "Office hours",
      message: "Bring a question.",
      action: { label: "Save a seat", href: "#seat" },
    });
    expect(classes(root)).toEqual(
      [
        "block-banner",
        "block-banner--card",
        "block-banner--tone-default",
        "block-container",
        "block-container--lg",
      ].sort(),
    );
    const content = root.querySelector(".block-banner__content")!;
    expect([...content.children].map((el) => el.className)).toEqual([
      "block-banner__icon",
      "block-banner__text",
      "block-banner__action",
    ]);
    expect(content.querySelector("span.block-banner__icon > .featured-icon--md")).not.toBeNull();
    const textBox = content.querySelector(".block-banner__text")!;
    expect([...textBox.children].map((el) => el.tagName)).toEqual(["H2", "P"]);
    expect(textBox.querySelector("h2")!.className).toBe(
      "block-banner__title text-strong-heading-small",
    );
    expect(textBox.querySelector("p")!.children).toHaveLength(0);
    expect(content.querySelector(".block-banner__action > a")!.classList.contains("btn--md")).toBe(
      true,
    );
    const sized = render(Banner, {
      variant: "card",
      width: "md",
      headingLevel: 3,
      title: "Office hours",
      message: "m",
    });
    expect(sized.classList.contains("block-container--md")).toBe(true);
    expect(sized.querySelector("h3.block-banner__title")).not.toBeNull();
    // Neither is a bar's or a floating banner's.
    const bar = render(Banner, {
      variant: "floating",
      width: "md",
      headingLevel: 3,
      title: "t",
      message: "m",
    });
    expect(bar.className).toBe("block-banner block-banner--floating block-banner--tone-default");
    expect(bar.querySelector("h3")).toBeNull();
  });

  it("names its tone, inverting the colour scheme for inverse but not brand", () => {
    for (const tone of ["subtle", "none", "brand", "inverse"] as const) {
      const root = render(Banner, { tone, message: "m" });
      expect(root.classList.contains(`block-banner--tone-${tone}`)).toBe(true);
      expect(root.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
    }
    // The block's own tone wins over a caller's attribute.
    const root = render(Banner, { tone: "inverse", message: "m", "data-tone": "mine" } as never);
    expect(root.getAttribute("data-tone")).toBe("inverse");
  });

  it("hides itself when dismissed and tells the caller", () => {
    const onDismiss = vi.fn();
    const root = render(Banner, { message: "m", dismissible: true, onDismiss });
    expect(root.classList.contains("block-banner--dismissible")).toBe(true);
    const button = root.querySelector<HTMLElement>(
      ":scope > .block-banner__panel > button.block-banner__dismiss",
    )!;
    expect(button.getAttribute("aria-label")).toBe("Dismiss");
    expect(classes(button)).toEqual(
      expect.arrayContaining(["btn--ghost", "btn--sm", "btn--icon-only"]),
    );
    button.click();
    flushSync();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(target!.querySelector(".block-banner")).toBeNull();
    const labelled = render(Banner, { message: "m", dismissible: true, dismissLabel: "Close" });
    expect(labelled.querySelector("button")!.getAttribute("aria-label")).toBe("Close");
  });

  it("renders `as` as the host, with the caller's class and attributes", () => {
    const root = render(Banner, { message: "m", as: "aside", class: "mine", id: "news" });
    expect(root.tagName).toBe("ASIDE");
    expect(root.id).toBe("news");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.classList.contains("mine")).toBe(true);
  });

  it("starts a Timer from the time left once mounted, small in a strip", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2030-01-01T00:00:00Z") });
    const root = render(Banner, {
      message: "Closes in",
      countdown: { to: "2030-01-03T04:05:06Z" },
    });
    const countdown = root.querySelector(".block-banner__content > .block-banner__countdown")!;
    expect(countdown.previousElementSibling!.className).toBe("block-banner__text");
    expect(countdown.querySelector(".block-banner__placeholder")).toBeNull();
    expect(countdown.querySelector(":scope > .timer")!.classList.contains("timer--sm")).toBe(true);
    expect(timerParts(root)).toEqual(["days", "hours", "minutes", "seconds"]);
    expect(timerArea(root)!.getAttribute("aria-label")).toContain("2 days");
    expect(all(root, part("timer", "item")).map(text)).toEqual(["02", "04", "05", "06"]);
  });

  it("shows only the parts asked for, at the medium size in a card", () => {
    const root = render(Banner, {
      variant: "card",
      message: "Seats close in",
      countdown: { to: FAR, parts: ["hours", "minutes"] },
    });
    expect(timerParts(root)).toEqual(["hours", "minutes"]);
    expect(
      root.querySelector(".block-banner__countdown > .timer")!.classList.contains("timer--md"),
    ).toBe(true);
  });

  it("calls onCountdownComplete once, and draws nothing, when the end has passed", () => {
    const onCountdownComplete = vi.fn();
    const props = $state({
      message: "Closed.",
      countdown: { to: 0 as string | number },
      onCountdownComplete,
    });
    const root = render(Banner, props);
    expect(root.querySelector(".block-banner__countdown")).toBeNull();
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

  it("draws the library Timer's markup", () => {
    const root = render(Banner, {
      message: "Closes in",
      countdown: { to: FAR, parts: ["hours", "minutes"] },
    });
    const drawn = root.querySelector(".block-banner__countdown > .timer")!;
    const library = document.createElement("div");
    document.body.appendChild(library);
    const timer = mount(Timer, {
      target: library,
      props: { parts: ["hours", "minutes"], size: "sm" },
    });
    flushSync();
    // The same elements, attributes and text, but for what the time changes
    // and zag's ids, which named its machine's elements.
    const shape = (el: Element): string => {
      const attributes = [...el.attributes]
        .filter(({ name }) => !["id", "aria-label", "style"].includes(name))
        .map(({ name, value }) => `${name}=${value}`)
        .sort();
      const item = el.getAttribute("data-part") === "item";
      const children = [...el.childNodes]
        .map((node) =>
          node.nodeType === Node.ELEMENT_NODE
            ? shape(node as Element)
            : node.nodeType === Node.TEXT_NODE && !item
              ? (node.textContent ?? "").trim()
              : "",
        )
        .filter(Boolean);
      return `<${el.tagName} ${attributes.join(" ")}>${children.join("")}</${el.tagName}>`;
    };
    expect(shape(drawn)).toBe(shape(library.firstElementChild!));
    expect(all(drawn, part("timer", "item")).map((el) => el.getAttribute("style"))).toEqual(
      all(drawn, part("timer", "item")).map((el) => `--value: ${Number(el.textContent)};`),
    );
    unmount(timer);
    library.remove();
  });
});

describe("Banner's countdown clock", () => {
  const T0 = Date.UTC(2030, 0, 1);
  afterEach(() => vi.useRealTimers());

  /** A banner whose countdown can be given a new end, with each completion's time. */
  function clocked(to: number) {
    const completed: number[] = [];
    const props = $state({
      message: "Ends in",
      countdown: { to: to as string | number },
      onCountdownComplete: () => completed.push(Date.now()),
    });
    const root = render(Banner, props);
    return {
      props,
      completed,
      seconds: () => root.querySelector('[data-type="seconds"]')?.textContent ?? null,
      advance: (ms: number) => {
        vi.advanceTimersByTime(ms);
        flushSync();
      },
    };
  }

  it("completes at its end, not a second after, and draws nothing then", () => {
    vi.useFakeTimers({ now: T0 });
    const banner = clocked(T0 + 3000);
    expect(banner.seconds()).toBe("03");
    banner.advance(2999);
    expect(banner.seconds()).toBe("01");
    expect(banner.completed).toEqual([]);
    banner.advance(1);
    expect(banner.completed).toEqual([T0 + 3000]);
    expect(target!.querySelector(".block-banner__countdown")).toBeNull();
    banner.advance(5000);
    expect(banner.completed).toHaveLength(1);
  });

  it("runs at one second a second when given a later end after it ended, twice", () => {
    vi.useFakeTimers({ now: T0 });
    const banner = clocked(T0 + 2000);
    banner.advance(2000);
    expect(banner.completed).toHaveLength(1);
    for (const extension of [5, 7]) {
      const from = Date.now();
      banner.props.countdown = { to: from + extension * 1000 };
      flushSync();
      const shown = [banner.seconds()];
      for (let i = 1; i < extension; i++) {
        banner.advance(1000);
        shown.push(banner.seconds());
      }
      expect(shown).toEqual(
        Array.from({ length: extension }, (_, i) => String(extension - i).padStart(2, "0")),
      );
      expect(vi.getTimerCount()).toBe(1);
      banner.advance(1000);
      expect(banner.completed.at(-1)).toBe(from + extension * 1000);
    }
    expect(banner.completed).toHaveLength(3);
  });

  it("reads the date again when the page is shown, as after a sleep", () => {
    vi.useFakeTimers({ now: T0 });
    clocked(T0 + 10 * 60_000);
    const minutes = () => target!.querySelector('[data-type="minutes"]')!.textContent;
    expect(minutes()).toBe("10");
    vi.setSystemTime(T0 + 3 * 60_000);
    document.dispatchEvent(new Event("visibilitychange"));
    flushSync();
    expect(minutes()).toBe("07");
  });

  it("stops its clock when unmounted", () => {
    vi.useFakeTimers({ now: T0 });
    clocked(T0 + 60_000);
    expect(vi.getTimerCount()).toBe(1);
    unmount(app!);
    app = undefined;
    expect(vi.getTimerCount()).toBe(0);
  });
});

// ── Awards ──────────────────────────────────────────────────────────────────

type Award = AwardItem & { logo?: string };

const AWARDS: Award[] = [
  {
    title: "Best developer tool",
    issuer: "Product Awards",
    year: "2025",
    href: "#tool",
    logo: "Trophy",
  },
  {
    id: "design",
    title: "Design of the year",
    issuer: "Interface Prize",
    year: "2024",
    logo: "Medal",
  },
  { title: "Top 10 to watch", issuer: "Builder Weekly" },
  { title: "Editor's pick", year: "2023" },
];

describe("Awards", () => {
  it("renders a centred, titled grid of awards, a column each, a linked one's title its link", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(Awards<Award>, {
      title: "Award-winning",
      description: "Four times over.",
      items: [{ ...AWARDS[0]!, onClick }, ...AWARDS.slice(1)],
      itemLogo: itemSlot<Award>("logo"),
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-awards",
        "block-awards--grid",
        "block-awards--align-center",
      ].sort(),
    );
    expectNamedByTitle(root, "Award-winning");
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    const list = root.querySelector(".block-awards__layout > ul")!;
    expect(list.className).toBe(`block-awards__list block-awards__list--cols-${awardsColumns(4)}`);
    const [tool, design, watch, pick] = all(list, ":scope > li");
    expect(tool!.className).toBe("block-awards__item block-awards__item--linked");
    expect(design!.className).toBe("block-awards__item");
    expect([...tool!.children].map((el) => el.className)).toEqual([
      "block-awards__logo block-logo-cloud__logo",
      "block-awards__text",
      "block-awards__year text-default-body-medium",
    ]);
    const logo = tool!.querySelector(".block-awards__logo")!;
    expect(logo.getAttribute("aria-hidden")).toBe("true");
    expect(text(logo.querySelector('[data-item="logo"]'))).toBe("Trophy");
    const title = tool!.querySelector(".block-awards__text > p.block-awards__title")!;
    expect(title.classList.contains("text-strong-body-large")).toBe(true);
    const link = title.querySelector<HTMLElement>(":scope > a")!;
    expect(link.getAttribute("href")).toBe("#tool");
    expect(classes(link)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-awards__link"]),
    );
    expect(text(link)).toBe("Best developer tool");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(text(tool!.querySelector("p.block-awards__issuer"))).toBe("Product Awards");
    // Not linked: the title as text. No logo, issuer or year: no wrapper.
    expect(design!.querySelector("a")).toBeNull();
    expect(text(design!.querySelector(".block-awards__title"))).toBe("Design of the year");
    expect(watch!.querySelector(".block-awards__logo, .block-awards__year")).toBeNull();
    expect(pick!.querySelector(".block-awards__issuer")).toBeNull();
  });

  it("gives each a row in a list, with no columns, and takes its own in a grid", () => {
    const list = render(Awards<Award>, {
      variant: "list",
      align: "start",
      columns: 3,
      items: AWARDS,
    });
    expectUntitled(list);
    expect(list.classList.contains("block-awards--list")).toBe(true);
    expect(list.classList.contains("block-awards--align-start")).toBe(true);
    expect(list.querySelector("ul")!.className).toBe("block-awards__list");
    // No itemLogo: an award's `logo` alone draws nothing.
    expect(list.querySelector(".block-awards__logo")).toBeNull();
    const grid = render(Awards<Award>, { columns: 3, items: AWARDS });
    expect(grid.querySelector("ul")!.classList.contains("block-awards__list--cols-3")).toBe(true);
    const seven = render(Awards<Award>, {
      items: Array.from({ length: 7 }, (_, i) => ({ title: `Award ${i}` })),
    });
    expect(
      seven.querySelector("ul")!.classList.contains(`block-awards__list--cols-${awardsColumns(7)}`),
    ).toBe(true);
  });

  it("takes headingLevel, actions, an aria-label, tone and `as`", () => {
    const root = render(Awards<Award>, {
      title: "Awards",
      headingLevel: 3,
      items: AWARDS,
      actions: slot("actions"),
      tone: "inverse",
      as: "aside",
      class: "mine",
    });
    expect(root.tagName).toBe("ASIDE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expectNamedByTitle(root, "Awards", 3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    const named = render(Awards<Award>, { title: "Awards", items: AWARDS, "aria-labelledby": "x" });
    expect(named.getAttribute("aria-labelledby")).toBe("x");
  });
});

// ── Integrations ────────────────────────────────────────────────────────────

type Integration = IntegrationItem & { logo?: string };

const INTEGRATIONS: Integration[] = [
  {
    id: "email",
    name: "Email",
    description: "A summary on a schedule.",
    categories: ["messages"],
    icon: StubIcon,
    action: { label: "Set up email", href: "#email" },
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Due dates.",
    categories: ["messages"],
    logo: "Cal",
  },
  {
    id: "exports",
    name: "Exports",
    description: "A file every morning.",
    categories: ["files", "data"],
    action: { label: "Plan an export", href: "#exports" },
  },
  { id: "webhooks", name: "Webhooks", description: "Tell your service.", categories: ["data"] },
];

const FILTER: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
    { id: "data", label: "Data" },
  ],
};

const names = (root: Element) => all(root, ".block-integration__name").map(text);
const segmentOf = (root: Element, value: string) =>
  root.querySelector<HTMLElement>(`${part("segment-group", "item")}[id$=":radio:${value}"]`)!;
const checked = (root: Element) =>
  text(root.querySelector(`${part("segment-group", "item")}[data-state="checked"]`));
const searchBox = (root: Element) =>
  root.querySelector<HTMLInputElement>(".block-integrations__search input")!;
const status = (root: Element) => root.querySelector(".block-integrations__status");

describe("Integrations", () => {
  it("renders a titled grid of tiles, four across, a tile with an action one link", () => {
    const root = render(Integrations<Integration>, {
      title: "Works with your tools",
      description: "Connect them.",
      items: INTEGRATIONS,
      itemLogo: itemSlot<Integration>("logo"),
    });
    expect(classes(root)).toEqual(
      [
        "block-section",
        "block-section--default",
        "block-section--padding-md",
        "block-integrations",
        "block-integrations--grid",
        "block-integrations--align-start",
      ].sort(),
    );
    expectNamedByTitle(root, "Works with your tools");
    const body = root.querySelector(".block-integrations__layout > .block-integrations__body")!;
    // No controls: no filter, no search and no live region.
    expect([...body.children].map((el) => el.tagName)).toEqual(["UL"]);
    const list = body.querySelector("ul")!;
    expect(list.className).toBe("block-integrations__list block-integrations__list--cols-4");
    const [email, calendar, , webhooks] = all(list, ":scope > li.block-integration");
    const tile = email!.querySelector(":scope > a.block-integration__tile")!;
    expect(tile.getAttribute("href")).toBe("#email");
    expect(tile.classList.contains("btn--link-neutral")).toBe(true);
    expect(tile.hasAttribute("data-block-link")).toBe(true);
    // The tile holds the mark and the name, not the action's label.
    expect([...tile.children].map((el) => el.className)).toEqual([
      "block-integration__logo",
      "block-integration__name text-emphasis-body-medium",
    ]);
    const mark = tile.querySelector("span.block-integration__logo")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.querySelector(".featured-icon--lg")).not.toBeNull();
    expect(text(tile)).toBe("Email");
    // No action: a div. A logo: through itemLogo, in place of an icon.
    const plain = calendar!.querySelector(":scope > div.block-integration__tile")!;
    expect(text(plain.querySelector('.block-integration__logo > [data-item="logo"]'))).toBe("Cal");
    // Neither a logo nor an icon: no mark.
    expect(webhooks!.querySelector(".block-integration__logo")).toBeNull();
    expect(root.querySelector(".card, .block-integration__description")).toBeNull();
  });

  it("puts each in a Card with a heading, its description and its link, three across", () => {
    const root = render(Integrations<Integration>, {
      title: "Integrations",
      variant: "cards",
      items: INTEGRATIONS,
    });
    expect(root.classList.contains("block-integrations--cards")).toBe(true);
    const list = root.querySelector("ul")!;
    expect(classes(list)).toEqual(
      ["block-grid", "block-grid--cols-3", "block-grid--gap-md", "block-integrations__list"].sort(),
    );
    const card = list.querySelector(
      ":scope > li.block-integration > .card.block-integration__card",
    )!;
    expect([...card.children].map((el) => el.className)).toEqual([
      "block-integration__header",
      "block-integration__description text-default-body-medium",
      "block-integration__action",
    ]);
    const header = card.querySelector(".block-integration__header")!;
    expect([...header.children].map((el) => el.tagName)).toEqual(["SPAN", "H3"]);
    expect(header.querySelector("h3")!.className).toBe(
      "block-integration__name text-strong-heading-small",
    );
    const link = card.querySelector(".block-integration__action > a")!;
    expect(text(link)).toBe("Set up email");
    expect(link.classList.contains("btn--link")).toBe(true);
    // No action: no wrapper. `logo` without itemLogo falls back to no mark.
    const calendar = all(list, ".block-integration__card")[1]!;
    expect(
      calendar.querySelector(".block-integration__action, .block-integration__logo"),
    ).toBeNull();
  });

  it("takes columns, align, headingLevel, actions, tone and `as`, and is untitled without a title", () => {
    const root = render(Integrations<Integration>, {
      title: "Integrations",
      variant: "cards",
      columns: 2,
      align: "center",
      headingLevel: 3,
      items: INTEGRATIONS,
      actions: slot("actions"),
      tone: "inverse",
      as: "article",
      class: "mine",
    });
    expect(root.tagName).toBe("ARTICLE");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("block-integrations--align-center")).toBe(true);
    expectNamedByTitle(root, "Integrations", 3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(root.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    expect(root.querySelector("h4.block-integration__name")).not.toBeNull();
    const tiles = render(Integrations<Integration>, { columns: 3, items: INTEGRATIONS });
    expectUntitled(tiles);
    expect(tiles.querySelector("ul")!.classList.contains("block-integrations__list--cols-3")).toBe(
      true,
    );
    const cards = render(Integrations<Integration>, { variant: "cards", items: INTEGRATIONS });
    expect(cards.querySelector("h2.block-integration__name")).not.toBeNull();
    const named = render(Integrations<Integration>, {
      title: "Integrations",
      items: INTEGRATIONS,
      "aria-label": "Tools",
    });
    expect(named.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("filters by category through a SegmentedControl, and says how many are left", () => {
    const onCategoryChange = vi.fn();
    const root = render(Integrations<Integration>, {
      title: "Integrations",
      items: INTEGRATIONS,
      filter: FILTER,
      noResults: slot("noResults"),
      onCategoryChange,
    });
    const body = root.querySelector(".block-integrations__body")!;
    expect([...body.children].map((el) => el.className.split(" ")[0])).toEqual([
      "block-integrations__controls",
      "block-integrations__status",
      "block-integrations__list",
    ]);
    const group = body.querySelector(
      `.block-integrations__controls > .block-integrations__filter > ${part("segment-group", "root")}`,
    )!;
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect(all(group, part("segment-group", "item")).map(text)).toEqual([
      "All",
      "Messages",
      "Files",
      "Data",
    ]);
    // Categories go by position; "all" is first, and chosen.
    expect(all(group, "input").map((input) => (input as HTMLInputElement).value)).toEqual([
      "all",
      "0",
      "1",
      "2",
    ]);
    expect(checked(root)).toBe("All");
    expect(root.querySelector(".block-integrations__search")).toBeNull();
    // The live region is there from the start, and empty.
    expect(status(root)!.getAttribute("role")).toBe("status");
    expect(status(root)!.textContent).toBe("");
    expect(names(root)).toEqual(["Email", "Calendar", "Exports", "Webhooks"]);

    segmentOf(root, "2").click();
    flushSync();
    expect(onCategoryChange.mock.calls).toEqual([["data"]]);
    expect(checked(root)).toBe("Data");
    expect(names(root)).toEqual(["Exports", "Webhooks"]);
    expect(status(root)!.textContent).toBe("Results: 2");
    segmentOf(root, "all").click();
    flushSync();
    expect(onCategoryChange.mock.calls).toEqual([["data"], [null]]);
    expect(names(root)).toHaveLength(4);
    expect(status(root)!.textContent).toBe("Results: 4");
  });

  it("starts on defaultCategory, shows all for one the filter doesn't list, and takes filterLabel", () => {
    const root = render(Integrations<Integration>, {
      items: INTEGRATIONS,
      filter: FILTER,
      filterLabel: "Kind",
      defaultCategory: "data",
    });
    expect(root.querySelector(part("segment-group", "root"))!.getAttribute("aria-label")).toBe(
      "Kind",
    );
    expect(checked(root)).toBe("Data");
    expect(names(root)).toEqual(["Exports", "Webhooks"]);
    expect(status(root)!.textContent).toBe("");
    const unknown = render(Integrations<Integration>, {
      items: INTEGRATIONS,
      filter: FILTER,
      defaultCategory: "nope",
    });
    expect(checked(unknown)).toBe("All");
    expect(names(unknown)).toHaveLength(4);
    // Without the filter, a category narrows nothing.
    const hidden = render(Integrations<Integration>, { items: INTEGRATIONS, category: "data" });
    expect(names(hidden)).toHaveLength(4);
  });

  it("searches names, descriptions and category labels through a SearchInput, and shows noResults", () => {
    const onQueryChange = vi.fn();
    const root = render(Integrations<Integration>, {
      items: INTEGRATIONS,
      search: { placeholder: "Search integrations" },
      resultsLabel: "{count} shown",
      noResults: slot("noResults"),
      onQueryChange,
    });
    const input = searchBox(root);
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.getAttribute("placeholder")).toBe("Search integrations");
    expect(input.value).toBe("");
    expect(root.querySelector(".block-integrations__filter")).toBeNull();
    expect(status(root)!.textContent).toBe("");
    type(input, "MORNING");
    expect(onQueryChange).toHaveBeenLastCalledWith("MORNING");
    expect(names(root)).toEqual(["Exports"]);
    expect(status(root)!.textContent).toBe("1 shown");
    expect(root.querySelector(".block-integrations__empty")).toBeNull();
    type(input, "spreadsheet");
    expect(root.querySelector("ul")).toBeNull();
    expect(
      root.querySelector(
        '.block-integrations__body > .block-integrations__empty > [data-slot="noResults"]',
      ),
    ).not.toBeNull();
    expect(status(root)!.textContent).toBe("0 shown");
  });

  it("starts on defaultQuery, takes the search's label, and renders nothing for no results without noResults", () => {
    const root = render(Integrations<Integration>, {
      items: INTEGRATIONS,
      filter: FILTER,
      search: { label: "Find" },
      defaultQuery: "data",
    });
    expect(searchBox(root).getAttribute("aria-label")).toBe("Find");
    expect(searchBox(root).value).toBe("data");
    // "Data" is a category's label: its integrations match.
    expect(names(root)).toEqual(["Exports", "Webhooks"]);
    expect(status(root)!.textContent).toBe("");
    const empty = render(Integrations<Integration>, {
      items: INTEGRATIONS,
      search: {},
      defaultQuery: "spreadsheet",
    });
    expect(empty.querySelector("ul, .block-integrations__empty")).toBeNull();
    // Without the search box, a query narrows nothing.
    const hidden = render(Integrations<Integration>, { items: INTEGRATIONS, query: "export" });
    expect(names(hidden)).toHaveLength(4);
  });

  it("follows a controlled category and query, and writes bound ones back", () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ShowcaseBound, {
      target,
      props: { features: FEATURES, integrations: INTEGRATIONS, filter: FILTER },
    });
    flushSync();
    const root = target.querySelector(".block-integrations")!;
    const bound = (name: string) => target!.querySelector(`[data-bound="${name}"]`)!.textContent;
    expect(checked(root)).toBe("Data");
    expect(names(root)).toEqual(["Exports", "Webhooks"]);
    segmentOf(root, "0").click();
    flushSync();
    expect(bound("category")).toBe("messages");
    expect(names(root)).toEqual(["Email", "Calendar"]);
    target.querySelector<HTMLElement>('[data-set="all"]')!.click();
    flushSync();
    expect(checked(root)).toBe("All");
    type(searchBox(root), "cal");
    expect(bound("query")).toBe("cal");
    expect(names(root)).toEqual(["Calendar"]);
    target.querySelector<HTMLElement>('[data-set="query"]')!.click();
    flushSync();
    expect(searchBox(root).value).toBe("export");
    expect(names(root)).toEqual(["Exports"]);
    expect(status(root)!.textContent).toBe("Results: 1");
  });
});

// ── The link override ───────────────────────────────────────────────────────

describe("the link override", () => {
  it("renders item, member, banner, award and integration links through the block's `link` snippet", async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(ShowcaseLinkOverride, {
      target,
      props: {
        features: FEATURES,
        members: MEMBERS,
        wall: MEMBERS,
        action: { label: "Read more", href: "#more", current: true, onClick },
        awards: AWARDS,
        integrations: INTEGRATIONS,
      },
    });
    await settle();
    const routed = (selector: string) =>
      all(target!, selector).map((a) => {
        expect(a.hasAttribute("data-router")).toBe(true);
        expect(a.hasAttribute("data-block-link")).toBe(true);
        return a.getAttribute("href");
      });
    // FeatureTabs: each panel's action.
    expect(routed(".block-feature-tabs__action > a")).toEqual(["#routed-reports", "#routed-tasks"]);
    // Team: an icon link keeps its icon, its name and its square; a text link its label.
    expect(routed(".block-team--cards .block-team__links a")).toEqual([
      "#routed-vinny",
      "#routed-writing",
      "#routed-silvio",
      "#routed-undefined",
      "#routed-carmela",
    ]);
    const icon = target.querySelector(".block-team--cards .block-team__links a")!;
    expect(icon.getAttribute("aria-label")).toBe("Vinny Rossi's site");
    expect(icon.classList.contains("btn--icon-only")).toBe(true);
    expect(icon.querySelector("[data-stub-icon]")).not.toBeNull();
    // A wall: the anchor holds the avatar, and is named for the person.
    expect(routed(".block-team--wall a")).toEqual(["#routed-vinny", "#routed-silvio"]);
    const wall = target.querySelector(".block-team--wall a.block-team__wall-link")!;
    expect(wall.getAttribute("aria-label")).toBe("Vinny Rossi");
    expect(wall.querySelector(":scope > .avatar")).not.toBeNull();
    // Banner: the action, with the Button's look, `aria-current` and the link's onClick.
    expect(routed(".block-banner__action > a")).toEqual(["#routed-more"]);
    const more = target.querySelector<HTMLElement>(".block-banner__action > a")!;
    expect(classes(more)).toEqual(expect.arrayContaining(["btn--link", "btn--sm"]));
    expect(more.getAttribute("aria-current")).toBe("page");
    expect(text(more)).toBe("Read more");
    more.click();
    expect(onClick).toHaveBeenCalledOnce();
    // Awards: the title's link.
    expect(routed(".block-awards__title > a")).toEqual(["#routed-tool"]);
    expect(
      target.querySelector(".block-awards__title > a")!.classList.contains("block-awards__link"),
    ).toBe(true);
    // Integrations: a tile holds the mark and the name; a card's link its label.
    expect(routed(".block-integrations--grid li > a")).toEqual([
      "#routed-email",
      "#routed-exports",
    ]);
    const tile = target.querySelector(".block-integrations--grid li > a.block-integration__tile")!;
    expect(tile.querySelector(":scope > .block-integration__name")!.textContent).toBe("Email");
    expect(routed(".block-integrations--cards .block-integration__action > a")).toEqual([
      "#routed-email",
      "#routed-exports",
    ]);
  });
});

// ── Mounted state ───────────────────────────────────────────────────────────

describe("mounted state", () => {
  it("keeps a block's own state across a prop change, and leaves nothing behind on unmount", () => {
    const props = $state({ title: "Features", items: FEATURES });
    const root = render(FeatureTabs<Feature>, props);
    press(tabTriggers(root)[2]!);
    props.title = "What it does";
    flushSync();
    expect(text(root.querySelector(".section-header__title"))).toBe("What it does");
    expect(selectedTab(root)).toBe("Files");
    unmount(app!);
    app = undefined;
    expect(target!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe("");
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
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
      name: "FeatureTabs",
      block: "FeatureTabs",
      component: FeatureTabs,
      props: { title: "Features", items: named(FEATURES), defaultValue: "tasks" },
      snippets: { itemMedia: { field: "media" } },
    },
    {
      name: "FeatureTabs as an accordion",
      block: "FeatureTabs",
      component: FeatureTabs,
      props: { title: "Features", variant: "accordion", items: named(FEATURES) },
      snippets: { itemMedia: { field: "media" } },
    },
    {
      name: "Team",
      block: "Team",
      component: Team,
      props: {
        title: "Team",
        variant: "cards",
        members: MEMBERS.map((m) => ({ ...m, links: m.links && named(m.links) })),
      },
      snippets: { invite: { html: '<p data-slot="invite">Join</p>' } },
    },
    {
      name: "Team as a wall",
      block: "Team",
      component: Team,
      props: {
        title: "Everyone",
        variant: "wall",
        members: MEMBERS.map(({ links, ...m }) => ({ ...m, links: links && named(links) })),
      },
    },
    {
      name: "Timeline",
      block: "Timeline",
      component: Timeline,
      props: { title: "History", orientation: "horizontal", items: named(ENTRIES) },
      snippets: { itemMedia: { field: "media" } },
    },
    {
      name: "Gallery",
      block: "Gallery",
      component: Gallery,
      props: { title: "Hills", lightbox: true, images: IMAGES },
    },
    {
      name: "Banner",
      block: "Banner",
      component: Banner,
      props: {
        variant: "card",
        title: "Office hours",
        message: "Bring a question.",
        icon: "check",
        action: { label: "Save a seat", href: "#seat" },
        dismissible: true,
      },
    },
    {
      name: "Awards",
      block: "Awards",
      component: Awards,
      props: { title: "Awards", items: AWARDS },
      snippets: { itemLogo: { field: "logo" } },
    },
    {
      name: "Integrations",
      block: "Integrations",
      component: Integrations,
      props: {
        title: "Integrations",
        items: named(INTEGRATIONS),
        filter: FILTER,
        search: {},
        defaultCategory: "data",
      },
      snippets: {
        itemLogo: { field: "logo" },
        noResults: { html: '<p data-slot="noResults">None</p>' },
      },
    },
    // The three whose markup changes once mounted: see the tests below. A
    // Carousel's machine marks its track focusable once it has measured it.
    {
      name: "Gallery as a carousel",
      block: "Gallery",
      component: Gallery,
      props: { title: "Hills", variant: "carousel", lightbox: true, images: IMAGES },
    },
    {
      name: "Banner with a countdown",
      block: "Banner",
      component: Banner,
      props: { message: "Closes in", countdown: { to: FAR, parts: ["hours", "minutes"] } },
    },
    {
      name: "Timeline with reveal",
      block: "Timeline",
      component: Timeline,
      props: { title: "History", reveal: true, items: named(ENTRIES) },
    },
  ];
  const STABLE = CASES.filter((entry) => !/countdown|reveal|carousel/.test(entry.name));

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
    scratch.innerHTML = html.replace(/<!--[\s\S]*?-->/g, "");
    for (const el of scratch.querySelectorAll("[style], [data-ssr]")) {
      el.removeAttribute("style");
      el.removeAttribute("data-ssr");
    }
    return scratch.innerHTML;
  };

  /** Hydrates a case's server markup, failing on any warning but a missing icon set. */
  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const index = CASES.findIndex((entry) => entry.name === name);
    const { component, props, snippets } = CASES[index]!;
    target = document.createElement("div");
    target.innerHTML = bodies[index]!;
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.querySelector<HTMLElement>(".block-section, .block-banner")!;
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
    expect(target.querySelector(".block-section, .block-banner")).toBe(root);
    return { root, before };
  }

  it.each(STABLE.map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      expect(normalized(target!.innerHTML)).toBe(normalized(before));
    },
  );

  it("renders no dialog, an empty live region and no reveal marks on the server", () => {
    const body = (name: string) => bodies[CASES.findIndex((entry) => entry.name === name)]!;
    expect(body("Gallery")).not.toContain('data-scope="dialog"');
    expect(body("Integrations")).toMatch(
      /<p class="block-integrations__status" role="status"><\/p>/,
    );
    expect(body("Timeline with reveal")).not.toContain(TIMELINE_REVEALING_ATTRIBUTE);
    expect(body("Timeline with reveal")).not.toContain(TIMELINE_REVEALED_ATTRIBUTE);
  });

  it("holds the countdown's place on the server with a hidden Timer at zero, then starts one", async () => {
    const index = CASES.findIndex((entry) => entry.name === "Banner with a countdown");
    const scratch = document.createElement("div");
    scratch.innerHTML = bodies[index]!;
    const placeholder = scratch.querySelector(
      ".block-banner__countdown > span.block-banner__placeholder",
    )!;
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    // The size of the parts it will show, never started.
    expect(placeholder.querySelector(":scope > .timer")!.classList.contains("timer--sm")).toBe(
      true,
    );
    expect(timerParts(placeholder)).toEqual(["hours", "minutes"]);
    expect(all(placeholder, part("timer", "item")).map(text)).toEqual(["00", "00"]);

    const { root } = await hydrated("Banner with a countdown");
    expect(root.querySelector(".block-banner__placeholder")).toBeNull();
    expect(timerParts(root)).toEqual(["hours", "minutes"]);
    expect(all(root, part("timer", "item")).map(text)).not.toEqual(["00", "00"]);
  });

  it("hydrates a carousel Gallery without a warning, its first slide's button alone in the tab order", async () => {
    const { root } = await hydrated("Gallery as a carousel");
    expect(openers(root).map((b) => b.getAttribute("tabindex"))).toEqual([null, "-1", "-1"]);
  });

  it("watches a hydrated Timeline's entries for its reveal", async () => {
    belowTheFold();
    observed = [];
    const { root } = await hydrated("Timeline with reveal");
    expect(observed.at(-1)!.targets).toEqual(all(root, "li.block-timeline__entry").slice(1));
    expect(root.querySelector("ol")!.hasAttribute(TIMELINE_REVEALING_ATTRIBUTE)).toBe(true);
  });

  it("is interactive once hydrated", async () => {
    const onCategoryChange = vi.fn();
    const { root } = await hydrated("Integrations", { onCategoryChange });
    expect(names(root)).toEqual(["Exports", "Webhooks"]);
    segmentOf(root, "0").click();
    flushSync();
    expect(onCategoryChange).toHaveBeenCalledWith("messages");
    expect(names(root)).toEqual(["Email", "Calendar"]);
    expect(status(root)!.textContent).toBe("Results: 2");
    unmount(app!);
    app = undefined;
    target!.remove();

    const gallery = await hydrated("Gallery");
    press(openers(gallery.root)[2]!);
    await settle();
    expect(dialog()).not.toBeNull();
  });
});

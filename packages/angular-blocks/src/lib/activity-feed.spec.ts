/**
 * ActivityFeed in jsdom, from the built package, for the reason blocks.spec.ts
 * gives. The parity cases compare its markup with React's; these cover the
 * rest: defaults and every input, slots coming and going, the link override,
 * the outputs, focus after mark all read, how a caller names the feed, the
 * shared avatar and unread count against the library's own, and what renders
 * before mount.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { UioAvatar, UioTag, registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import { blockActivityFeedStyles } from "@ui-organized/blocks-core";
import {
  UioActivityFeed,
  UioActivityFeedActions,
  UioActivityFeedEmpty,
  UioActivityFeedFooter,
  UioBlockLink,
  UioBlockLinkButton,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const IMPORTS = [
  UioActivityFeed,
  UioActivityFeedActions,
  UioActivityFeedEmpty,
  UioActivityFeedFooter,
  UioAvatar,
  UioBlockLink,
  UioBlockLinkButton,
  UioTag,
];

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { check: GLYPH, info: GLYPH, close: GLYPH, "chevron-down": GLYPH, user: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { check: GLYPH, info: GLYPH });

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output can push to. With
 * `before: "mount"` Angular renders as a server does.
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

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}
/** The markup with Angular's own attributes and every id dropped, for comparing two renders. */
function bare(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    for (const attr of [...node.attributes]) {
      if (
        attr.name === "id" ||
        attr.name === "aria-labelledby" ||
        attr.name.startsWith("_ng") ||
        attr.name.startsWith("ng-") ||
        attr.name.startsWith("uio")
      )
        node.removeAttribute(attr.name);
    }
  }
  return copy.outerHTML.replace(/<!--[^]*?-->/g, "");
}

const ITEMS = [
  {
    id: "a1",
    actor: { name: "Vinny Rossi" },
    text: "Vinny Rossi closed task 42",
    date: "10 minutes ago",
    dateTime: "2026-03-06T14:20:00Z",
    href: "#task-42",
    unread: true,
  },
  {
    id: "a2",
    actor: { name: "Bobby Baccalieri" },
    text: "Bobby Baccalieri commented",
    detail: "Friday?",
    date: "2 hours ago",
  },
  { id: "a3", icon: "check", tone: "success", text: "Export ready", date: "3 hours ago" },
  { id: "a4", text: "Joined", date: "Yesterday", unread: true },
];

describe("ActivityFeed", () => {
  it("renders a section named by its h2 title, with the feed's defaults", async () => {
    const { el, all } = await render(
      `<section uioActivityFeed title="Activity" [items]="v.items()"></section>`,
      { items: ITEMS },
    );
    const host = el("[uioactivityfeed]");
    expect(host.className).toBe(blockActivityFeedStyles({ variant: "feed" }));
    expect(host.getAttribute("title")).toBeNull();
    const heading = el("h2.block-activity-feed__title");
    expect(labelOf(host)).toBe(heading.querySelector("span"));
    expect(text(heading)).toBe("Activity");
    expect(el(".block-activity-feed__count")).toBeNull();
    expect(el(".block-activity-feed__actions")).toBeNull();
    expect(el(".block-activity-feed__ungrouped > ul.block-activity-feed__list")).not.toBeNull();
    expect(all(".block-activity-feed__item")).toHaveLength(4);
    // A link for an href; plain text without one, since nothing is activatable.
    expect(all(".block-activity-feed__link").map((a) => a.tagName)).toEqual(["A"]);
    expect(el(".block-activity-feed__link").getAttribute("href")).toBe("#task-42");
    expect(texts(all(".block-activity-feed__sr"))).toEqual(["Unread", "Unread"]);
    expect(all("time").map((t) => t.getAttribute("datetime"))).toEqual([
      "2026-03-06T14:20:00Z",
      null,
      null,
      null,
    ]);
    expect(el(".block-activity-feed__body").hasAttribute("aria-busy")).toBe(false);
  });

  it("draws the markers: an avatar, an icon, or nothing in the feed; icons and dots in the timeline", async () => {
    const { el, all, set } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" [variant]="v.variant()"></section>`,
      { items: ITEMS, variant: "feed" },
    );
    expect(all(".block-activity-feed__media [uioblockpersonavatar]")).toHaveLength(2);
    expect(all(".block-activity-feed__media .featured-icon")).toHaveLength(1);
    expect(el(".block-timeline__marker")).toBeNull();
    await set("variant", "timeline");
    expect(el("[uioactivityfeed]").className).toBe(
      blockActivityFeedStyles({ variant: "timeline" }),
    );
    expect(all(".block-timeline__marker .featured-icon")).toHaveLength(1);
    expect(all(".block-timeline__dot").map((d) => [...d.classList].sort().join(" "))).toEqual([
      "block-activity-feed__dot--neutral block-timeline__dot",
      "block-activity-feed__dot--neutral block-timeline__dot",
      "block-activity-feed__dot--neutral block-timeline__dot",
    ]);
  });

  it("draws the person avatar as the library Avatar with React's PersonAvatar props", async () => {
    const { el } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()"></section>
       <div id="lib"><div uioAvatar [size]="'sm'" [name]="'Vinny Rossi'" [alt]="''" aria-hidden="true"></div></div>`,
      { items: ITEMS.slice(0, 1) },
    );
    expect(bare(el(".block-activity-feed__media > div"))).toBe(bare(el("#lib > div")));
  });

  it("titles groups one level below, named by their headings, and drops empty ones", async () => {
    const { el, all } = await render(
      `<section uioActivityFeed title="A" [headingLevel]="3" [groups]="v.groups()"></section>`,
      {
        groups: [
          { title: "Today", items: ITEMS.slice(0, 2) },
          { title: "None", items: [] },
          { id: "earlier", title: "Earlier", items: ITEMS.slice(2) },
        ],
      },
    );
    expect(el("h3.block-activity-feed__title")).not.toBeNull();
    const groups = all("section.block-activity-feed__group");
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => text(labelOf(g)))).toEqual(["Today", "Earlier"]);
    expect(groups.map((g) => labelOf(g)!.tagName)).toEqual(["H4", "H4"]);
    expect(labelOf(groups[1]!)!.id).toBe(`${labelOf(el("[uioactivityfeed]"))!.id}-group-1`);
    expect(el(".block-activity-feed__ungrouped")).toBeNull();
  });

  it("shows the unread count above 0 in the library Tag, its words hidden", async () => {
    const { el, set } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" [unreadCount]="v.count()"
         [unreadCountLabel]="v.label()"></section>
       <div id="lib"><span uioTag [variant]="'brand'" [appearance]="'solid'" [size]="'sm'"
         class="block-activity-feed__count"><span aria-hidden="true">3</span><span
         class="block-activity-feed__sr">New: 3</span></span></div>`,
      { items: ITEMS, count: 3, label: "New: {count}" },
    );
    const count = el(".block-activity-feed__title-row > .block-activity-feed__count");
    expect(bare(count)).toBe(bare(el("#lib > span")));
    expect(text(count.querySelector("[aria-hidden='true']"))).toBe("3");
    await set("count", 0);
    expect(el(".block-activity-feed__title-row > .block-activity-feed__count")).toBeNull();
  });

  it("shows mark all read with its label while anything is unread, and reports it", async () => {
    const { el, log, set, click } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" markAllReadLabel="Mark all read"
         [unreadCount]="v.count()" (markAllRead)="log.push('read')"></section>`,
      { items: ITEMS, count: undefined },
    );
    const button = el(".block-activity-feed__actions > .block-activity-feed__mark-read");
    expect(text(button)).toBe("Mark all read");
    expect(button.className).toContain("btn--ghost");
    await click(button);
    expect(log).toEqual(["read"]);
    // A count of 0 says nothing is unread, whatever the items say.
    await set("count", 0);
    expect(el(".block-activity-feed__mark-read")).toBeNull();
    await set(
      "items",
      ITEMS.map((item) => ({ ...item, unread: false })),
    );
    await set("count", undefined);
    expect(el(".block-activity-feed__actions")).toBeNull();
  });

  it("moves focus to the first item's link once mark all read leaves while focused", async () => {
    const { el, set, settle } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" markAllReadLabel="Read"
         (markAllRead)="v.items.set(v.read())"></section>`,
      { items: ITEMS, read: ITEMS.map((item) => ({ ...item, unread: false })) },
    );
    const button = el(".block-activity-feed__mark-read");
    button.focus();
    button.click();
    await settle();
    expect(el(".block-activity-feed__mark-read")).toBeNull();
    expect(document.activeElement).toBe(el(".block-activity-feed__link"));
    // Not focused when pressed: focus is left alone.
    await set("items", ITEMS);
    const again = el(".block-activity-feed__mark-read");
    (document.activeElement as HTMLElement).blur();
    again.click();
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  it("makes href-less items buttons while activatable, and reports each item's id", async () => {
    const { all, log, click } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" activatable
         (itemActivate)="log.push($event)"></section>`,
      { items: ITEMS },
    );
    const targets = all(".block-activity-feed__link");
    expect(targets.map((t) => t.tagName)).toEqual(["A", "BUTTON", "BUTTON", "BUTTON"]);
    expect(targets[1]!.getAttribute("type")).toBe("button");
    expect(targets.every((t) => t.hasAttribute("data-block-link"))).toBe(true);
    expect(all(".block-activity-feed__item--linked").length).toBe(4);
    await click(targets[2]!);
    targets[0]!.addEventListener("click", (event) => event.preventDefault());
    await click(targets[0]!);
    expect(log).toEqual(["a3", "a1"]);
  });

  it("renders its links through an ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<section uioActivityFeed title="A" [items]="v.items()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { items: ITEMS },
    );
    const links = all("a.router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app#task-42"]);
    expect(links[0]!.className).toContain("block-activity-feed__link");
    expect(text(links[0])).toBe("Vinny Rossi closed task 42");
  });

  it("draws the description, slots and loading rows, and the empty slot only when idle and empty", async () => {
    const { el, all, set } = await render(
      `<section uioActivityFeed title="A" description="Recent" [items]="v.items()" [loading]="v.loading()">
         @if (v.on()) { <button uioActivityFeedActions id="filter">Filter</button> }
         @if (v.on()) { <p uioActivityFeedEmpty id="empty">Nothing yet</p> }
         @if (v.on()) { <a uioActivityFeedFooter id="all" href="#all">All</a> }
       </section>`,
      { items: [], loading: true, on: true },
    );
    expect(text(el("p.block-activity-feed__description"))).toBe("Recent");
    expect(el(".block-activity-feed__actions > #filter")).not.toBeNull();
    expect(el(".block-activity-feed__footer > #all")).not.toBeNull();
    expect(el(".block-activity-feed__body").getAttribute("aria-busy")).toBe("true");
    expect(all(".block-activity-feed__skeleton")).toHaveLength(3);
    expect(el(".block-activity-feed__skeleton .skeleton--circle").style.width).toBe("32px");
    expect(all(".block-activity-feed__skeleton .skeleton-group > .skeleton")).toHaveLength(6);
    expect(el(".block-activity-feed__empty")).toBeNull();
    expect(el(".block-activity-feed__list")).toBeNull();
    await set("loading", false);
    expect(el(".block-activity-feed__empty > #empty")).not.toBeNull();
    await set("items", ITEMS);
    expect(el(".block-activity-feed__empty")).toBeNull();
    await set("on", false);
    expect(el(".block-activity-feed__actions")).toBeNull();
    expect(el(".block-activity-feed__footer")).toBeNull();
  });

  it("is named by the caller's aria-label or aria-labelledby when given, on any host", async () => {
    const { el } = await render(
      `<div uioActivityFeed title="A" [items]="v.items()" aria-label="Notifications"></div>
       <aside uioActivityFeed title="B" [items]="v.items()" aria-labelledby="own"></aside>`,
      { items: ITEMS },
    );
    expect(el("div[uioactivityfeed]").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("div[uioactivityfeed]").getAttribute("aria-label")).toBe("Notifications");
    expect(el("aside[uioactivityfeed]").getAttribute("aria-labelledby")).toBe("own");
  });

  it("renders the same before mount as after, as a server's markup does", async () => {
    const template = `<section uioActivityFeed title="A" [items]="v.items()" [unreadCount]="2"
       markAllReadLabel="Read" activatable></section>`;
    const before = await render(template, { items: ITEMS }, { before: "mount" });
    const server = bare(before.el("[uioactivityfeed]"));
    document.body.innerHTML = "";
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    delete (globalThis as { ngServerMode?: boolean }).ngServerMode;
    const after = await render(template, { items: ITEMS });
    expect(bare(after.el("[uioactivityfeed]"))).toBe(server);
  });
});

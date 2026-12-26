/**
 * Equal data in new objects keeps every element (#269).
 *
 * A refetch, or a parent rebuilding its arrays, hands a block equal items in
 * new objects. React and Svelte keep each element whose key survives; the
 * Angular blocks made a new injector per link whenever their list was built,
 * and `ngTemplateOutlet` draws a new view for a new injector, so a focused
 * link was replaced and focus fell to the page. The parity harness checks
 * this in all four libraries (`copyProps`); these pin it down for Angular in
 * jsdom, beside the injector cache itself.
 *
 * The blocks come from `dist/`, as in the other specs; `keyedInjectors` has no
 * decorators, so it is tested from source.
 */
import {
  Component,
  InjectionToken,
  Injector,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  UioActivityFeed,
  UioDetailHeader,
  UioDetailHeaderCrumb,
  UioDetailHeaderCrumbLink,
  UioFeatureTabs,
  UioFooter,
  UioHeaderNav,
  UioHeaderNavLink,
  UioHeaderNavMenuLink,
  UioPricing,
  UioTeam,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";
import { keyedInjectors } from "./block-injectors";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
});

const IMPORTS = [
  UioActivityFeed,
  UioDetailHeader,
  UioDetailHeaderCrumb,
  UioDetailHeaderCrumbLink,
  UioFeatureTabs,
  UioFooter,
  UioHeaderNav,
  UioHeaderNavLink,
  UioHeaderNavMenuLink,
  UioPricing,
  UioTeam,
];

async function render(template: string, init: Record<string, unknown>) {
  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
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
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();

/**
 * Focuses the first of `selector`, hands the block a deep copy of `key`, and
 * checks every element of `selector` is the one it was, with focus still on
 * the first.
 */
async function keepsOnCopy(
  view: Awaited<ReturnType<typeof render>>,
  selector: string,
  key: string,
  value: unknown,
) {
  const before = view.all(selector);
  expect(before.length).toBeGreaterThan(0);
  before[0]!.focus();
  expect(document.activeElement).toBe(before[0]);
  await view.set(key, structuredClone(value));
  const after = view.all(selector);
  expect(after).toHaveLength(before.length);
  after.forEach((el, index) => expect(el).toBe(before[index]));
  expect(document.activeElement).toBe(before[0]);
}

describe("keyedInjectors", () => {
  const TOKEN = new InjectionToken<() => string>("value");
  const parent = Injector.create({ providers: [] });

  function list(items: WritableSignal<{ key: string; value: string; variant?: string }[]>) {
    return keyedInjectors(parent, (keep) =>
      items().map(({ key, value, variant }) => ({
        key,
        injector: keep(key, value, (current) => [{ provide: TOKEN, useValue: current }], [
          variant,
        ]),
      })),
    );
  }

  it("keeps an injector while its key does, and gives it the newest value", () => {
    const items = signal([
      { key: "a", value: "one" },
      { key: "b", value: "two" },
    ]);
    const entries = list(items);
    const [a, b] = entries().map((entry) => entry.injector);
    items.set([
      { key: "b", value: "TWO" },
      { key: "a", value: "ONE" },
    ]);
    const now = entries();
    expect(now.map((entry) => entry.injector)).toEqual([b, a]);
    expect(a!.get(TOKEN)()).toBe("ONE");
    expect(b!.get(TOKEN)()).toBe("TWO");
  });

  it("drops a key's injector once a build leaves the key out", () => {
    const items = signal([{ key: "a", value: "one" }]);
    const entries = list(items);
    const first = entries()[0]!.injector;
    items.set([]);
    expect(entries()).toEqual([]);
    items.set([{ key: "a", value: "one" }]);
    // Made anew: the old one was let go, not kept for a key that might return.
    expect(entries()[0]!.injector).not.toBe(first);
    // Reading a dropped injector gives its last value, for a view on its way out.
    expect(first.get(TOKEN)()).toBe("one");
  });

  it("makes a new injector when what its providers read once changes", () => {
    const items = signal([{ key: "a", value: "one", variant: "primary" }]);
    const entries = list(items);
    const first = entries()[0]!.injector;
    items.set([{ key: "a", value: "one", variant: "primary" }]);
    expect(entries()[0]!.injector).toBe(first);
    items.set([{ key: "a", value: "one", variant: "secondary" }]);
    expect(entries()[0]!.injector).not.toBe(first);
  });

  it("gives a key that comes twice an injector of its own each time", () => {
    const items = signal([
      { key: "a", value: "one" },
      { key: "a", value: "two" },
    ]);
    const entries = list(items);
    const [one, two] = entries().map((entry) => entry.injector);
    expect(one).not.toBe(two);
    expect(one!.get(TOKEN)()).toBe("one");
    expect(two!.get(TOKEN)()).toBe("two");
    items.set(structuredClone(items()));
    expect(entries().map((entry) => entry.injector)).toEqual([one, two]);
  });
});

const TIERS = [
  {
    id: "starter",
    name: "Starter",
    price: { amount: "$0" },
    features: ["One shop", "Live totals"],
    action: { label: "Start free", href: "#starter" },
  },
  {
    id: "growth",
    name: "Growth",
    highlighted: true,
    price: { amount: "$29" },
    action: { label: "Try Growth", href: "#growth" },
  },
];

describe("the blocks keep their elements when handed equal data in new objects", () => {
  it("UioPricing keeps each tier's button, and updates it in place", async () => {
    const view = await render(`<section uioPricing title="Plans" [tiers]="v.tiers()"></section>`, {
      tiers: TIERS,
    });
    await keepsOnCopy(view, ".block-pricing__action a", "tiers", TIERS);
    const [starter, growth] = view.all(".block-pricing__action a");
    // A new label and href on a tier that stays: the same element, still focused.
    await view.set("tiers", [
      { ...TIERS[0]!, action: { label: "Start now", href: "#start" } },
      TIERS[1],
    ]);
    const now = view.all(".block-pricing__action a");
    expect(now[0]).toBe(starter);
    expect(text(now[0])).toBe("Start now");
    expect(now[0]!.getAttribute("href")).toBe("#start");
    expect(now[1]).toBe(growth);
    expect(document.activeElement).toBe(starter);
    // A tier that leaves takes its button with it; the one that stays keeps its own.
    await view.set("tiers", [TIERS[1]]);
    expect(view.all(".block-pricing__action a")).toEqual([growth]);
  });

  it("UioActivityFeed keeps each item's link and button", async () => {
    const items = [
      { id: "a1", text: "Closed task 42", date: "Now", href: "#task-42" },
      { id: "a2", text: "Commented", date: "Then" },
    ];
    const view = await render(
      `<section uioActivityFeed title="A" [items]="v.items()" activatable></section>`,
      { items },
    );
    expect(view.all(".block-activity-feed__link").map((el) => el.tagName)).toEqual([
      "A",
      "BUTTON",
    ]);
    await keepsOnCopy(view, ".block-activity-feed__link", "items", items);
    // The button too, focused.
    const button = view.all("button.block-activity-feed__link")[0]!;
    button.focus();
    await view.set("items", structuredClone(items));
    expect(document.activeElement).toBe(button);
  });

  it("UioFeatureTabs keeps the open panel's action link", async () => {
    const items = [
      { label: "Reports", title: "See it all", action: { label: "Read more", href: "#reports" } },
      { label: "Tasks", title: "Do it all", action: { label: "Read more", href: "#tasks" } },
    ];
    const view = await render(`<section uioFeatureTabs [items]="v.items()"></section>`, {
      items,
    });
    await keepsOnCopy(view, ".block-feature-tabs__action a", "items", items);
  });

  it("UioFooter keeps its links", async () => {
    const columns = [
      {
        title: "Product",
        links: [
          { label: "Pricing", href: "#pricing" },
          { label: "Changelog", href: "#changelog" },
        ],
      },
    ];
    const view = await render(`<footer uioFooter [columns]="v.columns()"></footer>`, { columns });
    await keepsOnCopy(view, "footer a", "columns", columns);
  });

  it("UioTeam keeps each member's links", async () => {
    const members = [
      {
        id: "vinny",
        name: "Vinny Rossi",
        role: "Cat",
        links: [{ label: "Profile", href: "#vinny" }],
      },
    ];
    const view = await render(`<section uioTeam variant="cards" [members]="v.members()"></section>`, {
      members,
    });
    await keepsOnCopy(view, ".block-team a", "members", members);
  });

  it("UioDetailHeader keeps a caller's crumb links, and updates their labels in place", async () => {
    const crumbs = [
      { id: "home", label: "Home", href: "#/" },
      { label: "Blog", href: "#/blog" },
      { label: "Here" },
    ];
    const view = await render(
      `<section uioDetailHeader title="T" [breadcrumbs]="v.crumbs()">
         <ng-template uioDetailHeaderCrumb let-crumb>
           <a uioDetailHeaderCrumbLink [attr.href]="crumb.href"></a>
         </ng-template>
       </section>`,
      { crumbs },
    );
    await keepsOnCopy(view, ".breadcrumb__item a", "crumbs", crumbs);
    const [home] = view.all(".breadcrumb__item a");
    await view.set("crumbs", [{ id: "home", label: "Start", href: "#/" }, ...crumbs.slice(1)]);
    expect(view.all(".breadcrumb__item a")[0]).toBe(home);
    expect(text(home)).toBe("Start");
  });

  it("UioHeaderNav keeps a caller's bar links, and updates their labels in place", async () => {
    const items = [
      { label: "Product", links: [{ label: "Reports", href: "#reports" }] },
      { id: "pricing", label: "Pricing", href: "#pricing" },
    ];
    const view = await render(
      `<header uioHeaderNav [items]="v.items()">
         <ng-template uioHeaderNavLink let-link>
           <a uioHeaderNavMenuLink [attr.href]="link.href"></a>
         </ng-template>
       </header>`,
      { items },
    );
    await keepsOnCopy(view, ".block-header-nav__menu a", "items", items);
    const pricing = view.all(".block-header-nav__menu a").at(-1)!;
    // Keyed by its id, so a new label is the same link.
    await view.set("items", [items[0], { id: "pricing", label: "Plans", href: "#pricing" }]);
    expect(view.all(".block-header-nav__menu a").at(-1)).toBe(pricing);
    expect(text(pricing)).toBe("Plans");
  });
});

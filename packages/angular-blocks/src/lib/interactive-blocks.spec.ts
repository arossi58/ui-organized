/**
 * Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav in
 * jsdom, from the built package, for the reason blocks.spec.ts gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (the period, the open questions, the carousel's page, the marquee's
 * pause, the sheet), its outputs, and how a caller names a section.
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
  blockComparisonStyles,
  blockFaqStyles,
  blockHeaderNavStyles,
  blockLogoCloudStyles,
  blockPricingStyles,
  blockTestimonialsStyles,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioComparisonTable,
  UioComparisonTableActions,
  UioComparisonTableFooter,
  UioFAQ,
  UioFAQActions,
  UioFAQFooter,
  UioHeaderNav,
  UioHeaderNavActions,
  UioHeaderNavBrand,
  UioHeaderNavLink,
  UioHeaderNavMenuLink,
  UioLogoCloud,
  UioLogoCloudItemLogo,
  UioPricing,
  UioPricingActions,
  UioPricingFooter,
  UioTestimonials,
  UioTestimonialsActions,
  UioTestimonialsFooter,
  UioTestimonialsItemLogo,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  // A Sheet's panel is portalled to the body; don't let one outlive its test.
  document.body.innerHTML = "";
});

const IMPORTS = [
  UioPricing,
  UioPricingActions,
  UioPricingFooter,
  UioFAQ,
  UioFAQActions,
  UioFAQFooter,
  UioLogoCloud,
  UioLogoCloudItemLogo,
  UioTestimonials,
  UioTestimonialsActions,
  UioTestimonialsFooter,
  UioTestimonialsItemLogo,
  UioComparisonTable,
  UioComparisonTableActions,
  UioComparisonTableFooter,
  UioHeaderNav,
  UioHeaderNavActions,
  UioHeaderNavBrand,
  UioHeaderNavLink,
  UioHeaderNavMenuLink,
  UioBlockLink,
  UioBlockLinkButton,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. Queries run on the whole document, where a Sheet's panel goes.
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
const press = (target: Element, key: string) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

// ── Pricing ─────────────────────────────────────────────────────────────────

const PERIODS = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];
const TIERS = [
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
    price: {
      month: { amount: "$24", unit: "/ month" },
      year: { amount: "$19", unit: "/ month", note: "$228 billed yearly" },
    },
    features: ["Five shops"],
    action: { label: "Choose Growth", href: "#growth" },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: { amount: "Custom" },
    action: { label: "Contact sales", intent: "tertiary" },
  },
];
const segment = (id: string) => `[data-part="item"][id$=":radio:${id}"]`;
const radio = (id: string) => `${segment(id)} input`;
const amounts = (all: (s: string) => HTMLElement[]) =>
  all(".block-pricing__amount").map((el) => text(el));

describe("UioPricing", () => {
  it("renders React's defaults: centred, an h2 that names it, h3 tiers, the first period", async () => {
    const { el, all } = await render(
      `<section uioPricing title="Plans" [tiers]="v.tiers()" [periods]="v.periods()"></section>`,
      { tiers: TIERS, periods: PERIODS },
    );
    const host = el("[uiopricing], section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-pricing block-pricing--align-center",
    );
    expectHasClasses(host, blockPricingStyles({ align: "center" }));
    expect(labelOf(host)?.textContent).toBe("Plans");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    expect(all(".block-pricing__name").map((n) => n.tagName)).toEqual(["H3", "H3", "H3"]);
    // The switch, named by periodLabel, on the first period: no badge for it.
    expect(el('[data-scope="segment-group"][data-part="root"]').getAttribute("aria-label")).toBe(
      "Billing period",
    );
    expect(el(segment("month")).getAttribute("data-state")).toBe("checked");
    expect(el(".block-pricing__period .tag")).toBeNull();
    expect(amounts(all)).toEqual(["$0", "$24", "Custom"]);
    // A column per tier, the highlighted one elevated with a primary button.
    expect(el(".block-pricing__tiers").classList).toContain("block-grid--cols-3");
    const cards = all(".block-pricing__card");
    expect(cards[0]!.classList).toContain("card--default");
    expect(cards[1]!.classList).toContain("card--elevated");
    const actions = all(".block-pricing__action > *");
    expect(actions.map((a) => a.tagName)).toEqual(["A", "A", "BUTTON"]);
    expect(actions[0]!.classList).toContain("btn--secondary");
    expect(actions[1]!.classList).toContain("btn--primary");
    expect(actions[2]!.classList).toContain("btn--tertiary");
    expect(actions.every((a) => a.classList.contains("btn--lg"))).toBe(true);
    expect(text(el(".block-pricing__tier:nth-child(2) .tag"))).toBe("Most popular");
    expect(all(".block-pricing__tier:nth-child(1) .block-pricing__feature")).toHaveLength(2);
    expect(all(".block-pricing__tier:nth-child(3) .block-pricing__features")).toHaveLength(0);
  });

  it("takes align, every heading level, tone, and a periodLabel", async () => {
    const { el, all, set } = await render(
      `<section uioPricing [title]="v.title()" [headingLevel]="v.level()" [align]="v.align()"
         [tone]="v.tone()" periodLabel="Billed" [tiers]="v.tiers()" [periods]="v.periods()"></section>`,
      { title: "Plans", level: 2, align: "start", tone: "inverse", tiers: TIERS, periods: PERIODS },
    );
    const host = el("section");
    expect(host.classList).toContain("block-pricing--align-start");
    expect(host.getAttribute("data-tone")).toBe("inverse");
    expect(el('[data-part="root"][data-scope="segment-group"]').getAttribute("aria-label")).toBe(
      "Billed",
    );
    for (const level of [1, 3, 5, 6]) {
      await set("level", level);
      expect(labelOf(host)?.closest(`h${level}`)).not.toBeNull();
      expect(all(".block-pricing__name")[0]!.tagName).toBe(`H${Math.min(level + 1, 6)}`);
    }
    // No title: no heading, no aria-labelledby, and the tiers take the level itself.
    await set("title", undefined);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header")).toBeNull();
    expect(all(".block-pricing__name")[0]!.tagName).toBe("H6");
  });

  it("shows no switch for no periods or one, and the one price either way", async () => {
    const { el, amountsNow, set } = await (async () => {
      const r = await render(
        `<section uioPricing title="Plans" [tiers]="v.tiers()" [periods]="v.periods()"></section>`,
        { tiers: TIERS, periods: undefined },
      );
      return { ...r, amountsNow: () => amounts(r.all) };
    })();
    expect(el('[data-scope="segment-group"]')).toBeNull();
    // With no periods a record price reads its first entry.
    expect(amountsNow()).toEqual(["$0", "$24", "Custom"]);
    await set("periods", PERIODS.slice(0, 1));
    expect(el('[data-scope="segment-group"]')).toBeNull();
  });

  it("changes period from the switch, keeping it itself, and emits periodChange once", async () => {
    const { el, all, log, click } = await render(
      `<section uioPricing title="Plans" [tiers]="v.tiers()" [periods]="v.periods()"
         (periodChange)="log.push($event)"></section>`,
      { tiers: TIERS, periods: PERIODS },
    );
    await click(el(radio("year")));
    expect(log).toEqual(["year"]);
    expect(el(segment("year")).getAttribute("data-state")).toBe("checked");
    expect(amounts(all)).toEqual(["$0", "$19", "Custom"]);
    expect(text(el(".block-pricing__tier:nth-child(2) .block-pricing__note"))).toBe(
      "$228 billed yearly",
    );
    // The chosen period's badge beside the switch.
    expect(text(el(".block-pricing__period .tag"))).toBe("Save 20%");
    await click(el(radio("month")));
    expect(log).toEqual(["year", "month"]);
    expect(el(".block-pricing__period .tag")).toBeNull();
  });

  it("starts from defaultPeriod, and follows a bound [(period)]", async () => {
    const first = await render(
      `<section uioPricing [tiers]="v.tiers()" [periods]="v.periods()" defaultPeriod="year"></section>`,
      { tiers: TIERS, periods: PERIODS },
    );
    expect(amounts(first.all)).toEqual(["$0", "$19", "Custom"]);
    TestBed.resetTestingModule();
    document.body.innerHTML = "";
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });

    const { el, all, v, set, click } = await render(
      `<section uioPricing [tiers]="v.tiers()" [periods]="v.periods()" [(period)]="v.period"></section>`,
      { tiers: TIERS, periods: PERIODS, period: "year" },
    );
    expect(amounts(all)).toEqual(["$0", "$19", "Custom"]);
    await set("period", "month");
    expect(amounts(all)).toEqual(["$0", "$24", "Custom"]);
    await click(el(radio("year")));
    expect(v["period"]!()).toBe("year");
  });

  it("emits tierSelect with the period after the action's own onClick", async () => {
    const order: string[] = [];
    const tiers = [
      { ...TIERS[0]!, action: { ...TIERS[0]!.action, onClick: () => order.push("action") } },
      TIERS[2]!,
    ];
    const { el, all, log, click } = await render(
      `<section uioPricing [tiers]="v.tiers()" [periods]="v.periods()"
         (tierSelect)="log.push($event)"></section>`,
      { tiers, periods: PERIODS },
    );
    await click(el(radio("year")));
    const [link, button] = all(".block-pricing__action > *");
    link!.addEventListener("click", (event) => {
      order.push("element");
      event.preventDefault();
    });
    await click(link!);
    expect(log.at(-1)).toEqual({ tierId: "starter", period: "year" });
    expect(order).toEqual(["action", "element"]);
    await click(button!);
    expect(log.at(-1)).toEqual({ tierId: "enterprise", period: "year" });
  });

  it("puts actions beside the heading and a footer under the tiers, only when there", async () => {
    const { el, set } = await render(
      `<section uioPricing title="Plans" [tiers]="v.tiers()">
        @if (v.on()) { <div uioPricingActions>Compare</div> }
        @if (v.on()) { <div uioPricingFooter>Tax extra</div> }
      </section>`,
      { tiers: TIERS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("Compare");
    expect(text(el(".block-pricing__footer"))).toBe("Tax extra");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-pricing__footer")).toBeNull();
  });

  it("renders its actions through an ng-template[uioBlockLink]", async () => {
    const { all, log, click } = await render(
      `<section uioPricing [tiers]="v.tiers()" (tierSelect)="log.push($event.tierId)">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"
             (click)="log.push('caller'); $event.preventDefault()"></a>
        </ng-template>
      </section>`,
      { tiers: TIERS.slice(0, 2) },
    );
    const links = all(".block-pricing__action > a");
    expect(links).toHaveLength(2);
    expectHasClasses(links[0]!, "router btn btn--secondary btn--lg");
    expect(links[0]!.getAttribute("href")).toBe("/app/#starter");
    expect(text(links[0])).toBe("Start free");
    await click(links[1]!);
    expect(log).toEqual(["growth", "caller"]);
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioPricing title="Plans" aria-label="Pricing" [tiers]="v.tiers()"></section>`,
      { tiers: TIERS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── FAQ ─────────────────────────────────────────────────────────────────────

const QUESTIONS = [
  { id: "free", question: "Is there a free plan?", answer: "Yes." },
  { id: "change", question: "Can I change plans?", answer: "At any time." },
  { id: "cancel", question: "How do I cancel?", answer: "From Settings." },
];
const trigger = (id: string) => `[data-part="item-trigger"][id$=":trigger:${id}"]`;
const isOpen = (el: (s: string) => HTMLElement, id: string) =>
  el(trigger(id)).getAttribute("aria-expanded") === "true";

describe("UioFAQ", () => {
  it("renders React's defaults: stacked, centred heading, h3 questions, all closed", async () => {
    const { el, all } = await render(
      `<section uioFAQ title="Questions" [items]="v.items()"></section>`,
      { items: QUESTIONS },
    );
    const host = el("section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-faq block-faq--stacked",
    );
    expectHasClasses(host, blockFaqStyles({ layout: "stacked" }));
    expect(labelOf(host)?.textContent).toBe("Questions");
    expect(el(".section-header").classList).toContain("section-header--center");
    const list = el(".block-faq__list");
    expectHasClasses(list, "accordion accordion--default accordion--lg");
    expect(all(".accordion__header").map((h) => h.tagName)).toEqual(["H3", "H3", "H3"]);
    expect(QUESTIONS.map(({ id }) => isOpen(el, id))).toEqual([false, false, false]);
    expect(text(el(trigger("free")))).toBe("Is there a free plan?");
  });

  it("splits with a start-aligned heading, and takes the accordion's variant, levels and tone", async () => {
    const { el, all, set } = await render(
      `<section uioFAQ title="Questions" [layout]="v.layout()" [accordionVariant]="v.variant()"
         [headingLevel]="v.level()" [tone]="v.tone()" [items]="v.items()"></section>`,
      { layout: "split", variant: "separated", level: 2, tone: "subtle", items: QUESTIONS },
    );
    const host = el("section");
    expect(host.classList).toContain("block-faq--split");
    expect(host.classList).toContain("block-section--subtle");
    // Start is SectionHeader's own default, which has no modifier.
    expect(el(".section-header").classList).not.toContain("section-header--center");
    expect(el(".block-faq__list").classList).toContain("accordion--separated");
    await set("variant", "bordered");
    expect(el(".block-faq__list").classList).toContain("accordion--bordered");
    for (const level of [1, 3, 5, 6]) {
      await set("level", level);
      expect(labelOf(host)?.closest(`h${level}`)).not.toBeNull();
      expect(all(".accordion__header")[0]!.tagName).toBe(`H${Math.min(level + 1, 6)}`);
    }
  });

  it("opens from defaultOpen, several at once, and emits openChange once a click", async () => {
    const { el, log, click } = await render(
      `<section uioFAQ title="Q" [items]="v.items()" [defaultOpen]="['free']"
         (openChange)="log.push($event)"></section>`,
      { items: QUESTIONS },
    );
    expect(isOpen(el, "free")).toBe(true);
    await click(el(trigger("cancel")));
    expect(isOpen(el, "free")).toBe(true);
    expect(isOpen(el, "cancel")).toBe(true);
    expect(log).toEqual([["free", "cancel"]]);
  });

  it("keeps one open when multiple is false", async () => {
    const { el, click } = await render(
      `<section uioFAQ title="Q" [items]="v.items()" [multiple]="false" [defaultOpen]="['change']"></section>`,
      { items: QUESTIONS },
    );
    await click(el(trigger("cancel")));
    expect(isOpen(el, "cancel")).toBe(true);
    expect(isOpen(el, "change")).toBe(false);
  });

  it("follows a bound [(open)]", async () => {
    const { el, v, set, click } = await render(
      `<section uioFAQ title="Q" [items]="v.items()" [(open)]="v.open"></section>`,
      { items: QUESTIONS, open: ["change"] },
    );
    expect(isOpen(el, "change")).toBe(true);
    await set("open", ["free", "cancel"]);
    expect(QUESTIONS.map(({ id }) => isOpen(el, id))).toEqual([true, false, true]);
    await click(el(trigger("free")));
    expect(v["open"]!()).toEqual(["cancel"]);
  });

  it("puts actions under the heading and a footer under the questions, only when there", async () => {
    const { el, set } = await render(
      `<section uioFAQ title="Q" [items]="v.items()">
        @if (v.on()) { <div uioFAQActions>Help centre</div> }
        @if (v.on()) { <div uioFAQFooter>Write to us</div> }
      </section>`,
      { items: QUESTIONS, on: true },
    );
    expect(text(el(".block-faq__actions"))).toBe("Help centre");
    expect(el(".block-faq__intro .block-faq__actions")).not.toBeNull();
    expect(text(el(".block-faq__footer"))).toBe("Write to us");
    await set("on", false);
    expect(el(".block-faq__actions")).toBeNull();
    expect(el(".block-faq__footer")).toBeNull();
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioFAQ title="Q" aria-label="Billing questions" [items]="v.items()"></section>`,
      { items: QUESTIONS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });
});

// ── LogoCloud ───────────────────────────────────────────────────────────────

const names = ["Ottermill", "Quillworks", "Brightfern", "Tidewell", "Larkspur", "Copperleaf"];
const LOGOS = names.map((name) => ({ name, logo: `${name}.svg` }));

describe("UioLogoCloud", () => {
  it("renders React's defaults: a grid, centred, an h2 title that names it", async () => {
    const { el, all } = await render(
      `<section uioLogoCloud title="Trusted by" [logos]="v.logos()">
        <ng-template uioLogoCloudItemLogo let-item><img [attr.src]="item.logo" alt="" /></ng-template>
      </section>`,
      { logos: LOGOS },
    );
    const host = el("section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-logo-cloud block-logo-cloud--grid block-logo-cloud--align-center",
    );
    expectHasClasses(host, blockLogoCloudStyles({ variant: "grid", align: "center" }));
    const title = labelOf(host)!;
    expect(title.tagName).toBe("H2");
    expect(text(title)).toBe("Trusted by");
    expect(el(".block-logo-cloud__list").classList).toContain("block-logo-cloud__list--cols-6");
    const marks = all(".block-logo-cloud__logo");
    expect(marks.map((m) => m.getAttribute("aria-label"))).toEqual(names);
    expect(marks.every((m) => m.getAttribute("role") === "img")).toBe(true);
    expect(marks[0]!.querySelector("img")!.getAttribute("src")).toBe("Ottermill.svg");
  });

  it("takes columns, its count's columns, align, heading levels, and no title", async () => {
    const { el, set } = await render(
      `<section uioLogoCloud [title]="v.title()" [headingLevel]="v.level()" [columns]="v.columns()"
         [align]="v.align()" [logos]="v.logos()"></section>`,
      { title: "As seen in", level: 3, columns: 3, align: "start", logos: LOGOS },
    );
    const host = el("section");
    expect(labelOf(host)!.tagName).toBe("H3");
    expect(host.classList).toContain("block-logo-cloud--align-start");
    expect(el(".block-logo-cloud__list").classList).toContain("block-logo-cloud__list--cols-3");
    await set("columns", undefined);
    await set("logos", [...LOGOS, { name: "Hollowby" }, { name: "Wrenfield" }]);
    expect(el(".block-logo-cloud__list").classList).toContain("block-logo-cloud__list--cols-4");
    await set("title", undefined);
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".block-logo-cloud__title")).toBeNull();
  });

  it("makes a logo with an href a link named by the logo, the mark inside", async () => {
    const clicked: string[] = [];
    const { all, click } = await render(
      `<section uioLogoCloud title="Customers" [logos]="v.logos()">
        <ng-template uioLogoCloudItemLogo let-item><i class="mark">{{ item.logo }}</i></ng-template>
      </section>`,
      {
        logos: [
          { name: "Ottermill", logo: "O", href: "#ottermill", onClick: () => clicked.push("o") },
          { name: "Tidewell", logo: "T" },
        ],
      },
    );
    const links = all(".block-logo-cloud__list a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("#ottermill");
    expect(links[0]!.querySelector(".block-logo-cloud__logo .mark")?.textContent).toBe("O");
    await click(links[0]!);
    expect(clicked).toEqual(["o"]);
  });

  it("keeps the mark inside a router link from ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<section uioLogoCloud title="Customers" [logos]="v.logos()">
        <ng-template uioLogoCloudItemLogo let-item><i class="mark">{{ item.logo }}</i></ng-template>
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { logos: [{ name: "Ottermill", logo: "O", href: "ottermill" }] },
    );
    const [link] = all(".block-logo-cloud__list a");
    expect(link!.classList).toContain("router");
    expect(link!.getAttribute("href")).toBe("/app/ottermill");
    expect(link!.querySelector(".block-logo-cloud__logo .mark")?.textContent).toBe("O");
  });

  it("scrolls a marquee of plain logos that pauses from its button", async () => {
    const { el, all, click } = await render(
      `<section uioLogoCloud variant="marquee" title="As seen in" [logos]="v.logos()">
        <ng-template uioLogoCloudItemLogo let-item><i class="mark">{{ item.logo }}</i></ng-template>
      </section>`,
      { logos: LOGOS.map((logo) => ({ ...logo, href: "#x" })) },
    );
    expect(el("section").classList).toContain("block-logo-cloud--marquee");
    const marquee = el('.block-logo-cloud__marquee[data-scope="marquee"]');
    expect(marquee).not.toBeNull();
    // Never links in a marquee.
    expect(marquee.querySelector("a")).toBeNull();
    expect(
      all('[data-part="content"]:first-of-type .block-logo-cloud__logo').length,
    ).toBeGreaterThan(0);
    const pause = el(".marquee__control");
    expect(pause.getAttribute("aria-label")).toBe("Pause marquee");
    await click(pause);
    expect(el(".marquee__control").getAttribute("aria-label")).toBe("Play marquee");
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioLogoCloud title="Customers" aria-label="Logos" [logos]="v.logos()"></section>`,
      { logos: LOGOS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });

  // #221: without the template each logo's own `logo` is drawn, as React draws it.
  it("draws each logo's own `logo` without a template: text, or a TemplateRef", async () => {
    const { all } = await render(
      `<ng-template #mark><svg data-mark=""></svg></ng-template>
      <section uioLogoCloud [logos]="[
        { name: 'Ottermill', logo: 'Ottermill wordmark' },
        { name: 'Quillworks', logo: mark },
        { name: 'Brightfern', logo: { src: 'brightfern.svg' } },
        { name: 'Tidewell' },
      ]"></section>`,
    );
    const marks = all(".block-logo-cloud__logo");
    expect(marks.map((m) => m.getAttribute("aria-label"))).toEqual([
      "Ottermill",
      "Quillworks",
      "Brightfern",
      "Tidewell",
    ]);
    // Anything but text or a template is for a template to read: nothing.
    expect(marks.map(text)).toEqual(["Ottermill wordmark", "", "", ""]);
    expect(marks.map((m) => m.children.length)).toEqual([0, 1, 0, 0]);
    expect(marks[1]!.querySelector("svg[data-mark]")).not.toBeNull();
  });

  it("draws a logo's own `logo` in every copy a marquee draws", async () => {
    const { all } = await render(
      `<section uioLogoCloud variant="marquee" [logos]="v.logos()"></section>`,
      { logos: LOGOS },
    );
    const copies = all('.block-logo-cloud__marquee [data-part="content"]');
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies) {
      expect([...copy.querySelectorAll(".block-logo-cloud__logo")].map(text)).toEqual(
        LOGOS.map((l) => l.logo),
      );
    }
  });
});

// ── Testimonials ────────────────────────────────────────────────────────────

const QUOTES = [
  {
    quote: "Shipped early.",
    author: { name: "Vinny Rossi", description: "Design lead" },
    rating: 5,
  },
  { quote: "Quieter handoffs.", author: { name: "Silvio Dante" }, rating: 4 },
  { quote: "Dark mode in an afternoon.", author: { name: "Tony Soprano" } },
];

describe("UioTestimonials", () => {
  it("renders React's defaults: a grid of cards with stars, centred, named by its title", async () => {
    const { el, all } = await render(
      `<section uioTestimonials title="Loved" [items]="v.items()"></section>`,
      { items: QUOTES },
    );
    const host = el("section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-testimonials block-testimonials--grid block-testimonials--align-center",
    );
    expectHasClasses(host, blockTestimonialsStyles({ variant: "grid", align: "center" }));
    expect(text(labelOf(host))).toBe("Loved");
    expect(all("li.block-testimonials__item")).toHaveLength(3);
    expect(all(".block-testimonial blockquote p").map(text)).toEqual(
      QUOTES.map((quote) => quote.quote),
    );
    // Stars out of 5, filled to the rating, read out once; none without a rating.
    const first = all(".block-testimonial")[0]!;
    expect(first.querySelectorAll(".block-testimonial__star")).toHaveLength(5);
    expect(text(first.querySelector(".block-testimonial__sr"))).toBe("Rated 5 out of 5");
    expect(
      all(".block-testimonial")[1]!.querySelectorAll(".block-testimonial__star--filled"),
    ).toHaveLength(4);
    expect(all(".block-testimonial")[2]!.querySelector(".block-testimonial__rating")).toBeNull();
    expect(text(first.querySelector(".avatar-label__name"))).toBe("Vinny Rossi");
    expect(text(first.querySelector(".avatar-label__description"))).toBe("Design lead");
  });

  it("takes ratingMax and ratingLabel, columns, align and heading levels", async () => {
    const { el, all, set } = await render(
      `<section uioTestimonials title="Loved" [ratingMax]="10" [ratingLabel]="v.label()"
         [columns]="v.columns()" align="start" [headingLevel]="v.level()" [items]="v.items()"></section>`,
      {
        label: (rating: number, max: number) => `${rating}/${max}`,
        columns: 2,
        level: 3,
        items: [{ ...QUOTES[0]!, rating: 7.6 }],
      },
    );
    const host = el("section");
    expect(host.classList).toContain("block-testimonials--align-start");
    expect(labelOf(host)!.closest("h3")).not.toBeNull();
    expect(all(".block-testimonial__star")).toHaveLength(10);
    expect(all(".block-testimonial__star--filled")).toHaveLength(8);
    expect(text(el(".block-testimonial__sr"))).toBe("8/10");
    expect(el(".block-testimonials__list, ul").className).toContain("cols-2");
    await set("level", 6);
    expect(labelOf(host)!.closest("h6")).not.toBeNull();
  });

  it("draws a logo above a quote from its template, only for items with one", async () => {
    const { all } = await render(
      `<section uioTestimonials [items]="v.items()">
        <ng-template uioTestimonialsItemLogo let-item><i class="mark">{{ item.logo }}</i></ng-template>
      </section>`,
      { items: [{ ...QUOTES[0]!, logo: "O" }, QUOTES[1]] },
    );
    expect(all(".block-testimonial .mark").map(text)).toEqual(["O"]);
  });

  it("sets one quote large for featured, with no card", async () => {
    const { el, all } = await render(
      `<section uioTestimonials variant="featured" aria-label="Testimonial" [items]="v.items()"></section>`,
      { items: QUOTES.slice(0, 1) },
    );
    expect(el("section").classList).toContain("block-testimonials--featured");
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(all(".block-testimonial--featured")).toHaveLength(1);
    expect(el(".card")).toBeNull();
  });

  it("pages a carousel, perSlide quotes a slide, named by label", async () => {
    const { el, all, click } = await render(
      `<section uioTestimonials variant="carousel" title="Say" [perSlide]="2" label="Reviews"
         [items]="v.items()"></section>`,
      { items: [...QUOTES, QUOTES[0]] },
    );
    const carousel = el('.block-testimonials__carousel[data-scope="carousel"]');
    expect(carousel.getAttribute("aria-label")).toBe("Reviews");
    expect(all('[data-scope="carousel"][data-part="item"]')).toHaveLength(2);
    expect(all(".block-testimonials__slide--2")).toHaveLength(2);
    expect(
      all('[data-part="item"]')[0]!.querySelectorAll(".block-testimonial blockquote"),
    ).toHaveLength(2);
    const dots = () => all('[data-part="indicator"]').map((d) => d.hasAttribute("data-current"));
    expect(dots()[0]).toBe(true);
    await click(el('[data-part="next-trigger"]'));
    expect(dots()[1]).toBe(true);
  });

  it("scrolls a marquee that pauses from its button, with its own labels", async () => {
    const { el, click } = await render(
      `<section uioTestimonials variant="marquee" title="Say" pauseLabel="Pause reviews"
         playLabel="Play reviews" [items]="v.items()"></section>`,
      { items: QUOTES },
    );
    expect(el(".block-testimonials__marquee, [data-scope='marquee']")).not.toBeNull();
    expect(el("[data-scope='marquee'] .block-testimonial")).not.toBeNull();
    expect(el(".marquee__control").getAttribute("aria-label")).toBe("Pause reviews");
    await click(el(".marquee__control"));
    expect(el(".marquee__control").getAttribute("aria-label")).toBe("Play reviews");
  });

  it("puts actions beside the heading and a footer under the quotes, only when there", async () => {
    const { el, set } = await render(
      `<section uioTestimonials title="Loved" [items]="v.items()">
        @if (v.on()) { <div uioTestimonialsActions>All reviews</div> }
        @if (v.on()) { <div uioTestimonialsFooter>More</div> }
      </section>`,
      { items: QUOTES, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("All reviews");
    expect(text(el(".block-testimonials__footer"))).toBe("More");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-testimonials__footer")).toBeNull();
  });
});

// ── ComparisonTable ─────────────────────────────────────────────────────────

const PLANS = [
  { id: "starter", name: "Starter", description: "Free", action: { label: "Start", href: "#s" } },
  {
    id: "team",
    name: "Team",
    badge: "Popular",
    highlighted: true,
    action: { label: "Try", href: "#t" },
  },
  { id: "studio", name: "Studio" },
];
const GROUPS = [
  {
    id: "basics",
    features: [
      {
        id: "projects",
        label: "Projects",
        values: { starter: "3", team: "Unlimited", studio: "Unlimited" },
      },
      {
        id: "libraries",
        label: "Libraries",
        description: "Shared",
        values: { starter: false, team: true },
      },
    ],
  },
  {
    id: "security",
    title: "Security",
    features: [{ id: "sso", label: "SSO", values: { studio: true } }],
  },
];

describe("UioComparisonTable", () => {
  it("renders React's defaults: centred, a scroller named by the title, a column per plan", async () => {
    const { el, all } = await render(
      `<section uioComparisonTable title="Compare" [plans]="v.plans()" [groups]="v.groups()"></section>`,
      { plans: PLANS, groups: GROUPS },
    );
    const host = el("section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-md block-comparison block-comparison--align-center",
    );
    expectHasClasses(host, blockComparisonStyles({ align: "center" }));
    expect(text(labelOf(host))).toBe("Compare");
    const scroller = el('[role="group"][tabindex="0"]');
    expect(text(labelOf(scroller))).toBe("Compare");
    const table = el("table");
    expect(table.getAttribute("style")).toContain("--block-comparison-plans: 3");
    // A header per plan, the highlighted one marked; its badge beside its name.
    const heads = all("thead th[scope='col']");
    expect(heads.map(text).join("|")).toContain("Team");
    expect(text(el("thead .tag"))).toBe("Popular");
    // The action row: a Button per plan with one, an empty cell for the rest.
    const actions = all("thead a");
    expect(actions.map((a) => a.getAttribute("href"))).toEqual(["#s", "#t"]);
    // An untitled group first, then a titled one with its rowgroup header.
    expect(all("th[scope='rowgroup']").map(text)).toEqual(["Security"]);
    // Text, true, false and missing.
    const row = (label: string) =>
      all("tbody tr").find((tr) => text(tr.querySelector("th"))?.startsWith(label))!;
    expect(text(row("Projects").querySelectorAll("td")[0])).toBe("3");
    expect(text(row("Libraries").querySelectorAll("td")[0])).toBe("Not included");
    expect(text(row("Libraries").querySelectorAll("td")[1])).toBe("Included");
    expect(text(row("Libraries").querySelectorAll("td")[2])).toBe("Not included");
    expect(text(row("Libraries").querySelector("th"))).toContain("Shared");
  });

  it("is named by its caption, else its label, else its title", async () => {
    const { el, set } = await render(
      `<section uioComparisonTable [title]="v.title()" [caption]="v.caption()" label="Plans table"
         [plans]="v.plans()" [groups]="v.groups()"></section>`,
      { title: "Compare", caption: "Features by plan", plans: PLANS, groups: GROUPS },
    );
    const scroller = () => el('[role="group"][tabindex="0"]');
    expect(text(labelOf(scroller()))).toBe("Features by plan");
    expect(el("caption")).not.toBeNull();
    await set("caption", undefined);
    await set("title", undefined);
    expect(scroller().getAttribute("aria-label")).toBe("Plans table");
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("takes its own included and excluded labels, align and heading levels", async () => {
    const { el, all, set } = await render(
      `<section uioComparisonTable title="Compare" includedLabel="Yes" excludedLabel="No"
         align="start" [headingLevel]="v.level()" [plans]="v.plans()" [groups]="v.groups()"></section>`,
      { level: 3, plans: PLANS, groups: GROUPS },
    );
    expect(el("section").classList).toContain("block-comparison--align-start");
    expect(labelOf(el("section"))!.closest("h3")).not.toBeNull();
    expect(all("tbody td").map(text)).toEqual(expect.arrayContaining(["Yes", "No"]));
    await set("level", 6);
    expect(labelOf(el("section"))!.closest("h6")).not.toBeNull();
  });

  it("renders its actions through an ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<section uioComparisonTable [plans]="v.plans()" [groups]="v.groups()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { plans: PLANS, groups: GROUPS },
    );
    const links = all("thead a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app/#s", "/app/#t"]);
    expect(links.every((a) => a.classList.contains("router") && a.classList.contains("btn"))).toBe(
      true,
    );
  });

  it("puts actions beside the heading and a footer under the table, only when there", async () => {
    const { el, set } = await render(
      `<section uioComparisonTable title="Compare" [plans]="v.plans()" [groups]="v.groups()">
        @if (v.on()) { <div uioComparisonTableActions>Every feature</div> }
        @if (v.on()) { <div uioComparisonTableFooter>Billing?</div> }
      </section>`,
      { plans: PLANS, groups: GROUPS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("Every feature");
    expect(text(el(".block-comparison__footer"))).toBe("Billing?");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-comparison__footer")).toBeNull();
  });
});

// ── HeaderNav ───────────────────────────────────────────────────────────────

const NAV = [
  {
    label: "Product",
    columns: 2,
    links: [
      { label: "Reports", href: "#reports", icon: "check", description: "Charts." },
      { label: "Exports", href: "#exports" },
    ],
  },
  { id: "resources", label: "Resources", links: [{ label: "Guides", href: "#guides" }] },
  { label: "Pricing", href: "#pricing", current: true },
  { label: "About", href: "#about" },
];
/** The sheet's content is rendered only while it is open; its panel stays, hidden. */
const sheetOpen = (el: (s: string) => HTMLElement) => el(".block-header-nav__sheet-nav") !== null;

describe("UioHeaderNav", () => {
  it("renders React's defaults: no padding, collapse at md, brand, nav, actions and the menu button", async () => {
    const { el, all } = await render(
      `<header uioHeaderNav [items]="v.items()">
        <a uioHeaderNavBrand href="/">Brand</a>
        <ng-template uioHeaderNavActions><a href="/signin" class="act">Sign in</a></ng-template>
      </header>`,
      { items: NAV },
    );
    const host = el("header");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-none block-header-nav block-header-nav--collapse-md",
    );
    expectHasClasses(host, blockHeaderNavStyles({ collapseBelow: "md", sticky: false }));
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(text(el(".block-header-nav__brand"))).toBe("Brand");
    const nav = el('nav[data-scope="navigation-menu"]');
    expect(nav.getAttribute("aria-label")).toBe("Main");
    // Two triggers, then two links alone.
    expect(all('[data-scope="navigation-menu"][data-part="trigger"]').map(text)).toEqual([
      "Product",
      "Resources",
    ]);
    const links = all('.block-header-nav__menu a[data-part="link"]');
    expect(links.map(text)).toEqual(expect.arrayContaining(["Pricing", "About"]));
    const pricing = links.find((a) => text(a) === "Pricing")!;
    expect(pricing.getAttribute("href")).toBe("#pricing");
    expect(pricing.getAttribute("aria-current")).toBe("page");
    expect(pricing.hasAttribute("data-block-link")).toBe(true);
    expect(el(".block-header-nav__content, [data-part='content']")!.className).toContain(
      "columns-2",
    );
    const actions = el(".block-header-nav__actions");
    expect(actions.classList).toContain("block-header-nav__actions--fold");
    expect(text(actions)).toBe("Sign in");
    const toggle = el(".block-header-nav__toggle button");
    expectHasClasses(toggle, "btn btn--ghost btn--md btn--icon-only");
    expect(toggle.getAttribute("aria-label")).toBe("Open navigation");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(sheetOpen(el)).toBe(false);
  });

  it("takes collapseBelow, sticky, tone, width and its labels", async () => {
    const { el, set } = await render(
      `<header uioHeaderNav [items]="v.items()" [collapseBelow]="v.collapse()" [sticky]="v.sticky()"
         tone="inverse" width="sm" navLabel="Site" menuLabel="Open the menu"></header>`,
      { items: NAV, collapse: "lg", sticky: true },
    );
    const host = el("header");
    expect(host.classList).toContain("block-header-nav--collapse-lg");
    expect(host.classList).toContain("block-header-nav--sticky");
    expect(host.getAttribute("data-tone")).toBe("inverse");
    expect(el(".block-section__inner").classList).toContain("block-container--sm");
    expect(el("nav").getAttribute("aria-label")).toBe("Site");
    expect(el(".block-header-nav__toggle button").getAttribute("aria-label")).toBe("Open the menu");
    await set("collapse", "md");
    await set("sticky", false);
    expect(host.classList).toContain("block-header-nav--collapse-md");
    expect(host.classList).not.toContain("block-header-nav--sticky");
  });

  it("renders no nav, menu button or sheet without items, and never folds the actions", async () => {
    const { el } = await render(
      `<header uioHeaderNav>
        <a uioHeaderNavBrand href="/">Brand</a>
        <ng-template uioHeaderNavActions><a href="/signin">Sign in</a></ng-template>
      </header>`,
    );
    expect(el("nav")).toBeNull();
    expect(el(".block-header-nav__toggle")).toBeNull();
    expect(el(".block-header-nav__actions").classList).not.toContain(
      "block-header-nav__actions--fold",
    );
  });

  it("opens the sheet from the menu button: groups as an accordion, links as buttons, actions at the foot", async () => {
    const { el, all, log, click } = await render(
      `<header uioHeaderNav [items]="v.items()" sheetTitle="Site menu" (openChange)="log.push($event)">
        <ng-template uioHeaderNavActions><a href="#signin" class="act">Sign in</a></ng-template>
      </header>`,
      { items: NAV },
    );
    await click(el(".block-header-nav__toggle button"));
    expect(log).toEqual([true]);
    expect(sheetOpen(el)).toBe(true);
    expect(el(".block-header-nav__toggle button").getAttribute("aria-expanded")).toBe("true");
    expect(
      text(el(".block-header-nav__sheet [data-part='title'], .block-header-nav__sheet h2")),
    ).toBe("Site menu");
    const sheetNav = el(".block-header-nav__sheet-nav");
    expect(sheetNav.getAttribute("aria-label")).toBe("Main");
    // One accordion of the two groups, then one list of the two links.
    expect(sheetNav.querySelectorAll('[data-scope="accordion"][data-part="root"]')).toHaveLength(1);
    expect(
      [...sheetNav.querySelectorAll('[data-scope="accordion"] [data-part="item-trigger"]')].map(
        text,
      ),
    ).toEqual(["Product", "Resources"]);
    const sheetLinks = all(".block-header-nav__sheet-link");
    expect(sheetLinks.map(text)).toEqual(
      expect.arrayContaining(["Reports", "Exports", "Guides", "Pricing", "About"]),
    );
    expectHasClasses(sheetLinks.find((a) => text(a) === "Pricing")!, "btn btn--ghost btn--lg");
    expect(text(el(".block-header-nav__sheet-actions"))).toBe("Sign in");
    // An accordion trigger leaves it open; following a link closes it.
    await click(sheetNav.querySelector<HTMLElement>('[data-part="item-trigger"]')!);
    expect(sheetOpen(el)).toBe(true);
    const about = all(".block-header-nav__sheet-link").find((a) => text(a) === "About")!;
    about.addEventListener("click", (event) => event.preventDefault());
    await click(about);
    expect(sheetOpen(el)).toBe(false);
    expect(log).toEqual([true, false]);
  });

  it("closes the sheet when an action that is a link is followed, and on Escape", async () => {
    const { el, click, settle } = await render(
      `<header uioHeaderNav [items]="v.items()" [defaultOpen]="true">
        <ng-template uioHeaderNavActions><a href="#signin" class="act">Sign in</a></ng-template>
      </header>`,
      { items: NAV },
    );
    expect(sheetOpen(el)).toBe(true);
    const act = el(".block-header-nav__sheet-actions .act");
    act.addEventListener("click", (event) => event.preventDefault());
    await click(act);
    expect(sheetOpen(el)).toBe(false);
    await click(el(".block-header-nav__toggle button"));
    expect(sheetOpen(el)).toBe(true);
    press(document.activeElement ?? document.body, "Escape");
    await settle();
    expect(sheetOpen(el)).toBe(false);
  });

  it("follows a bound [(open)]", async () => {
    const { el, v, set, click } = await render(
      `<header uioHeaderNav [items]="v.items()" [(open)]="v.open"></header>`,
      { items: NAV, open: true },
    );
    expect(sheetOpen(el)).toBe(true);
    await set("open", false);
    expect(sheetOpen(el)).toBe(false);
    await click(el(".block-header-nav__toggle button"));
    expect(v["open"]!()).toBe(true);
  });

  it("runs a link's onClick from the bar", async () => {
    const clicked: string[] = [];
    const { all, click } = await render(`<header uioHeaderNav [items]="v.items()"></header>`, {
      items: [{ label: "About", href: "#about", onClick: () => clicked.push("about") }],
    });
    const [about] = all('.block-header-nav__menu a[data-part="link"]');
    about!.addEventListener("click", (event) => event.preventDefault());
    await click(about!);
    expect(clicked).toEqual(["about"]);
  });

  it("renders bar links through ng-template[uioHeaderNavLink] and sheet links through uioBlockLink", async () => {
    const clicked: string[] = [];
    const { el, all, click } = await render(
      `<header uioHeaderNav [items]="v.items()">
        <ng-template uioHeaderNavLink let-link>
          <a uioHeaderNavMenuLink class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router-sheet" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </header>`,
      {
        items: [
          NAV[0],
          { label: "About", href: "about", current: true, onClick: () => clicked.push("about") },
        ],
      },
    );
    const bar = all(".block-header-nav__menu a.router");
    // A panel link's title is in its own span, beside the description.
    expect(bar.map((a) => text(a.querySelector(".navigation-menu__link-title") ?? a))).toEqual([
      "Reports",
      "Exports",
      "About",
    ]);
    // The library's link, with the link's own icon, description and current.
    const reports = bar[0]!;
    expect(reports.getAttribute("data-part")).toBe("link");
    expect(reports.hasAttribute("data-block-link")).toBe(true);
    expect(reports.querySelector(".navigation-menu__link-icon")).not.toBeNull();
    expect(text(reports.querySelector(".navigation-menu__link-description"))).toBe("Charts.");
    const about = bar[2]!;
    expect(about.getAttribute("href")).toBe("/app/about");
    expect(about.getAttribute("aria-current")).toBe("page");
    about.addEventListener("click", (event) => event.preventDefault());
    await click(about);
    expect(clicked).toEqual(["about"]);

    await click(el(".block-header-nav__toggle button"));
    const sheetLinks = all(".block-header-nav__sheet a.router-sheet");
    expect(sheetLinks.map(text)).toEqual(expect.arrayContaining(["About"]));
    expectHasClasses(
      sheetLinks.find((a) => text(a) === "About")!,
      "block-header-nav__sheet-link btn",
    );
  });
});

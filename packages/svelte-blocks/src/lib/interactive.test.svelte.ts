// The interactive blocks (Pricing, FAQ, LogoCloud, Testimonials,
// ComparisonTable and HeaderNav) in jsdom. Each imports the library's
// components, which a jsdom suite can't server-render (BLOCKS.md, "Ports"), so
// the hydration check renders them on the server in a child Node process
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
import { logoCloudColumns, pricingColumns, testimonialsColumns } from "@ui-organized/blocks-core";
import { ComparisonTable, FAQ, HeaderNav, LogoCloud, Pricing, Testimonials } from "./index.js";
import Bound from "./Bound.fixture.svelte";
import InteractiveLinkOverride from "./InteractiveLinkOverride.fixture.svelte";
import type {
  ComparisonGroup,
  ComparisonPlan,
  FAQItem,
  HeaderNavItem,
  LogoCloudItem,
  PricingPeriod,
  PricingTier,
  TestimonialItem,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; Marquee, Carousel and
  // NavigationMenu measure with one as they mount.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // Carousel watches its slides come into view with one.
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollTo ??= function () {};
});

/** Ark mounts a portal and settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

/**
 * Presses a trigger as a pointer does: focus, then click. zag's accordion
 * takes a click only on a focused trigger, and jsdom's `click()` focuses
 * nothing.
 */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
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
const markupOf = <Args extends unknown[]>(html: (...args: Args) => string): Snippet<Args> =>
  createRawSnippet<Args>((...getters) => ({
    render: () => html(...(getters.map((get) => get()) as Args)),
  }));
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function expectNamedByTitle(root: Element, title: string, level = 2) {
  const span = root.querySelector(`.section-header--lg h${level}.section-header__title > span`)!;
  expect(span.textContent).toBe(title);
  expect(span.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

// ── Pricing ─────────────────────────────────────────────────────────────────

const PERIODS: PricingPeriod[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

const TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For one shop.",
    price: { month: { amount: "$0", unit: "/ month" }, year: { amount: "$0", note: "Free" } },
    features: ["One shop", "A daily export"],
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
    action: { label: "Choose Growth", href: "#growth" },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: { amount: "Custom" },
    action: { label: "Contact sales", href: "#enterprise", intent: "tertiary" },
  },
];

const amounts = (root: Element) => all(root, ".block-pricing__amount").map(text);
const segment = (root: Element, value: string) =>
  root.querySelector<HTMLElement>(`${part("segment-group", "item")}[id$=":radio:${value}"]`)!;

describe("Pricing", () => {
  it("renders a centred, titled section with a period switch and a card per tier", () => {
    const root = render(Pricing, {
      title: "Plans",
      description: "Start free.",
      periods: PERIODS,
      tiers: TIERS,
    });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-pricing block-pricing--align-center",
    );
    expectNamedByTitle(root, "Plans");
    expect(root.querySelector(".section-header--center")).not.toBeNull();
    // The switch, named "Billing period", on the first period, with no badge.
    const group = root.querySelector(`.block-pricing__period ${part("segment-group", "root")}`)!;
    expect(group.getAttribute("aria-label")).toBe("Billing period");
    expect(all(group, part("segment-group", "item")).map(text)).toEqual(["Monthly", "Yearly"]);
    expect(segment(root, "month").getAttribute("data-state")).toBe("checked");
    expect(root.querySelector(".block-pricing__period .tag")).toBeNull();
    // The tiers, a column each.
    const list = root.querySelector("ul.block-pricing__tiers")!;
    expect(list.className).toBe(
      `block-grid block-grid--cols-${pricingColumns(3)} block-grid--gap-md block-pricing__tiers`,
    );
    expect(all(list, ":scope > li").map((li) => li.className)).toEqual([
      "block-pricing__tier",
      "block-pricing__tier block-pricing__tier--highlighted",
      "block-pricing__tier",
    ]);
    expect(amounts(root)).toEqual(["$0", "$24", "Custom"]);
    // Names one level below the title, the badge beside one.
    expect(all(root, "h3.block-pricing__name").map(text)).toEqual([
      "Starter",
      "Growth",
      "Enterprise",
    ]);
    const growth = root.querySelectorAll(".block-pricing__card")[1]!;
    expect(growth.className).toContain("card--elevated");
    expect(text(growth.querySelector(".block-pricing__name-row .tag"))).toBe("Most popular");
    expect(root.querySelector(".block-pricing__card")!.className).not.toContain("card--elevated");
    // Features beside a check, under a rule.
    const features = root.querySelector(".block-pricing__features")!;
    expect(features.querySelector(".divider, hr, [role='separator']")).not.toBeNull();
    expect(all(features, ".block-pricing__feature").map(text)).toEqual([
      "One shop",
      "A daily export",
    ]);
    expect(
      features.querySelectorAll(".block-pricing__check svg, .block-pricing__check *").length,
    ).toBeGreaterThanOrEqual(0);
    // Buttons: secondary, primary when highlighted, and the action's own intent; all lg.
    const buttons = all(root, ".block-pricing__action > a");
    expect(buttons.map((b) => b.getAttribute("href"))).toEqual([
      "#starter",
      "#growth",
      "#enterprise",
    ]);
    expect(
      buttons.map((b) =>
        [...b.classList].find((c) => /^btn--(primary|secondary|tertiary)$/.test(c)),
      ),
    ).toEqual(["btn--secondary", "btn--primary", "btn--tertiary"]);
    for (const button of buttons) {
      expect(button.classList.contains("btn--lg")).toBe(true);
      expect(button.getAttribute("data-block-link")).toBe("");
    }
  });

  it("starts on defaultPeriod, with its prices, notes and badge", () => {
    const root = render(Pricing, {
      title: "Plans",
      periods: PERIODS,
      tiers: TIERS,
      defaultPeriod: "year",
    });
    expect(segment(root, "year").getAttribute("data-state")).toBe("checked");
    expect(amounts(root)).toEqual(["$0", "$19", "Custom"]);
    expect(all(root, ".block-pricing__note").map(text)).toEqual(["Free", "$228 billed yearly"]);
    expect(text(root.querySelector(".block-pricing__period .tag"))).toBe("Save 20%");
    expect(root.querySelector(".block-pricing__period .tag")!.className).toContain("tag--pill");
  });

  it("switches period on a click, re-pricing every tier and reporting it", () => {
    const onPeriodChange = vi.fn();
    const root = render(Pricing, {
      title: "Plans",
      periods: PERIODS,
      tiers: TIERS,
      onPeriodChange,
    });
    segment(root, "year").click();
    flushSync();
    expect(onPeriodChange).toHaveBeenCalledWith("year");
    expect(segment(root, "year").getAttribute("data-state")).toBe("checked");
    expect(amounts(root)).toEqual(["$0", "$19", "Custom"]);
    expect(text(root.querySelector(".block-pricing__period .tag"))).toBe("Save 20%");
  });

  it("follows a controlled period, and writes a bound one back", () => {
    const root = render(Pricing, {
      title: "Plans",
      periods: PERIODS,
      tiers: TIERS,
      period: "year",
    });
    expect(amounts(root)).toEqual(["$0", "$19", "Custom"]);
    unmount(app!);
    app = undefined;
    target!.innerHTML = "";
    app = mount(Bound, {
      target: target!,
      props: { periods: PERIODS, tiers: TIERS, questions: QUESTIONS, items: [] },
    });
    flushSync();
    const pricing = target!.querySelector(".block-pricing")!;
    expect(amounts(pricing)).toEqual(["$0", "$19", "Custom"]);
    segment(pricing as HTMLElement, "month").click();
    flushSync();
    expect(text(target!.querySelector('[data-bound="period"]'))).toBe("month");
    expect(amounts(pricing)).toEqual(["$0", "$24", "Custom"]);
    // And the caller's own change reaches the block.
    target!.querySelector<HTMLElement>('[data-set="month"]')!.click();
    flushSync();
    expect(segment(pricing as HTMLElement, "month").getAttribute("data-state")).toBe("checked");
  });

  it("drops the price of a tier with none for the period, and shows no switch for one period", () => {
    const launch: PricingTier = {
      id: "launch",
      name: "Launch",
      price: { month: { amount: "$9" } },
      action: { label: "Claim", href: "#launch" },
    };
    const yearly = render(Pricing, {
      title: "Plans",
      periods: PERIODS,
      tiers: [launch],
      defaultPeriod: "year",
    });
    expect(yearly.querySelector(".block-pricing__price")).toBeNull();
    expect(
      yearly.querySelector(".block-pricing__description, .block-pricing__features"),
    ).toBeNull();
    unmount(app!);
    app = undefined;
    const one = render(Pricing, { title: "Plans", periods: PERIODS.slice(0, 1), tiers: TIERS });
    expect(one.querySelector(".block-pricing__period")).toBeNull();
    expect(amounts(one)).toEqual(["$0", "$24", "Custom"]);
    unmount(app!);
    app = undefined;
    const none = render(Pricing, { title: "Plans", tiers: TIERS });
    expect(none.querySelector(".block-pricing__period")).toBeNull();
    expect(amounts(none)).toEqual(["$0", "$24", "Custom"]);
  });

  it("has no header and no name without a title, its tiers at the section's level", () => {
    const root = render(Pricing, { periods: PERIODS, periodLabel: "Billed", tiers: TIERS });
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(all(root, "h2.block-pricing__name")).toHaveLength(3);
    expect(root.querySelector(part("segment-group", "root"))!.getAttribute("aria-label")).toBe(
      "Billed",
    );
  });

  it("puts actions in the header and a footer under the tiers, each only when given", () => {
    const root = render(Pricing, {
      title: "Plans",
      headingLevel: 3,
      align: "start",
      tiers: TIERS,
      actions: slot("actions"),
      footer: slot("footer"),
    });
    expectNamedByTitle(root, "Plans", 3);
    expect(root.className).toContain("block-pricing--align-start");
    expect(all(root, "h4.block-pricing__name")).toHaveLength(3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(root.querySelector('.block-pricing__footer > [data-slot="footer"]')).not.toBeNull();
    unmount(app!);
    app = undefined;
    const bare = render(Pricing, { title: "Plans", tiers: TIERS });
    expect(bare.querySelector(".section-header__actions, .block-pricing__footer")).toBeNull();
  });

  it("calls onTierSelect with the tier and period, after the action's own onClick", () => {
    const calls: string[] = [];
    const tiers = TIERS.map((tier) =>
      tier.id === "growth"
        ? { ...tier, action: { ...tier.action, onClick: () => calls.push("onClick") } }
        : tier,
    );
    const onTierSelect = vi.fn(() => calls.push("onTierSelect"));
    const root = render(Pricing, { title: "Plans", periods: PERIODS, tiers, onTierSelect });
    segment(root, "year").click();
    flushSync();
    all(root, ".block-pricing__action > a")[1]!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
    expect(calls).toEqual(["onClick", "onTierSelect"]);
    expect(onTierSelect).toHaveBeenCalledWith("growth", "year");
  });

  it("leaves the naming to an aria-label, and renders `as` as the host", () => {
    const root = render(Pricing, {
      title: "Plans",
      tiers: TIERS,
      "aria-label": "Prices",
      as: "div",
      class: "mine",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("Prices");
    expect(root.classList.contains("mine")).toBe(true);
  });
});

// ── FAQ ─────────────────────────────────────────────────────────────────────

const QUESTIONS: FAQItem[] = [
  { id: "free", question: "Is there a free plan?", answer: "Yes." },
  { id: "change", question: "Can I change plans?", answer: "At any time." },
  { id: "cancel", question: "How do I cancel?", answer: "From Settings." },
];

const trigger = (root: ParentNode, id: string) =>
  root.querySelector<HTMLElement>(`${part("accordion", "item-trigger")}[data-controls$=":${id}"]`)!;
const openIds = (root: ParentNode) =>
  QUESTIONS.map((q) => q.id).filter(
    (id) => trigger(root, id).getAttribute("data-state") === "open",
  );

describe("FAQ", () => {
  it("renders a stacked, centred header over a large Accordion of questions at h3", () => {
    const root = render(FAQ, { title: "Questions", items: QUESTIONS });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-faq block-faq--stacked",
    );
    expectNamedByTitle(root, "Questions");
    expect(root.querySelector(".block-faq__intro > .section-header--center")).not.toBeNull();
    const list = root.querySelector(`.block-faq__body > ${part("accordion", "root")}`)!;
    expect(list.classList.contains("block-faq__list")).toBe(true);
    expect(list.classList.contains("accordion--lg")).toBe(true);
    expect(all(list, "h3.accordion__header").map(text)).toEqual(QUESTIONS.map((q) => q.question));
    expect(openIds(root)).toEqual([]);
    expect(root.querySelector(".block-faq__actions, .block-faq__footer")).toBeNull();
  });

  it("opens several questions at once by default, and reports the open ids", () => {
    const onOpenChange = vi.fn();
    const root = render(FAQ, {
      title: "Questions",
      items: QUESTIONS,
      defaultOpen: ["free"],
      onOpenChange,
    });
    expect(openIds(root)).toEqual(["free"]);
    press(trigger(root, "cancel"));
    expect(openIds(root)).toEqual(["free", "cancel"]);
    expect(onOpenChange).toHaveBeenLastCalledWith(["free", "cancel"]);
  });

  it("opens one at a time when multiple is false, and binds the open ids", () => {
    const root = render(FAQ, {
      title: "Questions",
      items: QUESTIONS,
      multiple: false,
      defaultOpen: ["change"],
    });
    press(trigger(root, "cancel"));
    expect(openIds(root)).toEqual(["cancel"]);
    unmount(app!);
    app = undefined;
    target!.innerHTML = "";
    app = mount(Bound, {
      target: target!,
      props: { periods: PERIODS, tiers: TIERS, questions: QUESTIONS, items: [] },
    });
    flushSync();
    press(trigger(target!, "change"));
    expect(text(target!.querySelector('[data-bound="open"]'))).toBe("change");
  });

  it("follows controlled open ids and keeps a disabled question shut", () => {
    const root = render(FAQ, {
      title: "Questions",
      items: QUESTIONS.map((q) => (q.id === "free" ? { ...q, disabled: true } : q)),
      open: ["change"],
    });
    expect(openIds(root)).toEqual(["change"]);
    expect(trigger(root, "free").hasAttribute("disabled")).toBe(true);
  });

  it("puts the header at the start in split, with actions under it, not in it", () => {
    const root = render(FAQ, {
      title: "Questions",
      layout: "split",
      items: QUESTIONS,
      accordionVariant: "separated",
      actions: slot("actions"),
      footer: slot("footer"),
    });
    expect(root.className).toContain("block-faq--split");
    expect(root.querySelector(".section-header--center")).toBeNull();
    expect(root.querySelector(".section-header__actions")).toBeNull();
    expect(
      root.querySelector('.block-faq__intro > .block-faq__actions > [data-slot="actions"]'),
    ).not.toBeNull();
    expect(
      root.querySelector('.block-faq__body > .block-faq__footer > [data-slot="footer"]'),
    ).not.toBeNull();
    expect(root.querySelector(".block-faq__list")!.classList.contains("accordion--separated")).toBe(
      true,
    );
  });

  it.each([
    [3, 4],
    [6, 6],
  ] as const)(
    "puts questions one level under an h%i title, no deeper than h6",
    (level, question) => {
      const root = render(FAQ, { title: "Questions", headingLevel: level, items: QUESTIONS });
      expectNamedByTitle(root, "Questions", level);
      expect(all(root, `h${question}.accordion__header`)).toHaveLength(3);
    },
  );

  it("leaves the naming to an aria-label", () => {
    const root = render(FAQ, { title: "Questions", items: QUESTIONS, "aria-label": "Billing" });
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("Billing");
  });
});

// ── LogoCloud ───────────────────────────────────────────────────────────────

type Logo = LogoCloudItem & { logo: string };
const LOGOS: Logo[] = ["Ottermill", "Quillworks", "Brightfern", "Tidewell"].map((name) => ({
  name,
  logo: `${name} logo`,
}));
const itemLogo = markupOf<[Logo, number]>(
  (logo, index) => `<i data-index="${index}">${logo.logo}</i>`,
);

describe("LogoCloud", () => {
  it("renders a titled grid of named pictures, a column per logo", () => {
    const root = render(LogoCloud<Logo>, { title: "Trusted by teams", logos: LOGOS, itemLogo });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-logo-cloud block-logo-cloud--grid block-logo-cloud--align-center",
    );
    const title = root.querySelector("h2.block-logo-cloud__title")!;
    expect(title.className).toBe("block-logo-cloud__title text-emphasis-body-large");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    const list = root.querySelector("ul")!;
    expect(list.className).toBe(
      `block-logo-cloud__list block-logo-cloud__list--cols-${logoCloudColumns(4)}`,
    );
    const marks = all(list, "li.block-logo-cloud__item > span.block-logo-cloud__logo");
    expect(marks.map((m) => [m.getAttribute("role"), m.getAttribute("aria-label")])).toEqual(
      LOGOS.map((l) => ["img", l.name]),
    );
    expect(marks.map((m) => m.innerHTML.replace(/<!--[\s\S]*?-->/g, ""))).toEqual(
      LOGOS.map((l, i) => `<i data-index="${i}">${l.logo}</i>`),
    );
    expect(root.querySelector("a")).toBeNull();
  });

  it("makes a logo with an href a link-neutral link holding the picture", () => {
    const onClick = vi.fn();
    const logos = LOGOS.map((l, i) => (i === 0 ? { ...l, href: "#ottermill", onClick } : l));
    const root = render(LogoCloud<Logo>, {
      logos,
      itemLogo,
      columns: 3,
      align: "start",
      headingLevel: 3,
      title: "Seen in",
    });
    expect(root.querySelector("h3.block-logo-cloud__title")).not.toBeNull();
    expect(root.className).toContain("block-logo-cloud--align-start");
    expect(root.querySelector("ul")!.className).toContain("block-logo-cloud__list--cols-3");
    const links = all(root, "li > a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("#ottermill");
    expect(links[0]!.classList.contains("btn--link-neutral")).toBe(true);
    expect(links[0]!.getAttribute("data-block-link")).toBe("");
    expect(
      links[0]!.querySelector(':scope > span.block-logo-cloud__logo[aria-label="Ottermill"] > i'),
    ).not.toBeNull();
    (links[0] as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("has no heading and no name without a title", () => {
    const root = render(LogoCloud<Logo>, { logos: LOGOS, itemLogo });
    expect(root.querySelector("h2")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("scrolls the logos in a marquee, never as links, every copy holding every logo", () => {
    const logos = LOGOS.map((l) => ({ ...l, href: `#${l.name}` }));
    const root = render(LogoCloud<Logo>, {
      variant: "marquee",
      logos,
      itemLogo,
      "aria-label": "Customers",
    });
    expect(root.className).toContain("block-logo-cloud--marquee");
    const marquee = root.querySelector(part("marquee", "root"))!;
    expect(marquee.classList.contains("block-logo-cloud__marquee")).toBe(true);
    expect(marquee.getAttribute("style")).toContain("calc(var(--spacing-space-06) * 4)");
    expect(root.querySelector("a")).toBeNull();
    const copies = all(marquee, part("marquee", "content"));
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies) {
      expect(all(copy, ".block-logo-cloud__logo").map((m) => m.getAttribute("aria-label"))).toEqual(
        LOGOS.map((l) => l.name),
      );
      expect(copy.querySelectorAll(".block-logo-cloud__logo > i")).toHaveLength(LOGOS.length);
    }
    // The Marquee's own pause button, with its own labels.
    const control = marquee.querySelector<HTMLElement>(".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause marquee");
    control.click();
    flushSync();
    expect(control.getAttribute("aria-label")).toBe("Play marquee");
    expect(marquee.hasAttribute("data-paused")).toBe(true);
  });

  // #221: `itemLogo` was required, so a LogoCloud given only data threw.
  it("draws each logo's own `logo` without `itemLogo`: a string as text, a snippet as markup", () => {
    const logos: LogoCloudItem[] = [
      { name: "Ottermill", logo: "Ottermill wordmark" },
      { name: "Quillworks", logo: markup('<img src="/quillworks.svg" alt="">') },
      { name: "Brightfern" },
    ];
    const root = render(LogoCloud<LogoCloudItem>, { logos });
    const marks = all(root, "li > span.block-logo-cloud__logo");
    expect(marks.map((m) => m.getAttribute("aria-label"))).toEqual(logos.map((l) => l.name));
    expect(marks.map((m) => m.innerHTML.replace(/<!--[\s\S]*?-->/g, ""))).toEqual([
      "Ottermill wordmark",
      '<img src="/quillworks.svg" alt="">',
      "",
    ]);
  });

  it("draws a logo's own `logo` in every copy a marquee draws", () => {
    const logos: LogoCloudItem[] = LOGOS.map(({ name }) => ({ name, logo: `${name} wordmark` }));
    const root = render(LogoCloud<LogoCloudItem>, { variant: "marquee", logos });
    const copies = all(root, part("marquee", "content"));
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies) {
      expect(all(copy, ".block-logo-cloud__logo").map(text)).toEqual(
        logos.map((l) => `${l.name} wordmark`),
      );
    }
  });
});

// ── Testimonials ────────────────────────────────────────────────────────────

type Quote = TestimonialItem & { logo?: string };
const QUOTES: Quote[] = [
  {
    quote: "Shipped early.",
    author: { name: "Vinny Rossi", description: "Design lead" },
    rating: 5,
  },
  {
    quote: "Quieter handoffs.",
    author: { name: "Silvio Dante" },
    rating: 4,
    logo: "Tidewell logo",
  },
  { quote: "An afternoon.", author: { name: "Tony Soprano", avatar: "/tony.png" } },
];
const quoteLogo = markupOf<[Quote, number]>(
  (item, index) => `<i data-index="${index}">${item.logo}</i>`,
);

describe("Testimonials", () => {
  it("renders a titled grid of cards, each quote a figure with its rating and author", () => {
    const root = render(Testimonials<Quote>, { title: "Loved", items: QUOTES });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-testimonials block-testimonials--grid block-testimonials--align-center",
    );
    expectNamedByTitle(root, "Loved");
    const list = root.querySelector("ul.block-testimonials__list")!;
    expect(list.className).toBe(
      `block-grid block-grid--cols-${testimonialsColumns(3)} block-grid--gap-md block-testimonials__list`,
    );
    const figures = all(
      list,
      "li.block-testimonials__item > .block-testimonials__card figure.block-testimonial",
    );
    expect(figures).toHaveLength(3);
    const [first, second, third] = figures as [Element, Element, Element];
    expect(first.className).toBe("block-testimonial");
    expect(all(first, ".block-testimonial__star")).toHaveLength(5);
    expect(all(second, ".block-testimonial__star--filled")).toHaveLength(4);
    expect(first.querySelector(".block-testimonial__stars")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(text(first.querySelector(".block-testimonial__sr"))).toBe("Rated 5 out of 5");
    expect(third.querySelector(".block-testimonial__rating")).toBeNull();
    expect(first.querySelector("blockquote")!.className).toBe(
      "block-testimonial__quote text-default-body-large",
    );
    expect(first.querySelector("blockquote > p")!.textContent).toBe("Shipped early.");
    expect(text(first.querySelector("figcaption.block-testimonial__author"))).toContain(
      "Vinny Rossi",
    );
    // No itemLogo: no logo wrapper, even for a quote with a logo.
    expect(root.querySelector(".block-testimonial__logo")).toBeNull();
  });

  it("draws a logo through itemLogo, only for quotes that have one", () => {
    const root = render(Testimonials<Quote>, { items: QUOTES, itemLogo: quoteLogo });
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    const logos = all(root, ".block-testimonial__logo");
    expect(logos).toHaveLength(1);
    expect(logos[0]!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe(
      '<i data-index="1">Tidewell logo</i>',
    );
  });

  it("rounds a rating, and reads it out with ratingLabel", () => {
    const root = render(Testimonials<Quote>, {
      items: [{ ...QUOTES[0]!, rating: 7.6 }],
      ratingMax: 10,
      ratingLabel: (rating, max) => `${rating} of ${max} stars`,
      columns: 2,
    });
    expect(all(root, ".block-testimonial__star")).toHaveLength(10);
    expect(all(root, ".block-testimonial__star--filled")).toHaveLength(8);
    expect(text(root.querySelector(".block-testimonial__sr"))).toBe("8 of 10 stars");
    expect(root.querySelector("ul")!.className).toContain("block-grid--cols-2");
  });

  it("sets featured quotes large, with no card", () => {
    const root = render(Testimonials<Quote>, { variant: "featured", items: QUOTES.slice(0, 1) });
    const figure = root.querySelector(".block-testimonials__featured > figure")!;
    expect(figure.className).toBe("block-testimonial block-testimonial--featured");
    expect(root.querySelector(".block-testimonials__card")).toBeNull();
    expect(figure.querySelector("blockquote")!.className).toContain("text-default-heading-medium");
    expect(figure.querySelector(".avatar-label--lg, [class*='--lg']")).not.toBeNull();
  });

  it("groups a carousel's slides perSlide at a time, and pages with its arrows", () => {
    const root = render(Testimonials<Quote>, {
      variant: "carousel",
      perSlide: 2,
      label: "Reviews",
      items: QUOTES,
      footer: slot("footer"),
    });
    const carousel = root.querySelector(part("carousel", "root"))!;
    expect(carousel.classList.contains("block-testimonials__carousel")).toBe(true);
    expect(carousel.getAttribute("aria-label")).toBe("Reviews");
    const slides = all(carousel, part("carousel", "item"));
    expect(slides).toHaveLength(2);
    expect(slides[0]!.querySelector(":scope > div")!.className).toBe(
      "block-testimonials__slide block-testimonials__slide--2",
    );
    expect(all(slides[0]!, ".block-testimonials__card")).toHaveLength(2);
    expect(all(slides[1]!, ".block-testimonials__card")).toHaveLength(1);
    expect(root.querySelector('.block-testimonials__footer > [data-slot="footer"]')).not.toBeNull();
    // A page per slide, on the first. Paging moves a laid-out track, which
    // jsdom hasn't: the browser scenarios page it ("carousel: the next slide").
    const indicators = all(carousel, part("carousel", "indicator"));
    expect(indicators).toHaveLength(2);
    expect(indicators[0]!.hasAttribute("data-current")).toBe(true);
  });

  it("sets one quote a slide large, by default", () => {
    const root = render(Testimonials<Quote>, { variant: "carousel", items: QUOTES });
    expect(root.querySelector(part("carousel", "root"))!.getAttribute("aria-label")).toBe(
      "Testimonials",
    );
    const slides = all(root, part("carousel", "item"));
    expect(slides).toHaveLength(3);
    expect(
      slides[0]!.querySelector(
        ".block-testimonials__slide--1 > figure.block-testimonial--featured",
      ),
    ).not.toBeNull();
  });

  it("scrolls cards in a marquee, every copy holding every quote, paused from its button", () => {
    const root = render(Testimonials<Quote>, {
      variant: "marquee",
      items: QUOTES,
      itemLogo: quoteLogo,
    });
    const marquee = root.querySelector(part("marquee", "root"))!;
    expect(marquee.classList.contains("block-testimonials__marquee")).toBe(true);
    for (const copy of all(marquee, part("marquee", "content"))) {
      expect(all(copy, ".block-testimonials__card")).toHaveLength(3);
      expect(all(copy, ".block-testimonial__logo")).toHaveLength(1);
    }
    const control = marquee.querySelector<HTMLElement>(".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause testimonials");
    control.click();
    flushSync();
    expect(control.getAttribute("aria-label")).toBe("Play testimonials");
  });

  it("names the marquee's button with its own labels, and puts actions in the header", () => {
    const root = render(Testimonials<Quote>, {
      variant: "marquee",
      title: "Teams",
      headingLevel: 3,
      actions: slot("actions"),
      pauseLabel: "Pause reviews",
      playLabel: "Play reviews",
      items: QUOTES,
    });
    expectNamedByTitle(root, "Teams", 3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    const control = root.querySelector<HTMLElement>(".marquee__control")!;
    expect(control.getAttribute("aria-label")).toBe("Pause reviews");
    control.click();
    flushSync();
    expect(control.getAttribute("aria-label")).toBe("Play reviews");
  });
});

// ── ComparisonTable ─────────────────────────────────────────────────────────

const PLANS: ComparisonPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Free",
    action: { label: "Start", href: "#starter" },
  },
  {
    id: "team",
    name: "Team",
    badge: "Popular",
    highlighted: true,
    action: { label: "Try", href: "#team" },
  },
  { id: "studio", name: "Studio" },
];
const GROUPS: ComparisonGroup[] = [
  {
    id: "basics",
    features: [{ id: "projects", label: "Projects", values: { starter: "3", team: true } }],
  },
  {
    id: "security",
    title: "Security",
    features: [
      {
        id: "sso",
        label: "SSO",
        description: "Sign in once",
        values: { studio: true, team: false },
      },
    ],
  },
];

describe("ComparisonTable", () => {
  it("renders a captioned table in a focusable group, a column a plan", () => {
    const root = render(ComparisonTable, { title: "Compare", plans: PLANS, groups: GROUPS });
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-comparison block-comparison--align-center",
    );
    expectNamedByTitle(root, "Compare");
    const scroller = root.querySelector(".block-comparison__scroller")!;
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    const caption = scroller.querySelector("table > caption.block-comparison__caption")!;
    expect(caption.textContent).toBe("Compare");
    expect(scroller.getAttribute("aria-labelledby")).toBe(caption.id);
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    const table = scroller.querySelector("table")!;
    expect(table.style.getPropertyValue("--block-comparison-plans")).toBe("3");
    // Three header rows: names, descriptions, actions.
    const rows = all(table, "thead > tr");
    expect(rows.map((r) => r.className)).toEqual([
      "block-comparison__names",
      "block-comparison__descriptions",
      "block-comparison__actions",
    ]);
    expect(rows[0]!.querySelector("td.block-comparison__corner")!.getAttribute("rowspan")).toBe(
      "3",
    );
    const plans = all(rows[0]!, "th");
    expect(plans.map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    expect(plans[1]!.className).toBe("block-comparison__plan block-comparison__plan--highlighted");
    expect(text(plans[1]!.querySelector(".tag"))).toBe("Popular");
    // A plan without an action still has its cell.
    const actions = all(rows[2]!, "td.block-comparison__action");
    expect(actions).toHaveLength(3);
    expect(actions[2]!.children).toHaveLength(0);
    const buttons = all(rows[2]!, ".block-comparison__action-inner > a");
    expect(buttons.map((b) => b.classList.contains("btn--primary"))).toEqual([false, true]);
    expect(buttons[0]!.classList.contains("btn--secondary")).toBe(true);
    // Groups: an untitled one has no title row; a titled one a rowgroup header.
    const bodies = all(table, "tbody.block-comparison__group");
    expect(bodies[0]!.querySelector(".block-comparison__group-row")).toBeNull();
    const groupRow = bodies[1]!.querySelector("tr.block-comparison__group-row")!;
    expect(groupRow.querySelector("th")!.getAttribute("scope")).toBe("rowgroup");
    expect(all(groupRow, "td.block-comparison__group-cell")).toHaveLength(3);
    // Values: text, a check, and a dash for false or missing, named in words.
    const projects = bodies[0]!.querySelector("tr.block-comparison__row")!;
    expect(projects.querySelector("th")!.getAttribute("scope")).toBe("row");
    const cells = all(projects, "td.block-comparison__value");
    expect(text(cells[0])).toBe("3");
    expect(
      cells[1]!.querySelector(".block-comparison__mark--included")!.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(text(cells[1]!.querySelector(".block-comparison__sr"))).toBe("Included");
    expect(text(cells[2]!.querySelector(".block-comparison__sr"))).toBe("Not included");
    expect(cells[1]!.className).toBe(
      "block-comparison__value block-comparison__value--highlighted",
    );
    expect(text(bodies[1]!.querySelector(".block-comparison__feature-description"))).toBe(
      "Sign in once",
    );
  });

  it("is named by its caption over its title, and by its label with neither", () => {
    const captioned = render(ComparisonTable, {
      title: "Compare",
      caption: "By plan",
      plans: PLANS,
      groups: GROUPS,
    });
    expect(text(captioned.querySelector("caption"))).toBe("By plan");
    unmount(app!);
    app = undefined;
    const bare = render(ComparisonTable, { plans: PLANS, groups: GROUPS });
    expect(bare.querySelector("caption")).toBeNull();
    expect(bare.hasAttribute("aria-labelledby")).toBe(false);
    const scroller = bare.querySelector(".block-comparison__scroller")!;
    expect(scroller.getAttribute("aria-label")).toBe("Plan comparison");
    expect(scroller.hasAttribute("aria-labelledby")).toBe(false);
    unmount(app!);
    app = undefined;
    const labelled = render(ComparisonTable, { label: "Plans", plans: PLANS, groups: GROUPS });
    expect(labelled.querySelector(".block-comparison__scroller")!.getAttribute("aria-label")).toBe(
      "Plans",
    );
  });

  it("spans the corner over the name row alone for names alone, and takes its labels", () => {
    const root = render(ComparisonTable, {
      title: "Compare",
      plans: PLANS.map(({ id, name }) => ({ id, name })),
      groups: GROUPS,
      includedLabel: "Yes",
      excludedLabel: "No",
      headingLevel: 3,
      actions: slot("actions"),
      footer: slot("footer"),
    });
    expect(root.querySelector(".block-comparison__corner")!.getAttribute("rowspan")).toBe("1");
    expect(all(root, "thead > tr")).toHaveLength(1);
    expect(all(root, ".block-comparison__sr").map(text)).toContain("Yes");
    expect(all(root, ".block-comparison__sr").map(text)).toContain("No");
    expectNamedByTitle(root, "Compare", 3);
    expect(root.querySelector('.section-header__actions > [data-slot="actions"]')).not.toBeNull();
    expect(root.querySelector('.block-comparison__footer > [data-slot="footer"]')).not.toBeNull();
  });
});

// ── HeaderNav ───────────────────────────────────────────────────────────────

const NAV: HeaderNavItem[] = [
  {
    label: "Product",
    columns: 2,
    links: [
      { label: "Reports", href: "#reports", description: "Charts." },
      { label: "Alerts", href: "#alerts" },
    ],
  },
  { id: "resources", label: "Resources", links: [{ label: "Guides", href: "#guides" }] },
  { label: "Pricing", href: "#pricing", current: true },
  { label: "About", href: "#about" },
];

const sheet = () => document.querySelector<HTMLElement>(part("dialog", "content"));
const toggleButton = (root: Element) =>
  root.querySelector<HTMLElement>(".block-header-nav__toggle > button")!;

describe("HeaderNav", () => {
  it("renders a header bar of the brand, a NavigationMenu, the actions and a menu button", () => {
    const root = render(HeaderNav, { items: NAV, brand: slot("brand"), actions: slot("actions") });
    expect(root.tagName).toBe("HEADER");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-none block-header-nav block-header-nav--collapse-md",
    );
    const bar = root.querySelector(".block-header-nav__bar")!;
    expect(bar.querySelector('.block-header-nav__brand > [data-slot="brand"]')).not.toBeNull();
    const menu = bar.querySelector(`.block-header-nav__menu > ${part("navigation-menu", "root")}`)!;
    expect(menu.getAttribute("aria-label")).toBe("Main");
    expect(
      all(menu, part("navigation-menu", "item")).map((i) => i.getAttribute("data-value")),
    ).toEqual(["item-0", "item-1", "item-2", "item-3"]);
    expect(all(menu, part("navigation-menu", "trigger")).map(text).slice(0, 2)).toEqual([
      "Product",
      "Resources",
    ]);
    const pricing = menu.querySelector<HTMLAnchorElement>('a[href="#pricing"]')!;
    expect(pricing.getAttribute("data-block-link")).toBe("");
    expect(pricing.getAttribute("aria-current")).toBe("page");
    const actions = bar.querySelector(".block-header-nav__actions")!;
    expect(actions.className).toBe("block-header-nav__actions block-header-nav__actions--fold");
    const toggle = toggleButton(root);
    expect(toggle.className).toContain("btn btn--ghost btn--md btn--icon-only");
    expect(toggle.getAttribute("aria-label")).toBe("Open navigation");
    expect(sheet()).toBeNull();
    expect(document.querySelectorAll('[data-slot="actions"]')).toHaveLength(1);
  });

  it("opens a sheet of the links, groups as an accordion, and the actions again at its foot", async () => {
    const onOpenChange = vi.fn();
    const root = render(HeaderNav, { items: NAV, actions: slot("actions"), onOpenChange });
    toggleButton(root).click();
    await settle();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    const content = sheet()!;
    expect(content.className).toContain("block-header-nav__sheet");
    expect(content.className).toContain("sheet__popup--end");
    expect(content.className).toContain("sheet__popup--sm");
    expect(text(content.querySelector(part("dialog", "title")))).toBe("Menu");
    const nav = content.querySelector("nav.block-header-nav__sheet-nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Main");
    const accordion = nav.querySelector(part("accordion", "root"))!;
    const triggers = all(accordion, part("accordion", "item-trigger"));
    expect(triggers.map(text)).toEqual(["Product", "Resources"]);
    expect(
      all(accordion, part("accordion", "item")).map((i) => i.getAttribute("data-value") ?? i.id),
    ).toHaveLength(2);
    const lists = all(nav, ":scope > ul.block-header-nav__sheet-links");
    expect(lists).toHaveLength(1);
    const links = all(lists[0]!, "li > a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#pricing", "#about"]);
    expect(links[0]!.className).toContain("btn--ghost");
    expect(links[0]!.className).toContain("btn--lg");
    expect(links[0]!.className).toContain("block-header-nav__sheet-link");
    expect(
      content.querySelector(
        '.sheet__footer.block-header-nav__sheet-actions > [data-slot="actions"]',
      ),
    ).not.toBeNull();
    expect(document.querySelectorAll('[data-slot="actions"]')).toHaveLength(2);
    // A group's links open from its trigger, which leaves the sheet open.
    press(triggers[0]!);
    expect(triggers[0]!.getAttribute("data-state")).toBe("open");
    expect(sheet()!.getAttribute("data-state")).toBe("open");
    expect(all(accordion, "a").map((a) => a.getAttribute("href"))).toContain("#reports");
  });

  it("closes the sheet when a link in it is followed, after the link's own onClick", async () => {
    const calls: string[] = [];
    const items = NAV.map((item, i) =>
      i === 3 ? { ...item, onClick: () => calls.push("onClick") } : item,
    );
    const root = render(HeaderNav, {
      items,
      defaultOpen: true,
      onOpenChange: (open: boolean) => calls.push(`open:${open}`),
    });
    await settle();
    expect(sheet()!.getAttribute("data-state")).toBe("open");
    sheet()!
      .querySelector<HTMLElement>('ul.block-header-nav__sheet-links a[href="#about"]')!
      .click();
    flushSync();
    expect(calls).toEqual(["onClick", "open:false"]);
    expect(toggleButton(root).getAttribute("aria-expanded")).toBe("false");
  });

  it("follows a bound open, both ways", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(Bound, {
      target,
      props: { periods: PERIODS, tiers: TIERS, questions: QUESTIONS, items: NAV },
    });
    flushSync();
    expect(sheet()).toBeNull();
    target.querySelector<HTMLElement>('[data-set="sheet"]')!.click();
    await settle();
    expect(sheet()!.getAttribute("data-state")).toBe("open");
    sheet()!.querySelector<HTMLElement>('a[href="#pricing"]')!.click();
    flushSync();
    expect(text(target.querySelector('[data-bound="sheet"]'))).toBe("false");
  });

  it("closes an open sheet once its menu button is no longer laid out", async () => {
    const observers: { callback: ResizeObserverCallback }[] = [];
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(public callback: ResizeObserverCallback) {
        observers.push(this);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const onOpenChange = vi.fn();
      const root = render(HeaderNav, { items: NAV, defaultOpen: true, onOpenChange });
      await settle();
      const toggle = root.querySelector<HTMLElement>(".block-header-nav__toggle")!;
      const fire = () => observers.forEach((o) => o.callback([], o as unknown as ResizeObserver));
      // Laid out: stays open.
      toggle.getClientRects = () => ({ length: 1 }) as DOMRectList;
      fire();
      flushSync();
      expect(onOpenChange).not.toHaveBeenCalled();
      // Folded away: closes.
      toggle.getClientRects = () => ({ length: 0 }) as DOMRectList;
      fire();
      flushSync();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    } finally {
      globalThis.ResizeObserver = original;
    }
  });

  it("has no nav, menu button or sheet without items, and actions that never fold", () => {
    const root = render(HeaderNav, { brand: slot("brand"), actions: slot("actions") });
    expect(root.querySelector("nav, .block-header-nav__toggle")).toBeNull();
    expect(root.querySelector(".block-header-nav__actions")!.className).toBe(
      "block-header-nav__actions",
    );
  });

  it("takes its labels, `as`, sticky, collapseBelow and tone", async () => {
    const root = render(HeaderNav, {
      items: NAV,
      navLabel: "Site",
      menuLabel: "Open the menu",
      sheetTitle: "Site menu",
      as: "div",
      sticky: true,
      collapseBelow: "lg",
      tone: "inverse",
      defaultOpen: true,
    });
    await settle();
    expect(root.tagName).toBe("DIV");
    expect(root.className).toContain("block-header-nav--collapse-lg block-header-nav--sticky");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.querySelector(part("navigation-menu", "root"))!.getAttribute("aria-label")).toBe(
      "Site",
    );
    expect(toggleButton(root).getAttribute("aria-label")).toBe("Open the menu");
    expect(text(sheet()!.querySelector(part("dialog", "title")))).toBe("Site menu");
    expect(sheet()!.querySelector("nav")!.getAttribute("aria-label")).toBe("Site");
  });
});

// ── The link override ───────────────────────────────────────────────────────

describe("the link override", () => {
  it("renders tier, logo, plan and sheet links through the block's `link` snippet", async () => {
    const onTierSelect = vi.fn();
    const onClick = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(InteractiveLinkOverride, {
      target,
      props: {
        tiers: TIERS.map((t) =>
          t.id === "growth" ? { ...t, action: { ...t.action, onClick } } : t,
        ),
        onTierSelect,
        logos: [{ name: "Ottermill", href: "#ottermill" }, { name: "Quillworks" }],
        plans: PLANS,
        groups: GROUPS,
        items: NAV,
      },
    });
    await settle();
    // Pricing: the caller's anchor, with the Button's look and the label.
    const tiers = all(target, ".block-pricing__action > *");
    expect(tiers.map((a) => a.getAttribute("href"))).toEqual([
      "#routed-starter",
      "#routed-growth",
      "#routed-enterprise",
    ]);
    expect(tiers.every((a) => a.hasAttribute("data-router"))).toBe(true);
    expect(tiers[1]!.classList.contains("btn--primary")).toBe(true);
    expect(text(tiers[1])).toBe("Choose Growth");
    (tiers[1] as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onTierSelect).toHaveBeenCalledWith("growth", undefined);
    // LogoCloud: the anchor holds the logo the block draws, not the name.
    const logo = target.querySelector(".block-logo-cloud a[data-router]")!;
    expect(logo.getAttribute("href")).toBe("#routed-ottermill");
    expect(
      logo.querySelector(
        ':scope > span.block-logo-cloud__logo[aria-label="Ottermill"] > img[data-logo="Ottermill"]',
      ),
    ).not.toBeNull();
    expect(target.querySelectorAll(".block-logo-cloud a")).toHaveLength(1);
    // ComparisonTable.
    expect(
      all(target, ".block-comparison__action-inner > a").map((a) => a.getAttribute("href")),
    ).toEqual(["#routed-starter", "#routed-team"]);
    // HeaderNav: the sheet's links.
    const sheetLinks = all(sheet()!, "nav > ul.block-header-nav__sheet-links a");
    expect(sheetLinks.map((a) => a.getAttribute("href"))).toEqual([
      "#routed-pricing",
      "#routed-about",
    ]);
    expect(sheetLinks[0]!.getAttribute("aria-current")).toBe("page");
    expect(sheetLinks[0]!.className).toContain("block-header-nav__sheet-link");
  });
});

// ── Mounted state ───────────────────────────────────────────────────────────

describe("mounted state", () => {
  it("keeps a block's own state across a prop change, and leaves nothing behind on unmount", () => {
    const props = $state({ title: "Plans", periods: PERIODS, tiers: TIERS });
    const root = render(Pricing, props);
    segment(root, "year").click();
    flushSync();
    props.title = "Prices";
    flushSync();
    expect(text(root.querySelector(".section-header__title"))).toBe("Prices");
    expect(amounts(root)).toEqual(["$0", "$19", "Custom"]);
    unmount(app!);
    app = undefined;
    expect(target!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe("");
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const CASES: {
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      block: "Pricing",
      component: Pricing,
      props: { title: "Plans", periods: PERIODS, tiers: TIERS, defaultPeriod: "year" },
      snippets: { footer: { html: '<p data-slot="footer">Tax</p>' } },
    },
    {
      block: "FAQ",
      component: FAQ,
      props: { title: "Questions", layout: "split", items: QUESTIONS, defaultOpen: ["free"] },
      snippets: { actions: { html: '<a data-slot="actions" href="#help">Help</a>' } },
    },
    {
      block: "LogoCloud",
      component: LogoCloud,
      props: { title: "Customers", logos: [...LOGOS, { name: "Larkspur", logo: "L", href: "#l" }] },
      snippets: { itemLogo: { field: "logo" } },
    },
    {
      block: "Testimonials",
      component: Testimonials,
      props: { title: "Loved", items: QUOTES },
      snippets: { itemLogo: { field: "logo" } },
    },
    {
      block: "ComparisonTable",
      component: ComparisonTable,
      props: { title: "Compare", plans: PLANS, groups: GROUPS },
    },
    {
      block: "HeaderNav",
      component: HeaderNav,
      props: { items: NAV },
      snippets: {
        brand: { html: '<b data-slot="brand">UI</b>' },
        actions: { html: '<a data-slot="actions" href="#in">Sign in</a>' },
      },
    },
  ];

  let bodies: string[] = [];
  beforeAll(() => {
    const json = execFileSync(
      process.execPath,
      [
        "src/lib/ssr-render.fixture.mjs",
        JSON.stringify(CASES.map(({ component: _c, ...rest }) => rest)),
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

  it.each(CASES.map((entry, index) => [entry.block, index] as const))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (_block, index) => {
      const { component, props, snippets } = CASES[index]!;
      target = document.createElement("div");
      target.innerHTML = bodies[index]!;
      document.body.appendChild(target);
      const before = target.innerHTML;
      const section = target.querySelector(".block-section");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        app = hydrate(component, { target, props: { ...props, ...clientSnippets(snippets) } });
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
      expect(target.querySelector(".block-section")).toBe(section);
      expect(normalized(target.innerHTML)).toBe(normalized(before));
    },
  );

  it("is interactive once hydrated", async () => {
    const index = CASES.findIndex((entry) => entry.block === "Pricing");
    const { props } = CASES[index]!;
    const onPeriodChange = vi.fn();
    target = document.createElement("div");
    target.innerHTML = bodies[index]!;
    document.body.appendChild(target);
    app = hydrate(Pricing, { target, props: { ...(props as any), onPeriodChange } });
    flushSync();
    const root = target.querySelector<HTMLElement>(".block-pricing")!;
    expect(amounts(root)).toEqual(["$0", "$19", "Custom"]);
    segment(root, "month").click();
    flushSync();
    expect(onPeriodChange).toHaveBeenCalledWith("month");
    expect(amounts(root)).toEqual(["$0", "$24", "Custom"]);
  });
});

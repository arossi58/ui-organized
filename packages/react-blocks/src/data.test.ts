/**
 * blocks-core's data shapes are valid React props.
 *
 * Every port re-exports blocks-core's data shapes (`BlockLinkData`,
 * `BlockFeatureItemData`, `BlockPricingTierData`, `BlockHeaderNavItemData` and
 * the rest), and React widens their text to `ReactNode`. So data written for
 * any port has to be data React takes too. The typed declarations below fail
 * `tsc` (this package's `typecheck`) the moment a shape stops being assignable
 * to React's own type, and the renders show the same values reach the page.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  BlockActionData,
  BlockButtonIntent,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFeatureItemData,
  BlockFooterColumnData,
  BlockHeaderNavGroupData,
  BlockHeaderNavItemData,
  BlockLinkData,
  BlockLogoCloudItemData,
  BlockMetricItemData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockTestimonialItemData,
} from "@ui-organized/blocks-core";
import {
  registerIconSet,
  registerLibraryIcons,
  type ButtonProps,
  type NavigationMenuItemProps,
  type StatProps,
} from "@ui-organized/react";
import {
  ComparisonTable,
  FAQ,
  FeatureGrid,
  Footer,
  HeaderNav,
  LogoCloud,
  Metrics,
  Pricing,
  Testimonials,
} from "./index.js";
import type {
  BlockLink,
  ComparisonAction,
  ComparisonGroup,
  ComparisonPlan,
  FAQItem,
  FeatureItem,
  FooterColumn,
  HeaderNavItem,
  LogoCloudItem,
  MetricItem,
  PricingAction,
  PricingPeriod,
  PricingTier,
  TestimonialItem,
} from "./index.js";

// An icon registered by name, as an app's icon-library import does, so the
// feature's `icon: string` has something to resolve to.
registerIconSet({ library: "lucide", outline: {}, svgProps: () => ({}) });
registerLibraryIcons("lucide", {
  check: (props: Record<string, unknown>) =>
    createElement("svg", { ...props, "data-icon": "check" }),
});

const LINK: BlockLinkData = { id: "docs", label: "Docs", href: "/docs", current: true };

const FEATURE: BlockFeatureItemData = {
  id: "totals",
  title: "Live totals",
  description: "Updated as they happen.",
  icon: "check",
  action: { label: "How totals work", href: "/totals" },
  span: { columns: 2, rows: 2 },
};

const METRIC: BlockMetricItemData = {
  id: "teams",
  label: "Teams on board",
  value: "12,400",
  delta: "+18%",
  trend: "up",
  sentiment: "positive",
  trendLabel: "Up",
  description: "since last year",
};

const COLUMN: BlockFooterColumnData = { id: "product", title: "Product", links: [LINK] };

const ACTION: BlockActionData = { label: "Choose Growth", href: "/growth", intent: "tertiary" };

const PERIODS: BlockPricingPeriodData[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

const TIERS: BlockPricingTierData[] = [
  {
    id: "starter",
    name: "Starter",
    price: { amount: "$0" },
    features: ["One shop"],
    action: { label: "Start free", href: "/starter" },
  },
  {
    id: "growth",
    name: "Growth",
    description: "For a shop with a team behind it.",
    badge: "Most popular",
    highlighted: true,
    price: {
      month: { amount: "$24", unit: "/ month" },
      year: { amount: "$19", unit: "/ month", note: "$228 billed yearly" },
    },
    features: ["Five shops", "Hourly exports"],
    action: ACTION,
  },
];

const QUESTION: BlockFaqItemData = {
  id: "cancel",
  question: "How do I cancel?",
  answer: "From your settings.",
  disabled: true,
};

const LOGO: BlockLogoCloudItemData = { id: "otter", name: "Ottermill", href: "/ottermill" };

const QUOTE: BlockTestimonialItemData = {
  id: "vinny",
  quote: "We shipped a month early.",
  author: { name: "Vinny Rossi", description: "Design lead, Ottermill", avatar: "/vinny.png" },
  rating: 4,
};

const PLANS: BlockComparisonPlanData[] = [
  { id: "starter", name: "Starter", description: "Free", action: { label: "Start", href: "/s" } },
  { id: "team", name: "Team", badge: "Most popular", highlighted: true, action: ACTION },
];

const GROUPS: BlockComparisonGroupData[] = [
  {
    id: "security",
    title: "Security",
    features: [
      { id: "sso", label: "Single sign-on", values: { team: true, starter: false } },
      { id: "audit", label: "Audit log", description: "Who did what", values: { team: "1 year" } },
    ],
  },
];

const GROUP: BlockHeaderNavGroupData = {
  id: "product",
  label: "Product",
  columns: 2,
  links: [{ label: "Reports", href: "/reports", icon: "check", description: "Every metric." }],
};

const NAV: BlockHeaderNavItemData[] = [
  GROUP,
  { label: "Pricing", href: "/pricing", current: true },
];

// Each declaration compiles only while the blocks-core shape is assignable to
// React's type.
const link: BlockLink = LINK;
const feature: FeatureItem = FEATURE;
const metric: MetricItem = METRIC;
const column: FooterColumn = COLUMN;
const action: PricingAction & ComparisonAction = ACTION;
const periods: PricingPeriod[] = PERIODS;
const tiers: PricingTier[] = TIERS;
const question: FAQItem = QUESTION;
// The logo is markup, so it is the one field React's item adds.
const logo: LogoCloudItem = { ...LOGO, logo: createElement("img", { src: "/o.svg", alt: "" }) };
const quote: TestimonialItem = QUOTE;
const plans: ComparisonPlan[] = PLANS;
const groups: ComparisonGroup[] = GROUPS;
const nav: HeaderNavItem[] = NAV;

describe("blocks-core data shapes", () => {
  it("spell trend and sentiment as Stat does", () => {
    // Both directions: a value Stat gains, or one blocks-core gains, fails here.
    expectTypeOf<NonNullable<BlockMetricItemData["trend"]>>().toEqualTypeOf<
      NonNullable<StatProps["trend"]>
    >();
    expectTypeOf<NonNullable<BlockMetricItemData["sentiment"]>>().toEqualTypeOf<
      NonNullable<StatProps["sentiment"]>
    >();
  });

  it("spell an action's intent as Button does, and a group's columns as NavigationMenu does", () => {
    expectTypeOf<BlockButtonIntent>().toEqualTypeOf<NonNullable<ButtonProps["intent"]>>();
    expectTypeOf<NonNullable<BlockHeaderNavGroupData["columns"]>>().toEqualTypeOf<
      NonNullable<NavigationMenuItemProps["columns"]>
    >();
  });

  it("render as FeatureGrid items", () => {
    const html = renderToStaticMarkup(
      createElement(FeatureGrid, { title: "Features", variant: "bento", items: [feature] }),
    );
    expect(html).toContain("Live totals");
    expect(html).toContain('data-icon="check"');
    expect(html).toContain("block-feature--span-2");
    expect(html).toContain('href="/totals"');
  });

  it("render as Metrics items", () => {
    const html = renderToStaticMarkup(createElement(Metrics, { items: [metric] }));
    expect(html).toContain("12,400");
    expect(html).toContain("Up, ");
  });

  it("render as Footer columns and links", () => {
    const html = renderToStaticMarkup(
      createElement(Footer, { columns: [column], legalLinks: [link] }),
    );
    expect(html).toContain("Product");
    expect(html.match(/aria-current="page"/g)).toHaveLength(2);
  });

  it("render as Pricing tiers and periods", () => {
    const html = renderToStaticMarkup(
      createElement(Pricing, { title: "Plans", tiers, periods, defaultPeriod: "year" }),
    );
    expect(html).toContain("$19");
    expect(html).toContain("$228 billed yearly");
    expect(html).toContain("Save 20%");
    expect(html).toContain("Most popular");
    expect(html).toContain('href="/growth"');
    expect(html).toContain("btn--tertiary");
  });

  it("render as FAQ items", () => {
    const html = renderToStaticMarkup(createElement(FAQ, { title: "FAQ", items: [question] }));
    expect(html).toContain("How do I cancel?");
    expect(html).toContain("From your settings.");
    expect(html).toContain("data-disabled");
  });

  it("render as LogoCloud logos", () => {
    const html = renderToStaticMarkup(createElement(LogoCloud, { logos: [logo] }));
    expect(html).toContain('aria-label="Ottermill"');
    expect(html).toContain('href="/ottermill"');
  });

  it("render as Testimonials items", () => {
    const html = renderToStaticMarkup(createElement(Testimonials, { items: [quote] }));
    expect(html).toContain("We shipped a month early.");
    expect(html).toContain("Design lead, Ottermill");
    expect(html).toContain("Rated 4 out of 5");
    expect(html).toContain('src="/vinny.png"');
  });

  it("render as ComparisonTable plans and groups", () => {
    const html = renderToStaticMarkup(
      createElement(ComparisonTable, { title: "Compare", plans, groups }),
    );
    expect(html).toContain("Single sign-on");
    expect(html).toContain("1 year");
    expect(html).toContain("Not included");
    expect(html).toContain("block-comparison__plan--highlighted");
    expect(html).toContain("btn--tertiary");
  });

  it("render as HeaderNav items", () => {
    const html = renderToStaticMarkup(createElement(HeaderNav, { items: nav }));
    expect(html).toContain("Product");
    expect(html).toContain('href="/reports"');
    expect(html).toContain('aria-current="page"');
  });
});

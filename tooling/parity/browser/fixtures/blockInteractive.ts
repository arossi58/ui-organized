/**
 * The cases Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and
 * HeaderNav are compared in, shared by the SSR specs (`src/cases`) and the
 * browser scenarios. The same rules as `blockMarketing.ts`, whose top comment
 * defines them: this file imports types and nothing else, text is a string,
 * links are blocks-core's shapes with an `href`, `as` stands for React's
 * `render`, a block has one tone case at most, and rich content follows the
 * slot convention there.
 *
 * These blocks have state, so a case here is often where a browser scenario
 * starts rather than all it shows: the scenarios in `browser/scenarios/`
 * switch the period, open the questions, page the carousel, pause the
 * marquees and open HeaderNav's panel and sheet from these props.
 *
 * Callbacks (`onPeriodChange`, `onTierSelect`, `onOpenChange`, Testimonials'
 * `ratingLabel`) are not in these cases: a case is JSON, and each framework
 * spells a callback its own way, so the ports' unit tests cover them.
 */
import type {
  BlockAlign,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFaqLayout,
  BlockHeaderNavCollapse,
  BlockHeaderNavItemData,
  BlockLogoCloudColumns,
  BlockLogoCloudItemData,
  BlockLogoCloudVariant,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockTestimonialItemData,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

// ── Pricing ─────────────────────────────────────────────────────────────────

/** Slots: `actions` (beside the heading) and `footer`. */
export type PricingCaseProps = {
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  tiers: BlockPricingTierData[];
  periods?: BlockPricingPeriodData[];
  period?: string;
  defaultPeriod?: string;
  periodLabel?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

const PERIODS: BlockPricingPeriodData[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

/** A price per period, the same either way: the period switch changes only its note. */
const STARTER: BlockPricingTierData = {
  id: "starter",
  name: "Starter",
  description: "For a single shop getting going.",
  price: {
    month: { amount: "$0", unit: "/ month" },
    year: { amount: "$0", unit: "/ month", note: "Free for good" },
  },
  features: ["One shop", "Live totals", "A daily export"],
  action: { label: "Start free", href: "#starter" },
};

/** The highlighted tier, with a badge: an elevated card and a primary button. */
const GROWTH: BlockPricingTierData = {
  id: "growth",
  name: "Growth",
  description: "For a shop with a team behind it.",
  badge: "Most popular",
  highlighted: true,
  price: {
    month: { amount: "$24", unit: "/ month" },
    year: { amount: "$19", unit: "/ month", note: "$228 billed yearly" },
  },
  features: ["Five shops", "Hourly exports", "Alerts by email", "Read-only seats for finance"],
  action: { label: "Choose Growth", href: "#growth" },
};

const SCALE: BlockPricingTierData = {
  id: "scale",
  name: "Scale",
  description: "For several shops and the people who run them.",
  price: {
    month: { amount: "$80", unit: "/ month" },
    year: { amount: "$64", unit: "/ month", note: "$768 billed yearly" },
  },
  features: ["Unlimited shops", "Exports to your own bucket", "A year of audit log"],
  action: { label: "Talk to us", href: "#scale" },
};

/** One price for every period, and an action that names its own intent. */
const ENTERPRISE: BlockPricingTierData = {
  id: "enterprise",
  name: "Enterprise",
  description: "For a business with its own rules.",
  price: { amount: "Custom" },
  features: ["Single sign-on", "A named contact"],
  action: { label: "Contact sales", href: "#enterprise", intent: "tertiary" },
};

/** A monthly price alone, no description and no features: yearly, it shows no price at all. */
const LAUNCH: BlockPricingTierData = {
  id: "launch",
  name: "Launch offer",
  price: { month: { amount: "$9", unit: "/ month", note: "For the first three months" } },
  action: { label: "Claim the offer", href: "#launch" },
};

const TIERS = [STARTER, GROWTH, SCALE];

const PRICING_HEADING = {
  title: "A plan for every shop",
  description: "Start free, and move up when the shop does.",
};

export const PRICING_CASES: BlockCase<PricingCaseProps>[] = [
  // Monthly first: the first period is the default, and its badge-less segment
  // shows no Tag beside the switch.
  {
    name: "default",
    props: {
      ...PRICING_HEADING,
      periods: PERIODS,
      tiers: TIERS,
      slots: { footer: "Prices exclude tax. Cancel at any time." },
    },
  },
  // No periods: no switch, and each tier's one price.
  {
    name: "two plans, align/start",
    props: {
      align: "start",
      title: "Simple pricing",
      tiers: [
        {
          id: "free",
          name: "Free",
          price: { amount: "$0" },
          features: ["One shop", "A daily export"],
          action: { label: "Start free", href: "#free" },
        },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          price: { amount: "$24", unit: "/ month" },
          features: ["Five shops", "Hourly exports", "Alerts by email"],
          action: { label: "Choose Pro", href: "#pro" },
        },
      ],
    },
  },
  // pricingColumns(4): four columns.
  {
    name: "four plans",
    props: { title: "Plans", periods: PERIODS, tiers: [...TIERS, ENTERPRISE] },
  },
  // The yearly prices and notes, and the period's badge beside the switch.
  {
    name: "defaultPeriod/year",
    props: { ...PRICING_HEADING, periods: PERIODS, tiers: TIERS, defaultPeriod: "year" },
  },
  {
    name: "period/year, controlled",
    props: { title: "Plans", periods: PERIODS, tiers: TIERS, period: "year" },
  },
  // resolveTierPrice gives Launch nothing for "year", so its card has no price
  // block; it has no description or features either.
  {
    name: "a tier without the period's price",
    props: { title: "Plans", periods: PERIODS, tiers: [STARTER, LAUNCH], defaultPeriod: "year" },
  },
  // One period is no choice: no switch, but the record prices still read the
  // first period's entry.
  { name: "one period", props: { title: "Plans", periods: PERIODS.slice(0, 1), tiers: TIERS } },
  // No title: no SectionHeader, no `aria-labelledby`, and the tiers' names
  // take the section's own level (h2) rather than one below it.
  {
    name: "no title, periodLabel",
    props: { periods: PERIODS, periodLabel: "Billed", tiers: TIERS },
  },
  {
    name: "headingLevel/3, heading actions",
    props: {
      ...PRICING_HEADING,
      headingLevel: 3,
      tiers: TIERS,
      slots: { actions: "Compare every plan" },
    },
  },
  {
    name: "tone/inverse",
    props: { tone: "inverse", title: "Ready when you are", periods: PERIODS, tiers: TIERS },
  },
];

// ── FAQ ─────────────────────────────────────────────────────────────────────

/** Slots: `actions` (under the heading, in its column) and `footer`. */
export type FAQCaseProps = {
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: BlockFaqItemData[];
  layout?: BlockFaqLayout;
  multiple?: boolean;
  open?: string[];
  defaultOpen?: string[];
  accordionVariant?: "default" | "bordered" | "separated";
  tone?: BlockTone;
  /** Names the section, so it drops the `aria-labelledby` on its title. */
  "aria-label"?: string;
  slots?: ParitySlots;
};

const QUESTIONS: BlockFaqItemData[] = [
  {
    id: "free",
    question: "Is there a free plan?",
    answer: "Yes. The free plan covers one project and three people, with no time limit.",
  },
  {
    id: "change",
    question: "Can I change plans later?",
    answer: "At any time, from your settings. Moving up takes effect at once.",
  },
  {
    id: "cancel",
    question: "How do I cancel?",
    answer: "Open Settings, then Billing, and choose Cancel plan.",
  },
  {
    id: "data",
    question: "Where is my data kept?",
    answer: "In two data centres in the region you choose when you sign up.",
  },
  {
    id: "teams",
    question: "Do you offer a discount for larger teams?",
    answer: "From 50 people, yes. Write to us and we will put a quote together.",
  },
];

const FAQ_HEADING = {
  title: "Frequently asked questions",
  description: "Everything you need to know before you start.",
};

export const FAQ_CASES: BlockCase<FAQCaseProps>[] = [
  {
    name: "default",
    props: {
      ...FAQ_HEADING,
      items: QUESTIONS,
      defaultOpen: ["free"],
      slots: { footer: "Can't find what you're looking for? Write to us." },
    },
  },
  // The heading beside the questions, an action under it, and one answer open
  // at a time.
  {
    name: "layout/split",
    props: {
      layout: "split",
      title: "Questions, answered",
      description: "The things people ask before they sign up.",
      items: QUESTIONS,
      accordionVariant: "separated",
      multiple: false,
      defaultOpen: ["change"],
      slots: { actions: "Visit the help centre" },
    },
  },
  // Nothing open. FAQ's own default is `multiple`, so the browser scenarios
  // open two questions from here and both stay open.
  { name: "all closed", props: { title: "Before you start", items: QUESTIONS } },
  {
    name: "open, controlled",
    props: { title: "Before you start", items: QUESTIONS, open: ["cancel", "data"] },
  },
  {
    name: "a disabled question",
    props: {
      title: "Before you start",
      items: QUESTIONS.map((item) => (item.id === "data" ? { ...item, disabled: true } : item)),
    },
  },
  // Questions one level below the title: h4 under an h3.
  { name: "headingLevel/3", props: { ...FAQ_HEADING, headingLevel: 3, items: QUESTIONS } },
  // And never deeper than h6.
  {
    name: "headingLevel/6",
    props: { title: "Before you start", headingLevel: 6, items: QUESTIONS },
  },
  {
    name: "named by aria-label",
    props: { ...FAQ_HEADING, "aria-label": "Billing questions", items: QUESTIONS },
  },
  {
    name: "accordionVariant/bordered, tone/inverse",
    props: {
      tone: "inverse",
      title: "Before you start",
      items: QUESTIONS.slice(0, 3),
      accordionVariant: "bordered",
    },
  },
];

// ── LogoCloud ───────────────────────────────────────────────────────────────

/**
 * A logo with its picture: `logo` renders as the `item-logo` slot. React
 * requires it, so every logo here has one.
 */
export type ParityLogo = BlockLogoCloudItemData & { logo: string };

/** No block slots: the title is text. Item slot: `item-logo`. Fixture-only: `asData`. */
export type LogoCloudCaseProps = {
  title?: string;
  headingLevel?: HeadingLevel;
  logos: ParityLogo[];
  variant?: BlockLogoCloudVariant;
  align?: BlockAlign;
  columns?: BlockLogoCloudColumns;
  tone?: BlockTone;
  /** Names the section, so it drops the `aria-labelledby` on its title. */
  "aria-label"?: string;
  /**
   * Each `logo` as data, not a slot: React draws the string, and the other
   * libraries, given no `item-logo`, draw each logo's own (#221).
   */
  asData?: boolean;
};

const logo = (name: string): ParityLogo => ({ name, logo: `${name} logo` });

const LOGOS: ParityLogo[] = [
  "Ottermill",
  "Quillworks",
  "Brightfern",
  "Tidewell",
  "Larkspur",
  "Copperleaf",
].map(logo);

/** Each a link to its customer story. */
const LINKED: ParityLogo[] = [...LOGOS, logo("Hollowby"), logo("Wrenfield")].map((item) => ({
  ...item,
  href: `#${item.name.toLowerCase()}`,
}));

export const LOGO_CLOUD_CASES: BlockCase<LogoCloudCaseProps>[] = [
  // logoCloudColumns(6): six in a row.
  { name: "default", props: { title: "Trusted by 4,000 teams", logos: LOGOS } },
  // Eight: logoCloudColumns(8) gives four, two full rows. A logo with an href
  // is a link named by the logo.
  {
    name: "linked, tone/inverse",
    props: { tone: "inverse", title: "Read how they work", logos: LINKED },
  },
  // Seven: four columns, which leaves the fewest gaps.
  { name: "seven logos", props: { title: "Trusted by 4,000 teams", logos: LINKED.slice(0, 7) } },
  {
    name: "columns/3, align/start",
    props: { columns: 3, align: "start", title: "As seen in", logos: LOGOS },
  },
  // No title: no heading and no `aria-labelledby`.
  { name: "no title", props: { logos: LOGOS } },
  {
    name: "headingLevel/3",
    props: { headingLevel: 3, title: "Trusted by 4,000 teams", logos: LOGOS },
  },
  // The marquee's logos are never links, and how many copies it draws is
  // measured. Four logos are well short of the row, so it draws more copies,
  // and the browser scenarios wait for them before comparing.
  {
    name: "variant/marquee",
    props: { variant: "marquee", align: "start", title: "As seen in", logos: LOGOS.slice(0, 4) },
  },
  // Eight are well past it, so it draws two copies whatever the measurement
  // says, as Marquee.ts's "no auto fill" does, and nothing is waited for.
  {
    name: "variant/marquee, linked logos",
    props: { variant: "marquee", "aria-label": "Customers", logos: LINKED },
  },
  // Each library draws a logo's own `logo` when it has no `item-logo`.
  { name: "logo as data", props: { title: "Trusted by 4,000 teams", logos: LINKED, asData: true } },
  {
    name: "variant/marquee, logo as data",
    props: { variant: "marquee", "aria-label": "Customers", logos: LINKED, asData: true },
  },
];

// ── Testimonials ────────────────────────────────────────────────────────────

/** A quote with its company's mark: `logo` renders as the `item-logo` slot. */
export type ParityTestimonial = BlockTestimonialItemData & { logo?: string };

/** Slots: `actions` (beside the heading) and `footer`. Item slot: `item-logo`. */
export type TestimonialsCaseProps = {
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: ParityTestimonial[];
  variant?: BlockTestimonialsVariant;
  align?: BlockAlign;
  columns?: BlockTestimonialsColumns;
  perSlide?: 1 | 2 | 3;
  ratingMax?: number;
  label?: string;
  pauseLabel?: string;
  playLabel?: string;
  tone?: BlockTone;
  /** Names the section, so it drops the `aria-labelledby` on its title. */
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** Initials, not photos: an avatar's image is its own case (`ratingMax/10, avatars`). */
const QUOTES: ParityTestimonial[] = [
  {
    quote: "We shipped the redesign a month early, because nobody had to rebuild a button.",
    author: { name: "Vinny Rossi", description: "Design lead, Ottermill" },
    rating: 5,
  },
  {
    quote: "Our handoffs got quieter. Nobody asks which grey to use any more.",
    author: { name: "Silvio Dante", description: "Engineer, Tidewell" },
    rating: 5,
  },
  {
    quote: "Dark mode took an afternoon, and most of that was choosing the accent.",
    author: { name: "Tony Soprano", description: "Founder, Larkspur" },
    rating: 4,
  },
  {
    quote: "The docs answer the question before I have finished asking it.",
    author: { name: "Carmela Soprano", description: "Product manager, Quillworks" },
    rating: 5,
  },
  {
    quote: "Four apps, one set of tokens. A colour change lands everywhere at once.",
    author: { name: "Paulie Gualtieri", description: "Design systems, Brightfern" },
    rating: 5,
  },
  {
    quote: "The accessibility notes caught two mistakes in our own components.",
    author: { name: "Christopher Moltisanti", description: "Front-end lead, Copperleaf" },
    rating: 4,
  },
];

const QUOTES_HEADING = {
  title: "Loved by product teams",
  description: "What the people who build with it say.",
};

export const TESTIMONIALS_CASES: BlockCase<TestimonialsCaseProps>[] = [
  // Six: testimonialsColumns(6) gives three.
  { name: "default", props: { ...QUOTES_HEADING, items: QUOTES } },
  // Three slides of two cards each. The browser scenarios page through this one.
  {
    name: "variant/carousel, perSlide/2",
    props: {
      variant: "carousel",
      perSlide: 2,
      align: "start",
      title: "What teams say",
      label: "Customer reviews",
      items: QUOTES,
      slots: { footer: "Read every review" },
    },
  },
  // One quote a slide, set large as `featured` is, and the default label.
  {
    name: "variant/carousel",
    props: { variant: "carousel", title: "What teams say", items: QUOTES.slice(0, 3) },
  },
  // Three cards, narrower than the row, so the marquee measures and draws
  // more copies: the browser scenarios wait for them.
  {
    name: "variant/marquee, tone/inverse",
    props: {
      variant: "marquee",
      tone: "inverse",
      title: "Teams everywhere",
      items: QUOTES.slice(0, 3),
    },
  },
  // The pause button's own labels, and two cards.
  {
    name: "variant/marquee, labels",
    props: {
      variant: "marquee",
      title: "Teams everywhere",
      pauseLabel: "Pause reviews",
      playLabel: "Play reviews",
      items: QUOTES.slice(0, 2),
    },
  },
  // One quote, set large under its company's mark, with no card.
  {
    name: "variant/featured",
    props: {
      variant: "featured",
      "aria-label": "Testimonial",
      items: [{ ...QUOTES[3]!, logo: "Quillworks logo" }],
    },
  },
  // Four: two rows of two rather than three and one.
  { name: "four quotes", props: { title: "Loved by product teams", items: QUOTES.slice(0, 4) } },
  { name: "columns/2", props: { title: "Loved by product teams", columns: 2, items: QUOTES } },
  // Rounded to a whole star of ten, and read out as "Rated 8 out of 10". The
  // avatar's image is served by nothing, so it renders as a failed one does,
  // hidden beside the initials, at every moment (see scenarios/Avatar.ts).
  {
    name: "ratingMax/10, avatars",
    props: {
      title: "Loved by product teams",
      ratingMax: 10,
      items: QUOTES.slice(0, 2).map((item, index) => ({
        ...item,
        rating: index === 0 ? 7.6 : 10,
        author: { ...item.author, avatar: "/a.png" },
      })),
    },
  },
  // No heading, no ratings, and a mark above each quote in its card.
  {
    name: "no title, no ratings, logos",
    props: {
      items: QUOTES.slice(0, 3).map(({ rating: _rating, ...item }, index) => ({
        ...item,
        logo: ["Ottermill logo", "Tidewell logo", "Larkspur logo"][index],
      })),
    },
  },
  {
    name: "headingLevel/3, heading actions",
    props: {
      ...QUOTES_HEADING,
      headingLevel: 3,
      items: QUOTES.slice(0, 3),
      slots: { actions: "Read every review" },
    },
  },
];

// ── ComparisonTable ─────────────────────────────────────────────────────────

/** Slots: `actions` (beside the heading) and `footer`. */
export type ComparisonTableCaseProps = {
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  plans: BlockComparisonPlanData[];
  groups: BlockComparisonGroupData[];
  includedLabel?: string;
  excludedLabel?: string;
  caption?: string;
  label?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** A line and a button each; Team highlighted, with a badge. */
const PLANS: BlockComparisonPlanData[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Free for one person",
    action: { label: "Start free", href: "#starter" },
  },
  {
    id: "team",
    name: "Team",
    description: "$12 a seat a month",
    badge: "Most popular",
    highlighted: true,
    action: { label: "Try Team", href: "#team" },
  },
  {
    id: "studio",
    name: "Studio",
    description: "For many teams at once",
    action: { label: "Talk to us", href: "#studio" },
  },
];

/**
 * An untitled group first, then two titled ones. Values are text, `true`,
 * `false` and missing, which is a dash like `false`.
 */
const GROUPS: BlockComparisonGroupData[] = [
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
        label: "Shared libraries",
        description: "Components every project can use",
        values: { starter: false, team: true, studio: true },
      },
    ],
  },
  {
    id: "collaboration",
    title: "Collaboration",
    features: [
      { id: "comments", label: "Comments", values: { starter: true, team: true, studio: true } },
      {
        id: "guests",
        label: "Guest seats",
        description: "People outside the team who can view and comment",
        values: { starter: false, team: "5", studio: "Unlimited" },
      },
    ],
  },
  {
    id: "security",
    title: "Security",
    features: [
      { id: "sso", label: "Single sign-on", values: { studio: true } },
      { id: "audit", label: "Audit log", values: { team: "30 days", studio: "1 year" } },
    ],
  },
];

/** Four plans with names alone: one header row. */
const FOUR: BlockComparisonPlanData[] = [
  { id: "starter", name: "Starter" },
  { id: "team", name: "Team", highlighted: true, badge: "Most popular" },
  { id: "studio", name: "Studio" },
  { id: "campus", name: "Campus" },
];

const FOUR_GROUPS: BlockComparisonGroupData[] = GROUPS.map((group) => ({
  ...group,
  features: group.features.map((feature) => ({
    ...feature,
    values: { ...feature.values, campus: feature.values.studio ?? true },
  })),
}));

const COMPARISON_HEADING = {
  title: "Compare plans",
  description: "Every plan includes the full component library.",
};

export const COMPARISON_TABLE_CASES: BlockCase<ComparisonTableCaseProps>[] = [
  // Three header rows: names, descriptions and buttons. The title is the
  // table's caption and the scroller's name.
  { name: "default", props: { ...COMPARISON_HEADING, plans: PLANS, groups: GROUPS } },
  {
    name: "align/start, footer",
    props: {
      align: "start",
      title: "What each plan includes",
      plans: PLANS,
      groups: GROUPS,
      slots: { footer: "Questions about billing?" },
    },
  },
  {
    name: "names alone, four plans, tone/inverse",
    props: { tone: "inverse", title: "Every plan, side by side", plans: FOUR, groups: FOUR_GROUPS },
  },
  // One plan with a button: the action row still has a cell for every plan.
  {
    name: "one action",
    props: {
      title: "Compare plans",
      plans: PLANS.map(({ action, ...plan }) => (plan.id === "team" ? { ...plan, action } : plan)),
      groups: GROUPS,
    },
  },
  // A caption names the table instead of the title.
  {
    name: "caption",
    props: { ...COMPARISON_HEADING, caption: "Features by plan", plans: PLANS, groups: GROUPS },
  },
  // Neither title nor caption: no caption element, and the scroller is named
  // by the default label, "Plan comparison".
  { name: "no title or caption", props: { plans: FOUR, groups: FOUR_GROUPS } },
  { name: "label", props: { label: "Compare the plans", plans: FOUR, groups: FOUR_GROUPS } },
  {
    name: "includedLabel and excludedLabel",
    props: {
      title: "Compare plans",
      includedLabel: "Yes",
      excludedLabel: "No",
      plans: FOUR,
      groups: FOUR_GROUPS,
    },
  },
  // One untitled group is a plain list: no group row.
  {
    name: "one untitled group",
    props: { title: "Compare plans", plans: PLANS, groups: GROUPS.slice(0, 1) },
  },
  {
    name: "headingLevel/3, heading actions",
    props: {
      ...COMPARISON_HEADING,
      headingLevel: 3,
      plans: PLANS,
      groups: GROUPS,
      slots: { actions: "See every feature" },
    },
  },
];

// ── HeaderNav ───────────────────────────────────────────────────────────────

/**
 * Slots: `brand` and `actions`. `actions` renders twice, in the bar and at the
 * foot of the sheet, and the sheet's is in the document only while it is
 * open (see "Slot content" in `blockMarketing.ts`).
 */
export type HeaderNavCaseProps = {
  items?: BlockHeaderNavItemData[];
  collapseBelow?: BlockHeaderNavCollapse;
  sticky?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  navLabel?: string;
  menuLabel?: string;
  sheetTitle?: string;
  tone?: BlockTone;
  width?: BlockWidth;
  /** React's `render`: the host element's tag, `header` unless set. */
  as?: string;
  slots?: ParitySlots;
};

/**
 * Two groups, then two links, as the stories have them: the sheet makes the
 * groups one accordion and the links one list. Icons are `check` and `info`,
 * the names every framework's stub icon set registers.
 */
const NAV_ITEMS: BlockHeaderNavItemData[] = [
  {
    label: "Product",
    columns: 2,
    links: [
      { label: "Reports", href: "#reports", icon: "check", description: "Charts of every metric." },
      { label: "Alerts", href: "#alerts", icon: "info", description: "Hear about changes." },
      { label: "Access", href: "#access", description: "Decide who sees what." },
      { label: "Exports", href: "#exports" },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    links: [
      { label: "Guides", href: "#guides", description: "Step by step, from setup to launch." },
      { label: "Events", href: "#events" },
    ],
  },
  { label: "Pricing", href: "#pricing", current: true },
  { label: "About", href: "#about" },
];

const NAV_SLOTS = { brand: "UI Organized", actions: "Sign in, Get started" };

export const HEADER_NAV_CASES: BlockCase<HeaderNavCaseProps>[] = [
  { name: "default", props: { items: NAV_ITEMS, slots: NAV_SLOTS } },
  // A 40rem column, short of `md`: the links and actions fold behind the menu
  // button. The markup is the same as wide; the browser scenarios open the
  // sheet from here.
  { name: "width/sm", props: { width: "sm", items: NAV_ITEMS, slots: NAV_SLOTS } },
  {
    name: "collapseBelow/lg, sticky",
    props: { collapseBelow: "lg", sticky: true, items: NAV_ITEMS, slots: NAV_SLOTS },
  },
  // No groups: the sheet holds one list and no accordion.
  { name: "links only", props: { items: NAV_ITEMS.slice(2), slots: NAV_SLOTS } },
  // No items: no nav, no menu button, no sheet, and actions that never fold.
  { name: "brand and actions only", props: { slots: NAV_SLOTS } },
  {
    name: "navLabel, menuLabel and sheetTitle",
    props: {
      navLabel: "Site",
      menuLabel: "Open the menu",
      sheetTitle: "Site menu",
      items: NAV_ITEMS,
      slots: NAV_SLOTS,
    },
  },
  // Open at first, where the menu button shows: in the browser the sheet is
  // open from the mount. Wide, the block would close it at once (its button
  // has gone), so this case is narrow.
  {
    name: "defaultOpen, width/sm",
    props: { defaultOpen: true, width: "sm", items: NAV_ITEMS, slots: NAV_SLOTS },
  },
  {
    name: "as div",
    props: { as: "div", items: NAV_ITEMS.slice(2), slots: { brand: NAV_SLOTS.brand } },
  },
  { name: "tone/inverse", props: { tone: "inverse", items: NAV_ITEMS, slots: NAV_SLOTS } },
];

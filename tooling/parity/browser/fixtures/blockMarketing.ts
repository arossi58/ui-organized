/**
 * The cases SplitSection, Hero, FeatureGrid, Metrics, CallToAction, Prose and
 * Footer are compared in, shared by the SSR specs (`src/cases`) and the browser
 * scenarios. Playwright loads the scenarios without Vite, so this file imports
 * types and nothing else: no `.svelte` or `.vue` file, and no value from a
 * package. `blockInteractive.ts` holds the interactive blocks' cases (Pricing,
 * FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav) by the same
 * rules, and the slot convention below is the one definition for both.
 *
 * Text is passed as strings, and links as blocks-core's `BlockLinkData` with an
 * `href`. A router link (React's `render` and `renderLink`, and each port's own
 * spelling) is not in these cases: every framework overrides a link its own
 * way, so the ports' unit tests cover it. `as` stands for React's `render`, as
 * in `blockLayout.ts`. Tone and padding are Section's cases; a block has one
 * tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The four frameworks pass rich content four ways (a React node, a Svelte
 * snippet, a Vue slot, Angular content projection), so a case names the content
 * and every framework's fixture writes it the same way, through one helper of
 * its own:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text,
 *    such as `{ media: "Product screenshot", actions: "Get started" }`. A slot's
 *    name is the block's prop name in React. Each case type below lists the
 *    names its block has.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: no React prop, no snippet, no `<template #name>`, nothing
 *    projected. A block's "is there any media?" has to get the same answer in
 *    every framework.
 *  - The default slot (React's `children`) is named `children`.
 *  - A per-item rich field goes in the item as a string, such as a FeatureGrid
 *    item's `media: "Orders chart"`, and renders the same way with the name
 *    `item-<field>`: `<div class="parity-slot" data-slot="item-media">Orders chart</div>`.
 *    An item without the field gets nothing for it: React renders an item's
 *    media wrapper only when `item.media != null`, so a port's per-item slot
 *    (snippet, scoped slot, template) runs only for the items that have the
 *    field, and the items reach the block with the field still on them.
 *    The field is the item's own name for it, so LogoCloud's and
 *    Testimonials' `logo: "Quillworks logo"` is `item-logo`. A field React
 *    requires, as LogoCloud's `logo` is, is on every item, so its slot runs
 *    for every item. A field nested in an item (Testimonials' `author`) is
 *    data, never a slot: the avatar is an image URL.
 *  - A slot the block draws in more than one place renders the same element
 *    in each, once per place: HeaderNav's `actions` in the bar and again at
 *    the foot of its open sheet, and a marquee's per-item slots in every copy
 *    the marquee draws. A port fills each place from the one slot (Angular
 *    through an `ng-template`, since a repeated `ng-content` fills only the
 *    first), never by asking the caller twice.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * Prose is the one block whose content is markup rather than a slot, because
 * it styles only its direct children: see `PROSE_ARTICLE`.
 */
import type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFeatureItemData,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockLinkData,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTone,
} from "@ui-organized/blocks-core";

/** Slot name to text. See "Slot content" above. */
export type ParitySlots = Partial<Record<string, string>>;

/** One case, in `blockLayout.ts`'s `{ name, props }` shape. */
export type BlockCase<P> = { name: string; props: P };

/** A title's heading level, as every block's `headingLevel` takes it. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A case's props by name, for a scenario that reruns a case, such as under
 * rtl. Throws on a name no case has, so renaming a case can't quietly drop the
 * scenario built on it.
 */
export function propsOf<P>(cases: BlockCase<P>[], name: string): P {
  const found = cases.find((entry) => entry.name === name);
  if (!found) throw new Error(`blockMarketing: no case named "${name}"`);
  return found.props;
}

// ── SplitSection ────────────────────────────────────────────────────────────

/** Slots: `media` (in every case: React requires it), `actions`, `children`. */
export type SplitSectionCaseProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  mediaPosition?: BlockMediaPosition;
  align?: BlockAlign;
  tone?: BlockTone;
  /** Names the section, so it drops the `aria-labelledby` on its title. */
  "aria-label"?: string;
  slots: ParitySlots;
};

const SPLIT_TEXT = {
  eyebrow: "Analytics",
  title: "See every order as it happens",
  description: "Orders, refunds and payouts update live.",
};

const SPLIT_MEDIA = { media: "Product screenshot" };

export const SPLIT_SECTION_CASES: BlockCase<SplitSectionCaseProps>[] = [
  {
    name: "default",
    props: {
      ...SPLIT_TEXT,
      slots: { ...SPLIT_MEDIA, actions: "Start free trial", children: "What you get" },
    },
  },
  {
    name: "mediaPosition/start",
    props: {
      ...SPLIT_TEXT,
      mediaPosition: "start",
      slots: { ...SPLIT_MEDIA, actions: "Read the API docs" },
    },
  },
  { name: "mediaPosition/top", props: { ...SPLIT_TEXT, mediaPosition: "top", slots: SPLIT_MEDIA } },
  {
    name: "align/start",
    props: { ...SPLIT_TEXT, align: "start", slots: { ...SPLIT_MEDIA, actions: "Contact us" } },
  },
  { name: "title and media only", props: { title: SPLIT_TEXT.title, slots: SPLIT_MEDIA } },
  {
    name: "children without actions",
    props: { ...SPLIT_TEXT, slots: { ...SPLIT_MEDIA, children: "What you get" } },
  },
  { name: "headingLevel/3", props: { ...SPLIT_TEXT, headingLevel: 3, slots: SPLIT_MEDIA } },
  {
    name: "named by aria-label",
    props: { ...SPLIT_TEXT, "aria-label": "Order tracking", slots: SPLIT_MEDIA },
  },
  { name: "tone/inverse", props: { ...SPLIT_TEXT, tone: "inverse", slots: SPLIT_MEDIA } },
];

// ── Hero ────────────────────────────────────────────────────────────────────

/** Slots: `badge`, `actions`, `media`, `children`. */
export type HeroCaseProps = {
  title: string;
  description?: string;
  align?: BlockAlign;
  headingLevel?: HeadingLevel;
  padding?: BlockPadding;
  tone?: BlockTone;
  slots?: ParitySlots;
};

const HERO_TEXT = {
  title: "Every order, refund and payout in one place",
  description: "Live totals and a full history, with nothing to refresh.",
};

const HERO_SLOTS = {
  badge: "New: scheduled exports",
  actions: "Get started",
  media: "Product screenshot",
  children: "Trusted by 12,000 teams",
};

export const HERO_CASES: BlockCase<HeroCaseProps>[] = [
  { name: "default", props: { ...HERO_TEXT, slots: HERO_SLOTS } },
  {
    name: "align/start",
    props: {
      ...HERO_TEXT,
      align: "start",
      slots: { badge: HERO_SLOTS.badge, actions: HERO_SLOTS.actions, media: HERO_SLOTS.media },
    },
  },
  { name: "text only", props: { ...HERO_TEXT, slots: { actions: HERO_SLOTS.actions } } },
  { name: "title only", props: { title: HERO_TEXT.title } },
  {
    name: "headingLevel/2",
    props: { ...HERO_TEXT, headingLevel: 2, slots: { actions: HERO_SLOTS.actions } },
  },
  // Hero's own default is `lg`, so `md` is the case that shows it can be overridden.
  {
    name: "padding/md",
    props: { ...HERO_TEXT, padding: "md", slots: { media: HERO_SLOTS.media } },
  },
  {
    name: "tone/inverse",
    props: {
      ...HERO_TEXT,
      tone: "inverse",
      slots: {
        badge: HERO_SLOTS.badge,
        actions: HERO_SLOTS.actions,
        children: HERO_SLOTS.children,
      },
    },
  },
];

// ── FeatureGrid ─────────────────────────────────────────────────────────────

/** A feature with its rich field: `media` renders as the `item-media` slot. */
export type ParityFeatureItem = BlockFeatureItemData & { media?: string };

/** Slots: `actions` (beside the heading) and `footer`. Item slot: `item-media`. */
export type FeatureGridCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: ParityFeatureItem[];
  columns?: 2 | 3 | 4;
  variant?: BlockFeatureVariant;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

// Icons are `check` and `info`: the names every framework's stub icon set
// registers (`src/fixtures/*Icons.ts*`, `browser/fixtures/angular/icons.ts`).
const TOTALS: ParityFeatureItem = {
  title: "Live totals",
  description: "Orders and payouts update as they happen.",
  icon: "check",
  action: { label: "How totals work", href: "#totals" },
};

const EXPORTS: ParityFeatureItem = {
  title: "Scheduled exports",
  description: "A CSV in your inbox every morning.",
  icon: "info",
  action: { label: "Set up an export", href: "#exports" },
};

const ALERTS: ParityFeatureItem = {
  title: "Alerts",
  description: "A message when a payout fails.",
  icon: "check",
};

const ROLES: ParityFeatureItem = {
  title: "Roles",
  description: "Read-only seats for finance.",
  icon: "info",
};

/** Two with an action link and one without. */
const FEATURES: ParityFeatureItem[] = [TOTALS, EXPORTS, ALERTS];

/** Spans and media, mixed with plain icon items, the way the Bento story mixes them. */
const BENTO: ParityFeatureItem[] = [
  {
    title: "Live totals",
    description: "Orders update as they happen.",
    media: "Orders chart",
    span: { columns: 2 },
  },
  {
    title: "Alerts",
    description: "A message when a payout fails.",
    media: "Alert chart",
    span: { rows: 2 },
  },
  { title: "Scheduled exports", description: "A CSV every morning.", icon: "check" },
  ROLES,
  {
    title: "Reports",
    description: "Revenue by month.",
    media: "Revenue chart",
    span: { columns: 3 },
  },
];

const FEATURE_HEADING = {
  eyebrow: "Features",
  title: "Everything you need to run the shop",
  description: "The numbers, the exports and the alerts, in one place.",
};

export const FEATURE_GRID_CASES: BlockCase<FeatureGridCaseProps>[] = [
  { name: "default", props: { ...FEATURE_HEADING, items: FEATURES } },
  {
    name: "variant/cards",
    props: {
      variant: "cards",
      title: "Built for the whole team",
      items: FEATURES,
      slots: { footer: "See every feature" },
    },
  },
  {
    name: "variant/bento",
    props: { variant: "bento", eyebrow: "Analytics", title: "See the whole shop", items: BENTO },
  },
  // Two columns clamp every span to 2: Reports' 3 included.
  {
    name: "variant/bento, columns/2",
    props: { variant: "bento", columns: 2, title: "See the whole shop", items: BENTO },
  },
  {
    // Per-item media on the plain variant, which has no Card around it.
    name: "columns/2, heading actions, item media",
    props: {
      columns: 2,
      title: "Built for the whole team",
      slots: { actions: "See all features" },
      items: [{ ...TOTALS, media: "Orders chart" }, ALERTS],
    },
  },
  {
    name: "columns/4, align/center",
    props: {
      columns: 4,
      align: "center",
      title: "Why teams switch",
      items: [...FEATURES, ROLES].map(({ action: _action, ...item }) => item),
    },
  },
  // No title: no SectionHeader, no `aria-labelledby`, and the items' headings
  // take the section's own level (h2) rather than one below it.
  { name: "no title", props: { items: FEATURES } },
  { name: "headingLevel/3", props: { ...FEATURE_HEADING, headingLevel: 3, items: FEATURES } },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "cards", title: "Ready when you are", items: FEATURES },
  },
];

// ── Metrics ─────────────────────────────────────────────────────────────────

/** Slots: `actions` (beside the heading) and `footer`. */
export type MetricsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: BlockMetricItemData[];
  columns?: 2 | 3 | 4;
  variant?: BlockMetricsVariant;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** A delta that went up, none, one where down is good news, and a flat one with its own label. */
const METRICS: BlockMetricItemData[] = [
  {
    label: "Teams on board",
    value: "12,400",
    delta: "+18%",
    trend: "up",
    description: "since last year",
  },
  { label: "Uptime", value: "99.98%", description: "over the last 90 days" },
  {
    label: "Median reply",
    value: "4 min",
    delta: "-2 min",
    trend: "down",
    sentiment: "positive",
    description: "vs last quarter",
  },
  { label: "Countries", value: "140", delta: "0", trend: "flat", trendLabel: "Unchanged" },
];

const HEADLINES: BlockMetricItemData[] = [
  { label: "Teams on board", value: "12,400" },
  { label: "Uptime", value: "99.98%" },
  { label: "Countries", value: "140" },
];

export const METRICS_CASES: BlockCase<MetricsCaseProps>[] = [
  // Four items and no `columns`: metricsColumns(4) gives four.
  {
    name: "default",
    props: {
      eyebrow: "By the numbers",
      title: "Built to keep up",
      description: "What the last year looked like.",
      items: METRICS,
    },
  },
  {
    name: "variant/cards, headingLevel/3",
    props: {
      variant: "cards",
      headingLevel: 3,
      title: "This quarter",
      items: METRICS.slice(0, 3),
      slots: { footer: "See the status page" },
    },
  },
  { name: "columns/2", props: { columns: 2, title: "Built to keep up", items: METRICS } },
  // Three items: metricsColumns(3) gives three.
  {
    name: "headlines, align/center",
    props: {
      align: "center",
      title: "Trusted around the world",
      items: HEADLINES,
      slots: { actions: "See customers" },
    },
  },
  // One item: metricsColumns(1) clamps up to two.
  { name: "one item", props: { title: "Uptime", items: METRICS.slice(1, 2) } },
  { name: "no title", props: { items: METRICS } },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "cards", title: "This quarter", items: METRICS },
  },
];

// ── CallToAction ────────────────────────────────────────────────────────────

/** Slots: `actions`, `form`, `media`. */
export type CallToActionCaseProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  align?: BlockAlign;
  variant?: BlockCallToActionVariant;
  tone?: BlockTone;
  slots?: ParitySlots;
};

const CTA_TEXT = {
  eyebrow: "Get started",
  title: "Start building today",
  description: "Free for your first project, with no card to enter.",
};

export const CALL_TO_ACTION_CASES: BlockCase<CallToActionCaseProps>[] = [
  { name: "default", props: { ...CTA_TEXT, slots: { actions: "Start for free" } } },
  {
    name: "variant/card, align/start",
    props: {
      variant: "card",
      align: "start",
      title: "Questions before you start?",
      description: "Book half an hour with the team.",
      slots: { actions: "Book a call" },
    },
  },
  {
    name: "align/start, form",
    props: {
      align: "start",
      title: "Notes, once a month",
      description: "Release notes and a guide or two.",
      slots: { form: "Newsletter form" },
    },
  },
  {
    name: "form and actions",
    props: { ...CTA_TEXT, slots: { form: "Newsletter form", actions: "Start for free" } },
  },
  {
    name: "variant/card, media",
    props: {
      ...CTA_TEXT,
      variant: "card",
      slots: { actions: "Start for free", media: "Product screenshot" },
    },
  },
  // Neither form nor actions: no aside at all.
  { name: "title only", props: { title: CTA_TEXT.title } },
  {
    name: "headingLevel/3",
    props: { ...CTA_TEXT, headingLevel: 3, slots: { actions: "Start for free" } },
  },
  {
    name: "tone/inverse",
    props: { ...CTA_TEXT, tone: "inverse", slots: { actions: "Start for free" } },
  },
];

// ── Prose ───────────────────────────────────────────────────────────────────

/** No slots: Prose's content is `PROSE_ARTICLE` in every case. */
export type ProseCaseProps = {
  size?: BlockProseSize;
  /** React's `render`: the host element's tag. */
  as?: string;
  className?: string;
};

/**
 * Prose's children in every case: a short article, written out as elements in
 * every framework, because Prose styles only its direct children and a slot
 * wrapper would hide them. Exactly this markup, in this order, with no wrapper:
 *
 * ```html
 * <h2>{heading}</h2>
 * <p>{body} <a href="{link.href}">{link.label}</a></p>
 * <ul><li>{items[0]}</li><li>{items[1]}</li></ul>
 * <blockquote><p>{quote}</p></blockquote>
 * ```
 */
export const PROSE_ARTICLE: {
  heading: string;
  body: string;
  link: BlockLinkData & { href: string };
  items: string[];
  quote: string;
} = {
  heading: "What to lead with",
  body: "Start with the change a reader will notice first, and link to",
  link: { label: "the upgrade guide", href: "#guide" },
  items: ["What changed, in the words a reader would use.", "Who it affects."],
  quote: "Write the note you would want to read on the morning you update.",
};

export const PROSE_CASES: BlockCase<ProseCaseProps>[] = [
  { name: "default", props: {} },
  { name: "size/lg", props: { size: "lg" } },
  { name: "as article", props: { as: "article", size: "lg" } },
  { name: "custom class", props: { className: "mine" } },
];

// ── Footer ──────────────────────────────────────────────────────────────────

/** Slots: `brand`, `newsletter`, `social`. `tagline` and `legal` are text. */
export type FooterCaseProps = {
  variant?: BlockFooterVariant;
  tagline?: string;
  columns?: BlockFooterColumnData[];
  links?: BlockLinkData[];
  legal?: string;
  legalLinks?: BlockLinkData[];
  navLabel?: string;
  headingLevel?: HeadingLevel;
  tone?: BlockTone;
  padding?: BlockPadding;
  /** React's `render`: the host element's tag, `footer` unless set. */
  as?: string;
  slots?: ParitySlots;
};

const COLUMNS: BlockFooterColumnData[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "#docs", current: true },
      { label: "Status", href: "#status" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#about" },
      { label: "Contact", href: "#contact" },
    ],
  },
];

const LINKS: BlockLinkData[] = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing", current: true },
  { label: "Documentation", href: "#docs" },
];

const LEGAL_LINKS: BlockLinkData[] = [
  { label: "Privacy", href: "#privacy" },
  { label: "Terms", href: "#terms" },
];

const LEGAL = "© 2026 UI Organized";
const BRAND = { brand: "UI Organized" };

export const FOOTER_CASES: BlockCase<FooterCaseProps>[] = [
  // No `variant`: `columns` makes it the columns variant.
  {
    name: "columns",
    props: {
      tagline: "Plans, budgets and reports for small teams.",
      columns: COLUMNS,
      legal: LEGAL,
      legalLinks: LEGAL_LINKS,
      slots: { ...BRAND, newsletter: "Newsletter form", social: "Social links" },
    },
  },
  // No `variant` and no `columns`: simple.
  {
    name: "simple",
    props: { padding: "sm", links: LINKS, legal: LEGAL, legalLinks: LEGAL_LINKS, slots: BRAND },
  },
  // Inline drops the tagline and the newsletter.
  {
    name: "inline",
    props: {
      variant: "inline",
      padding: "sm",
      tagline: "Plans, budgets and reports for small teams.",
      links: LINKS,
      legal: LEGAL,
      legalLinks: LEGAL_LINKS,
      slots: { ...BRAND, newsletter: "Newsletter form", social: "Social links" },
    },
  },
  // An explicit variant beats the one `columns` implies.
  { name: "simple despite columns", props: { variant: "simple", columns: COLUMNS, links: LINKS } },
  // The top row alone: no nav, no legal row.
  {
    name: "brand and tagline only",
    props: { tagline: "Plans, budgets and reports for small teams.", slots: BRAND },
  },
  // The legal row alone: no top row.
  { name: "legal only", props: { legal: LEGAL, legalLinks: LEGAL_LINKS } },
  {
    name: "navLabel and headingLevel",
    props: { navLabel: "Site", headingLevel: 3, columns: COLUMNS, slots: BRAND },
  },
  { name: "as div", props: { as: "div", links: LINKS, legal: LEGAL } },
  {
    name: "tone/inverse",
    props: { tone: "inverse", columns: COLUMNS, legal: LEGAL, slots: BRAND },
  },
];

/*
 * The data the blocks' lists are made of, and the contexts their templates
 * get. The shapes are blocks-core's, with every text field a `string`; each one
 * here adds only what Angular passes another way (BLOCKS.md, "Ports"): a
 * link's `onClick`, and the field an item template reads, such as a feature's
 * `media` or a logo's `logo`.
 */
import type {
  BlockActionData,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFeatureItemData,
  BlockFooterColumnData,
  BlockHeaderNavGroupData,
  BlockHeaderNavLinkData,
  BlockLinkData,
  BlockLogoCloudItemData,
  BlockMetricItemData,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
} from "@ui-organized/blocks-core";

export type {
  BlockActionData,
  BlockButtonIntent,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockHeaderNavGroupData,
  BlockHeaderNavItemData,
  BlockHeaderNavLinkData,
  BlockLogoCloudItemData,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
} from "@ui-organized/blocks-core";

export type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeaderNavCollapse,
  BlockLinkData,
  BlockLogoCloudColumns,
  BlockLogoCloudVariant,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

/** A title's heading level. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router: give the block an `ng-template[uioBlockLink]` to
 * render its links as router links (`UioBlockLink`), and wire tracking through
 * `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Runs on click, before any handler the link's element has of its own (a
   * `routerLink`'s navigation, or the caller's `(click)`).
   */
  onClick?: (event: MouseEvent) => void;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "action"> {
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
  /**
   * What the item's media shows, for the grid's
   * `ng-template[uioFeatureGridItemMedia]` to draw above the text: an image's
   * address, a chart's data, or anything else the template reads. Edge to edge
   * in `cards` and `bento`. An item without it gets no media, and neither does
   * any item while the grid has no template.
   */
  media?: unknown;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends Omit<BlockFooterColumnData, "links"> {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

/** What an `ng-template[uioBlockLink]` gets: the link, as `let-link`. */
export interface BlockLinkContext {
  $implicit: BlockLink;
}

/**
 * What an `ng-template[uioFeatureGridItemMedia]` gets: the item, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface FeatureGridItemContext {
  $implicit: FeatureItem;
  index: number;
}

// ── Pricing ─────────────────────────────────────────────────────────────────

/**
 * A price as you want it shown. The block does no currency maths: format the
 * amount yourself, with `Intl.NumberFormat` or your billing system's strings.
 */
export type PricingPrice = BlockPriceData;

/** A billing period the visitor can switch to, such as monthly or yearly. */
export type PricingPeriod = BlockPricingPeriodData;

/** The button at a tier's foot: a link, drawn as a Button of its own `intent`. */
export interface PricingAction extends BlockActionData {
  /**
   * Runs on click, before any handler the link's element has of its own, and
   * before the block's `tierSelect`.
   */
  onClick?: (event: MouseEvent) => void;
}

/** One plan. */
export interface PricingTier extends Omit<BlockPricingTierData, "action"> {
  /** The tier's button. Its intent defaults to `primary` when highlighted and `secondary` otherwise. */
  action: PricingAction;
}

/** What Pricing's `tierSelect` reports: the tier pressed, and the period chosen then. */
export interface PricingTierSelect {
  /** The tier's `id`. */
  tierId: string;
  /** The chosen period's id, or `undefined` without periods. */
  period: string | undefined;
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

/** One question in an FAQ, and the answer it opens on. */
export type FAQItem = BlockFaqItemData;

// ── LogoCloud ───────────────────────────────────────────────────────────────

/** One logo in a LogoCloud. */
export interface LogoCloudItem extends BlockLogoCloudItemData {
  /**
   * What the block's `ng-template[uioLogoCloudItemLogo]` draws: an image's
   * address, a component's input, or anything else the template reads. The
   * template runs for every logo, with or without it; `name` names the result.
   */
  logo?: unknown;
  /** Runs on a grid logo's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * What an `ng-template[uioLogoCloudItemLogo]` gets: the logo, as `let-item`,
 * and its place in the list, as `let-index="index"`.
 */
export interface LogoCloudItemContext {
  $implicit: LogoCloudItem;
  index: number;
}

// ── Testimonials ────────────────────────────────────────────────────────────

/** Who said it. */
export type TestimonialAuthor = BlockTestimonialAuthorData;

/** One quote in a Testimonials block. */
export interface TestimonialItem extends BlockTestimonialItemData {
  /**
   * What the block's `ng-template[uioTestimonialsItemLogo]` draws above the
   * quote, usually the company's mark. An item without it gets no logo, and
   * neither does any item while the block has no template.
   */
  logo?: unknown;
}

/**
 * What an `ng-template[uioTestimonialsItemLogo]` gets: the quote, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface TestimonialItemContext {
  $implicit: TestimonialItem;
  index: number;
}

// ── ComparisonTable ─────────────────────────────────────────────────────────

/** The button under a plan's name: a link, drawn as a Button of its own `intent`. */
export interface ComparisonAction extends BlockActionData {
  /** Runs on click, before any handler the link's element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** One plan: a column of the table. */
export interface ComparisonPlan extends Omit<BlockComparisonPlanData, "action"> {
  /** A button under the name. Its intent defaults to `primary` when highlighted and `secondary` otherwise. */
  action?: ComparisonAction;
}

/** One feature: a row of the table. */
export type ComparisonFeature = BlockComparisonFeatureData;

/** A run of features under a name, such as "Collaboration". */
export type ComparisonGroup = BlockComparisonGroupData;

// ── HeaderNav ───────────────────────────────────────────────────────────────

/** A link in HeaderNav's bar, or in a group's panel. */
export interface HeaderNavLink extends BlockHeaderNavLinkData {
  /**
   * Runs on click, before any handler the link's element has of its own, and
   * before the block closes its sheet.
   */
  onClick?: (event: MouseEvent) => void;
}

/** A trigger in the bar that opens a panel of links. In the sheet it is an accordion section. */
export interface HeaderNavGroup extends Omit<BlockHeaderNavGroupData, "links"> {
  /** The panel's links, in reading order. */
  links: HeaderNavLink[];
}

/** An entry in the bar: a link straight to a page, or a group of them (told apart by `links`). */
export type HeaderNavItem = HeaderNavLink | HeaderNavGroup;

/**
 * The data a block's lists are made of: its links, features, numbers, footer
 * columns, plans, questions, logos, quotes, comparison rows and nav items, with
 * every text field a `string`.
 *
 * Defined once here so every adapter takes the same shapes. Each one
 * re-exports them and extends them with its own slot fields: React's
 * `BlockLink`, `FeatureItem`, `MetricItem`, `PricingTier` and the rest widen
 * the text to `ReactNode` and add what only JSX can carry, and a port adds its
 * framework's way of passing a router link or an item's rich content
 * (BLOCKS.md, "Ports"). Anything that holds markup stays out of here: a logo,
 * for one, is a per-item slot, so its shape has only the logo's name and link.
 */

import type { BlockFeatureSpan } from "./layout.js";
import type { BlockPriceShape } from "./pricing.js";

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router: each adapter extends this with its own way to render
 * the link as a router link or a button (React's `render` and `renderLink`).
 */
export interface BlockLinkData {
  /** A stable key. Defaults to the label. */
  id?: string;
  /** The visible text. */
  label: string;
  /** A plain `<a href>`. */
  href?: string;
  /** Marks the link as the current page with `aria-current="page"`. */
  current?: boolean;
}

/**
 * One feature in a FeatureGrid. Each adapter extends it with its own slot
 * field for the item's `media`, an image or component above the text: React's
 * `FeatureItem` takes it on the item, and a port per item from the block.
 */
export interface BlockFeatureItemData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** The feature's name, a heading one level below the section's title. */
  title: string;
  /** A sentence or two on what it does. */
  description?: string;
  /** A registered icon's name, drawn in a FeaturedIcon above the title. */
  icon?: string;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLinkData;
  /**
   * `bento` only: how far the item stretches, across 2 to 4 columns and down
   * 2 rows. Clamped to `columns`, and to 2 while the grid shows two columns;
   * rows span only once the grid shows all its columns.
   */
  span?: BlockFeatureSpan;
}

/**
 * One number in a Metrics block, drawn as a Stat. It has no slot fields yet:
 * React's `MetricItem` only widens the text to `ReactNode`, and a port that
 * adds one extends this shape.
 */
export interface BlockMetricItemData {
  /** A stable key. Defaults to the label. */
  id?: string;
  /** What the number measures, such as "Teams on board". */
  label: string;
  /** The number, already formatted for the reader, such as "12,400" or "99.9%". */
  value: string;
  /** How it has moved, already formatted, such as "+18%". */
  delta?: string;
  /** Which way it moved. Draws the arrow, and sets the default sentiment. */
  trend?: "up" | "down" | "flat";
  /**
   * Whether the change is good news. Defaults from `trend`: up is positive,
   * down negative. Set it for a number where up is bad, such as a wait time.
   */
  sentiment?: "positive" | "negative" | "neutral";
  /** What a screen reader hears before the delta. Defaults to "Increase", "Decrease" or "No change". */
  trendLabel?: string;
  /** A line under the number, such as "since launch" or what the delta compares against. */
  description?: string;
}

/**
 * A column of links under a heading, such as "Product" or "Company". An
 * adapter whose links carry more than `BlockLinkData` narrows `links` to its
 * own link type.
 */
export interface BlockFooterColumnData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** The column's heading. */
  title: string;
  /** The column's links, in reading order. */
  links: BlockLinkData[];
}

/**
 * A Button's look, as every library's Button spells its `intent`. A tier's or
 * a plan's action takes one; without it, the highlighted one is `primary` and
 * the rest `secondary`.
 */
export type BlockButtonIntent =
  | "primary"
  | "secondary"
  | "tertiary"
  | "ghost"
  | "destructive"
  | "destructive-ghost"
  | "link"
  | "link-neutral";

/**
 * The button at the foot of a Pricing tier or under a ComparisonTable plan's
 * name: a link, drawn as a Button of its own `intent`. React's `PricingAction`
 * and `ComparisonAction` are this, with React's link widening.
 */
export interface BlockActionData extends BlockLinkData {
  /** Defaults to `primary` on the highlighted tier or plan and `secondary` on the rest. */
  intent?: BlockButtonIntent;
}

// ── Pricing ─────────────────────────────────────────────────────────────────

/**
 * A price as it is shown. Blocks do no currency maths: `amount` arrives
 * formatted, and `resolveTierPrice` only picks which price a tier shows.
 */
export interface BlockPriceData extends BlockPriceShape {
  /** The amount, formatted: "$12", "12 €", "Free". */
  amount: string;
  /** What the amount is for, beside it: "/ month", "per seat a month". */
  unit?: string;
  /** A line under the price, such as "Billed yearly" or "Then $20 a month". */
  note?: string;
}

/** A billing period a Pricing block switches between, such as monthly or yearly. */
export interface BlockPricingPeriodData {
  /** The key each tier's `price` record uses for this period. */
  id: string;
  /** The segment's label. */
  label: string;
  /** A short note beside the switch while this period is chosen, such as "Save 20%". */
  badge?: string;
}

/** One plan in a Pricing block: a card of its own. */
export interface BlockPricingTierData {
  /** A stable key, and what `onTierSelect` reports. */
  id: string;
  /** The plan's name, a heading one level below the section's title. */
  name: string;
  /** A sentence on who the plan is for. */
  description?: string;
  /**
   * One price for every period, or a price per period keyed by
   * `BlockPricingPeriodData` id. A tier with no price for the chosen period
   * shows none (`resolveTierPrice`).
   */
  price: BlockPriceData | Record<string, BlockPriceData>;
  /**
   * What the plan includes, each beside a check. Every feature is drawn as
   * included: a plan lists what it has, and a ComparisonTable shows what it
   * hasn't.
   */
  features?: string[];
  /** The tier's button. */
  action: BlockActionData;
  /** Raises the tier's card and makes its button primary. Mark one tier at most. */
  highlighted?: boolean;
  /** A short label beside the name, such as "Most popular". */
  badge?: string;
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

/** One question in an FAQ, and the answer it opens on. */
export interface BlockFaqItemData {
  /** A stable key, also what `open`, `defaultOpen` and `onOpenChange` name it by. */
  id: string;
  /** The question, as the reader would ask it. */
  question: string;
  /** The answer. */
  answer: string;
  /** Whether the question can't be opened. */
  disabled?: boolean;
}

// ── LogoCloud ───────────────────────────────────────────────────────────────

/**
 * One logo in a LogoCloud: whose it is, and where it links. The logo itself is
 * markup (an `<img>` with an empty `alt`, an inline SVG or a wordmark), so it
 * is a per-item slot, which every logo has: React's `LogoCloudItem.logo`, and a
 * port's per-item logo slot. `name` is the picture's accessible name in its
 * place, so the image needs no `alt` of its own.
 */
export interface BlockLogoCloudItemData {
  /** A stable key. Defaults to the name. */
  id?: string;
  /** Whose logo it is. A screen reader hears this in place of the picture. */
  name: string;
  /** Makes the logo a link, in a grid. A marquee's logos are never links. */
  href?: string;
}

// ── Testimonials ────────────────────────────────────────────────────────────

/** Who said a testimonial. */
export interface BlockTestimonialAuthorData {
  /** Their name, shown beside the avatar and used for its initials. */
  name: string;
  /** Their role, company or where they are, such as "Head of design, Ottermill". */
  description?: string;
  /** A photo, as an image URL. Without one, the avatar shows their initials. */
  avatar?: string;
}

/**
 * One quote in a Testimonials block. Each adapter adds its own slot field for
 * the item's `logo`, the company's mark above the quote: React's
 * `TestimonialItem` takes it on the item, and a port per item from the block.
 */
export interface BlockTestimonialItemData {
  /** A stable key. Defaults to the author's name. */
  id?: string;
  /** What they said, set as one paragraph. */
  quote: string;
  /** Who said it, drawn as an AvatarLabel under the quote. */
  author: BlockTestimonialAuthorData;
  /** Stars out of the block's `ratingMax`, rounded to a whole star and read out in words. */
  rating?: number;
}

// ── ComparisonTable ─────────────────────────────────────────────────────────

/** One plan in a ComparisonTable: a column. */
export interface BlockComparisonPlanData {
  /** A stable key, and what each feature's `values` are keyed by. */
  id: string;
  /** The plan's name, which heads its column. */
  name: string;
  /** A line under the name, such as who it is for or its price. */
  description?: string;
  /** A short label under the name, such as "Most popular". */
  badge?: string;
  /** A button under the name. */
  action?: BlockActionData;
  /** Tints the plan's column and makes its button primary. Mark one plan at most. */
  highlighted?: boolean;
}

/** One feature in a ComparisonTable: a row. */
export interface BlockComparisonFeatureData {
  /** A stable key. */
  id: string;
  /** What the feature is, which heads its row. */
  label: string;
  /** A line under the label that explains it. */
  description?: string;
  /**
   * Each plan's value, keyed by plan id, drawn as `comparisonValue` says:
   * `true` a check and `false` a dash, each named in words for a screen
   * reader, and text such as "10 GB" as it is. A plan with no value gets a
   * dash.
   */
  values: Record<string, boolean | string>;
}

/** A run of features under a name, such as "Collaboration". */
export interface BlockComparisonGroupData {
  /** A stable key. */
  id: string;
  /** The group's name, a row of its own above its features. */
  title?: string;
  /** The group's features, in order. */
  features: BlockComparisonFeatureData[];
}

// ── HeaderNav ───────────────────────────────────────────────────────────────

/** A link in a HeaderNav's bar, or in a group's panel. */
export interface BlockHeaderNavLinkData extends BlockLinkData {
  /** In a group's panel: a line under the label. */
  description?: string;
  /** In a group's panel: a registered icon's name, before the label. */
  icon?: string;
}

/**
 * A trigger in a HeaderNav's bar that opens a panel of links, and an accordion
 * section in its sheet. Told from a link by its `links` array.
 */
export interface BlockHeaderNavGroupData {
  /** A stable key. Defaults to the label. */
  id?: string;
  /** The trigger's text. */
  label: string;
  /** The panel's links, in reading order. */
  links: BlockHeaderNavLinkData[];
  /** The panel's columns of links. Defaults to 1. */
  columns?: 1 | 2 | 3;
}

/**
 * An entry in a HeaderNav's bar: a link straight to a page, or a group of
 * them. An item is a group when `links` is an array. The bar's call to action
 * is not data: it is the block's `actions` slot.
 */
export type BlockHeaderNavItemData = BlockHeaderNavLinkData | BlockHeaderNavGroupData;

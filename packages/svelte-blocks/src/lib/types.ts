import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { AccordionProps, ButtonPropsFn, IconComponent, IconName } from "@ui-organized/svelte";
import type {
  BlockActionData,
  BlockAlign,
  BlockCallToActionVariant,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeaderNavCollapse,
  BlockHeaderNavGroupData,
  BlockHeaderNavLinkData,
  BlockLinkData,
  BlockLogoCloudColumns,
  BlockLogoCloudItemData,
  BlockLogoCloudVariant,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockProseSize,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

export type {
  BlockActionData,
  BlockAlign,
  BlockButtonIntent,
  BlockCallToActionVariant,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeaderNavCollapse,
  BlockHeaderNavGroupData,
  BlockHeaderNavItemData,
  BlockHeaderNavLinkData,
  BlockLinkData,
  BlockLogoCloudColumns,
  BlockLogoCloudItemData,
  BlockLogoCloudVariant,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockProseSize,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router or call analytics: give it an `href` (SvelteKit routes
 * a plain anchor), or render every link of a block your own way with the
 * block's `link` snippet, and wire tracking through `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Runs on click. With the block's `link` snippet it arrives in `props()` as
   * `onclick`, so an element with a click handler of its own calls it from
   * that handler.
   */
  onClick?: (event: MouseEvent) => void;
}

/**
 * A block-level override for its links, such as a router's own link component
 * or a `<button>`: render `link` as your element, spreading `props()` on it.
 * The props are the library Button's, as its `asChild` hands them over (its
 * classes, `aria-current`, `data-block-link` and the link's `onClick`), with no
 * `href`: the element brings its own, from `link.href` or wherever it routes.
 *
 * The third argument is what the block draws inside the link, as Button's own
 * `asChild` hands it over: the label, or for a LogoCloud logo the logo itself.
 * Render it in place of `{item.label}` to keep whatever the block puts there.
 *
 * ```svelte
 * {#snippet link(item, props, content)}
 *   <a href={resolve(item.href)} {...props()}>{@render content()}</a>
 * {/snippet}
 * ```
 */
export type BlockLinkSnippet = Snippet<[BlockLink, ButtonPropsFn, Snippet]>;

/** The heading props blocks share. */
export interface BlockHeadingProps {
  /** A word or two above the title naming the section's topic, such as "Pricing". */
  eyebrow?: string;
  /** The section's title. */
  title?: string;
  /** A sentence or two under the title. */
  description?: string;
  /** Buttons or links beside or under the heading. */
  actions?: Snippet;
  /** The title's heading level. */
  headingLevel?: HeadingLevel;
}

/** The props every block's root section takes. */
export interface BlockSectionProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /**
   * The section's surface. `inverse` takes the page's other mode (dark on a
   * light page) for the section and everything in it. `none` paints no surface,
   * so the section sits on the page's own background. Defaults to `default`.
   */
  tone?: BlockTone;
  /**
   * Vertical padding; each step grows when the section is 45rem or wider.
   * Defaults to `md`. A page can give a step its own value, at every width,
   * with `--block-padding-sm`, `-md` or `-lg` (`BLOCK_HOOKS`).
   */
  padding?: BlockPadding;
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  class?: string;
}

export interface SectionProps extends BlockSectionProps {
  /** The element to render instead of `<section>`, such as `"footer"` or `"aside"`. */
  as?: string;
  children?: Snippet;
}

export interface ContainerProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  /** The element to render instead of `<div>`. */
  as?: string;
  class?: string;
  children?: Snippet;
}

export interface GridProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  columns?: BlockGridColumns;
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  gap?: BlockGridGap;
  /** The element to render instead of `<div>`, such as `"ul"`. */
  as?: string;
  class?: string;
  children?: Snippet;
}

export interface SplitSectionProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise. It
   * also names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** The image, video, illustration or component beside the text. */
  media: Snippet;
  /**
   * Where the media sits: after the text (`end`) or before it (`start`) once
   * the section is 45rem wide, or above it at every width (`top`). Below 45rem
   * `start` and `end` stack the text first. Defaults to `end`.
   */
  mediaPosition?: BlockMediaPosition;
  /**
   * How the text and the media line up side by side: on their centres
   * (`center`) or their top edges (`start`). Defaults to `center`.
   */
  align?: BlockAlign;
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: Snippet;
  /** Content under the heading and actions, such as a checklist, an Accordion or a form. */
  children?: Snippet;
  /** The element to render instead of `<section>`, such as `"article"`. */
  as?: string;
}

export interface HeroProps extends BlockSectionProps {
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** A sentence or two under the title. */
  description?: string;
  /**
   * A short label above the title, usually a `TagGroup` ("New", and a line on
   * what's new) or a `Tag`.
   */
  badge?: Snippet;
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: Snippet;
  /** An image, video or component: under the text, or beside it for `align="start"`. */
  media?: Snippet;
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  align?: BlockAlign;
  /** The title's heading level. Defaults to 1: a page has one hero. */
  headingLevel?: HeadingLevel;
  /** Content under the actions, such as a line of proof: logos, avatars or a rating. */
  children?: Snippet;
  /** The element to render instead of `<section>`, such as `"header"`. */
  as?: string;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon above the title: its native name, or a component. */
  icon?: IconName | IconComponent;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
  /**
   * Marks the item as having media, an image or component above the text (edge
   * to edge in `cards` and `bento`), and is what the block's `itemMedia`
   * snippet draws it from: an image's URL, a chart's data, or `true`. The
   * block calls `itemMedia` only for items whose `media` is set, and renders
   * no media wrapper for the rest.
   */
  media?: unknown;
}

export interface FeatureGridProps<Item extends FeatureItem = FeatureItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The features, in reading order. */
  items: Item[];
  /** The columns at the grid's widest; it steps down as the section narrows. Defaults to 3. */
  columns?: 2 | 3 | 4;
  /**
   * `plain` sets each feature on the section, `cards` puts each in a Card,
   * and `bento` puts them in Cards that can span columns and rows. Defaults to
   * `plain`.
   */
  variant?: BlockFeatureVariant;
  /** Whether the heading and the features centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Content under the grid, usually a SectionFooter with a link to more. */
  footer?: Snippet;
  /**
   * An item's media, drawn from its `media` field: called with the item and
   * its index, only for items whose `media` is set.
   */
  itemMedia?: Snippet<[Item, number]>;
  /** Renders every item's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

export interface MetricsProps extends BlockSectionProps, BlockHeadingProps {
  /** The numbers, in reading order. */
  items: MetricItem[];
  /**
   * The columns at the section's widest: two side by side from sm, all of them
   * from md. Defaults to one per item, from two to four.
   */
  columns?: 2 | 3 | 4;
  /** `plain` sets each number on the section, `cards` puts each in a Card. Defaults to `plain`. */
  variant?: BlockMetricsVariant;
  /** Whether the heading and the numbers centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Content under the numbers, such as a SectionFooter with a source or a link. */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

export interface CallToActionProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * What the reader is asked to do, as a heading at `headingLevel`. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /**
   * The buttons or links that do it, such as "Start for free": usually one
   * primary, and at most one more beside it.
   */
  actions?: Snippet;
  /**
   * A form in place of the actions, or above them: usually an email field and
   * a button. The block sets its width, up to 24rem; what goes inside is yours.
   */
  form?: Snippet;
  /** An image, video or component under the heading and the actions. */
  media?: Snippet;
  /**
   * `center` stacks the heading over the actions on the column's axis. `start`
   * aligns them to the start edge and, once the section is 45rem wide, puts the
   * actions and the form beside the heading. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `plain` sets the content on the section; `card` puts it in a tinted,
   * rounded panel on it. Defaults to `plain`.
   */
  variant?: BlockCallToActionVariant;
  /** The element to render instead of `<section>`. */
  as?: string;
}

export interface ProseProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  size?: BlockProseSize;
  /** The element to render instead of `<div>`, such as `"article"`. */
  as?: string;
  class?: string;
  /** The article: its elements, or a CMS's sanitised HTML through `{@html}`. */
  children?: Snippet;
}

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends Omit<BlockFooterColumnData, "links"> {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

export interface FooterProps extends BlockSectionProps {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  variant?: BlockFooterVariant;
  /** The logo, the site's name, or both. */
  brand?: Snippet;
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  tagline?: string;
  /**
   * A sign-up form under the tagline, such as a Field, an Input and a Button.
   * Not shown by `inline`.
   */
  newsletter?: Snippet;
  /** The `columns` variant's links, each column under a heading. */
  columns?: FooterColumn[];
  /** The `simple` and `inline` variants' links, in one row. */
  links?: BlockLink[];
  /** Links to the site elsewhere, such as icon buttons, at the end of the legal row. */
  social?: Snippet;
  /** The copyright line, at the start of the legal row. */
  legal?: string;
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  legalLinks?: BlockLink[];
  /** The nav's accessible name. Defaults to "Footer". */
  navLabel?: string;
  /** The level of each column's heading. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** Renders every link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<footer>`. */
  as?: string;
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
   * Runs on click, before the block's `onTierSelect`. With the block's `link`
   * snippet it arrives in `props()` as `onclick`.
   */
  onClick?: (event: MouseEvent) => void;
}

/** One plan. */
export interface PricingTier extends Omit<BlockPricingTierData, "action"> {
  /** The tier's button. */
  action: PricingAction;
}

export interface PricingProps extends BlockSectionProps, BlockHeadingProps {
  /** The plans, in reading order: one column each, up to four. */
  tiers: PricingTier[];
  /**
   * The billing periods. With two or more, a switch above the tiers chooses
   * between them and each tier shows that period's price.
   */
  periods?: PricingPeriod[];
  /** The chosen period's id. Bindable: `bind:period`. */
  period?: string;
  /** The period chosen at first, when `period` isn't given. Defaults to the first. */
  defaultPeriod?: string;
  /** Called with the period's id when the visitor switches. */
  onPeriodChange?: (period: string) => void;
  /**
   * Called when a tier's button is pressed, with the tier's id and the period
   * chosen then, after the action's own `onClick`.
   */
  onTierSelect?: (tierId: string, period: string | undefined) => void;
  /** The period switch's accessible name. Defaults to "Billing period". */
  periodLabel?: string;
  /** Whether the heading and the switch centre or start at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** Content under the tiers, such as a note on taxes or a link to compare plans. */
  footer?: Snippet;
  /** Renders every tier's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

/** One question in an FAQ, and the answer it opens on. */
export type FAQItem = BlockFaqItemData;

export interface FAQProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * The section's heading. It also names the section, unless `aria-label` or
   * `aria-labelledby` does. Each question is a heading one level below it, so
   * `headingLevel` sets both: an FAQ under a page's h2 takes 3, and its
   * questions are h4.
   */
  title: string;
  /** The questions, in the order a reader would ask them. */
  items: FAQItem[];
  /**
   * `stacked` centres the heading over the questions. `split` puts the heading
   * beside them, at the start, once the section is 45rem wide. Defaults to
   * `stacked`.
   */
  layout?: BlockFaqLayout;
  /** Whether several answers can be open at once. Defaults to true. */
  multiple?: boolean;
  /** The ids of the open questions. Bindable: `bind:open`. */
  open?: string[];
  /** The ids of the questions open at first. */
  defaultOpen?: string[];
  /** Runs with the ids of the open questions whenever one opens or closes. */
  onOpenChange?: (open: string[]) => void;
  /** The Accordion's look: rules between questions, a bordered box, or a card each. Defaults to `default`. */
  accordionVariant?: AccordionProps["variant"];
  /** Buttons or links under the heading, in its column, such as "Visit the help centre". */
  actions?: Snippet;
  /** Content under the questions, such as where to ask one that isn't here. */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── LogoCloud ───────────────────────────────────────────────────────────────

/** One logo in a LogoCloud: whose it is, and where it links. Its picture is the block's `itemLogo`. */
export interface LogoCloudItem extends BlockLogoCloudItemData {
  /** Runs when the logo's link is clicked, in a grid. */
  onClick?: (event: MouseEvent) => void;
}

export interface LogoCloudProps<Item extends LogoCloudItem = LogoCloudItem>
  extends BlockSectionProps, Pick<BlockHeadingProps, "headingLevel"> {
  /**
   * A line saying who the logos are, such as "Trusted by 4,000 teams", as a
   * heading at `headingLevel`. It also names the section, unless `aria-label`
   * or `aria-labelledby` does.
   */
  title?: string;
  /** The logos, in the order to show them. */
  logos: Item[];
  /**
   * Each logo's picture: an `<img>` with an empty `alt`, an inline SVG, or a
   * styled wordmark, called with the logo and its index. Every logo has one,
   * and the block names it by the logo's `name`. A marquee calls it again for
   * every copy it draws.
   */
  itemLogo: Snippet<[Item, number]>;
  /**
   * `grid` sets the logos in equal cells that wrap; `marquee` scrolls them in
   * one row, and pauses while hovered or focused. In a marquee the logos are
   * never links: a moving target is hard to hit, and the copies the marquee
   * draws to fill the row cannot hold focus. Defaults to `grid`.
   */
  variant?: BlockLogoCloudVariant;
  /**
   * `center` centres the title over the logos. `start` starts it at the edge
   * and, once the section is 45rem wide, puts it beside them. Defaults to
   * `center`.
   */
  align?: BlockAlign;
  /**
   * The grid's columns at its widest: two across at first, three from sm, and
   * these from md. Defaults to one per logo up to six; past six, whichever of
   * six, five or four leaves the fullest last row.
   */
  columns?: BlockLogoCloudColumns;
  /** A marquee's speed, in pixels a second. Defaults to Marquee's own. */
  speed?: number;
  /**
   * Renders a linked logo your own way, such as a router link. See
   * `BlockLinkSnippet`: its `content` is the logo.
   */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Testimonials ────────────────────────────────────────────────────────────

/** Who said it. */
export type TestimonialAuthor = BlockTestimonialAuthorData;

/** One quote in a Testimonials block. */
export interface TestimonialItem extends BlockTestimonialItemData {
  /**
   * Marks the quote as having its company's logo above it, and is what the
   * block's `itemLogo` snippet draws it from: an image's URL, or `true`. The
   * block calls `itemLogo` only for items whose `logo` is set.
   */
  logo?: unknown;
}

export interface TestimonialsProps<Item extends TestimonialItem = TestimonialItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The quotes, in reading order. */
  items: Item[];
  /**
   * `grid` puts each quote in a card, in rows. `carousel` shows `perSlide` at
   * a time, with buttons and dots to move between them. `marquee` scrolls the
   * cards in one row, with a button to pause it. `featured` sets each quote
   * large, with no card, for one or two that carry the page. Defaults to `grid`.
   */
  variant?: BlockTestimonialsVariant;
  /**
   * Whether the heading, and a featured quote, centre or start at the edge.
   * Quotes in cards always start at the edge. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * The grid's columns at its widest: one at first, two from md, and three
   * from lg when set. Defaults to two for up to two quotes or for four, and
   * three otherwise.
   */
  columns?: BlockTestimonialsColumns;
  /**
   * A carousel's quotes to a slide. One is set large, as `featured` is; two or
   * three are cards, side by side from md (three from lg) and stacked
   * narrower. Defaults to 1.
   */
  perSlide?: 1 | 2 | 3;
  /** The most stars a rating has. Defaults to 5. */
  ratingMax?: number;
  /**
   * The rating in words, which a screen reader hears in place of the stars.
   * Defaults to "Rated 4 out of 5".
   */
  ratingLabel?: (rating: number, max: number) => string;
  /** What a screen reader calls the carousel. Defaults to "Testimonials". */
  label?: string;
  /** A marquee's speed, in pixels a second. Defaults to 30. */
  speed?: number;
  /** The marquee's pause button, while it moves. Defaults to "Pause testimonials". */
  pauseLabel?: string;
  /** The marquee's button, while it is paused. Defaults to "Play testimonials". */
  playLabel?: string;
  /**
   * A quote's company logo, above it: called with the item and its index,
   * only for items whose `logo` is set. Give an image an empty `alt` when
   * `author.description` already names the company. A marquee calls it again
   * for every copy it draws.
   */
  itemLogo?: Snippet<[Item, number]>;
  /** Content under the quotes, such as a link to every review. */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ComparisonTable ─────────────────────────────────────────────────────────

/** The button under a plan's name. */
export interface ComparisonAction extends BlockActionData {
  /** Runs on click. With the block's `link` snippet it arrives in `props()` as `onclick`. */
  onClick?: (event: MouseEvent) => void;
}

/** One plan: a column of the table. */
export interface ComparisonPlan extends Omit<BlockComparisonPlanData, "action"> {
  /** A button under the name. */
  action?: ComparisonAction;
}

/** One feature: a row of the table. */
export type ComparisonFeature = BlockComparisonFeatureData;

/** A run of features under a name, such as "Collaboration". */
export type ComparisonGroup = BlockComparisonGroupData;

export interface ComparisonTableProps extends BlockSectionProps, BlockHeadingProps {
  /** The plans, in reading order: a column each. */
  plans: ComparisonPlan[];
  /** The features, in groups. A single group with no title is a plain list. */
  groups: ComparisonGroup[];
  /** What a screen reader hears for a check. Defaults to "Included". */
  includedLabel?: string;
  /** What a screen reader hears for a dash. Defaults to "Not included". */
  excludedLabel?: string;
  /**
   * The table's name, read before its rows, and the name of the group it
   * scrolls in. Defaults to the `title`; without either, the group is named
   * by `label`.
   */
  caption?: string;
  /** The scrolling group's name when there is no caption or title. Defaults to "Plan comparison". */
  label?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** Content under the table, such as a note on taxes or a link to every feature. */
  footer?: Snippet;
  /** Renders every plan's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── HeaderNav ───────────────────────────────────────────────────────────────

/** A link in the bar, or in a group's panel. */
export interface HeaderNavLink extends Omit<BlockHeaderNavLinkData, "icon">, BlockLink {
  /** In a group's panel: an icon before the label. Its native name in the active icon set, or a component. */
  icon?: IconName | IconComponent;
}

/** A trigger in the bar that opens a panel of links. In the sheet it is an accordion section. */
export interface HeaderNavGroup extends Omit<BlockHeaderNavGroupData, "links"> {
  /** The panel's links, in reading order. */
  links: HeaderNavLink[];
}

/** An entry in the bar: a link straight to a page, or a group of them. */
export type HeaderNavItem = HeaderNavLink | HeaderNavGroup;

export interface HeaderNavProps extends Omit<BlockSectionProps, "padding"> {
  /** The site's mark at the start, usually a link home. */
  brand?: Snippet;
  /** The links and groups, in the bar where it has room and in a sheet where it hasn't. */
  items?: HeaderNavItem[];
  /**
   * Buttons at the end, such as Sign in. Where the links fold behind the menu
   * button, these go with them, to the foot of the sheet: the snippet is
   * rendered in both places.
   */
  actions?: Snippet;
  /**
   * Renders the sheet's links your own way, such as a router link. See
   * `BlockLinkSnippet`. The bar's links and its panels' are anchors with the
   * link's `href`, which SvelteKit routes: the library's NavigationMenuLink
   * has no `asChild` to hand them to the snippet.
   */
  link?: BlockLinkSnippet;
  /** Stick to the top of the page as it scrolls. Defaults to false. */
  sticky?: boolean;
  /** Fold the links behind a menu button below this breakpoint of the bar's width. Defaults to `md`. */
  collapseBelow?: BlockHeaderNavCollapse;
  /** Whether the sheet is open. Bindable: `bind:open`. */
  open?: boolean;
  /** Whether the sheet is open at first, when `open` isn't given. Defaults to false. */
  defaultOpen?: boolean;
  /** Called when the sheet opens or closes, including when a link in it is followed. */
  onOpenChange?: (open: boolean) => void;
  /** The nav's accessible name, in the bar and in the sheet. Defaults to "Main". */
  navLabel?: string;
  /** The menu button's accessible name. Defaults to "Open navigation". */
  menuLabel?: string;
  /** The sheet's title. Defaults to "Menu". */
  sheetTitle?: string;
  /** The element to render instead of `<header>`. */
  as?: string;
}

import type { Component, VNode } from "vue";
import type { IconComponent, IconName } from "@ui-organized/vue";
import type {
  BlockAlign,
  BlockAwardItemData,
  BlockAwardsColumns,
  BlockAwardsVariant,
  BlockBannerCountdownData,
  BlockBannerVariant,
  BlockButtonIntent,
  BlockCallToActionVariant,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
  BlockContactStatus,
  BlockContactTopicsData,
  BlockCookieConsentVariant,
  BlockFaqItemData,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureTabsItemData,
  BlockFeatureTabsVariant,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGalleryAspectRatio,
  BlockGalleryColumns,
  BlockGalleryImageData,
  BlockGalleryVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeaderNavCollapse,
  BlockHeaderNavGroupData,
  BlockHeaderNavLinkData,
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
  BlockLinkData,
  BlockLocationData,
  BlockLocationDetailData,
  BlockLocationsLayout,
  BlockLocationsMapPosition,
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
  BlockReviewItemData,
  BlockReviewsLayout,
  BlockReviewSummaryData,
  BlockStatusPageLayout,
  BlockStatusPageStatus,
  BlockTeamColumns,
  BlockTeamMemberData,
  BlockTeamVariant,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTimelineItemData,
  BlockTimelineOrientation,
  BlockTone,
  BlockWidth,
  BlockWizardDirection,
  BlockWizardLayout,
  BlockWizardStepData,
} from "@ui-organized/blocks-core";
import type {
  BlockBlogPostData,
  BlockBlogPostsColumns,
  BlockBlogPostsVariant,
  BlockBylineData,
  BlockCareersFilter,
  BlockCareersJobData,
  BlockCategoryData,
  BlockChangelogChangeData,
  BlockChangelogChangeType,
  BlockChangelogReleaseData,
  BlockChangelogVariant,
  BlockCollectionHeaderAlign,
  BlockDetailCountdownData,
  BlockDetailHeaderLayout,
  BlockDetailHeaderMediaPosition,
  BlockEventData,
  BlockEventsColumns,
  BlockEventsVariant,
  BlockLinkPageItemData,
  BlockLinkPageSocialData,
  BlockMetaItemData,
  BlockPageLoaderVariant,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
} from "@ui-organized/blocks-core";

export type {
  BlockBlogPostData,
  BlockBlogPostsColumns,
  BlockBlogPostsVariant,
  BlockBreadcrumbData,
  BlockBylineData,
  BlockCareersFilter,
  BlockCareersJobData,
  BlockCategoryData,
  BlockChangelogChangeData,
  BlockChangelogChangeType,
  BlockChangelogReleaseData,
  BlockChangelogVariant,
  BlockCollectionHeaderAlign,
  BlockCountdownData,
  BlockDetailCountdownData,
  BlockDetailHeaderLayout,
  BlockDetailHeaderMediaPosition,
  BlockEventData,
  BlockEventsColumns,
  BlockEventsVariant,
  BlockImageData,
  BlockLinkPageItemData,
  BlockLinkPageSocialData,
  BlockMetaItemData,
  BlockPageLoaderVariant,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
} from "@ui-organized/blocks-core";

export type {
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockContactFieldData,
  BlockContactFieldType,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
  BlockContactOptionData,
  BlockContactStatus,
  BlockContactSubmission,
  BlockContactTopicsData,
  BlockCookieConsentVariant,
  BlockLocationData,
  BlockLocationDetailData,
  BlockLocationsLayout,
  BlockLocationsMapPosition,
  BlockReviewItemData,
  BlockReviewsLayout,
  BlockReviewSummaryData,
  BlockStatusPageActionData,
  BlockStatusPageLayout,
  BlockStatusPageStatus,
  BlockWizardDirection,
  BlockWizardLayout,
  BlockWizardStepData,
} from "@ui-organized/blocks-core";

export type {
  BlockAwardItemData,
  BlockAwardsColumns,
  BlockAwardsVariant,
  BlockBannerCountdownData,
  BlockBannerVariant,
  BlockFeatureTabsItemData,
  BlockFeatureTabsVariant,
  BlockGalleryAspectRatio,
  BlockGalleryColumns,
  BlockGalleryImageData,
  BlockGalleryVariant,
  BlockIconLinkData,
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
  BlockTeamColumns,
  BlockTeamMemberData,
  BlockTeamVariant,
  BlockTimelineItemData,
  BlockTimelineOrientation,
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

import type {
  BlockAddToCartData,
  BlockCartLineData,
  BlockCartVariant,
  BlockCategoryFiltersVariant,
  BlockCheckoutChoiceData,
  BlockCheckoutLayout,
  BlockCheckoutLineData,
  BlockCheckoutMessagesData,
  BlockCheckoutSectionData,
  BlockCheckoutStatus,
  BlockFilterGroupData,
  BlockFiltersValueData,
  BlockImageData,
  BlockOrderSummaryData,
  BlockProductBadgeData,
  BlockProductCardLayout,
  BlockProductData,
  BlockProductGridColumns,
  BlockProductGridVariant,
  BlockProductHeaderMediaPosition,
  BlockProductOptionData,
  BlockProductPriceData,
  BlockProductRatingData,
  BlockProductSelectionData,
  BlockSortOptionData,
} from "@ui-organized/blocks-core";

export type {
  BlockActiveFilterData,
  BlockAddToCartData,
  BlockCartLineData,
  BlockCartVariant,
  BlockCategoryFiltersVariant,
  BlockCheckoutChoiceData,
  BlockCheckoutLayout,
  BlockCheckoutLineData,
  BlockCheckoutMessagesData,
  BlockCheckoutSectionData,
  BlockCheckoutStatus,
  BlockFilterChoiceGroupData,
  BlockFilterGroupData,
  BlockFilterOptionData,
  BlockFilterRangeGroupData,
  BlockFilterSingleGroupData,
  BlockFiltersValueData,
  BlockOrderSummaryData,
  BlockProductBadgeData,
  BlockProductCardLayout,
  BlockProductData,
  BlockProductGridColumns,
  BlockProductGridVariant,
  BlockProductHeaderMediaPosition,
  BlockProductOptionData,
  BlockProductOptionValueData,
  BlockProductPriceData,
  BlockProductRatingData,
  BlockProductSelectionData,
  BlockSortOptionData,
  BlockSummaryRowData,
} from "@ui-organized/blocks-core";

/** A title's heading level. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router or call analytics: give the block a `linkAs` (such as
 * `RouterLink`) and the link a `to`, and wire tracking through `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Where the block's `linkAs` goes, such as `"/pricing"` or
   * `{ name: "pricing" }`. A link without one, or in a block without a
   * `linkAs`, is a plain `<a href>`.
   */
  to?: string | object;
  /** Runs on click, alongside any click handler `linkAs` has. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * A router link component that renders the block's links that have a `to`,
 * such as `RouterLink` or `NuxtLink`. It is given the link's `to`, and the
 * Button's classes and attributes land on the element it renders.
 */
export type BlockLinkAs = string | Component;

/**
 * The props every block's root section takes. Other attributes, `class`
 * included, fall through to the root element.
 */
export interface BlockSectionProps {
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
}

/**
 * The heading props blocks share. Buttons or links beside or under the
 * heading go in the block's `actions` slot.
 */
export interface BlockHeadingProps {
  /**
   * @deprecated Removed in 6.4.0: no block draws an eyebrow. Declared as
   * `never` so that passing one is a type error. Undeclared, Vue would take it
   * as an attribute and put it on the block's root element.
   */
  eyebrow?: never;
  /** The section's title. */
  title?: string;
  /** A sentence or two under the title. */
  description?: string;
  /** The title's heading level. */
  headingLevel?: BlockHeadingLevel;
}

/** Slot: the default, the section's content. */
export interface SectionProps extends BlockSectionProps {
  /** The element to render instead of `<section>`, such as `"footer"` or `"aside"`. */
  as?: string;
}

/** Slot: the default, the column's content. */
export interface ContainerProps {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  /** The element to render instead of `<div>`, such as `"section"`. */
  as?: string;
}

/** Slot: the default, the cells. */
export interface GridProps {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  columns?: BlockGridColumns;
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  gap?: BlockGridGap;
  /** The element to render instead of `<div>`, such as `"ul"`, whose cells are then `<li>`s. */
  as?: string;
}

/**
 * Slots: `media` (the image, video, illustration or component beside the
 * text), `actions` (buttons or links in a row under the description, such as
 * "Get started") and the default (content under the heading and actions, such
 * as a checklist, an Accordion or a form).
 */
export interface SplitSectionProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise. It
   * also names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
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
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slots: `badge` (a short label above the title, usually a `TagGroup` or a
 * `Tag`, in place of the `badge` prop), `actions` (buttons or links in a row under the description),
 * `media` (an image, video or component: under the text, or beside it for
 * `align="start"`) and the default (content under the actions, such as a line
 * of proof: logos, avatars or a rating).
 */
export interface HeroProps extends BlockSectionProps {
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /**
   * A badge over the title, such as a Tag announcing a release: a string, or a
   * component. A `#badge` slot takes its place.
   */
  badge?: string | Component;
  /** A sentence or two under the title. */
  description?: string;
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  align?: BlockAlign;
  /** The title's heading level. Defaults to 1: a page has one hero. */
  headingLevel?: BlockHeadingLevel;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon above the title: a registered icon's name, or a component. */
  icon?: IconName | IconComponent;
  /**
   * An image or component above the text, edge to edge in `cards` and `bento`,
   * drawn by the block's `#item-media` slot, which is given the item. Only an
   * item with `media` gets the slot, so put whatever the slot reads here, such
   * as an image's URL.
   */
  media?: unknown;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `footer` (content
 * under the grid, usually a SectionFooter with a link to more) and
 * `item-media`, scoped with `{ item, index }`, for each item that has `media`.
 */
export interface FeatureGridProps extends BlockSectionProps, BlockHeadingProps {
  /** The features, in reading order. */
  items: FeatureItem[];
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
  /** A router link for item actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

/**
 * Slots: `actions` (buttons or links beside the heading) and `footer`
 * (content under the numbers, such as a SectionFooter with a source or a
 * link).
 */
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
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slots: `actions` (the buttons or links that do what is asked, such as
 * "Start for free": usually one primary, and at most one more beside it),
 * `form` (a form in place of the actions, or above them: usually an email
 * field and a button; the block sets its width, up to 24rem) and `media` (an
 * image, video or component under the heading and the actions).
 */
export interface CallToActionProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * What the reader is asked to do, as a heading at `headingLevel`. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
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

/**
 * Slot: the default, the rich text: headings, paragraphs, lists, quotes, code,
 * rules, tables and figures. Other attributes, `class` included, fall through
 * to the root element.
 */
export interface ProseProps {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  size?: BlockProseSize;
  /** The element to render instead of `<div>`, such as `"article"`. */
  as?: string;
}

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends BlockFooterColumnData {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

/**
 * Slots: `brand` (the logo, the site's name, or both), `newsletter` (a
 * sign-up form under the tagline, such as a Field, an Input and a Button; not
 * shown by `inline`) and `social` (links to the site elsewhere, such as icon
 * buttons, at the end of the legal row).
 */
export interface FooterProps extends BlockSectionProps {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  variant?: BlockFooterVariant;
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  tagline?: string;
  /** The `columns` variant's links, each column under a heading. */
  columns?: FooterColumn[];
  /** The `simple` and `inline` variants' links, in one row. */
  links?: BlockLink[];
  /** The copyright line, at the start of the legal row. */
  legal?: string;
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  legalLinks?: BlockLink[];
  /** The nav's accessible name. Defaults to "Footer". */
  navLabel?: string;
  /** The level of each column's heading. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** A router link for links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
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

/** The button at a tier's foot. */
export interface PricingAction extends BlockLink {
  /** Defaults to `primary` on the highlighted tier and `secondary` on the rest. */
  intent?: BlockButtonIntent;
}

/** One plan. */
export interface PricingTier extends Omit<BlockPricingTierData, "action"> {
  /** The tier's button. */
  action: PricingAction;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `footer`
 * (content under the tiers, such as a note on taxes or a link to compare
 * plans).
 *
 * Emits `update:period` and `periodChange` with the period's id when the
 * visitor switches, so `v-model:period` controls it, and `tierSelect` with the
 * tier's id and the period chosen then when a tier's button is pressed, after
 * the action's own `onClick`.
 */
export interface PricingProps extends BlockSectionProps, BlockHeadingProps {
  /** The plans, in reading order: one column each, up to four. */
  tiers: PricingTier[];
  /**
   * The billing periods. With two or more, a switch above the tiers chooses
   * between them and each tier shows that period's price.
   */
  periods?: PricingPeriod[];
  /** The chosen period's id, controlled. Use `v-model:period`. */
  period?: string;
  /** The period chosen at first, uncontrolled. Defaults to the first. */
  defaultPeriod?: string;
  /** The period switch's accessible name. Defaults to "Billing period". */
  periodLabel?: string;
  /** Whether the heading and the switch centre or start at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** A router link for tier actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

/** One question in an FAQ, and the answer it opens on. */
export type FAQItem = BlockFaqItemData;

/**
 * Slots: `actions` (buttons or links under the heading, in its column, such
 * as "Visit the help centre") and `footer` (content under the questions, such
 * as where to ask one that isn't here).
 *
 * Emits `update:open` and `openChange` with the ids of the open questions
 * whenever one opens or closes, so `v-model:open` controls them.
 */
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
  /** The ids of the open questions, controlled. Use `v-model:open`. */
  open?: string[];
  /** The ids of the questions open at first. */
  defaultOpen?: string[];
  /** The Accordion's look: rules between questions, a bordered box, or a card each. Defaults to `default`. */
  accordionVariant?: "default" | "bordered" | "separated";
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── LogoCloud ───────────────────────────────────────────────────────────────

/**
 * One logo in a LogoCloud. The logo itself is drawn by the block's
 * `#item-logo` slot, which every logo gets, given the item: an `<img>` with an
 * empty `alt`, an inline SVG, or a styled wordmark. `name` names it.
 */
export interface LogoCloudItem extends BlockLogoCloudItemData, Pick<BlockLink, "to" | "onClick"> {
  /**
   * The logo. Without an `#item-logo` slot the block draws it: a string as a
   * wordmark, and a component or a VNode, such as `h("img", { src, alt: "" })`,
   * as a picture. With the slot it is whatever the slot reads, such as an
   * image's URL.
   */
  logo?: unknown;
}

/**
 * Slot: `item-logo`, scoped with `{ item, index }`, for every logo, in place of
 * each logo's own `logo`. A marquee draws it in each copy of the row.
 */
export interface LogoCloudProps extends BlockSectionProps, Pick<BlockHeadingProps, "headingLevel"> {
  /**
   * A line saying who the logos are, such as "Trusted by 4,000 teams", as a
   * heading at `headingLevel`. It also names the section, unless `aria-label`
   * or `aria-labelledby` does.
   */
  title?: string;
  /** The logos, in the order to show them. */
  logos: LogoCloudItem[];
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
  /** A router link for logos that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Testimonials ────────────────────────────────────────────────────────────

/** Who said it. */
export type TestimonialAuthor = BlockTestimonialAuthorData;

/** One quote in a Testimonials block. */
export interface TestimonialItem extends BlockTestimonialItemData {
  /**
   * Their company's logo, above the quote, drawn by the block's `#item-logo`
   * slot, which is given the item. Only an item with `logo` gets the slot, so
   * put whatever the slot reads here, such as an image's URL. Give an image an
   * empty `alt` when `author.description` already names the company.
   */
  logo?: unknown;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `footer` (content
 * under the quotes, such as a link to every review) and `item-logo`, scoped
 * with `{ item, index }`, for each item that has a `logo`.
 */
export interface TestimonialsProps extends BlockSectionProps, BlockHeadingProps {
  /** The quotes, in reading order. */
  items: TestimonialItem[];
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
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ComparisonTable ─────────────────────────────────────────────────────────

/** The button under a plan's name. */
export interface ComparisonAction extends BlockLink {
  /** Defaults to `primary` on the highlighted plan and `secondary` on the rest. */
  intent?: BlockButtonIntent;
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

/**
 * Slots: `actions` (buttons or links beside the heading) and `footer`
 * (content under the table, such as a note on taxes or a link to every
 * feature).
 */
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
  /** A router link for plan actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── HeaderNav ───────────────────────────────────────────────────────────────

/** A link in the bar, or in a group's panel. */
export interface HeaderNavLink extends BlockLink, Omit<BlockHeaderNavLinkData, "icon"> {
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

/**
 * Slots: `brand` (the site's mark at the start, usually a link home) and
 * `actions` (buttons at the end, such as Sign in: where the links fold behind
 * the menu button, these go with them, to the foot of the sheet, so the slot
 * is drawn in both places).
 *
 * Emits `update:open` and `openChange` when the sheet opens or closes,
 * including when a link in it is followed, so `v-model:open` controls it.
 */
export interface HeaderNavProps extends Omit<BlockSectionProps, "padding"> {
  /** The links and groups, in the bar where it has room and in a sheet where it hasn't. */
  items?: HeaderNavItem[];
  /** A router link for links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** Stick to the top of the page as it scrolls. Defaults to false. */
  sticky?: boolean;
  /** Fold the links behind a menu button below this breakpoint of the bar's width. Defaults to `md`. */
  collapseBelow?: BlockHeaderNavCollapse;
  /** Whether the sheet is open, controlled. Use `v-model:open`. */
  open?: boolean;
  /** Whether the sheet is open at first, uncontrolled. Defaults to false. */
  defaultOpen?: boolean;
  /** The nav's accessible name, in the bar and in the sheet. Defaults to "Main". */
  navLabel?: string;
  /** The menu button's accessible name. Defaults to "Open navigation". */
  menuLabel?: string;
  /** The sheet's title. Defaults to "Menu". */
  sheetTitle?: string;
  /** The element to render instead of `<header>`. */
  as?: string;
}

// ── FeatureTabs ─────────────────────────────────────────────────────────────

/** One feature in a FeatureTabs block. */
export interface FeatureTabsItem extends Omit<BlockFeatureTabsItemData, "icon" | "action"> {
  /** An icon before the label: a registered icon's name, or a component. */
  icon?: IconName | IconComponent;
  /** A link under the description, such as "See how it works". */
  action?: BlockLink;
  /**
   * A picture, video or component showing the feature, drawn by the block's
   * `#item-media` slot, which is given the item: beside the text in `tabs`,
   * and in the column beside the list in `accordion` while the item is open.
   * Only an item with `media` gets the slot, so put whatever the slot reads
   * here, such as an image's URL. An accordion also shows it in the item's own
   * panel below 45rem, so it is in the document twice; only one copy is
   * displayed at a time.
   */
  media?: unknown;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `item-media`,
 * scoped with `{ item, index }`, for each item that has `media`.
 *
 * Emits `update:value` and `valueChange` with the item's id whenever another
 * item is selected, so `v-model:value` controls it.
 */
export interface FeatureTabsProps extends BlockSectionProps, BlockHeadingProps {
  /** The features, in the order of the tabs or the accordion. */
  items: FeatureTabsItem[];
  /**
   * `tabs` sets a row of tabs over one panel of text and media, the row
   * scrolling when it doesn't fit. `accordion` sets the features in an
   * Accordion, one always open, beside the open one's media. Defaults to
   * `tabs`.
   */
  variant?: BlockFeatureTabsVariant;
  /**
   * The side the media takes once the section is 45rem wide: `end` or
   * `start`. Narrower, a tab's media sits under its text for `end` and over it
   * for `start`. Defaults to `end`.
   */
  mediaPosition?: "start" | "end";
  /** Whether the heading, and the row of tabs, centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * The selected item's id (or its label, without one), controlled. Use
   * `v-model:value`. An id no item has selects the first.
   */
  value?: string;
  /** The item selected at first. Defaults to the first item. */
  defaultValue?: string;
  /** A router link for item actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Team ────────────────────────────────────────────────────────────────────

/**
 * One of a member's links, such as a profile, a site or an email address.
 *
 * With an `icon`, it is drawn as the icon alone, a ghost Button as in a
 * Footer's social links, and its `label` is the link's accessible name.
 * Without one, it is a text link reading `label`.
 */
export interface TeamMemberLink extends BlockLink {
  /** The icon drawn in place of the label: a registered name, or an icon component. */
  icon?: IconName | IconComponent;
}

/** One person in a Team block. */
export interface TeamMember extends Omit<BlockTeamMemberData, "links"> {
  /**
   * Their profiles, as icon links when they have an icon. `cards` and `list`
   * draw them all; a `wall` avatar follows the first, when it has an `href`,
   * or a `to` and the block a `linkAs`; `grid` draws none.
   */
  links?: TeamMemberLink[];
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `invite` (a last
 * cell after the people, such as a line on open roles and a link to them,
 * laid out to match the variant: in a Card for `cards`, a row for `list`).
 */
export interface TeamProps extends BlockSectionProps, BlockHeadingProps {
  /** The people, in reading order. */
  members: TeamMember[];
  /**
   * `grid` sets a large avatar over each name and role. `cards` puts each
   * person in a Card with their bio and links. `list` gives each a row: who
   * they are, their bio, then their links. `wall` packs the avatars alone,
   * each named in a Tooltip, for a group too big to introduce one by one.
   * Defaults to `grid`.
   */
  variant?: BlockTeamVariant;
  /**
   * Whether the heading, and a wall's avatars, centre or start at the edge.
   * A grid's people are always centred in their cells, and cards and rows
   * always start at the edge. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `grid` and `cards` only: the columns at the widest. A grid goes two
   * across at first, three from sm and these from md; cards step as Grid
   * does. Defaults to 4, or 3 for `cards`.
   */
  columns?: BlockTeamColumns;
  /** A router link for member links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Timeline ────────────────────────────────────────────────────────────────

/** One entry in a Timeline. */
export interface TimelineItem extends Omit<BlockTimelineItemData, "icon"> {
  /** An icon, drawn in a FeaturedIcon on the line in place of the dot: a registered name, or a component. */
  icon?: IconName | IconComponent;
  /**
   * An image or component under the description, such as a photo of the day,
   * drawn by the block's `#item-media` slot, which is given the item. Only an
   * item with `media` gets the slot, so put whatever the slot reads here.
   */
  media?: unknown;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `item-media`,
 * scoped with `{ item, index }`, for each item that has `media`.
 */
export interface TimelineProps extends BlockSectionProps, BlockHeadingProps {
  /** The entries, in the order they happened. */
  items: TimelineItem[];
  /**
   * `vertical` runs down the column. `horizontal` lays the entries along a
   * line once the section is 45rem wide, scrolling sideways when they don't
   * fit, and runs down the column narrower. Defaults to `vertical`.
   */
  orientation?: BlockTimelineOrientation;
  /**
   * Vertical only: from 45rem, the line runs down the centre and the entries
   * take turns either side of it, the first at the start. Defaults to false.
   */
  alternate?: boolean;
  /**
   * Fade and raise each entry into place as it scrolls into view. Entries
   * already on screen show at once, the page shows them all before its script
   * runs, and a reader who prefers reduced motion sees no movement at all.
   * Defaults to false.
   */
  reveal?: boolean;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * The name of a horizontal timeline's scrolling row when there is no
   * `title`, which names it otherwise. Defaults to "Timeline".
   */
  label?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Gallery ─────────────────────────────────────────────────────────────────

/** One image in a Gallery. */
export type GalleryImage = BlockGalleryImageData;

/** Slot: `actions` (buttons or links beside the heading). */
export interface GalleryProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The images, in order. Each needs `alt` text unless it is decoration, and
   * always with `lightbox`, where the alt names the button that opens it.
   * Give each its `width` and `height`, so the page holds its space while it
   * loads: the images load lazily, as they near the screen.
   */
  images: GalleryImage[];
  /**
   * `grid` sets the images in equal cells, cropped to `aspectRatio`.
   * `masonry` sets them in columns, each at its own height. `carousel` shows
   * one at a time, cropped to `aspectRatio`, with buttons and dots to move
   * between them. Defaults to `grid`.
   */
  variant?: BlockGalleryVariant;
  /**
   * The columns of a grid or masonry at its widest: two at first, three from
   * md, and four from lg when set. Defaults to 3.
   */
  columns?: BlockGalleryColumns;
  /**
   * The shape a grid or carousel crops each image to: 1:1 (`square`), 4:3
   * (`landscape`) or 3:4 (`portrait`). Masonry keeps each image's own shape.
   * Defaults to `landscape`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /**
   * Makes each image a button that opens it large in a dialog, with every
   * image a slide in a carousel that the arrow keys move through. Closing it
   * puts focus on the button of the image it closed on. Defaults to false.
   */
  lightbox?: boolean;
  /** What a screen reader calls the lightbox's dialog. Defaults to "Image viewer". */
  lightboxLabel?: string;
  /** What a screen reader calls a `carousel` Gallery's carousel. Defaults to "Gallery". */
  label?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Banner ──────────────────────────────────────────────────────────────────

/**
 * A Banner's surface: a section's four tones, plus `brand`, the brand fill
 * with its own label colour, which the link, the timer and the dismiss button
 * take too.
 */
export type BannerTone = BlockTone | "brand";

/** When a Banner's countdown ends, and the units it shows. */
export type BannerCountdown = BlockBannerCountdownData;

/**
 * No slots. Other attributes, `class` included, fall through to the root
 * element.
 *
 * Emits `dismiss` when the dismiss button is pressed, as the banner hides
 * itself, and `countdownComplete` when the countdown reaches zero, or on load
 * when it already has: swap the message (and drop the countdown) there.
 */
export interface BannerProps {
  /**
   * `bar` is a full-width strip, for the top of the page. `floating` is a
   * rounded, raised strip; where it floats is the page's own CSS, such as
   * `position: fixed` at the foot of the window. `card` sits between sections,
   * or inside one, in a rounded panel. Defaults to `bar`.
   */
  variant?: BlockBannerVariant;
  /**
   * The banner's surface: the page's (`default`), its secondary (`subtle`),
   * the other mode's (`inverse`), none (`none`), or the brand fill (`brand`).
   * Defaults to `default`.
   */
  tone?: BannerTone;
  /**
   * A few words before the message: bold in a `bar` or `floating` banner, and
   * a heading over it in a `card`.
   */
  title?: string;
  /** The announcement: a sentence, set as one paragraph. */
  message: string;
  /** An icon before the text: a registered name, or a component. In a `card`, drawn in a FeaturedIcon. */
  icon?: IconName | IconComponent;
  /** A link after the message, such as "Read the release notes". */
  action?: BlockLink;
  /** A router link for an action that has a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /**
   * Show a button that hides the banner. Remembering that it was dismissed, so
   * it stays hidden on the next page, is the caller's: do it on `dismiss`.
   * Defaults to false.
   */
  dismissible?: boolean;
  /** The dismiss button's name. Defaults to "Dismiss". */
  dismissLabel?: string;
  /**
   * A countdown after the message, through Timer. It starts once the page has
   * loaded, so the server never renders a time the reader's clock then
   * changes; until then its space is held empty. Show days when the end may
   * be more than a day away: without them the hours wrap at 24.
   */
  countdown?: BannerCountdown;
  /** `card` only: the widest the card gets, as a Section's column. Defaults to `lg`. */
  width?: BlockWidth;
  /** `card` only: the title's heading level. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * names it. Defaults to "Announcement".
   */
  regionLabel?: string;
  /** The element to render instead of `<div>`. */
  as?: string;
}

// ── Awards ──────────────────────────────────────────────────────────────────

/** One award. */
export interface AwardItem extends BlockAwardItemData, Pick<BlockLink, "to" | "onClick"> {
  /**
   * The award's badge or the issuer's logo, drawn by the block's `#item-logo`
   * slot, which is given the item: an `<img>` or an inline SVG, which the
   * block sets to one height at its own width. Only an item with `logo` gets
   * the slot, so put whatever the slot reads here, such as an image's URL. It
   * is decoration, hidden from a screen reader, because the title and issuer
   * already say what it shows.
   */
  logo?: unknown;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `item-logo`,
 * scoped with `{ item, index }`, for each item that has a `logo`.
 */
export interface AwardsProps extends BlockSectionProps, BlockHeadingProps {
  /** The awards, in the order to show them. */
  items: AwardItem[];
  /**
   * `grid` sets each award's badge over its title, issuer and year, in
   * cells. `list` gives each a row, with the year at the end. Defaults to
   * `grid`.
   */
  variant?: BlockAwardsVariant;
  /**
   * Whether the heading, and a grid's rows, centre or start at the edge. A
   * grid's awards are always centred in their cells. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `grid` only: the columns at its widest, two across at first, three from
   * sm and these from md. Defaults to one per award up to six; past six,
   * whichever of six, five or four leaves the fullest last row, as a
   * LogoCloud's.
   */
  columns?: BlockAwardsColumns;
  /** A router link for awards that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Integrations ────────────────────────────────────────────────────────────

/** One integration. */
export interface IntegrationItem extends Omit<BlockIntegrationItemData, "icon" | "action"> {
  /**
   * The product's logo, drawn by the block's `#item-logo` slot, which is
   * given the item: an `<img>` with an empty `alt`, or an inline SVG. The
   * block sets it to 48px tall, and the name beside it names it. Only an item
   * with `logo` gets the slot, so put whatever the slot reads here, such as
   * an image's URL.
   */
  logo?: unknown;
  /** An icon, drawn in a FeaturedIcon when there is no logo: a registered name, or a component. */
  icon?: IconName | IconComponent;
  /**
   * Where to read about it or set it up. In `grid` the whole tile is this
   * link, named by the integration's name; in `cards` it is the card's link,
   * with its own label.
   */
  action?: BlockLink;
}

/** The category filter: an "all" option, then a segment per category. */
export interface IntegrationsFilter {
  /** The categories, in the order to show them. */
  categories: BlockIntegrationCategoryData[];
  /** The first option's text, which shows every integration, such as "All". */
  allLabel: string;
}

/** The search box. */
export interface IntegrationsSearch {
  /** The box's placeholder, such as "Search integrations". */
  placeholder?: string;
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `no-results` (shown
 * in place of the list when the filter and the search leave nothing, such as
 * a line and a way to ask for an integration: give it whenever there is a
 * `filter` or a `search`) and `item-logo`, scoped with `{ item, index }`, for
 * each item that has a `logo`.
 *
 * Emits `update:category` and `categoryChange` with a category's id, or
 * `null` for all, whenever the filter changes, and `update:query` and
 * `queryChange` with the search text whenever it changes, so
 * `v-model:category` and `v-model:query` control them.
 */
export interface IntegrationsProps extends BlockSectionProps, BlockHeadingProps {
  /** The integrations, in the order to show them. */
  items: IntegrationItem[];
  /**
   * `grid` sets each integration in a tile of logo and name; `cards` puts each
   * in a Card with its description and link. Defaults to `grid`.
   */
  variant?: BlockIntegrationsVariant;
  /**
   * The columns at the widest. Tiles show two across, three from 30rem, and
   * these from 45rem; cards one, two from 30rem, and these as Grid steps them.
   * Defaults to 4, or 3 for `cards`.
   */
  columns?: BlockIntegrationsColumns;
  /** Whether the heading and the controls centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Shows a category filter over the list, "all" first. */
  filter?: IntegrationsFilter;
  /** Shows a search box beside the filter. */
  search?: IntegrationsSearch;
  /** The chosen category's id, or `null` for all of them, controlled. Use `v-model:category`. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** The search text, controlled. Use `v-model:query`. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /**
   * What a screen reader hears after the filter or the search changes, with
   * `{count}` in place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /** A router link for item actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Contact ─────────────────────────────────────────────────────────────────

/** One field of a Contact form. The block holds its value and validates it. */
export type ContactField = BlockContactFieldData;

/** The question above the fields that sorts the message, answered with a SegmentedControl. */
export type ContactTopics = BlockContactTopicsData;

/** A way to get in touch beside or above the form: an address, a number, an office. */
export interface ContactMethod extends Omit<BlockContactMethodData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon: a registered name, or an icon component. */
  icon?: IconName | IconComponent;
  /** The address or number itself, as a link (`mailto:`, `tel:`). */
  action?: BlockLink;
}

/**
 * What `Contact` and `ContactDialog` share: the form, and where it is in
 * sending.
 *
 * Slots: `captcha` (between the fields and the button), `note` (under the
 * button, such as a privacy line with a link), and `success-message` and
 * `error-message` (the Alerts' bodies).
 *
 * Emits `update:topic` and `topicChange` with a topic's value whenever the
 * choice changes, so `v-model:topic` controls it, and `contactSubmit` with the
 * trimmed values when the form submits and every field is valid. Sending them
 * is the caller's: set `status` as it goes.
 */
export interface ContactFormProps {
  /**
   * The form's fields, in order. The block holds their values, validates them
   * when the form submits, and shows each error under its field.
   */
  fields: ContactField[];
  /** A question above the fields that sorts the message, such as "What is this about?". */
  topics?: ContactTopics;
  /** The chosen topic's value, controlled. Use `v-model:topic`. */
  topic?: string;
  /** The topic chosen at first. Defaults to the first option. */
  defaultTopic?: string;
  /**
   * Where the form is in sending, which the caller sets. `submitting` disables
   * the form and shows the button loading. `success` shows the success Alert,
   * resets the form and moves focus to the Alert. `error` shows the error
   * Alert and keeps what was typed. Defaults to `idle`.
   */
  status?: BlockContactStatus;
  /** The success Alert's title. The Alert shows when it has a title or a message. */
  successTitle?: string;
  /** The error Alert's title. The Alert shows when it has a title or a message. */
  errorTitle?: string;
  /**
   * Errors from the caller, such as a server's, by field name. They show under
   * their fields, over the block's own, until the field changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages. Defaults to "This field is required."
   * and "Enter a valid email address."
   */
  messages?: BlockContactMessagesData;
  /**
   * A field name. When set, the form holds a hidden field by that name that no
   * person can reach, and reports whether it was filled as the submission's
   * `trapped`. The block never drops a submission itself.
   */
  honeypot?: string;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `media` (`split`
 * only: beside the form, under the methods, such as a photo or a map), and
 * the form's own (`captcha`, `note`, `success-message`, `error-message`).
 *
 * Emits as the form does: see `ContactFormProps`.
 */
export interface ContactProps
  extends BlockSectionProps, BlockHeadingProps, Omit<ContactFormProps, "fields"> {
  /**
   * `split` sets the heading, the methods and the media beside the form from
   * the `md` breakpoint. `stacked` is one column: heading, form, then the
   * methods in a row. `cards` puts the methods in a row of Cards over the
   * form. Defaults to `split`.
   */
  layout?: BlockContactLayout;
  /**
   * Whether the heading centres or starts at the edge. Defaults to `start` for
   * `split`, and `center` for `stacked` and `cards`.
   */
  align?: BlockAlign;
  /** The form's fields. None means no form, which suits `cards`. */
  fields: ContactField[];
  /** The other ways to get in touch. */
  methods?: ContactMethod[];
  /** The submit button's text. Required when there are fields. */
  submitLabel?: string;
  /** A router link for method actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slots: `trigger` (the element that opens the dialog, such as a `<Button>`)
 * and the form's own (`captcha`, `note`, `success-message`, `error-message`).
 * `class` is added to the dialog's popup.
 *
 * Emits `update:open` and `openChange` when the dialog opens or closes, so
 * `v-model:open` controls it, and the form's own (see `ContactFormProps`). It
 * never closes itself after a submission: close it when `status` is
 * `success`, or leave the success Alert up.
 */
export interface ContactDialogProps extends ContactFormProps {
  /** Whether the dialog is open, controlled. Use `v-model:open`. */
  open?: boolean;
  /** Whether it starts open. Defaults to false. */
  defaultOpen?: boolean;
  /** The dialog's heading, and its accessible name. */
  title: string;
  /** A sentence under the title. */
  description?: string;
  /** The submit button's text. */
  submitLabel: string;
}

// ── Locations ───────────────────────────────────────────────────────────────

/** One line of a place's details, such as its hours or its phone number. */
export type LocationDetail = BlockLocationDetailData;

/** One place in a Locations block. */
export interface Location extends Omit<BlockLocationData, "action"> {
  /** A link under the details, such as "Get directions". */
  action?: BlockLink;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `map` (an image,
 * an embed, or a map engine's own element). The block ships no map; it gives
 * the slot a sized, rounded frame, which whatever is passed fills. Without
 * one, the places are a grid across the full width.
 *
 * Emits `locationActivate` with a place's id (or its name) when its name is
 * pressed, selected already or not, and `update:selected` with the same, so
 * `v-model:selected` controls it.
 */
export interface LocationsProps extends BlockSectionProps, BlockHeadingProps {
  /** The places, in reading order. */
  locations: Location[];
  /**
   * `split` sets the list beside the map from the md breakpoint, and stacks
   * them below it. `stacked` puts the map above the list, which is then a grid
   * of places. Defaults to `split`.
   */
  layout?: BlockLocationsLayout;
  /**
   * `split` only: the side the map is on. Below md the map comes first for
   * `start` and last for `end`. Defaults to `end`.
   */
  mapPosition?: BlockLocationsMapPosition;
  /**
   * Makes each place's name a button that says which place the map should
   * show. The block marks the selected place and does nothing else: moving the
   * map is the caller's, from `selected` or `locationActivate`. Defaults to
   * false.
   */
  selectable?: boolean;
  /**
   * The selected place's id (or its name, when it has no id), or `null` for
   * none. Controlled. Use `v-model:selected`.
   */
  selected?: string | null;
  /** The place selected at first, when uncontrolled. Defaults to `null`. */
  defaultSelected?: string | null;
  /** The accessible name of the map's frame. Defaults to "Map". */
  mapLabel?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A router link for the places' actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Wizard ──────────────────────────────────────────────────────────────────

/** One step of a Wizard. */
export interface WizardStep extends BlockWizardStepData {
  /**
   * The step's fields, drawn when the block has no `#step-content` slot: a
   * component or a VNode, or a string.
   */
  content?: string | Component | VNode;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `footer` (beside
 * the buttons, at the start edge: a way out, such as "Save and exit") and
 * `step-content`, scoped with `{ step, index }`, for the current step's
 * fields, in place of each step's own `content`. Only the current step's are rendered, so a field's value has to live
 * in the caller's own state to survive a step change.
 *
 * Emits `update:step` and `stepChange` with a step's id whenever the wizard
 * moves to it, so `v-model:step` controls it, and `wizardComplete` when the
 * last step's forward button passes `validateStep`.
 */
export interface WizardProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The steps, in order. Each needs an `id` and a `title` of its own: the
   * indicator tells its steps apart by their titles.
   */
  steps: WizardStep[];
  /**
   * `stacked` puts the step indicator across the top; `sidebar` puts it down
   * the side from 45rem, and across the top below that. Defaults to `stacked`.
   */
  layout?: BlockWizardLayout;
  /** Whether the heading and the steps centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The current step's id, controlled. Use `v-model:step`. */
  step?: string;
  /** The step shown at first. Defaults to the first step's id. */
  defaultStep?: string;
  /**
   * Asked before the wizard leaves a step forwards: `next`, or `complete` on
   * the last step. Return false, or a promise of it, to stay; showing why is
   * the caller's, in the step's own fields. While a promise is pending the
   * forward button shows loading and both buttons are disabled. A promise that
   * rejects stays too. Going back never asks. A prop, not an event, because it
   * returns an answer.
   */
  validateStep?: (step: string, direction: BlockWizardDirection) => boolean | Promise<boolean>;
  /** Shows the forward button loading, and holds the wizard still, while the caller submits. Defaults to false. */
  completing?: boolean;
  /** The back button's text, such as "Back". */
  backLabel: string;
  /** The forward button's text on every step but the last, such as "Continue". */
  nextLabel: string;
  /** The forward button's text on the last step, such as "Create account". */
  completeLabel: string;
  /**
   * When true, the indicator's earlier steps go back and the later ones can't
   * be jumped to. False makes every step in the indicator a way to move; a
   * jump forwards asks `validateStep` about the current step first. Defaults
   * to true.
   */
  linear?: boolean;
  /**
   * What a screen reader hears after each step change, before the step's
   * title, with `{current}` and `{total}` in place of the numbers. Defaults to
   * "Step {current} of {total}".
   */
  stepLabel?: string;
  /** Shown under an optional step's title in the indicator. Defaults to "Optional". */
  optionalLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── CookieConsent ───────────────────────────────────────────────────────────

/** One kind of cookie a visitor can allow or refuse. */
export type ConsentCategory = BlockConsentCategoryData;

/** A visitor's choices: each category's id, and whether it is allowed. */
export type Consent = BlockConsentData;

/** Which button saved a visitor's choices: `accept`, `reject` or `save`. */
export type ConsentSource = BlockConsentSource;

/**
 * Slot: `message` (what the cookies are for, in a sentence or two, usually
 * with a link to the policy). Other attributes, `class` included, fall
 * through to the banner's region, or to the `dialog` variant's body.
 *
 * Emits `update:consent` and `consentChange` with every category's choice
 * when a switch is flipped, and when accept or reject changes what the
 * switches show, so `v-model:consent` controls them; `consentSave` with the
 * choices and the button that saved them (`accept` sends every category true,
 * `reject` every optional one false, and `save` the switches as they are set:
 * storing the choice is the caller's, there); and `update:open` and
 * `openChange`, always with `false`, when the block closes itself, which it
 * does after any of its three saves, so `v-model:open` controls it.
 */
export interface CookieConsentProps {
  /**
   * `banner` is a strip that doesn't block the page, with the switches behind
   * its customize button. It positions nothing itself: pinning it to the foot
   * of the window is the page's own CSS. `dialog` is a modal dialog with the
   * switches in it, which Escape and a click outside don't close: a visitor
   * has to choose. Defaults to `banner`.
   */
  variant?: BlockCookieConsentVariant;
  /** Whether it is showing, controlled. Closed, it renders nothing. Use `v-model:open`. */
  open?: boolean;
  /** Whether it starts out showing. Defaults to true. */
  defaultOpen?: boolean;
  /** A few words over the message. The `dialog` variant's heading, and its name. */
  title?: string;
  /**
   * The kinds of cookie, each with a switch. A `required` one is on and can't
   * be turned off; say why in its `description`.
   */
  categories: ConsentCategory[];
  /** The switches' state, controlled. A required category is on whatever this says. Use `v-model:consent`. */
  consent?: Consent;
  /**
   * The switches' state to start from. Defaults to the required categories on
   * and the rest off.
   */
  defaultConsent?: Consent;
  /** The accept button's text, such as "Accept all". */
  acceptLabel: string;
  /**
   * The reject button's text, such as "Reject all". It is drawn exactly as the
   * accept button is, at the same size.
   */
  rejectLabel: string;
  /**
   * `banner` only: the text of the button that opens the switches, such as
   * "Customize". Required when a category is optional; without it the button
   * isn't drawn.
   */
  customizeLabel?: string;
  /**
   * The text of the button that saves the switches as set, such as "Save
   * choices". Required when a category is optional; without it the button
   * isn't drawn.
   */
  saveLabel?: string;
  /**
   * `banner` only: the heading of the dialog its customize button opens, and
   * that dialog's name. Required when a category is optional.
   */
  preferencesTitle?: string;
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * names it, and of a dialog with no heading. Defaults to "Cookie consent".
   */
  regionLabel?: string;
  /**
   * The element to render instead of the block's own `<div>`: the banner's
   * region, or the `dialog` variant's body.
   */
  as?: string;
}

// ── StatusPage ──────────────────────────────────────────────────────────────

/** A button under a StatusPage's text: a link, drawn as a Button of its own `intent`. */
export interface StatusPageAction extends BlockLink {
  /** Defaults to `primary` for the first action and `secondary` for the rest. */
  intent?: BlockButtonIntent;
}

/**
 * Slots: the default (anything under the actions, such as a search field or
 * an error's id) and `media` (`split` only: an illustration beside the text).
 */
export interface StatusPageProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * What the page reports: a page that wasn't found (`not-found`), something
   * that failed (`error`), something that worked (`success`) or a planned
   * outage (`maintenance`). It picks the icon, its colour and how the page is
   * announced: an `error` is `role="alert"`, a `success` `role="status"`, and
   * the others have no role. It says nothing about the copy. Defaults to
   * `not-found`.
   */
  status?: BlockStatusPageStatus;
  /**
   * `centered` is one column, at most 40rem wide. `split` puts `media` beside
   * the text once the section is 45rem wide, and under it narrower. Defaults
   * to `centered`.
   */
  layout?: BlockStatusPageLayout;
  /**
   * Where the text sits in its column: on its axis (`center`) or at its start
   * edge (`start`). Defaults to `center` when `centered` and `start` when
   * `split`.
   */
  align?: BlockAlign;
  /** An icon in place of the status's own. It keeps the status's colour. */
  icon?: IconName | IconComponent;
  /**
   * A large, quiet figure above the title, such as "404". Decoration: it is
   * hidden from a screen reader, so the title has to say what happened.
   */
  code?: string;
  /**
   * What happened, as a heading at `headingLevel`. It also names the section,
   * unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** The ways out, as buttons under the text, such as "Back to home". */
  actions?: StatusPageAction[];
  /** A router link for actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /**
   * The title's heading level. Defaults to 1, since this block is usually the
   * whole page.
   */
  headingLevel?: BlockHeadingLevel;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Reviews ─────────────────────────────────────────────────────────────────

/** The ratings behind the summary: the average, how many, and how they are spread. */
export type ReviewSummary = BlockReviewSummaryData;

/** One review. Its body is set as one paragraph. */
export type Review = BlockReviewItemData;

/**
 * Slots: `actions` (buttons or links beside the heading), `action` (in the
 * summary, under the distribution, such as a "Write a review" button),
 * `footer` (under the list, such as pagination or a "Show more" button) and
 * `no-reviews` (shown in place of the list when there are no reviews).
 */
export interface ReviewsProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The average, the number of ratings and how the scores are spread. The
   * block does no averaging of its own: without a summary it shows the list
   * alone.
   */
  summary?: ReviewSummary;
  /** The reviews, in reading order. */
  reviews: Review[];
  /**
   * `stacked` puts the summary above the list, in a reading column. `split`
   * sets it beside the list from the md breakpoint, where it stays in view as
   * the list scrolls. Defaults to `stacked`.
   */
  layout?: BlockReviewsLayout;
  /** The scale the ratings are out of. Defaults to 5. */
  max?: number;
  /**
   * The line under the average, such as "Based on 128 reviews". The caller
   * writes it, plural and all.
   */
  summaryLabel?: string;
  /**
   * Each rating in words, for a screen reader, with `{rating}` and `{max}`
   * replaced. The stars themselves are hidden from it. Defaults to
   * "{rating} out of {max} stars".
   */
  ratingLabel?: string;
  /**
   * A distribution row's label, with `{stars}` replaced: shown before the bar,
   * and the bar's accessible name. Defaults to "{stars}-star".
   */
  distributionLabel?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── CollectionHeader ────────────────────────────────────────────────────────

/** The search box. */
export interface CollectionHeaderSearch {
  /** The box's placeholder, such as "Search posts". */
  placeholder?: string;
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `featured` (one
 * highlighted entry, under the heading and above the controls: a BlogPosts
 * with one post, or a card of the page's own).
 *
 * Emits `update:category` and `categoryChange` with a category's id, or
 * `null` for all, whenever the filter changes, and `update:query` and
 * `queryChange` with the search text whenever it changes, so
 * `v-model:category` and `v-model:query` control them.
 */
export interface CollectionHeaderProps extends BlockSectionProps, BlockHeadingProps {
  /** Whether the heading and the controls start at the edge or centre. Defaults to `start`. */
  align?: BlockCollectionHeaderAlign;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: BlockHeadingLevel;
  /**
   * The categories the page's list can be narrowed to, in the order to show
   * them: a tab for every category, after one that shows them all. Without
   * them there is no filter.
   */
  categories?: BlockCategoryData[];
  /** The first tab's text, which shows every entry, such as "All". Required with `categories`. */
  allLabel?: string;
  /** The chosen category's id, or `null` for all of them, controlled. Use `v-model:category`. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Shows a search box beside the filter. The page narrows its own list by the text. */
  search?: CollectionHeaderSearch;
  /** The search text, controlled. Use `v-model:query`. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── DetailHeader ────────────────────────────────────────────────────────────

/** One step of the trail above the title. The last is the current page. */
export type DetailHeaderBreadcrumb = BlockLink;

/** Who wrote or is hosting the entry, and when. */
export type DetailHeaderByline = BlockBylineData;

/** When the countdown ends, and the units it shows. */
export type DetailHeaderCountdown = BlockDetailCountdownData;

/** A label and a value in the row of facts. */
export interface DetailHeaderMetaItem extends BlockMetaItemData {
  /** Makes the value a link through the block's `linkAs`, such as `"/clients/ottermill"`. */
  to?: string | object;
  /** Runs when the value's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * Slots: `actions` (buttons under the text, such as Register and Share) and
 * `media` (the cover image or video: an `<img>` with its `width` and
 * `height`, or a `<video>`; in `cover` it is cropped to fill the panel).
 *
 * Emits `countdownComplete` when the countdown reaches zero, or on load when
 * it already has.
 */
export interface DetailHeaderProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * `stacked` puts the media under the text. `split` puts it beside the text
   * once the section is 45rem wide. `cover` lays the text over the media, on a
   * scrim, in light text whatever the page's mode and the section's `tone`.
   * Defaults to `stacked`.
   */
  layout?: BlockDetailHeaderLayout;
  /** Whether the text starts at the edge or centres. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * The trail back to the entry's collection, from the root to this page. The
   * last is the current page and is never a link. The others link through
   * `linkAs` when they have a `to`, and as a plain `<a href>` otherwise.
   */
  breadcrumbs?: DetailHeaderBreadcrumb[];
  /** The trail's accessible name. Defaults to "Breadcrumb". */
  breadcrumbLabel?: string;
  /** Short labels above the title, such as the entry's category. Drawn as Tags. */
  tags?: string[];
  /** The entry's title. */
  title: string;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: BlockHeadingLevel;
  /** The author as an AvatarLabel, then the date and a short fact such as the reading time. */
  byline?: DetailHeaderByline;
  /**
   * A row of facts, each a label over its value: an event's date, place and
   * price, or a case study's client, year and role.
   */
  meta?: DetailHeaderMetaItem[];
  /**
   * A countdown to a moment, such as an event's start, through Timer. It
   * starts once the page has loaded, so the server never renders a time the
   * reader's clock then changes; until then its space is held empty. Show days
   * when the end may be more than a day away: without them the hours wrap at 24.
   */
  countdown?: DetailHeaderCountdown;
  /** `split` only: the side the media sits on. Defaults to `end`. */
  mediaPosition?: BlockDetailHeaderMediaPosition;
  /** A router link for breadcrumbs and facts that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── BlogPosts ───────────────────────────────────────────────────────────────

/** One post. Its title is the link to it. */
export interface BlogPost extends BlockBlogPostData {
  /**
   * Where the block's `linkAs` goes. With it and a `linkAs`, or with an
   * `href`, the title is a link that covers the whole card; without either,
   * the card is not a link.
   */
  to?: string | object;
  /** Runs when the post's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `no-posts` (shown
 * in place of the list when `posts` is empty, such as a line and a link) and
 * `footer` (under the list, such as a Pagination or a "Load more" button).
 */
export interface BlogPostsProps extends BlockSectionProps, BlockHeadingProps {
  /** The posts, in the order to show them. The block doesn't sort, page or filter them. */
  posts: BlogPost[];
  /**
   * `grid` sets the posts in equal cards. `list` gives each a row, with the
   * image at the start from 45rem and above the text below it. `featured`
   * draws the first post large, its image beside its text from 45rem, and the
   * rest as a grid. Defaults to `grid`.
   */
  variant?: BlockBlogPostsVariant;
  /**
   * The columns of a `grid`, and of a `featured` block's rest, at the widest:
   * one at first, then as Grid steps them. Defaults to 3.
   */
  columns?: BlockBlogPostsColumns;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A router link for posts that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Portfolio ───────────────────────────────────────────────────────────────

/** One project. Its title is the link to it. */
export interface PortfolioItem extends BlockPortfolioItemData {
  /**
   * Where the block's `linkAs` goes. With it and a `linkAs`, or with an
   * `href`, the title is a link that covers the whole card; without either,
   * the card is not a link.
   */
  to?: string | object;
  /** Runs when the project's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

/** The category filter: an "all" tab, then a tab per category. */
export interface PortfolioFilter {
  /** The categories, in the order to show them. */
  categories: BlockCategoryData[];
  /** The first tab's text, which shows every project, such as "All work". */
  allLabel: string;
}

/**
 * Slots: `actions` (buttons or links beside the heading) and `no-results`
 * (shown in place of the list when there is nothing to show, such as a line
 * and a way back to all of them: give it whenever there is a `filter`).
 *
 * Emits `update:category` and `categoryChange` with a category's id, or
 * `null` for all, whenever the filter changes, so `v-model:category` controls
 * it.
 */
export interface PortfolioProps extends BlockSectionProps, BlockHeadingProps {
  /** The projects, in the order to show them. */
  items: PortfolioItem[];
  /**
   * `grid` sets the projects in equal cells, each image cropped to
   * `aspectRatio`. `masonry` flows them down columns, each image at its own
   * shape. Defaults to `grid`.
   */
  variant?: BlockPortfolioVariant;
  /**
   * The columns at the widest: one at first, two from 30rem, and three from
   * 60rem. Defaults to 3.
   */
  columns?: BlockPortfolioColumns;
  /** `grid` only: the shape each image is cropped to. Defaults to `landscape`, 4:3. */
  aspectRatio?: BlockGalleryAspectRatio;
  /** Whether the heading and the filter centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Shows a category filter over the list, "all" first. */
  filter?: PortfolioFilter;
  /** The chosen category's id, or `null` for all of them, controlled. Use `v-model:category`. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /**
   * What a screen reader hears after the filter changes, with `{count}` in
   * place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** A router link for projects that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Careers ─────────────────────────────────────────────────────────────────

/** One opening. */
export interface CareersJob extends BlockCareersJobData {
  /**
   * Where the block's `linkAs` goes. With it and a `linkAs`, or with an
   * `href`, the whole row is one link, named by the title.
   */
  to?: string | object;
  /** Runs when the job's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `no-jobs` (shown in
 * place of the openings when there are none: no job is open, or the chosen
 * department has none; a line, or an EmptyState; always give it) and `footer`
 * (under the openings, such as a line for readers who don't see their role).
 *
 * Emits `update:department` and `departmentChange` with a department's id, or
 * `null` for all, whenever the filter changes, so `v-model:department`
 * controls it.
 */
export interface CareersProps extends BlockSectionProps, BlockHeadingProps {
  /** The openings, in the order to show them within each department. */
  jobs: CareersJob[];
  /**
   * The departments, which name the groups, order them and fill the filter. A
   * department with no opening draws no group, though the filter still lists
   * it. A job whose `department` isn't here goes in a last group, headed by
   * `otherLabel`.
   */
  departments: BlockCategoryData[];
  /**
   * The heading of the last group, which holds the jobs whose department isn't
   * in `departments`, such as "Other". Needed only when there can be such
   * jobs: without it that group has no heading and no count.
   */
  otherLabel?: string;
  /** Whether the heading, the filter and the footer centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * How readers narrow the openings to one department: a row of `tabs`, or a
   * `select`, which holds any number of departments in one line; `none` draws
   * no filter, and `department` then narrows nothing. Defaults to `tabs`. The
   * filter is drawn only while there is something to narrow: a department
   * listed and a job open.
   */
  filter?: BlockCareersFilter;
  /** The filter's first option, which shows every department, such as "All". Required unless `filter` is `none`. */
  allLabel?: string;
  /** The chosen department's id, or `null` for all of them, controlled. Use `v-model:department`. */
  department?: string | null;
  /** The department chosen at first. Defaults to `null`, all of them. */
  defaultDepartment?: string | null;
  /** The filter's accessible name. Defaults to "Department". */
  filterLabel?: string;
  /**
   * What a screen reader hears after the filter changes, with `{count}` in
   * place of the number of openings left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /**
   * What a screen reader hears for the number beside a department's name,
   * with `{count}` in its place. The default is "Openings: {count}".
   */
  openingsLabel?: string;
  /** A router link for jobs that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Events ──────────────────────────────────────────────────────────────────

/** One event. */
export interface EventItem extends Omit<BlockEventData, "action"> {
  /**
   * Where the block's `linkAs` goes. With it and a `linkAs`, or with an
   * `href`, the whole row or card is one link, named by the title.
   */
  to?: string | object;
  /** Runs when the event's link is followed. */
  onClick?: (event: MouseEvent) => void;
  /**
   * The button beside or under the event, such as "Register". It stays its
   * own button inside a linked event.
   */
  action?: BlockLink;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `no-events` (shown
 * in place of the list when `events` is empty, such as a line or an
 * EmptyState) and `footer` (under the list, such as a link to past events).
 */
export interface EventsProps extends BlockSectionProps, BlockHeadingProps {
  /** The events, in the order to show them. The block doesn't sort them. */
  events: EventItem[];
  /**
   * `list` gives each event a row beside its date block, with its action at
   * the row's end. `cards` puts each in a Card, with its picture on top and
   * the date block over the picture's corner. Defaults to `list`.
   */
  variant?: BlockEventsVariant;
  /**
   * `cards` only: the columns at the widest, one across at first and stepped
   * as Grid steps them. Defaults to 3.
   */
  columns?: BlockEventsColumns;
  /** Whether the heading and the footer centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A router link for events and actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Changelog ───────────────────────────────────────────────────────────────

/** One line in a release. */
export interface ChangelogChange extends BlockChangelogChangeData {
  /** Where the block's `linkAs` goes, for the link at the end of the line. */
  to?: string | object;
}

/** One release. */
export interface ChangelogRelease extends Omit<BlockChangelogReleaseData, "changes"> {
  /**
   * Longer prose under the summary, drawn by the block's `#release-content`
   * slot, which is given the release: a Prose block of migration notes, say.
   * Only a release with `content` gets the slot, so put whatever the slot
   * reads here. The block styles nothing inside it.
   */
  content?: unknown;
  changes?: ChangelogChange[];
}

/**
 * Slots: `actions` (buttons or links beside the heading), `footer` (under the
 * list, such as a link to older releases) and `release-content`, scoped with
 * `{ release, index }`, for each release that has `content`.
 */
export interface ChangelogProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The releases, newest first: the block draws them in the order given, and
   * sorts nothing.
   */
  releases: ChangelogRelease[];
  /**
   * `rail` sets each release's version, badge and date in a narrow column at
   * the start once the section is 45rem wide, where they stay in view while
   * the release scrolls, beside a line with a dot per release; narrower, it is
   * `list`. `list` sets one release under another, the version and date as a
   * heading line. Defaults to `rail`.
   */
  variant?: BlockChangelogVariant;
  /**
   * The Tag text of each kind of change. Defaults to "Added", "Changed",
   * "Fixed", "Removed" and "Security"; name only the ones to replace.
   */
  changeLabels?: Partial<Record<BlockChangelogChangeType, string>>;
  /**
   * Gather a release's changes by kind, under one Tag per kind, in the order
   * added, changed, fixed, removed, security, then those with no kind. False
   * keeps the order given, with a Tag on each line. Defaults to true.
   */
  groupChanges?: boolean;
  /**
   * The name of the link at the end of a change that has an `href`, which is
   * drawn as an icon. The change's text follows it, so each link's name is its
   * own. Defaults to "View change".
   */
  changeLinkLabel?: string;
  /** Whether the heading, and the column under it, centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A router link for changes that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── LinkPage ────────────────────────────────────────────────────────────────

/** One of the stacked links. */
export interface LinkPageItem extends Omit<BlockLinkPageItemData, "icon">, BlockLink {
  /** An icon before the label: a registered name, or an icon component. */
  icon?: IconName | IconComponent;
}

/** One of the links under the stack. */
export interface LinkPageSocial extends Omit<BlockLinkPageSocialData, "icon">, BlockLink {
  /** An icon, drawn in place of the label, which then names the link. */
  icon?: IconName | IconComponent;
}

/**
 * Slot: `footer` (at the foot of the page, such as a "Made with" line). Other
 * attributes, `class` included, fall through to the root element.
 */
export interface LinkPageProps {
  /**
   * Whose page it is: the page's heading, and the initials the avatar shows
   * without a picture.
   */
  name: string;
  /** A picture's URL, for the avatar. */
  avatar?: string;
  /** A line under the name. */
  description?: string;
  /**
   * The links, one full-width button each, in the order given: `secondary`,
   * or `primary` for one marked `featured`.
   */
  links: LinkPageItem[];
  /** Links under the stack, such as social profiles: icons alone, each named by its label. */
  socials?: LinkPageSocial[];
  /**
   * The page's surface, as a Section's: `default`, `subtle`, `inverse` (the
   * page's other mode) or `none`. Defaults to `default`.
   */
  tone?: BlockTone;
  /**
   * At least as tall as the window, with the column centred in it, for a page
   * that has nothing else on it. False makes it as tall as its content.
   * Defaults to true.
   */
  fill?: boolean;
  /** The name's heading level. Defaults to 1: the name is the page's heading. */
  headingLevel?: BlockHeadingLevel;
  /** The name of the links' navigation landmark. Defaults to "Links". */
  linksLabel?: string;
  /** The name of the list of `socials`. Defaults to "Social profiles". */
  socialsLabel?: string;
  /** A router link for links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<div>`, such as `"main"`. */
  as?: string;
}

// ── PageLoader ──────────────────────────────────────────────────────────────

/**
 * Slot: the default, what is loading. Given, the loader wraps it: while the
 * indicator shows it lies over the content, which is dimmed, `aria-busy` and
 * `inert`. Without it the loader is the indicator alone. Other attributes,
 * `class` included, fall through to the root element.
 */
export interface PageLoaderProps {
  /**
   * `spinner` turns in the middle of the loader's area. `bar` sweeps along its
   * top edge. Defaults to `spinner`.
   */
  variant?: BlockPageLoaderVariant;
  /**
   * Whether the page is loading. False renders nothing, or the default slot
   * alone when it wraps any. Defaults to true.
   */
  loading?: boolean;
  /**
   * How long to wait, in milliseconds, before showing anything, so a load
   * that finishes sooner shows no flash. The wait starts once the page's
   * script has run: the server renders a delayed loader as its empty wrapper.
   * Defaults to 0.
   */
  delay?: number;
  /**
   * What is loading: the indicator's accessible name, and the text under the
   * spinner with `showLabel`. Defaults to "Loading".
   */
  label?: string;
  /** `spinner` only: show the label under the spinner. Defaults to false. */
  showLabel?: boolean;
  /**
   * Cover the whole window, for a page that is loading. False fills the
   * loader's container, at least 12rem tall, so it can stand in for one region
   * of a page. Defaults to false.
   */
  fill?: boolean;
  /** The element to render instead of `<div>`. */
  as?: string;
}

// ── ProductCard ─────────────────────────────────────────────────────────────

/** One product. Its title is the link to it. */
export interface Product extends BlockProductData {
  /**
   * Where the block's `linkAs` goes. With it and a `linkAs`, or with an
   * `href`, the title is the link, stretched over the whole card.
   */
  to?: string | object;
  /** Runs when the product's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

/** The screen-reader words a product's rating and reduced price are read by. */
export interface ProductLabelProps {
  /**
   * The rating in words, with `{value}` for the rating and `{max}` for the
   * scale's top. Read once; the stars are a picture. Defaults to
   * "{value} out of {max} stars".
   */
  ratingLabel?: string;
  /**
   * How many reviews the rating is the average of, in words, with `{count}`
   * for the number. Defaults to "Reviews: {count}".
   */
  reviewsLabel?: string;
  /**
   * How the price before a reduction is read, with `{price}` for the amount,
   * so a screen reader hears more than a struck-through number. Used only for
   * a price with a `compareAt`. Defaults to "Was {price}".
   */
  compareAtLabel?: string;
  /**
   * How the price to pay is read beside a `compareAt`, with `{price}` for the
   * amount. Used only for a price with a `compareAt`. Defaults to "Now {price}".
   */
  priceLabel?: string;
}

/**
 * Slot: `actions` (beside the add button: a wishlist toggle, a quick-view
 * button). Other attributes, `class` included, fall through to the root
 * element.
 *
 * Emits `productAdd` with the product's id when its add button is pressed.
 */
export interface ProductCardProps extends ProductLabelProps {
  /** The product to show. Every amount in it is text, formatted by the caller. */
  product: Product;
  /**
   * `stacked` sets the image over the text. `row` sets it at the card's start,
   * beside the text, at every width. Defaults to `stacked`.
   */
  layout?: BlockProductCardLayout;
  /**
   * The shape the image is cropped to: 1:1 (`square`), 4:3 (`landscape`) or
   * 3:4 (`portrait`). Defaults to `square`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /** The title's heading level. Defaults to 3. */
  headingLevel?: BlockHeadingLevel;
  /**
   * The add button's text, such as "Add to cart". Without it the card has no
   * add button.
   */
  addLabel?: string;
  /**
   * The add button's text for a product that is `unavailable`, such as "Sold
   * out"; the button is disabled. Give it with `addLabel` whenever a product
   * can be unavailable: without it, the disabled button keeps `addLabel`.
   */
  unavailableLabel?: string;
  /** Shows the add button as pending, while the caller's request runs. */
  adding?: boolean;
  /** A router link for a product that has a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<article>`. */
  as?: string;
}

// ── ProductGrid ─────────────────────────────────────────────────────────────

/** One product of a ProductGrid. */
export interface ProductGridProduct extends Product {
  /**
   * Beside the product's add button: a wishlist toggle, a quick-view button,
   * drawn by the block's `#product-actions` slot, which is given the product.
   * Only a product with `actions` gets the slot, so put whatever the slot
   * reads here, or `true`.
   */
  actions?: unknown;
}

/** A ProductGrid's sort: the orders to choose from, and the Select's name. */
export interface ProductGridSort {
  /** The orders, as the Select's options. */
  options: BlockSortOptionData[];
  /** The Select's accessible name, such as "Sort by". */
  label: string;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `toolbar` (in the
 * toolbar, before the sort: a button that opens the filters, a view switch),
 * `no-products` (in place of the list when `products` is empty) and `footer`
 * (under the list, such as a Pagination). The scoped slot
 * `#product-actions="{ product, index }"` goes beside a product's add button,
 * for each product that has `actions`.
 *
 * Emits `productAdd` with a product's id when its add button is pressed, and
 * `update:sortValue` and `sortChange` with the chosen order's value, so
 * `v-model:sort-value` controls the sort.
 */
export interface ProductGridProps extends BlockSectionProps, BlockHeadingProps, ProductLabelProps {
  /** The products, in the order to show them. The block doesn't sort, page or filter them. */
  products: ProductGridProduct[];
  /**
   * `grid` sets the products in equal cards. `list` gives each a row, its
   * image at the start. Defaults to `grid`.
   */
  variant?: BlockProductGridVariant;
  /**
   * The columns of a `grid` at the widest: one at first, then as Grid steps
   * them. Defaults to 3.
   */
  columns?: BlockProductGridColumns;
  /**
   * The shape every card's image is cropped to: 1:1 (`square`), 4:3
   * (`landscape`) or 3:4 (`portrait`). Defaults to `square`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /**
   * Each card's add button text, such as "Add to cart". Without it the cards
   * have no add button.
   */
  addLabel?: string;
  /**
   * The add button's text for a product that is `unavailable`, such as "Sold
   * out"; the button is disabled. Give it with `addLabel` whenever a product
   * can be unavailable: without it, the disabled button keeps `addLabel`.
   */
  unavailableLabel?: string;
  /** The id of the one product whose add button shows as pending. */
  addingId?: string;
  /**
   * A Select in the toolbar, to choose the order. The block only reports the
   * choice: the caller sorts `products`.
   */
  sort?: ProductGridSort;
  /** The chosen order, controlled. Use `v-model:sort-value`. */
  sortValue?: string;
  /** The order chosen at first, uncontrolled. */
  defaultSortValue?: string;
  /**
   * Text at the toolbar's start, such as "24 products", in the caller's own
   * words. Plain text: see `announceCount`.
   */
  countLabel?: string;
  /**
   * Makes the count a polite live region (`role="status"`), so a change to
   * `countLabel` is announced. Off by default, because a page usually has
   * something that already announces the result, such as CategoryFilters'
   * `resultsLabel`, and the count would be heard twice. Set it when nothing
   * else on the page does.
   */
  announceCount?: boolean;
  /** A router link for products that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ProductHeader ───────────────────────────────────────────────────────────

/** A price as it is shown: the amount, the old price struck through, and a note. */
export type ProductHeaderPrice = BlockProductPriceData;

/** One picture in a ProductHeader's gallery. */
export type ProductHeaderImage = BlockImageData;

/** One thing the buyer chooses about the product, such as its size. */
export type ProductHeaderOption = BlockProductOptionData;

/** What the buyer has chosen: each option's `name` against the chosen value. */
export type ProductHeaderSelection = BlockProductSelectionData;

/** What `addToCart` is given: the selection and the quantity. */
export type ProductHeaderAddToCart = BlockAddToCartData;

/**
 * Slots: `actions` (a second button beside the add button, such as "Buy
 * now"), `details` (under the buy box: delivery notes, or an Accordion of
 * details) and the default (below everything, across the section's width).
 *
 * Emits `update:selection` and `selectionChange` with the whole selection
 * whenever one option changes, and `update:quantity` and `quantityChange`
 * with the quantity, from 1 to `maxQuantity`, so `v-model:selection` and
 * `v-model:quantity` control them; and `addToCart` with both when the buyer
 * adds the product, by the button or by Enter in the quantity field.
 */
export interface ProductHeaderProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "headingLevel">, ProductLabelProps {
  /** The product's name. */
  title: string;
  /** The title's heading level. Defaults to 1: a product's page is about the product. */
  headingLevel?: BlockHeadingLevel;
  /**
   * The product's pictures, in order. Two or more are a carousel with a
   * thumbnail each; one is shown alone, with no controls. Each needs `alt`
   * text, and its `width` and `height` so the page holds its space.
   */
  images?: ProductHeaderImage[];
  /** What a screen reader calls the gallery. Defaults to "Product images". */
  galleryLabel?: string;
  /**
   * What a screen reader calls each thumbnail's button, with `{index}` for its
   * position and `{count}` for how many there are. Defaults to
   * "Show image {index} of {count}".
   */
  imageLabel?: string;
  /** Which side the gallery takes from 45rem. Narrower, it is always on top. Defaults to `start`. */
  mediaPosition?: BlockProductHeaderMediaPosition;
  /**
   * The price, as text: the block formats nothing. Pass the price for the
   * current selection when it changes with it.
   */
  price: ProductHeaderPrice;
  /** The average rating, drawn as stars to the nearest half and read once, in words. */
  rating?: BlockProductRatingData;
  /** Makes the rating a link, such as to the reviews further down the page. */
  ratingHref?: string;
  /** Where the block's `linkAs` takes the rating's link. With it and a `linkAs`, the rating is a link. */
  ratingTo?: string | object;
  /** Short labels over the title, such as "New". Drawn as Tags. */
  badges?: BlockProductBadgeData[];
  /** A line about availability, such as "Only 3 left". */
  stock?: string;
  /** Out of stock: the buy box is disabled and the add button says `unavailableLabel`. */
  unavailable?: boolean;
  /** The disabled button's text, such as "Sold out". Give it with `unavailable`. */
  unavailableLabel?: string;
  /** What the buyer chooses between, such as a size and a colour. */
  options?: ProductHeaderOption[];
  /** The selection, controlled: each option's `name` against a value. Use `v-model:selection`. */
  selection?: ProductHeaderSelection;
  /** The selection at first. Defaults to each option's first value that isn't disabled. */
  defaultSelection?: ProductHeaderSelection;
  /** The quantity, controlled. Use `v-model:quantity`. */
  quantity?: number;
  /** The quantity at first. Defaults to 1. */
  defaultQuantity?: number;
  /** The most the buyer may add at once. Defaults to 99. */
  maxQuantity?: number;
  /** Whether the buyer can set a quantity. Defaults to true. */
  showQuantity?: boolean;
  /** The quantity field's label, such as "Quantity". Give it while the field shows. */
  quantityLabel?: string;
  /** The add button's text, such as "Add to cart". */
  addLabel: string;
  /** Shows the add button's pending state while the caller's request runs. */
  adding?: boolean;
  /** A router link for the rating's link when it has a `ratingTo`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── CategoryFilters ─────────────────────────────────────────────────────────

/** One group of filters: checkboxes, radios or a range. */
export type CategoryFiltersGroup = BlockFilterGroupData;

/**
 * What is chosen, by group id: a `checkbox` group's ticked values, a `radio`
 * group's one value in a list, or a `range` group's `[low, high]`. A group
 * with nothing chosen is absent.
 */
export type CategoryFiltersValue = BlockFiltersValueData;

/**
 * Slot: the default, what the filters narrow, such as a ProductGrid. Given
 * it, the block lays it out beside the panel from 45rem, and under the
 * trigger below that. Other attributes, `class` included, fall through to the
 * root element.
 *
 * Emits `update:value` and `filtersChange` with the whole value whenever a
 * filter changes, so `v-model:value` controls it. A range reports as it is
 * dragged, so hold a request back until the changes stop.
 */
export interface CategoryFiltersProps {
  /** The groups, in the order to show them. Each opens and closes, and starts open. */
  groups: CategoryFiltersGroup[];
  /** What is chosen, controlled. Use `v-model:value`. */
  value?: CategoryFiltersValue;
  /** What is chosen at first. Defaults to nothing, `{}`. */
  defaultValue?: CategoryFiltersValue;
  /**
   * `inline` keeps the panel in place at every width. `responsive` keeps it
   * in place where the block is 45rem wide or more, and narrower puts it in
   * a Sheet behind a button. Defaults to `responsive`.
   */
  variant?: BlockCategoryFiltersVariant;
  /** The panel's heading, and the Sheet's title, such as "Filters". */
  title: string;
  /** The title's heading level. Each group's is one below. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** `responsive` only: the text of the button that opens the Sheet, such as "Filters". */
  triggerLabel?: string;
  /** `responsive` only: the text of the button at the Sheet's foot that closes it, such as "Show results". */
  applyLabel?: string;
  /** The text of a button that clears every filter, shown while anything is chosen. */
  clearLabel?: string;
  /** Shows what is chosen as removable chips above the groups. Defaults to true. */
  showActive?: boolean;
  /**
   * What a screen reader calls a chip's remove button, with `{label}` for the
   * filter's own. Defaults to "Remove filter: {label}".
   */
  removeLabel?: string;
  /**
   * The count in the trigger in words, with `{count}`. Defaults to
   * "Active filters: {count}".
   */
  activeCountLabel?: string;
  /** What a screen reader calls a range's low slider. Defaults to "Minimum". */
  rangeMinLabel?: string;
  /** What a screen reader calls a range's high slider. Defaults to "Maximum". */
  rangeMaxLabel?: string;
  /**
   * How many results the filters leave, in the caller's words, such as "24
   * products". Shown at the Sheet's foot, and announced politely when it
   * changes.
   */
  resultsLabel?: string;
  /** The element to render instead of `<div>`. */
  as?: string;
}

// ── Cart ────────────────────────────────────────────────────────────────────

/** One line of a cart. Every amount is the text to show: the block does no sums. */
export interface CartLine extends BlockCartLineData {
  /** Where the block's `linkAs` goes. With it and a `linkAs`, or with an `href`, the title is a link. */
  to?: string | object;
}

/**
 * Slots: `trigger` (`drawer` only: the element that opens it, such as a
 * `<Button>`), `actions` (`page` only: beside the heading), `empty` (what
 * shows when there are no lines, such as an EmptyState; always give it),
 * `note` (above the sums: a promo-code field, a shipping note) and `footer`
 * (under the buttons: payment marks, small print). A drawer takes `class` and
 * any other attribute on the Sheet's popup; a page, on its section.
 *
 * Emits `lineQuantityChange` with a line's id and its new quantity, from 1 to
 * the line's `maxQuantity`, and `lineRemove` with a line's id when its remove
 * button is pressed: the block holds no cart, so change `lines` from these.
 * Once a removed line leaves `lines`, focus moves to the next line's remove
 * button, or the previous one's, or the empty state. Also `checkout` and
 * `continue` when those buttons are pressed, and `update:open` and
 * `openChange` when a drawer opens or closes, so `v-model:open` controls it.
 */
export interface CartProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * `drawer` opens the cart in a Sheet from the edge, from the `trigger` slot
   * or the `open` prop. `page` is a section of a page, with the sums beside
   * the lines from the `lg` breakpoint. Defaults to `drawer`.
   *
   * A drawer has no use for `tone`, `padding`, `width`, the `actions` slot,
   * `headingLevel` or `as`.
   */
  variant?: BlockCartVariant;
  /** The cart's lines, in order. With none, the `empty` slot shows in their place. */
  lines: CartLine[];
  /** The order's sums, formatted: its rows, then the total. */
  summary?: BlockOrderSummaryData;
  /** The Sheet's title, or the section's heading. */
  title: string;
  /** `drawer` only: whether it is open, controlled. Use `v-model:open`. */
  open?: boolean;
  /** `drawer` only: whether it starts open. Defaults to false. */
  defaultOpen?: boolean;
  /**
   * Names each line's quantity field for a screen reader; `{title}` is the
   * line's title. Defaults to "Quantity: {title}".
   */
  quantityLabel?: string;
  /** Names each line's remove button; `{title}` is the line's title. Defaults to "Remove {title}". */
  removeLabel?: string;
  /** Read in place of a struck-through price; `{price}` is the old price. Defaults to "Was {price}". */
  compareAtLabel?: string;
  /** Read in place of the price beside a struck-through one. Defaults to "Now {price}". */
  priceLabel?: string;
  /** The checkout button's text. */
  checkoutLabel: string;
  /** Where checkout lives. With it the button is a link. */
  checkoutHref?: string;
  /** Where the block's `linkAs` takes the checkout button. With it and a `linkAs`, the button is a link. */
  checkoutTo?: string | object;
  /** Shows the checkout button loading, while the caller's request runs. */
  checkingOut?: boolean;
  /** A second button back to the shop. Without it there is none. */
  continueLabel?: string;
  /** Where the shop lives. With it the second button is a link. */
  continueHref?: string;
  /** Where the block's `linkAs` takes the second button. With it and a `linkAs`, the button is a link. */
  continueTo?: string | object;
  /**
   * What just happened, in the caller's words, such as "Basil pod removed".
   * It is announced politely when it changes, and never drawn.
   */
  statusLabel?: string;
  /** A router link for the lines and buttons that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** `page` only: the element to render instead of `<section>`. */
  as?: string;
}

// ── Checkout ────────────────────────────────────────────────────────────────

/** One field of a Checkout section: Contact's field, drawn and checked the same way. */
export type CheckoutField = BlockContactFieldData;

/** One choice of a Checkout section, drawn as a radio card. */
export type CheckoutChoice = BlockCheckoutChoiceData;

/**
 * One group of a Checkout's form: `fields`, or `choices` under a `name`, or
 * neither, when the `section-content` slot fills it.
 */
export interface CheckoutSection extends BlockCheckoutSectionData {
  /**
   * Whatever the `#section-content` slot reads for a section it fills, such
   * as the payment provider's name. The slot runs for every section that has
   * neither `fields` nor `choices`, with or without this.
   */
  content?: unknown;
}

/** One line of the order a Checkout summarises. Every amount is the text to show. */
export interface CheckoutLine extends BlockCheckoutLineData {
  /** Where the block's `linkAs` goes. With it and a `linkAs`, or with an `href`, the title is a link. */
  to?: string | object;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `summary-note`
 * (between the order's lines and its sums: a promo-code field), `terms`
 * (small print over the button) and `error-message` (what went wrong, shown
 * in an Alert when `status` is `error`). The scoped slot
 * `#section-content="{ section, index }"` fills each section that has neither
 * `fields` nor `choices`, which is where a payment provider's own element
 * goes: the block never draws a card field.
 *
 * Emits `update:values` and `valuesChange` with every value whenever one
 * changes, so `v-model:values` controls them, and `checkoutSubmit` with the
 * trimmed values when the form submits and every control is valid. Taking the
 * payment is the caller's: set `status` as it goes.
 */
export interface CheckoutProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * `split` sets the order beside the form from the `md` breakpoint, where it
   * stays in view as the form scrolls. `stacked` is one column, the order over
   * the form. Defaults to `split`.
   */
  layout?: BlockCheckoutLayout;
  /** The form's groups, in order. Each is a `<fieldset>` named by its title. */
  sections: CheckoutSection[];
  /** Every field's and choice's value by name, controlled. Use `v-model:values`. */
  values?: Record<string, string>;
  /** The values the form starts with, over each field's own `defaultValue`. */
  defaultValues?: Record<string, string>;
  /**
   * Errors from the caller, such as a server's, by field or choice name. They
   * show under their controls, over the block's own, until the control changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages. Defaults to "This field is required.",
   * "Enter a valid email address." and "Choose an option."
   */
  messages?: BlockCheckoutMessagesData;
  /** The order's lines, over its sums. */
  lines?: CheckoutLine[];
  /** The order's sums, formatted: its rows, then the total. */
  summary: BlockOrderSummaryData;
  /** The heading over the order, such as "Order summary". */
  summaryTitle: string;
  /** The submit button's text, such as "Pay £54.95". */
  submitLabel: string;
  /**
   * Where the request is, which the caller sets. `submitting` shows the button
   * loading and stops a second submit; the fields stay editable. `error` shows
   * the `error-message` slot over the button. Defaults to `idle`.
   */
  status?: BlockCheckoutStatus;
  /**
   * A line's quantity as it is written under its title; `{count}` is the
   * number. Defaults to "Quantity: {count}".
   */
  lineQuantityLabel?: string;
  /**
   * How a choice with a price is titled; `{label}` and `{price}` are the
   * choice's. Defaults to "{label}, {price}".
   */
  choiceLabel?: string;
  /** Read in place of a struck-through price; `{price}` is the old price. Defaults to "Was {price}". */
  compareAtLabel?: string;
  /** Read in place of the price beside a struck-through one. Defaults to "Now {price}". */
  priceLabel?: string;
  /** A router link for the lines that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Wave 5: app blocks ──────────────────────────────────────────────────────

import type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthStatus,
  BlockPasswordStrengthData,
} from "@ui-organized/blocks-core";

export type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthLinkData,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthStatus,
  BlockAuthSubmission,
  BlockContentState,
  BlockPasswordStrengthData,
  BlockStatItemData,
  BlockStatusTone,
} from "@ui-organized/blocks-core";

// ── AuthForm ────────────────────────────────────────────────────────────────

/**
 * One field of an AuthForm: Contact's field, drawn and checked the same way,
 * with `password` (a PasswordInput) and `code` (a PinInput) among its types.
 */
export type AuthField = BlockAuthFieldData;

/** A link beside an AuthForm's fields or under its button. */
export type AuthLink = BlockLink;

/** The line under an AuthForm's button, such as "New here? Create an account". */
export interface AuthFooterLink {
  /** The words before the link, such as "New here?". */
  text?: string;
  /** The link itself. */
  link: AuthLink;
}

/** The "remember me" box of a `sign-in` form. */
export interface AuthRemember {
  /** The box's label, such as "Keep me signed in". */
  label: string;
  /** Whether it starts ticked. Defaults to false. */
  defaultChecked?: boolean;
}

/**
 * The second action under a `verify` form's code, such as "Send a new code".
 * A press is the block's `resend` event: sending the code, and any wait
 * before the next, are the caller's.
 */
export interface AuthResend {
  /** The button's text. */
  label: string;
  /** Whether it can't be pressed, as while the caller's own timer runs. */
  disabled?: boolean;
  /** A line beside it, such as "You can ask again in 30 seconds". */
  note?: string;
}

/**
 * Slots: `logo` (above the title), `providers` (under the form: the caller's
 * own buttons for signing in another way; the block draws no provider's button
 * or mark of its own), `terms` (small print under the button), `media`
 * (`split` only: the panel beside the form, not drawn below the `md`
 * breakpoint), `error-message` (the error Alert's body, shown on `error`) and
 * `success-message` (shown in place of the form on `success`).
 *
 * Emits `update:values` and `valuesChange` with every value whenever one
 * changes, so `v-model:values` controls them; `authSubmit` with the mode and
 * the values when the form submits and every field is valid (text is trimmed;
 * a password or a code is as typed); and `resend` when the `resend` button is
 * pressed. Signing in is the caller's: set `status` as it goes.
 */
export interface AuthFormProps extends BlockSectionProps {
  /**
   * Which form it is: `sign-in`, `sign-up`, `forgot-password`,
   * `reset-password`, or `verify` (a one-time code). It sets the fields the
   * form has when `fields` is not given, and is handed back in the submission.
   */
  mode: BlockAuthMode;
  /**
   * `centered` is a card in the middle of the section. `split` sets the form
   * beside the `media` slot from the `md` breakpoint. Defaults to `centered`.
   */
  layout?: BlockAuthLayout;
  /** The form's title, and the section's accessible name. */
  title: string;
  /** A sentence under the title. */
  description?: string;
  /** The title's heading level. Defaults to 1: a sign-in page's title is the page's. */
  headingLevel?: BlockHeadingLevel;
  /**
   * The form's fields, in order. Without it the form has its mode's own:
   * `email` and `password` to sign in; `name`, `email` and `password` to sign
   * up; `email` to ask for a reset; `password` and `confirm` to reset; `code`
   * to verify. Those carry their autofill tokens and no labels: `labels`
   * supplies them.
   */
  fields?: AuthField[];
  /**
   * Each field's label, by field name. Needed with the mode's own fields,
   * which have none; with `fields`, a label here replaces the field's own.
   */
  labels?: Record<string, string>;
  /**
   * The values by field name, controlled. Use `v-model:values`. A password or
   * a code in it is shown only once the form has mounted, never in markup a
   * server renders.
   */
  values?: Record<string, string>;
  /**
   * The values the form starts with, by field name. A password or a code
   * always starts empty, whatever this says.
   */
  defaultValues?: Record<string, string>;
  /**
   * Errors from the caller, such as a server's, by field name. They show under
   * their fields, over the block's own, until the field changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages: `required`, `email`, `minLength`
   * (with `{count}`), `mismatch` (the confirm field) and `code` (boxes left
   * empty). Each has an English default.
   */
  messages?: BlockAuthMessagesData;
  /** `sign-in` only: a "remember me" checkbox, reported as the submission's `remember`. */
  remember?: AuthRemember;
  /** A link on the first password field's label line, such as "Forgot password?". */
  fieldLink?: AuthLink;
  /** A line under the form, such as "New here? Create an account". */
  footerLink?: AuthFooterLink;
  /** The text of the divider over the `providers` slot, such as "or". Without it the divider is a plain rule. */
  providersLabel?: string;
  /**
   * How strong the password is as typed, by the caller's own check, drawn
   * under a field with `strength`. The block never scores a password.
   */
  passwordStrength?: BlockPasswordStrengthData;
  /**
   * The strength meter's accessible name. `{label}` is the strength's own
   * word. Defaults to "Password strength: {label}".
   */
  strengthLabel?: string;
  /** The submit button's text. */
  submitLabel: string;
  /**
   * Where the request is, which the caller sets. `submitting` disables the
   * form and shows the button loading. `error` shows the `error-message` slot
   * in an Alert and keeps what was typed. `success` shows the
   * `success-message` slot in place of the form and moves focus to it.
   * Defaults to `idle`.
   */
  status?: BlockAuthStatus;
  /**
   * Whether a `code` field submits the form by itself once every box is
   * filled. Defaults to true.
   */
  autoSubmit?: boolean;
  /** `verify` only: a second action under the code, such as "Send a new code". */
  resend?: AuthResend;
  /** `split` only: which side of the form the media is on. Defaults to `end`. */
  mediaPosition?: "start" | "end";
  /**
   * Whether the section is at least as tall as the window (`100svh`), for a
   * page that is only this form. Without it the section fills the height it is
   * given. Defaults to false.
   */
  fill?: boolean;
  /** A router link for the links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── SettingsSection ─────────────────────────────────────────────────────────

import type {
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
} from "@ui-organized/blocks-core";

export type {
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
} from "@ui-organized/blocks-core";

/**
 * Slots: the default slot (the controls: the block draws no fields of its
 * own), `actions` (beside the heading: a status tag, or one small action) and
 * `footer` (at the start of the footer: a note such as "Changes apply to
 * everyone"; in a `danger` section, the action itself: the caller's Button,
 * which opens their own confirmation).
 *
 * Emits `settingsSave` when the save button is pressed, or the section's form
 * is submitted, and `settingsReset` when the reset button is pressed. Saving,
 * and putting the values back, are the caller's.
 *
 * Not a section band: it has no tone, padding or width of its own, and sits
 * in whatever column the page gives it.
 */
export interface SettingsSectionProps {
  /** The group's title, and the section's accessible name. */
  title: string;
  /** A sentence under the title, saying what the settings change. */
  description?: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /**
   * `default` draws the group on the page. `card` draws it in a Card.
   * `danger` is a Card in the destructive colours, for an action that can't be
   * undone; it has no save footer, and its action goes in the `footer` slot.
   * Defaults to `default`.
   */
  variant?: BlockSettingsVariant;
  /**
   * `side` sets the heading beside the controls once the section is 45rem
   * wide, and above them narrower. `stacked` always sets it above. Defaults to
   * `side`.
   */
  layout?: BlockSettingsLayout;
  /**
   * Where the save is, which the caller sets: nothing to save (`idle`),
   * unsaved changes (`dirty`), a save running (`saving`), `saved`, or failed
   * (`error`). The save button is disabled when `idle` and busy when `saving`;
   * the reset button is disabled unless there is something to put back.
   * Defaults to `idle`.
   */
  status?: BlockSettingsStatus;
  /** The save button's text. The save footer shows only when this is given. */
  saveLabel?: string;
  /** The reset button's text, such as "Cancel". The button shows only when this is given. */
  resetLabel?: string;
  /**
   * The footer's line for `dirty`, `saved` and `error`, such as "Unsaved
   * changes". There are no defaults: a status without a message says nothing.
   * Each is announced when it arrives, an `error` at once.
   */
  statusMessages?: BlockSettingsStatusMessagesData;
  /**
   * Wraps the controls and the footer in a `<form>`, so Enter in a field
   * saves. The submit is prevented, and reported as `settingsSave`. Defaults
   * to false.
   */
  form?: boolean;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── BillingOverview ─────────────────────────────────────────────────────────

import type {
  BlockBillingColumns,
  BlockBillingPlanData,
  BlockBillingUpcomingData,
  BlockPaymentMethodData,
  BlockUsageMeterData,
} from "@ui-organized/blocks-core";

export type {
  BlockBillingColumns,
  BlockBillingPlanData,
  BlockBillingRowData,
  BlockBillingUpcomingData,
  BlockPaymentMethodData,
  BlockUsageMeterData,
} from "@ui-organized/blocks-core";

/** The plan an account is on. */
export type BillingPlan = BlockBillingPlanData;

/**
 * One metered allowance, such as seats or storage. Its `label` names the
 * meter for a screen reader.
 */
export type BillingUsageMeter = BlockUsageMeterData;

/** The saved way of paying, as a summary. Never a card number in full, and never a field. */
export interface BillingPaymentMethod extends Omit<BlockPaymentMethodData, "icon"> {
  /** A registered icon's name, or an icon component. */
  icon?: IconName | IconComponent;
}

/** The next invoice: its rows, its total and a line under them. */
export type BillingUpcoming = BlockBillingUpcomingData;

/**
 * Slots: `actions` (buttons or links beside the heading; only with a
 * `title`), `notice` (above everything: an Alert for a failed payment or a
 * trial about to end), `plan-actions` (buttons under the plan, such as Change
 * plan and Cancel), `payment-actions` (buttons under the payment method, such
 * as Update; alone, it still draws the payment card) and `invoices` (the
 * page's own table of past invoices, under `invoicesTitle`).
 *
 * Display only. It holds no account and calls nothing: every amount and date
 * is the text it is given, and changing the plan or the card is the caller's
 * button in a slot. It emits nothing.
 */
export interface BillingOverviewProps extends BlockSectionProps, BlockHeadingProps {
  /** The plan the account is on: its name, price and what it includes. */
  plan: BillingPlan;
  /** What the account has used of each allowance, a meter each. */
  usage?: BillingUsageMeter[];
  /** The usage card's title, such as "Usage this month". */
  usageTitle?: string;
  /**
   * How the account pays, as a summary: "Visa ending 4242". The block shows
   * text only; it never takes a card number and never draws a field.
   */
  paymentMethod?: BillingPaymentMethod;
  /** The payment card's title, such as "Payment method". */
  paymentTitle?: string;
  /** The next invoice: a title, the rows that make it up and the total. */
  upcoming?: BillingUpcoming;
  /** The heading over the `invoices` slot, such as "Invoices". */
  invoicesTitle?: string;
  /**
   * `2` sets the plan and usage beside the payment method and the next
   * invoice once the block is 45rem wide. `1` keeps one column. With neither
   * a payment method nor a next invoice there is one column either way.
   * Defaults to 2.
   */
  columns?: BlockBillingColumns;
  /**
   * Vertical padding. Defaults to `none`: an app block sits inside a page that
   * already pads its content.
   */
  padding?: BlockPadding;
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockWidth;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ProfileHeader ───────────────────────────────────────────────────────────

import type {
  BlockProfileAvatarSize,
  BlockProfileData,
  BlockProfileHeaderLayout,
  BlockStatItemData,
} from "@ui-organized/blocks-core";

export type {
  BlockProfileAvatarSize,
  BlockProfileData,
  BlockProfileHeaderLayout,
} from "@ui-organized/blocks-core";

/** One short fact under a profile's bio, such as a place or a joined date. */
export interface ProfileHeaderDetail extends Pick<BlockLink, "href" | "to" | "onClick"> {
  /** The fact, as it is shown. With an `href`, or a `to` and a `linkAs`, the link's text. */
  label: string;
  /** An icon before it: a registered name, or an icon component. Decoration. */
  icon?: IconName | IconComponent;
}

/** One figure under a profile, such as "Followers" and "1,284". */
export interface ProfileHeaderStat extends BlockStatItemData, Pick<BlockLink, "to" | "onClick"> {}

/** Who a ProfileHeader shows. */
export interface ProfileHeaderProfile extends Omit<BlockProfileData, "details"> {
  /** Short facts in a row, such as a place or a joined date. */
  details?: ProfileHeaderDetail[];
}

/**
 * Slots: `cover` (`cover` only: what fills the band across the top, such as
 * an image or a gradient; it is cropped to the band, and is decoration unless
 * it carries its own alternative text), `actions` (buttons beside the name,
 * such as Follow, Message or a menu) and `tabs` (the page's own Tabs list, at
 * the header's foot with nothing under it, so the tabs' rule is the header's
 * lower edge).
 *
 * Not a section band: a `<header>` that takes a Section's `tone` and nothing
 * else of its layout. It emits nothing.
 */
export interface ProfileHeaderProps {
  /** Who the header shows: a name, and whatever else is known of them. */
  profile: ProfileHeaderProfile;
  /**
   * `plain` is the avatar beside the name. `cover` puts the `cover` slot
   * across the top, with the avatar riding up over its lower edge. Defaults to
   * `plain`.
   */
  layout?: BlockProfileHeaderLayout;
  /** The name's heading level. Defaults to 1, since a profile's name is usually its page's title. */
  headingLevel?: BlockHeadingLevel;
  /** The avatar's size: 48px (`lg`) or 64px (`xl`). Defaults to `xl`. */
  avatarSize?: BlockProfileAvatarSize;
  /** Figures under the profile, such as followers and posts. A figure with an `href` is a link. */
  stats?: ProfileHeaderStat[];
  /** The stats' accessible name. Defaults to "Stats". */
  statsLabel?: string;
  /**
   * Whether everything starts at the edge, the actions at the far end of the
   * name's row (`start`), or sits in one centred column (`center`). Defaults
   * to `start`.
   */
  align?: BlockAlign;
  /**
   * The header's surface, as a Section's. On the page's own surface (`default`
   * and `none`) a plain header has no inset, so it lines up with the page
   * under it; `subtle`, `inverse` and any header with a cover are inset.
   * Defaults to `default`.
   */
  tone?: BlockTone;
  /** A router link for the detail and stat links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<header>`. */
  as?: string;
}

// ── DashboardPanel ──────────────────────────────────────────────────────────

import type {
  BlockDashboardPanelPadding,
  BlockDashboardPanelState,
  BlockDashboardRangeControl,
  BlockDashboardRangeData,
  BlockPanelStatData,
} from "@ui-organized/blocks-core";

export type {
  BlockDashboardPanelPadding,
  BlockDashboardPanelState,
  BlockDashboardRangeControl,
  BlockDashboardRangeData,
  BlockPanelStatData,
  BlockRangeOptionData,
} from "@ui-organized/blocks-core";

/** A headline figure in a DashboardPanel's header. */
export type DashboardPanelStat = BlockPanelStatData;

/** A DashboardPanel's range control: its choices, and its accessible name. */
export type DashboardPanelRange = BlockDashboardRangeData;

/**
 * Slots: the default slot (the body: the page's own chart, table or list; not
 * rendered unless `state` is `ready`), `actions` (buttons at the end of the
 * header, such as a menu or an export button), `loading` (the body while
 * `loading`, in place of the default skeleton), `empty` (the body when
 * `empty`, such as an EmptyState), `error` (the body on `error`, such as an
 * Alert with a way to try again) and `footer` (under the body, past a rule: a
 * "View all" link or a legend).
 *
 * Emits `update:rangeValue` and `rangeChange` with the range the reader
 * picks, so `v-model:range-value` controls it. Load the panel's data from
 * there: the block loads nothing.
 */
export interface DashboardPanelProps {
  /**
   * What the panel shows, as a heading at `headingLevel`. It also names the
   * panel, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** A line under the title, such as what the figures compare against. */
  description?: string;
  /** The title's heading level. Defaults to 3: a panel sits under a page's sections. */
  headingLevel?: BlockHeadingLevel;
  /** Headline figures under the title, each a label, a value and how it moved. */
  stats?: DashboardPanelStat[];
  /**
   * The hidden word read before a figure's change, for each way it can move.
   * Defaults to "Up", "Down" and "No change".
   */
  changeLabels?: Partial<Record<"up" | "down" | "flat", string>>;
  /** A control in the header that picks the period the panel covers. */
  range?: DashboardPanelRange;
  /** The chosen range, when the page holds it. Use `v-model:range-value`. */
  rangeValue?: string;
  /** The range chosen at first, when the panel holds it. Defaults to the first option. */
  defaultRangeValue?: string;
  /**
   * `segmented` draws every choice side by side; `select` folds them into a
   * menu, for more than three or four. Defaults to `segmented`.
   */
  rangeControl?: BlockDashboardRangeControl;
  /**
   * What the body shows: the default slot (`ready`), the `loading` slot or a
   * skeleton, the `empty` slot, or the `error` slot. Defaults to `ready`.
   */
  state?: BlockDashboardPanelState;
  /** The default skeleton's height. A number is pixels. Defaults to 15rem. */
  skeletonHeight?: number | string;
  /**
   * The body's inline padding. `none` lets a table run to the card's edges.
   * Defaults to `md`.
   */
  padding?: BlockDashboardPanelPadding;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ResourcePage ────────────────────────────────────────────────────────────

import type {
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
} from "@ui-organized/blocks-core";

export type {
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
} from "@ui-organized/blocks-core";

/** Which panel is open over the list. */
export type ResourcePagePanel = BlockResourcePanel;

/** What the table region shows: the table, or a slot in its place. */
export type ResourcePageState = BlockResourcePageState;

/** A saved view of the list, drawn as a tab. */
export type ResourcePageView = BlockResourceViewData;

/** The search box. */
export interface ResourcePageSearch {
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
  /** The box's placeholder, such as "Search orders". */
  placeholder?: string;
}

/**
 * The edit panel: a Sheet whose body is the `edit-content` slot. A press of
 * its primary button is the block's `editSubmit` event; the sheet stays open,
 * since a save can fail: close it by setting `panel` to `none`.
 */
export interface ResourcePageEdit {
  /** The sheet's title, such as "Edit order". */
  title: string;
  /** A line under the title. */
  description?: string;
  /** The primary button's text, such as "Save changes". */
  submitLabel: string;
  /** The secondary button's text, such as "Cancel". It closes the sheet. */
  cancelLabel: string;
  /** Shows the primary button as busy and stops a second press. */
  submitting?: boolean;
}

/**
 * The delete panel: an AlertDialog with a destructive action. A press of that
 * button is the block's `removeConfirm` event, and then the block asks to
 * close the dialog (`panelChange` with `none`). A page that deletes on a
 * server holds `panel` at `delete` and sets `confirming` until it is done.
 */
export interface ResourcePageRemove {
  /** The question, such as "Delete this order?". */
  title: string;
  /** What deleting does, and whether it can be undone. */
  description: string;
  /** The destructive button's text, such as "Delete order". */
  confirmLabel: string;
  /** The other button's text, such as "Keep order". It closes the dialog. */
  cancelLabel: string;
  /** Shows the destructive button as busy and stops a second press. */
  confirming?: boolean;
}

/**
 * Slots: `table` (the page's own table: the block draws none, and reads
 * nothing from it), `actions` (the primary action beside the title, such as a
 * "New order" button), `toolbar` (controls at the toolbar's end, such as
 * filters or a columns button), `footer` (under the table, such as its
 * pagination), `bulk-actions` (buttons that act on the selection, in the bar
 * above the table; give `clearSelectionLabel` with them), `loading`, `empty`
 * and `error` (each in place of the table in its `state`) and `edit-content`
 * (the edit sheet's body: the caller's fields).
 *
 * Emits `update:view` and `viewChange` with a view's id whenever another is
 * chosen, `update:query` and `queryChange` with the search text whenever it
 * changes, and `update:panel` and `panelChange` with `none` when a panel asks
 * to close (its cancel or close button, Escape, a confirmed delete), so
 * `v-model:view`, `v-model:query` and `v-model:panel` control them. Also
 * `bulkClear` when the clear button is pressed (the page empties its own
 * selection), `editSubmit` when the edit sheet's primary button is pressed,
 * and `removeConfirm` when the delete dialog's destructive button is.
 */
export interface ResourcePageProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * Vertical padding. Defaults to `none`: an app's shell already pads the
   * page this block sits in.
   */
  padding?: BlockPadding;
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockWidth;
  /** The page's name, as a heading at `headingLevel`. */
  title: string;
  /** The title's heading level. Defaults to 1: this block is usually the page. */
  headingLevel?: BlockHeadingLevel;
  /** Saved views of the list, each a tab under the heading. The page narrows its own table. */
  views?: ResourcePageView[];
  /** The chosen view's id, controlled. Use `v-model:view`. */
  view?: string;
  /** The view chosen at first. Defaults to the first one. */
  defaultView?: string;
  /** The views' accessible name. Defaults to "Views". */
  viewsLabel?: string;
  /** Shows a search box at the toolbar's start. The page narrows its own table by the text. */
  search?: ResourcePageSearch;
  /** The search text, controlled. Use `v-model:query`. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /** The table region's accessible name. Defaults to the title. */
  tableLabel?: string;
  /**
   * How many records are selected. Over 0, a bar above the table says so
   * (`selectedLabel`) and holds the `bulk-actions` slot and the clear button.
   * The count is a polite live region.
   */
  selectedCount?: number;
  /** The count's words; `{count}` is the number. Defaults to "Selected: {count}". */
  selectedLabel?: string;
  /** The clear button's text, such as "Clear selection". The button shows only with it. */
  clearSelectionLabel?: string;
  /**
   * What the table region shows. `loading`, `empty` and `error` each draw
   * their slot in place of the table, or leave the table when the block has
   * no such slot. `loading` also marks the region `aria-busy`. Defaults to
   * `ready`.
   */
  state?: ResourcePageState;
  /**
   * Which panel is open over the list, controlled. Use `v-model:panel`. The
   * buttons that open one are the page's own (a row action, say), so a page
   * nearly always controls this.
   */
  panel?: ResourcePagePanel;
  /** The panel open at first. Defaults to `none`. */
  defaultPanel?: ResourcePagePanel;
  /** The edit panel, open while `panel` is `edit`. */
  edit?: ResourcePageEdit;
  /** The delete panel, open while `panel` is `delete`. */
  remove?: ResourcePageRemove;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ServiceStatus ───────────────────────────────────────────────────────────

import type {
  BlockIncidentData,
  BlockServiceData,
  BlockServiceState,
  BlockUptimeTickData,
} from "@ui-organized/blocks-core";

export type {
  BlockIncidentData,
  BlockIncidentUpdateData,
  BlockServiceData,
  BlockServiceState,
  BlockUptimeTickData,
} from "@ui-organized/blocks-core";

/** How a service, or everything together, is doing. */
export type ServiceStatusState = BlockServiceState;

/** One day (or other slice) of a service's history. */
export type ServiceStatusTick = BlockUptimeTickData;

/** One service and its history. */
export type ServiceStatusService = BlockServiceData;

/** An incident, or a planned maintenance window, and its updates. */
export type ServiceStatusIncident = BlockIncidentData;

/** The banner over the services: how everything is doing, in the page's own words. */
export interface ServiceStatusOverall {
  /** Picks the banner's colour and icon. `worstServiceState(services)` works it out. */
  state: ServiceStatusState;
  /** What a reader needs first, such as "All systems operational". */
  title: string;
  /** A line under the title. */
  description?: string;
  /** When the page was last checked, as it is shown, such as "Updated 2 minutes ago". */
  updated?: string;
  /** The same moment for machines, as an ISO string. Makes `updated` a `<time datetime>`. */
  updatedDateTime?: string;
}

/**
 * Slots: `actions` (beside the heading; only with a `title`), `no-incidents`
 * (in place of the incidents when there are none, such as "No incidents in the
 * last 14 days") and `footer` (under everything, such as a way to subscribe to
 * updates).
 *
 * A state is never shown by colour alone: each service says its state in the
 * page's own words (`stateLabels`) in a Tag with an icon, each tick is named by
 * its label and says it again in a Tooltip, and the legend puts a word beside
 * every tick colour. A row of ticks is one stop in the tab order, with the
 * arrow keys, Home and End between its ticks. The block fetches nothing and
 * works nothing out: every state, figure and date arrives as data. It emits
 * nothing.
 */
export interface ServiceStatusProps extends BlockSectionProps, BlockHeadingProps {
  /** The banner over everything. */
  overall?: ServiceStatusOverall;
  /** The services, in the order to show them. */
  services: ServiceStatusService[];
  /** A heading over the services, such as "Services". */
  servicesTitle?: string;
  /**
   * The visible word for each state, such as "Operational". Required: a state
   * is never shown by colour alone, and the block has no copy of its own.
   */
  stateLabels: Record<ServiceStatusState, string>;
  /**
   * The legend's word for a tick with no data, such as "No data". Give it
   * whenever a tick's `state` is `no-data`; without it the legend leaves that
   * colour unexplained and so leaves it out.
   */
  noDataLabel?: string;
  /** Current and past incidents, newest first. */
  incidents?: ServiceStatusIncident[];
  /** A heading over the incidents, such as "Incidents". */
  incidentsTitle?: string;
  /** Planned maintenance windows. */
  maintenance?: ServiceStatusIncident[];
  /** A heading over the maintenance windows, such as "Scheduled maintenance". */
  maintenanceTitle?: string;
  /**
   * The tick colours with their words, under the services. Defaults to true;
   * it shows only when a service has ticks.
   */
  legend?: boolean;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Wave 6: collaboration and productivity app blocks ───────────────────────

import type {
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockCalendarView,
  BlockCalendarWeekday,
  BlockChatComposerData,
  BlockChatLayout,
  BlockChatMessageData,
  BlockChatStatus,
  BlockChatSuggestionData,
  BlockChatTypingData,
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentThreadStatus,
  BlockConversationData,
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockKanbanTagData,
  BlockOnboardingTaskData,
  BlockPersonData,
  BlockTodoAddData,
  BlockTodoFilter,
  BlockTodoItemData,
} from "@ui-organized/blocks-core";

export type {
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockCalendarView,
  BlockCalendarWeekday,
  BlockChatComposerData,
  BlockChatLayout,
  BlockChatMessageData,
  BlockChatStatus,
  BlockChatSuggestionData,
  BlockChatTypingData,
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentSubmission,
  BlockCommentThreadStatus,
  BlockComposerData,
  BlockConversationData,
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockKanbanTagData,
  BlockMomentData,
  BlockOnboardingTaskData,
  BlockPersonData,
  BlockTodoAddData,
  BlockTodoFilter,
  BlockTodoItemData,
} from "@ui-organized/blocks-core";

// ── ActivityFeed ────────────────────────────────────────────────────────────

/** One thing that happened. */
export interface ActivityFeedItem
  extends Omit<BlockActivityItemData, "icon">, Pick<BlockLink, "to"> {
  /**
   * An icon, for an item with no actor or the timeline's marker: a registered
   * name, or a component.
   */
  icon?: IconName | IconComponent;
}

/** A run of items under one heading, such as "Today". */
export interface ActivityFeedGroup extends Omit<BlockActivityGroupData, "items"> {
  items: ActivityFeedItem[];
}

/**
 * Slots: `actions` (at the end of the header, after mark all read), `empty`
 * (in place of the list when there is nothing) and `footer` (under the list,
 * such as a "Load more" button).
 *
 * Emits `markAllRead` when mark all as read is pressed; clear the items'
 * `unread` from there. Give `groups` or `items`, not both.
 */
export interface ActivityFeedProps {
  /** What the feed is, such as "Activity" or "Notifications". It names the section. */
  title: string;
  /** The title's heading level. A group's title is one below it. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** A line under the title. */
  description?: string;
  /** Rows with avatars (`feed`) or a rail of markers (`timeline`). Defaults to `feed`. */
  variant?: BlockActivityFeedVariant;
  /** Items under day headings, newest first. */
  groups?: ActivityFeedGroup[];
  /** One list with no headings, newest first. */
  items?: ActivityFeedItem[];
  /** The hidden word beside an unread item's dot. Defaults to "Unread". */
  unreadLabel?: string;
  /** How many items are unread, drawn as a Tag beside the title. Nothing for none. */
  unreadCount?: number;
  /** The unread count in words, with `{count}` in it. Defaults to "Unread: {count}". */
  unreadCountLabel?: string;
  /**
   * The text of a button in the header that marks everything read. It shows
   * only while something is unread: `unreadCount`, or else any item's `unread`.
   */
  markAllReadLabel?: string;
  /**
   * Runs with an item's id when it is followed or pressed (`@item-activate`).
   * An item with no `href` is a button while there is a listener.
   */
  onItemActivate?: (id: string) => void;
  /** Appends skeleton rows and marks the list busy, while more loads. */
  loading?: boolean;
  /** A router link component for the items that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── CommentThread ───────────────────────────────────────────────────────────

/** One comment, with one level of replies. */
export type CommentThreadComment = BlockCommentData;

/** What a composer says: its field's label, its placeholder and its buttons. */
export type CommentComposer = BlockCommentComposerData;

/** The same as `CommentComposer`, under the block's own name. */
export type CommentThreadComposer = CommentComposer;

/**
 * Slots: `empty` (in place of the list when there are no comments yet) and
 * `signed-out` (in place of the composer, such as a sign-in link; it also
 * hides the reply buttons).
 *
 * Emits `commentSubmit` with the trimmed text and the comment it replies to
 * when a composer is sent (add the comment from there, and set `status`
 * meanwhile), and `commentDelete` with a comment's id when its delete button
 * is pressed (remove it from there).
 */
export interface CommentThreadProps {
  /** What the thread is, such as "Comments". It names the section. */
  title: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** Beside the title, your own words for how many there are, such as "12 comments". */
  countLabel?: string;
  /** The comments, oldest first, each with its replies. */
  comments: CommentThreadComment[];
  /** The new-comment composer's words. */
  composer: CommentComposer;
  /** A reply composer's words. Defaults to `composer`'s. */
  replyComposer?: CommentComposer;
  /** Draws a reply button on each comment. Defaults to true. */
  allowReplies?: boolean;
  /** The reply button's text, such as "Reply". Required while replies are allowed. */
  replyLabel?: string;
  /** The delete button's text, drawn on each comment marked `deletable`. */
  deleteLabel?: string;
  /** A delete button's accessible name, with `{name}` in it. Defaults to "Delete comment by {name}". */
  deleteItemLabel?: string;
  /** Who is writing, for the composer's avatar. */
  currentUser?: BlockPersonData;
  /**
   * Where the last send is. A composer's text is cleared when this goes from
   * `submitting` back to `idle` (or stays `idle`), and kept on `error`.
   * Defaults to `idle`.
   */
  status?: BlockCommentThreadStatus;
  /** Shown under the composer that sent, while `status` is `error`. */
  errorMessage?: string;
  /** The most characters a comment may have. */
  maxLength?: number;
  /** The characters left, with `{count}` in it, shown and said near the limit. Defaults to "Characters left: {count}". */
  remainingLabel?: string;
  /** The name of a comment's list of replies, with `{name}` in it. Defaults to "Replies to {name}". */
  repliesLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ChatPanel ───────────────────────────────────────────────────────────────

/** One conversation in the list. */
export type ChatPanelConversation = BlockConversationData;

/** One message in the thread. */
export type ChatPanelMessage = BlockChatMessageData;

/** A reply the reader can send with one press. */
export type ChatPanelSuggestion = BlockChatSuggestionData;

/** What the composer says: its field's accessible name, its placeholder and its button's names. */
export type ChatPanelComposer = BlockChatComposerData;

/**
 * Slots: `list-actions` (beside the list's heading, such as New),
 * `list-header` (over the list, such as a search field), `empty-conversations`
 * (in place of an empty list), `thread-actions` (at the end of the thread's
 * header), `empty-messages` (in the thread while it has no messages),
 * `composer-tools` (beside the send button: attach, saved replies), `aside`
 * (a details column at the far end, from the wide step; `split` only), and the
 * scoped `message-content` (rich content in place of a message's bubble;
 * draw nothing to keep the bubble) and `message-actions` (under a message,
 * beside its time), each given `{ message }`.
 *
 * Emits `conversationChange` (and `update:conversationId`, for
 * `v-model:conversation-id`) with a conversation's id when the reader opens
 * it, `draftChange` (and `update:draft`) on every change to the text and with
 * "" once it is sent, `messageSend` with the text when the reader sends it
 * (by Enter, the send button or a suggestion), and `stop` when Stop is
 * pressed while a reply is on its way.
 */
export interface ChatPanelProps {
  /** A conversation list beside the thread (`split`), or the thread alone (`single`). Defaults to `split`. */
  layout?: BlockChatLayout;
  /**
   * The panel's name, which names the section: a hidden heading in a `split`
   * panel, and the thread's heading in a `single` one unless `threadTitle`
   * says otherwise. It also goes into the message log's name (`logLabel`).
   */
  title: string;
  /** The panel's heading level. The list's and thread's headings are one below it in a `split` panel. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** The conversations, newest first. */
  conversations?: ChatPanelConversation[];
  /** The open conversation, when you hold it. `null` opens none. Use `v-model:conversation-id`. */
  conversationId?: string | null;
  /** The conversation open at first, when the panel holds it. Defaults to the first. */
  defaultConversationId?: string | null;
  /** The list's heading, such as "Inbox". A `split` panel should have one. */
  listTitle?: string;
  /** A conversation's unread count in words, with `{count}` in it. Defaults to "Unread: {count}". */
  unreadCountLabel?: string;
  /** The thread's heading. Defaults to the open conversation's title, or the panel's `title`. */
  threadTitle?: string;
  /** A line under the thread's heading, such as who it is with. */
  threadDescription?: string;
  /** The open conversation's messages, oldest first. */
  messages: ChatPanelMessage[];
  /** The other side is writing: a row with the typing indicator and this label, said once. */
  typing?: BlockChatTypingData;
  /** The composer's words. */
  composer: ChatPanelComposer;
  /** The text being written, when you hold it. Use `v-model:draft`. */
  draft?: string;
  /** The text to start with, when the panel holds it. */
  defaultDraft?: string;
  /**
   * Where the reply is: `idle`, `sending`, `streaming` (Send is Stop, and the
   * thread is busy) or `error`. Defaults to `idle`.
   */
  status?: BlockChatStatus;
  /** Shown under the composer while `status` is `error`. */
  errorMessage?: string;
  /** Replies the reader can send with one press, over the composer. */
  suggestions?: ChatPanelSuggestion[];
  /** The suggestions' accessible name. Defaults to "Suggested replies". */
  suggestionsLabel?: string;
  /** The message log's accessible name; `{title}` is the thread's title. Defaults to "Messages: {title}". */
  logLabel?: string;
  /** Turns the composer and suggestions off. */
  disabled?: boolean;
  /** Shown under a disabled composer, saying why. */
  disabledNote?: string;
  /** The narrow step's back button's accessible name. Required in a `split` panel. */
  backLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── KanbanBoard ─────────────────────────────────────────────────────────────

/** One card on a board. */
export interface KanbanBoardCard extends BlockKanbanCardData, Pick<BlockLink, "to"> {}

/** A short label on a card. */
export type KanbanBoardTag = BlockKanbanTagData;

/** One column of a board, with its cards in order. */
export interface KanbanBoardColumn extends Omit<BlockKanbanColumnData, "cards"> {
  cards: KanbanBoardCard[];
}

/** What a KanbanBoard reports when a card is moved. */
export type KanbanBoardMove = BlockKanbanMove;

/**
 * Slots: `actions` (at the end of the header), `empty-column` (drawn in every
 * column with no cards), and the scoped `card-content` (`{ card, column }`,
 * under a card's tags, drawn on every card while given), `column-actions` and
 * `column-footer` (`{ column }`, at the end of each column's header and
 * under its cards).
 *
 * Emits `cardMove` when a card is moved, by its Move menu or by dragging.
 * Nothing moves until you pass the new `columns`: apply the move with
 * `kanbanMove(columns, ...)`. A `cardActivate` listener runs with a card's id
 * when its title is followed or pressed, and makes an href-less title a button.
 */
export interface KanbanBoardProps {
  /** The board's name, such as "Sprint 14". It names the section. */
  title: string;
  /** The title's heading level. Columns are one below it, cards one below those. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** A line under the title. */
  description?: string;
  /** The columns, each with its cards in order. Controlled: the board holds no cards. */
  columns: KanbanBoardColumn[];
  /** Runs with a card's id when its title is followed or pressed (`@card-activate`). */
  onCardActivate?: (id: string) => void;
  /** The Move button's accessible name, with `{title}` in it. Defaults to "Move {title}". */
  moveLabel?: string;
  /** A Move menu item for another column, with `{column}` in it. Defaults to "Move to {column}". */
  moveToLabel?: string;
  /** Defaults to "Move up". */
  moveUpLabel?: string;
  /** Defaults to "Move down". */
  moveDownLabel?: string;
  /** A column's count in words, with `{count}` in it. Defaults to "Cards: {count}". */
  cardCountLabel?: string;
  /** A column's count against its limit, with `{count}` and `{limit}`. Defaults to "{count} of {limit}". */
  limitLabel?: string;
  /**
   * What the live region says once a move lands, with `{title}`, `{column}`,
   * `{position}` and `{count}`. Defaults to "{title} moved to {column},
   * position {position} of {count}".
   */
  movedLabel?: string;
  /** Hidden words on each Move button saying the cards can be dragged too. */
  dragLabel?: string;
  /** Lets a mouse drag cards. Defaults to true. */
  draggable?: boolean;
  /** Draws no Move buttons and allows no dragging. Defaults to false. */
  readOnly?: boolean;
  /** A router link component for the cards that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── TodoList ────────────────────────────────────────────────────────────────

/** One task. */
export type TodoListItem = BlockTodoItemData;

/** Which tasks a TodoList shows. */
export type TodoListFilter = BlockTodoFilter;

/** The field a TodoList adds tasks from. */
export type TodoListAdd = BlockTodoAddData;

/**
 * Slots: `actions` (at the end of the header), `empty` (in place of the list
 * when there are no tasks) and `empty-filtered` (when the filter hides every
 * task).
 *
 * Emits `itemCheckedChange` with a task's id and its new state, `itemAdd`
 * with the trimmed text of a new task, `filterChange` (and `update:filter`,
 * for `v-model:filter`) and `clearCompleted`. An `itemRemove` listener draws
 * a remove button on each task and runs with its id. The list holds no tasks:
 * make each change from those, and say what happened through `statusLabel`.
 */
export interface TodoListProps {
  /** The list's name, such as "Today". It names the section. */
  title: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** A line under the title. */
  description?: string;
  /** The tasks, in order. Controlled. */
  items: TodoListItem[];
  /** A field and button to add a task. Without it the list has no form. */
  add?: TodoListAdd;
  /** Runs with a task's id when its remove button is pressed (`@item-remove`). */
  onItemRemove?: (id: string) => void;
  /** A remove button's accessible name, with `{label}` in it. Defaults to "Remove {label}". */
  removeLabel?: string;
  /** The filter, when you hold it. Use `v-model:filter`. */
  filter?: TodoListFilter;
  /** The filter at first, when the list holds it. Defaults to `all`. */
  defaultFilter?: TodoListFilter;
  /** The filter's words. Without them no filter is drawn. */
  filterLabels?: Record<TodoListFilter, string>;
  /** The filter's accessible name. Defaults to "Show". */
  filterLabel?: string;
  /** How many are left, with `{count}` in it, such as "{count} left". */
  remainingLabel?: string;
  /** The text of a button that clears the done tasks. It shows while any task is done. */
  clearCompletedLabel?: string;
  /** What just happened, said by a polite live region whenever it changes (never on load). */
  statusLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── EventCalendar ───────────────────────────────────────────────────────────

/** One event. */
export type EventCalendarEvent = BlockCalendarEventData;

/** The days an EventCalendar is showing. */
export type EventCalendarRange = BlockCalendarRange;

/** How an EventCalendar shows its time. */
export type EventCalendarView = BlockCalendarView;

/**
 * Slots: `actions` (at the end of the toolbar) and the scoped
 * `event-content` (`{ event }`), drawn in each event's body, which is hidden
 * from assistive technology: decoration, such as attendees' avatars.
 *
 * Emits `viewChange` and `update:view` (`v-model:view`), `dateChange` and
 * `update:date` (`v-model:date`), each on a real change, and `rangeChange`
 * once on mount and after every change of the days shown. An
 * `eventActivate` listener makes each event a button; a `slotActivate` one
 * makes each month day number a button reporting `YYYY-MM-DD`, and each hour
 * of a week or day one reporting `YYYY-MM-DDTHH:mm`; a `moreActivate` one
 * takes a month day's "more" from the calendar, which otherwise opens that day.
 */
export interface EventCalendarProps {
  /** The calendar's name, such as "Team calendar". It names the section. */
  title: string;
  /** The title's heading level. The agenda's dates are one below it. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** The events to place. */
  events: EventCalendarEvent[];
  /** The view, when you hold it. Use `v-model:view`. */
  view?: EventCalendarView;
  /** The view at first, when the calendar holds it. Defaults to `month`. */
  defaultView?: EventCalendarView;
  /** The views the switch offers, in order. One view draws no switch. Defaults to all four. */
  views?: EventCalendarView[];
  /** Each view's word on the switch. */
  viewLabels: Record<EventCalendarView, string>;
  /** The switch's accessible name. Defaults to "View". */
  viewLabel?: string;
  /** The day the view is anchored on, `YYYY-MM-DD`, when you hold it. Use `v-model:date`. */
  date?: string;
  /** The day at first, when the calendar holds it. Give this or `date`. */
  defaultDate?: string;
  /** Today, `YYYY-MM-DD`, to mark it. The Today button needs it and `todayLabel`. */
  today?: string;
  /** The time now, `HH:mm`, drawn as a line on today in a week or day. */
  now?: string;
  /** The previous button's accessible name. */
  previousLabel: string;
  /** The next button's accessible name. */
  nextLabel: string;
  /** The Today button's text. */
  todayLabel?: string;
  /** The range's heading, said after every move. */
  formatTitle: (range: EventCalendarRange) => string;
  /** A weekday's name, short or long. */
  formatWeekday: (date: string, style: "short" | "long") => string;
  /** A day's full name, such as "Tuesday 4 March". */
  formatDay: (date: string) => string;
  /** A time, `HH:mm`, as it is shown. */
  formatTime: (time: string) => string;
  /** A day's number in the grid. Defaults to the day of the month. */
  formatDayNumber?: (date: string) => string;
  /** The first day of a week. Defaults to 1, Monday. */
  weekStartsOn?: BlockCalendarWeekday;
  /** The first hour a week or day shows. Defaults to 7. */
  dayStartHour?: number;
  /** The hour a week or day ends at. Defaults to 19. */
  dayEndHour?: number;
  /** Runs with an event's id when it is pressed (`@event-activate`). */
  onEventActivate?: (id: string) => void;
  /** Runs with a day or an hour when it is pressed (`@slot-activate`). */
  onSlotActivate?: (start: string) => void;
  /** The most events a month day shows before its "more". Defaults to 3. */
  maxEventsPerDay?: number;
  /** The "more" button's text, with `{count}` in it. Defaults to "{count} more". */
  moreLabel?: string;
  /** Runs with a day when its "more" is pressed (`@more-activate`), in place of opening that day. */
  onMoreActivate?: (date: string) => void;
  /** An event's name, with `{title}`, `{start}` and `{end}`. Defaults to "{title}, {start} to {end}". */
  eventLabel?: string;
  /** The word for an all-day event. Needed for the all-day row's label. */
  allDayLabel?: string;
  /** Said for a day with no events, and shown in an empty day or agenda. */
  noEventsLabel?: string;
  /** Said of an event on the days after its first. Defaults to "Continued". */
  continuedLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── OnboardingChecklist ─────────────────────────────────────────────────────

/** One step of getting started. */
export interface OnboardingChecklistTask extends BlockOnboardingTaskData, Pick<BlockLink, "to"> {}

/**
 * Slots: `complete` (in place of the tasks once every one is done) and
 * `footer`.
 *
 * Emits `taskAction` with a task's id when its action button is pressed (a
 * task without an `href`), `taskCheckedChange` with a checkable task's id and
 * its new state, `openChange` and `update:open` (`v-model:open`) when the
 * checklist folds or unfolds, and `dismiss` when its close button is pressed:
 * stop rendering it from there.
 */
export interface OnboardingChecklistProps {
  /** The checklist's name, such as "Get started". It names the section. */
  title: string;
  /** The title's heading level. A task's title is one below it. Defaults to 3. */
  headingLevel?: BlockHeadingLevel;
  /** A line under the title. */
  description?: string;
  /** The tasks, in order. */
  tasks: OnboardingChecklistTask[];
  /** The progress bar's words, with `{completed}`, `{total}` and `{percent}`. */
  progressLabel: string;
  /** The hidden words for a done task. Defaults to "Completed". */
  completedLabel?: string;
  /** The hidden words for a task not yet done. Defaults to "Not completed". */
  incompleteLabel?: string;
  /** Lets the header fold the tasks away. Defaults to true. */
  collapsible?: boolean;
  /** Whether the tasks show, when you hold it. Use `v-model:open`. */
  open?: boolean;
  /** Whether the tasks show at first. Defaults to true. */
  defaultOpen?: boolean;
  /** Hidden words in the header's toggle. Defaults to "Show steps". */
  toggleLabel?: string;
  /** The close button's accessible name. The button shows only with it. */
  dismissLabel?: string;
  /** Shows only the first unfinished task's detail, opening one at a time. Defaults to true. */
  expandFirstIncomplete?: boolean;
  /** A router link component for the tasks that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

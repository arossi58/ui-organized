import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type {
  AccordionProps,
  ButtonProps,
  ButtonPropsFn,
  DialogPropsFn,
  SheetPropsFn,
  IconComponent,
  IconName,
} from "@ui-organized/svelte";
import type {
  BlockActionData,
  BlockAlign,
  BlockAwardItemData,
  BlockAwardsColumns,
  BlockAwardsVariant,
  BlockBannerCountdownData,
  BlockBannerVariant,
  BlockCallToActionVariant,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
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
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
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
  BlockStatusPageLayout,
  BlockStatusPageStatus,
  BlockWizardDirection,
  BlockWizardLayout,
  BlockWizardStepData,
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
  BlockMetaItemData,
  BlockPageLoaderVariant,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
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
  BlockStatItemData,
  BlockAuthMode,
  BlockAuthLayout,
  BlockAuthStatus,
  BlockAuthFieldData,
  BlockPasswordStrengthData,
  BlockAuthSubmission,
  BlockAuthMessagesData,
  BlockSettingsVariant,
  BlockSettingsStatus,
  BlockSettingsLayout,
  BlockSettingsStatusMessagesData,
  BlockBillingPlanData,
  BlockUsageMeterData,
  BlockPaymentMethodData,
  BlockBillingUpcomingData,
  BlockBillingColumns,
  BlockProfileHeaderLayout,
  BlockProfileData,
  BlockProfileAvatarSize,
  BlockResourcePanel,
  BlockResourceViewData,
  BlockDashboardPanelState,
  BlockResourcePageState,
  BlockDashboardRangeData,
  BlockDashboardRangeControl,
  BlockDashboardPanelPadding,
  BlockPanelStatData,
  BlockServiceState,
  BlockUptimeTickData,
  BlockServiceData,
  BlockIncidentData,
  BlockImageData,
  BlockPersonData,
  BlockActivityFeedVariant,
  BlockActivityItemData,
  BlockActivityGroupData,
  BlockCommentThreadStatus,
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentSubmission,
  BlockChatLayout,
  BlockChatStatus,
  BlockChatComposerData,
  BlockChatTypingData,
  BlockConversationData,
  BlockChatMessageData,
  BlockChatSuggestionData,
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockTodoFilter,
  BlockTodoAddData,
  BlockTodoItemData,
  BlockCalendarView,
  BlockCalendarWeekday,
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockOnboardingTaskData,
} from "@ui-organized/blocks-core";

export type {
  BlockActionData,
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
  BlockFaqItemData,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureSpan,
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
  BlockHeaderNavItemData,
  BlockHeaderNavLinkData,
  BlockIconLinkData,
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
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
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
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
  BlockStatusPageLayout,
  BlockStatusPageStatus,
  BlockWizardDirection,
  BlockWizardLayout,
  BlockWizardStepData,
  BlockContactFieldType,
  BlockContactOptionData,
  BlockStatusPageActionData,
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
  BlockCountdownData,
  BlockDetailCountdownData,
  BlockDetailHeaderLayout,
  BlockDetailHeaderMediaPosition,
  BlockEventData,
  BlockEventsColumns,
  BlockEventsVariant,
  BlockLinkPageItemData,
  BlockMetaItemData,
  BlockPageLoaderVariant,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
  BlockBreadcrumbData,
  BlockEntryLayout,
  BlockImageData,
  BlockLinkPageSocialData,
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
  BlockFilterGroupData,
  BlockFiltersValueData,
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
  BlockFilterChoiceGroupData,
  BlockFilterOptionData,
  BlockFilterRangeGroupData,
  BlockFilterSingleGroupData,
  BlockProductOptionValueData,
  BlockStatusTone,
  BlockStatItemData,
  BlockAuthMode,
  BlockAuthLayout,
  BlockAuthStatus,
  BlockAuthFieldData,
  BlockAuthLinkData,
  BlockPasswordStrengthData,
  BlockAuthSubmission,
  BlockAuthMessagesData,
  BlockSettingsVariant,
  BlockSettingsStatus,
  BlockSettingsLayout,
  BlockSettingsStatusMessagesData,
  BlockBillingPlanData,
  BlockUsageMeterData,
  BlockPaymentMethodData,
  BlockBillingRowData,
  BlockBillingUpcomingData,
  BlockBillingColumns,
  BlockProfileHeaderLayout,
  BlockProfileData,
  BlockProfileAvatarSize,
  BlockResourcePanel,
  BlockResourceViewData,
  BlockContentState,
  BlockDashboardPanelState,
  BlockResourcePageState,
  BlockRangeOptionData,
  BlockDashboardRangeData,
  BlockDashboardRangeControl,
  BlockDashboardPanelPadding,
  BlockPanelStatData,
  BlockServiceState,
  BlockUptimeTickData,
  BlockServiceData,
  BlockIncidentUpdateData,
  BlockIncidentData,
  BlockHeadingLevel,
  BlockSummaryRowData,
  BlockPersonData,
  BlockMomentData,
  BlockComposerData,
  BlockActivityFeedVariant,
  BlockActivityItemData,
  BlockActivityGroupData,
  BlockCommentThreadStatus,
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentSubmission,
  BlockChatLayout,
  BlockChatStatus,
  BlockChatComposerData,
  BlockChatTypingData,
  BlockConversationData,
  BlockChatMessageData,
  BlockChatSuggestionData,
  BlockKanbanTagData,
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockTodoFilter,
  BlockTodoAddData,
  BlockTodoItemData,
  BlockCalendarView,
  BlockCalendarWeekday,
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockOnboardingTaskData,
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

/** One logo in a LogoCloud: whose it is, where it links, and its picture. */
export interface LogoCloudItem extends BlockLogoCloudItemData {
  /**
   * The logo, drawn when the block has no `itemLogo`: a string as a
   * wordmark, or a snippet for an `<img>` with an empty `alt` or an inline
   * SVG. The block names it by `name`.
   */
  logo?: string | Snippet;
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
   * Draws every logo's picture, in place of each logo's own `logo`: an
   * `<img>` with an empty `alt`, an inline SVG, or a styled wordmark, called
   * with the logo and its index. The block names it by the logo's `name`. A
   * marquee calls it again for every copy it draws.
   */
  itemLogo?: Snippet<[Item, number]>;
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

// ── FeatureTabs ─────────────────────────────────────────────────────────────

/** One feature in a FeatureTabs block. */
export interface FeatureTabsItem extends Omit<BlockFeatureTabsItemData, "icon" | "action"> {
  /** An icon before the label: its native name, or a component. */
  icon?: IconName | IconComponent;
  /** A link under the description, such as "See how it works". */
  action?: BlockLink;
  /**
   * Marks the item as having media, a picture, video or component showing the
   * feature, and is what the block's `itemMedia` snippet draws it from: an
   * image's URL, a chart's data, or `true`. It sits beside the text in `tabs`,
   * and in the column beside the list in `accordion` while the item is open.
   * An accordion also shows it in the item's own panel below 45rem, so
   * `itemMedia` runs twice for the open item; only one copy is displayed.
   */
  media?: unknown;
}

export interface FeatureTabsProps<Item extends FeatureTabsItem = FeatureTabsItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The features, in the order of the tabs or the accordion. */
  items: Item[];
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
   * The selected item's id, or its label when it has no id. An id no item has
   * selects the first. Bindable: `bind:value`.
   */
  value?: string;
  /** The item selected at first, when `value` isn't given. Defaults to the first item. */
  defaultValue?: string;
  /** Runs with the item's id whenever another item is selected. */
  onValueChange?: (value: string) => void;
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

// ── Team ────────────────────────────────────────────────────────────────────

/**
 * One of a member's links, such as a profile, a site or an email address.
 *
 * With an `icon`, it is drawn as the icon alone, a ghost Button as in a
 * Footer's social links, and its `label` is the link's accessible name.
 * Without one, it is a text link reading `label`.
 */
export interface TeamMemberLink extends BlockLink {
  /** The icon drawn in place of the label: its native name, or a component. */
  icon?: IconName | IconComponent;
}

/** One person in a Team block. */
export interface TeamMember extends Omit<BlockTeamMemberData, "links"> {
  /**
   * Their profiles, as icon links when they have an icon. `cards` and `list`
   * draw them all; a `wall` avatar follows the first, when it has an `href`;
   * `grid` draws none.
   */
  links?: TeamMemberLink[];
}

export interface TeamProps extends BlockSectionProps, BlockHeadingProps {
  /** The people, in reading order. */
  members: TeamMember[];
  /**
   * `grid` sets a large avatar over each name and role. `cards` puts each
   * person in a Card with their bio and links. `list` gives each a row: who
   * they are, their bio, then their links. `wall` packs the avatars alone,
   * each named for its person, for a group too big to introduce one by one.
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
  /**
   * A last cell after the people, such as a line on open roles and a link to
   * them, laid out to match the variant: in a Card for `cards`, a row for
   * `list`.
   */
  invite?: Snippet;
  /** Renders every member's links your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Timeline ────────────────────────────────────────────────────────────────

/** One entry in a Timeline. */
export interface TimelineItem extends Omit<BlockTimelineItemData, "icon"> {
  /** An icon, drawn in a FeaturedIcon on the line in place of the dot. */
  icon?: IconName | IconComponent;
  /**
   * Marks the entry as having media under its description, such as a photo of
   * the day, and is what the block's `itemMedia` snippet draws it from: an
   * image's URL, or `true`. The block calls `itemMedia` only for entries whose
   * `media` is set.
   */
  media?: unknown;
}

export interface TimelineProps<Item extends TimelineItem = TimelineItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The entries, in the order they happened. */
  items: Item[];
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
  /**
   * An entry's media, drawn from its `media` field: called with the entry and
   * its index, only for entries whose `media` is set.
   */
  itemMedia?: Snippet<[Item, number]>;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Gallery ─────────────────────────────────────────────────────────────────

/** One image in a Gallery. */
export type GalleryImage = BlockGalleryImageData;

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

export interface BannerProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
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
  /** An icon before the text. In a `card`, drawn in a FeaturedIcon. */
  icon?: IconName | IconComponent;
  /** A link after the message, such as "Read the release notes". */
  action?: BlockLink;
  /** Renders the action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /**
   * Show a button that hides the banner. Remembering that it was dismissed, so
   * it stays hidden on the next page, is the caller's: do it in `onDismiss`.
   * Defaults to false.
   */
  dismissible?: boolean;
  /** Runs when the dismiss button is pressed, as the banner hides itself. */
  onDismiss?: () => void;
  /** The dismiss button's name. Defaults to "Dismiss". */
  dismissLabel?: string;
  /**
   * A countdown after the message, through Timer. It starts once the page has
   * loaded, so the server never renders a time the reader's clock then
   * changes; until then its space is held empty. Show days when the end may
   * be more than a day away: without them the hours wrap at 24.
   */
  countdown?: BannerCountdown;
  /**
   * Runs when the countdown reaches zero, or on load when it already has. Swap
   * the message (and drop the countdown) here.
   */
  onCountdownComplete?: () => void;
  /** `card` only: the widest the card gets, as a Section's column. Defaults to `lg`. */
  width?: BlockWidth;
  /** `card` only: the title's heading level. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * names it. Defaults to "Announcement".
   */
  regionLabel?: string;
  /** The element to render instead of `<div>`. */
  as?: string;
  class?: string;
}

// ── Awards ──────────────────────────────────────────────────────────────────

/** One award. */
export interface AwardItem extends BlockAwardItemData {
  /** Runs when the award's link is clicked. */
  onClick?: (event: MouseEvent) => void;
  /**
   * Marks the award as having a badge, or its issuer's logo, and is what the
   * block's `itemLogo` snippet draws it from: an image's URL, or `true`. It is
   * decoration, hidden from a screen reader, because the title and issuer
   * already say what it shows. The block calls `itemLogo` only for awards
   * whose `logo` is set.
   */
  logo?: unknown;
}

export interface AwardsProps<Item extends AwardItem = AwardItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The awards, in the order to show them. */
  items: Item[];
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
  /**
   * An award's badge: an `<img>` or an inline SVG, which the block sets to one
   * height at its own width. Called with the award and its index, only for
   * awards whose `logo` is set.
   */
  itemLogo?: Snippet<[Item, number]>;
  /** Renders an award's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Integrations ────────────────────────────────────────────────────────────

/** One integration. */
export interface IntegrationItem extends Omit<BlockIntegrationItemData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon when there is no logo. */
  icon?: IconName | IconComponent;
  /**
   * Where to read about it or set it up. In `grid` the whole tile is this
   * link, named by the integration's name; in `cards` it is the card's link,
   * with its own label.
   */
  action?: BlockLink;
  /**
   * Marks the integration as having a logo, and is what the block's
   * `itemLogo` snippet draws it from: an image's URL, or `true`. The block
   * calls `itemLogo` only for integrations whose `logo` is set.
   */
  logo?: unknown;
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

export interface IntegrationsProps<Item extends IntegrationItem = IntegrationItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The integrations, in the order to show them. */
  items: Item[];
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
  /**
   * Shown in place of the list when the filter and the search leave nothing,
   * such as a line and a way to ask for an integration. Give one with either
   * control.
   */
  noResults?: Snippet;
  /** The chosen category's id, or `null` for all of them. Bindable: `bind:category`. */
  category?: string | null;
  /** The category chosen at first, when `category` isn't given. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** The search text. Bindable: `bind:query`. */
  query?: string;
  /** The search text at first, when `query` isn't given. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /**
   * What a screen reader hears after the filter or the search changes, with
   * `{count}` in place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /**
   * An integration's logo: an `<img>` with an empty `alt`, or an inline SVG,
   * which the block sets to 48px tall. Called with the integration and its
   * index, only for integrations whose `logo` is set.
   */
  itemLogo?: Snippet<[Item, number]>;
  /** Renders every item's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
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

/** What `Contact` and `ContactDialog` share: the form, and where it is in sending. */
export interface ContactFormProps {
  /**
   * The form's fields, in order. The block holds their values, validates them
   * when the form submits, and shows each error under its field.
   */
  fields: ContactField[];
  /** A question above the fields that sorts the message, such as "What is this about?". */
  topics?: ContactTopics;
  /** The chosen topic's value. Bindable: `bind:topic`. */
  topic?: string;
  /** The topic chosen at first, when `topic` isn't given. Defaults to the first option. */
  defaultTopic?: string;
  /** Runs with a topic's value whenever the choice changes. */
  onTopicChange?: (topic: string) => void;
  /**
   * Where the form is in sending, which the caller sets. `submitting` disables
   * the form and shows the button loading. `success` shows the success Alert,
   * resets the form and moves focus to the Alert. `error` shows the error
   * Alert and keeps what was typed. Defaults to `idle`.
   */
  status?: BlockContactStatus;
  /** The success Alert's title. The Alert shows when it has a title or a message. */
  successTitle?: string;
  /** The success Alert's message. */
  successMessage?: Snippet;
  /** The error Alert's title. The Alert shows when it has a title or a message. */
  errorTitle?: string;
  /** The error Alert's message. */
  errorMessage?: Snippet;
  /**
   * Runs with the trimmed values when the form submits and every field is
   * valid. Sending them is the caller's: set `status` as it goes.
   */
  onContactSubmit?: (submission: BlockContactSubmission) => void;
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
  /** Between the fields and the button: a captcha widget. */
  captcha?: Snippet;
  /** Under the button, such as a privacy line with a link. */
  note?: Snippet;
}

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
  /** `split` only: beside the form, under the methods, such as a photo or a map. */
  media?: Snippet;
  /** Renders every method's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

export interface ContactDialogProps extends ContactFormProps {
  /** Whether the dialog is open. Bindable: `bind:open`. */
  open?: boolean;
  /** Whether it starts open, when `open` isn't given. Defaults to false. */
  defaultOpen?: boolean;
  /**
   * Runs when the dialog opens or closes. It never closes itself after a
   * submission: close it from here when `status` is `success`, or leave the
   * success Alert up.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * The element that opens the dialog, such as a `<Button>`: spread `props()`
   * on it, as the library DialogTrigger's `asChild` hands them over.
   *
   * ```svelte
   * {#snippet trigger(props)}
   *   <Button intent="secondary" {...props()}>Contact us</Button>
   * {/snippet}
   * ```
   */
  trigger?: Snippet<[DialogPropsFn]>;
  /** The dialog's heading, and its accessible name. */
  title: string;
  /** A sentence under the title. */
  description?: string;
  /** The submit button's text. */
  submitLabel: string;
  /** Added to the dialog's popup. */
  class?: string;
}

// ── Locations ───────────────────────────────────────────────────────────────

/** One line of a place's details, such as its hours or its phone number. */
export type LocationDetail = BlockLocationDetailData;

/** One place in a Locations block. */
export interface Location extends Omit<BlockLocationData, "action"> {
  /** A link under the details, such as "Get directions". */
  action?: BlockLink;
}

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
   * The map: an image, an embed, or a map engine's own element. The block
   * ships no map; it gives this a sized, rounded frame, which whatever is
   * passed fills. Without one, the places are a grid across the full width.
   */
  map?: Snippet;
  /**
   * Makes each place's name a button that says which place the map should
   * show. The block marks the selected place and does nothing else: moving the
   * map is the caller's, from `selected` or `onLocationActivate`. Defaults to
   * false.
   */
  selectable?: boolean;
  /**
   * The selected place's id (or its name, when it has no id), or `null` for
   * none. Bindable: `bind:selected`.
   */
  selected?: string | null;
  /** The place selected at first, when `selected` isn't given. Defaults to `null`. */
  defaultSelected?: string | null;
  /** Called with a place's id (or its name) when its name is pressed, selected already or not. */
  onLocationActivate?: (id: string) => void;
  /** The accessible name of the map's frame. Defaults to "Map". */
  mapLabel?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Renders every place's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Wizard ──────────────────────────────────────────────────────────────────

/** One step of a Wizard. */
export interface WizardStep extends BlockWizardStepData {
  /**
   * The step's fields, drawn when the block has no `stepContent`: a snippet,
   * or a string. Only the current step's are rendered, so a field's value has
   * to live in the caller's own state to survive a step change.
   */
  content?: string | Snippet;
}

export interface WizardProps<Step extends WizardStep = WizardStep>
  extends BlockSectionProps, BlockHeadingProps {
  /**
   * The steps, in order. Each needs an `id` and a `title` of its own: the
   * indicator tells its steps apart by their titles.
   */
  steps: Step[];
  /**
   * Draws the current step's fields, in place of each step's own `content`,
   * called with the step and its index. Only the current step's are rendered,
   * so a field's value has to live in the caller's own state to survive a step
   * change.
   */
  stepContent?: Snippet<[Step, number]>;
  /**
   * `stacked` puts the step indicator across the top; `sidebar` puts it down
   * the side from 45rem, and across the top below that. Defaults to `stacked`.
   */
  layout?: BlockWizardLayout;
  /** Whether the heading and the steps centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The current step's id. Bindable: `bind:step`. */
  step?: string;
  /** The step shown at first, when `step` isn't given. Defaults to the first step's id. */
  defaultStep?: string;
  /** Runs with a step's id whenever the wizard moves to it. */
  onStepChange?: (step: string) => void;
  /**
   * Asked before the wizard leaves a step forwards: `next`, or `complete` on
   * the last step. Return false, or a promise of it, to stay; showing why is
   * the caller's, in the step's own fields. While a promise is pending the
   * forward button shows loading and both buttons are disabled. A promise that
   * rejects stays too. Going back never asks.
   */
  validateStep?: (step: string, direction: BlockWizardDirection) => boolean | Promise<boolean>;
  /** Runs when the last step's forward button passes `validateStep`. */
  onWizardComplete?: () => void;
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
  /** Beside the buttons, at the start edge: a way out, such as "Save and exit". */
  footer?: Snippet;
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

export interface CookieConsentProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /**
   * `banner` is a strip that doesn't block the page, with the switches behind
   * its customize button. It positions nothing itself: pinning it to the foot
   * of the window is the page's own CSS. `dialog` is a modal dialog with the
   * switches in it, which Escape and a click outside don't close: a visitor
   * has to choose. Defaults to `banner`.
   */
  variant?: BlockCookieConsentVariant;
  /** Whether it is showing. Closed, it renders nothing. Bindable: `bind:open`. */
  open?: boolean;
  /** Whether it starts out showing, when `open` isn't given. Defaults to true. */
  defaultOpen?: boolean;
  /**
   * Runs when the block closes itself, which it does after any of its three
   * saves, always with `false`.
   */
  onOpenChange?: (open: boolean) => void;
  /** A few words over the message. The `dialog` variant's heading, and its name. */
  title?: string;
  /** What the cookies are for, in a sentence or two, usually with a link to the policy. */
  message: Snippet;
  /**
   * The kinds of cookie, each with a switch. A `required` one is on and can't
   * be turned off; say why in its `description`.
   */
  categories: ConsentCategory[];
  /**
   * The switches' state. A required category is on whatever this says.
   * Bindable: `bind:consent`.
   */
  consent?: Consent;
  /**
   * The switches' state to start from, when `consent` isn't given. Defaults to
   * the required categories on and the rest off.
   */
  defaultConsent?: Consent;
  /**
   * Runs when a switch is flipped, and when accept or reject changes what the
   * switches show, with every category's choice.
   */
  onConsentChange?: (consent: Consent) => void;
  /**
   * Runs when a visitor chooses: `accept` sends every category true, `reject`
   * every optional one false, and `save` the switches as they are set. Storing
   * the choice is yours, here. The block then closes itself.
   */
  onConsentSave?: (consent: Consent, source: ConsentSource) => void;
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
  class?: string;
}

// ── StatusPage ──────────────────────────────────────────────────────────────

/** A button under a StatusPage's text: a link, drawn as a Button of its own `intent`. */
export type StatusPageAction = BlockLink & {
  /** Defaults to `primary` for the first action and `secondary` for the rest. */
  intent?: ButtonProps["intent"];
};

export interface StatusPageProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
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
  /** Renders every action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** `split` only: an illustration beside the text. */
  media?: Snippet;
  /** Anything under the actions, such as a search field or an error's id. */
  children?: Snippet;
  /**
   * The title's heading level. Defaults to 1, since this block is usually the
   * whole page.
   */
  headingLevel?: HeadingLevel;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Reviews ─────────────────────────────────────────────────────────────────

/** The ratings behind the summary: the average, how many, and how they are spread. */
export type ReviewSummary = BlockReviewSummaryData;

/** One review. Its body is set as one paragraph. */
export type Review = BlockReviewItemData;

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
  /** In the summary, under the distribution, such as a "Write a review" button. */
  action?: Snippet;
  /** Under the list, such as pagination or a "Show more" button. */
  footer?: Snippet;
  /** Shown in place of the list when there are no reviews. */
  noReviews?: Snippet;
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

interface CollectionHeaderBaseProps extends BlockSectionProps, BlockHeadingProps {
  /** Whether the heading and the controls start at the edge or centre. Defaults to `start`. */
  align?: BlockCollectionHeaderAlign;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: HeadingLevel;
  /** The chosen category's id, or `null` for all of them. Bindable: `bind:category`. */
  category?: string | null;
  /** The category chosen at first, when `category` isn't given. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** Shows a search box beside the filter. The page narrows its own list by the text. */
  search?: CollectionHeaderSearch;
  /** The search text. Bindable: `bind:query`. */
  query?: string;
  /** The search text at first, when `query` isn't given. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /**
   * One highlighted entry, under the heading and above the controls: a
   * BlogPosts with one post, or a card of the page's own.
   */
  featured?: Snippet;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** No filter. */
interface CollectionHeaderWithoutCategories {
  categories?: undefined;
  allLabel?: string;
}

/** A filter: a tab for every category, after one that shows them all. */
interface CollectionHeaderWithCategories {
  /** The categories the page's list can be narrowed to, in the order to show them. */
  categories: BlockCategoryData[];
  /** The first tab's text, which shows every entry, such as "All". Required with `categories`. */
  allLabel: string;
}

export type CollectionHeaderProps = CollectionHeaderBaseProps &
  (CollectionHeaderWithoutCategories | CollectionHeaderWithCategories);

// ── DetailHeader ────────────────────────────────────────────────────────────

/** One step of the trail above the title. The last is the current page. */
export type DetailHeaderBreadcrumb = BlockLink;

/** Who wrote or is hosting the entry, and when. */
export type DetailHeaderByline = BlockBylineData;

/** When the countdown ends, and the units it shows. */
export type DetailHeaderCountdown = BlockDetailCountdownData;

/** A label and a value in the row of facts. With an `href`, the value is a link. */
export interface DetailHeaderMetaItem extends BlockMetaItemData {
  /** Runs when the value's link is followed. */
  onClick?: (event: MouseEvent) => void;
}

export interface DetailHeaderProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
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
   * last is the current page and is never a link. The others link when they
   * have an `href`: through the block's `link` snippet, or a plain `<a href>`.
   */
  breadcrumbs?: DetailHeaderBreadcrumb[];
  /** The trail's accessible name. Defaults to "Breadcrumb". */
  breadcrumbLabel?: string;
  /** Short labels above the title, such as the entry's category. Drawn as Tags. */
  tags?: string[];
  /** The entry's title. */
  title: string;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: HeadingLevel;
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
  /** Runs when the countdown reaches zero, or on load when it already has. */
  onCountdownComplete?: () => void;
  /** Buttons under the text, such as Register and Share. */
  actions?: Snippet;
  /**
   * The cover image or video: an `<img>` with its `width` and `height`, or a
   * `<video>`. In `cover` it is cropped to fill the panel.
   */
  media?: Snippet;
  /** `split` only: the side the media sits on. Defaults to `end`. */
  mediaPosition?: BlockDetailHeaderMediaPosition;
  /**
   * Renders the breadcrumbs and the meta links your own way, such as a router
   * link. See `BlockLinkSnippet`. A crumb's `props()` are its class
   * (`breadcrumb__link`) and the crumb's `onClick`, not a Button's.
   */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── BlogPosts ───────────────────────────────────────────────────────────────

/** One post. Its title is the link to it. */
export interface BlogPost extends BlockBlogPostData {
  /** Runs when the post's link is clicked. */
  onClick?: (event: MouseEvent) => void;
}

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
  /** Shown in place of the list when `posts` is empty, such as a line and a link. */
  noPosts?: Snippet;
  /** Under the list, such as a Pagination or a "Load more" button. */
  footer?: Snippet;
  /** Renders every post's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Portfolio ───────────────────────────────────────────────────────────────

/** One project. Its title is the link to it. */
export interface PortfolioItem extends BlockPortfolioItemData {
  /** Runs when the project's link is clicked. */
  onClick?: (event: MouseEvent) => void;
}

/** The category filter: an "all" tab, then a tab per category. */
export interface PortfolioFilter {
  /** The categories, in the order to show them. */
  categories: BlockCategoryData[];
  /** The first tab's text, which shows every project, such as "All work". */
  allLabel: string;
}

interface PortfolioBaseProps extends BlockSectionProps, BlockHeadingProps {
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
  /** The chosen category's id, or `null` for all of them. Bindable: `bind:category`. */
  category?: string | null;
  /** The category chosen at first, when `category` isn't given. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /**
   * What a screen reader hears after the filter changes, with `{count}` in
   * place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** Renders every project's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** No filter, so the list is always whole. */
interface PortfolioWithoutFilter {
  filter?: undefined;
  /** Shown in place of the list when there is nothing to show. */
  noResults?: Snippet;
}

/** A filter, and what to show when it leaves nothing. */
interface PortfolioWithFilter {
  /** Shows a category filter over the list, "all" first. */
  filter: PortfolioFilter;
  /**
   * Shown in place of the list when the chosen category holds nothing, such
   * as a line and a way back to all of them. Required with `filter`.
   */
  noResults: Snippet;
}

export type PortfolioProps = PortfolioBaseProps & (PortfolioWithoutFilter | PortfolioWithFilter);

// ── Careers ─────────────────────────────────────────────────────────────────

/** One opening. With an `href`, its title is the link to it, over the whole row. */
export interface CareersJob extends BlockCareersJobData {
  /** Runs when the job's link is clicked. */
  onClick?: (event: MouseEvent) => void;
}

interface CareersBaseProps extends BlockSectionProps, BlockHeadingProps {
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
  /** The chosen department's id, or `null` for all of them. Bindable: `bind:department`. */
  department?: string | null;
  /** The department chosen at first, when `department` isn't given. Defaults to `null`, all of them. */
  defaultDepartment?: string | null;
  /** Runs with a department's id, or `null` for all, whenever the filter changes. */
  onDepartmentChange?: (department: string | null) => void;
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
  /**
   * Shown in place of the openings when there are none: no job is open, or
   * the chosen department has none. A line, or an EmptyState.
   */
  noJobs: Snippet;
  /** Under the openings, such as a line for readers who don't see their role. */
  footer?: Snippet;
  /** Renders every job's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** A filter, and its first option's text. */
interface CareersWithFilter {
  /**
   * How readers narrow the openings to one department: a row of `tabs`, or a
   * `select`, which holds any number of departments in one line. Defaults to
   * `tabs`. The filter is drawn only while there is something to narrow: a
   * department listed and a job open.
   */
  filter?: Exclude<BlockCareersFilter, "none">;
  /** The filter's first option, which shows every department, such as "All". */
  allLabel: string;
}

/** No filter: every department's openings, always. */
interface CareersWithoutFilter {
  /** `none` draws no filter, and `department` then narrows nothing. */
  filter: "none";
  allLabel?: string;
}

export type CareersProps = CareersBaseProps & (CareersWithFilter | CareersWithoutFilter);

// ── Events ──────────────────────────────────────────────────────────────────

/** One event. With an `href`, its title is the link to it, over the whole row or card. */
export interface EventItem extends Omit<BlockEventData, "action"> {
  /** Runs when the event's link is clicked. */
  onClick?: (event: MouseEvent) => void;
  /**
   * The button beside or under the event, such as "Register". It stays its
   * own button inside a linked event.
   */
  action?: BlockLink;
}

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
  /** Shown in place of the list when `events` is empty, such as a line or an EmptyState. */
  noEvents?: Snippet;
  /** Under the list, such as a link to past events. */
  footer?: Snippet;
  /**
   * Renders every event's link and its action your own way, such as a router
   * link. See `BlockLinkSnippet`.
   */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── Changelog ───────────────────────────────────────────────────────────────

/** One line in a release: blocks-core's `BlockChangelogChangeData`, as it is. */
export type ChangelogChange = BlockChangelogChangeData;

/** One release. */
export interface ChangelogRelease extends BlockChangelogReleaseData {
  /**
   * Marks the release as having longer prose under its summary, and is what
   * the block's `itemContent` snippet draws it from: the text itself, or
   * `true`. The block calls `itemContent` only for releases whose `content`
   * is set.
   */
  content?: unknown;
}

export interface ChangelogProps<Release extends ChangelogRelease = ChangelogRelease>
  extends BlockSectionProps, BlockHeadingProps {
  /**
   * The releases, newest first: the block draws them in the order given, and
   * sorts nothing.
   */
  releases: Release[];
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
  /**
   * A release's longer prose, under its summary, such as a Prose block of
   * migration notes. The block styles nothing inside it. Called with the
   * release and its index, only for releases whose `content` is set.
   */
  itemContent?: Snippet<[Release, number]>;
  /** Under the list, such as a link to older releases. */
  footer?: Snippet;
  /** Whether the heading, and the column under it, centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Renders every change's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── LinkPage ────────────────────────────────────────────────────────────────

/** One of the stacked links. */
export interface LinkPageItem extends Omit<BlockLinkPageItemData, "icon">, BlockLink {
  /** An icon before the label: its native name, or a component. */
  icon?: IconName | IconComponent;
}

/** One of the links under the stack, such as a social profile. */
export interface LinkPageSocial extends BlockLink {
  /** An icon, drawn in place of the label, which then names the link. */
  icon?: IconName | IconComponent;
}

export interface LinkPageProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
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
  /** At the foot of the page, such as a "Made with" line. */
  footer?: Snippet;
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
  headingLevel?: HeadingLevel;
  /** The name of the links' navigation landmark. Defaults to "Links". */
  linksLabel?: string;
  /** The name of the list of `socials`. Defaults to "Social profiles". */
  socialsLabel?: string;
  /** Renders every link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<div>`, such as `"main"`. */
  as?: string;
  class?: string;
}

// ── PageLoader ──────────────────────────────────────────────────────────────

export interface PageLoaderProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * `spinner` turns in the middle of the loader's area. `bar` sweeps along its
   * top edge. Defaults to `spinner`.
   */
  variant?: BlockPageLoaderVariant;
  /**
   * Whether the page is loading. False renders nothing, or the children alone
   * when it wraps any. Defaults to true.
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
  /**
   * What is loading. Given, the loader wraps it: while the indicator shows it
   * lies over the children, which are dimmed, `aria-busy` and `inert`.
   * Without children the loader is the indicator alone.
   */
  children?: Snippet;
  /** The element to render instead of `<div>`. */
  as?: string;
  class?: string;
}

// ── Commerce ────────────────────────────────────────────────────────────────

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

// ── ProductCard ─────────────────────────────────────────────────────────────

/** One product. Its title is the link to it. Every amount in it is text. */
export interface Product extends BlockProductData {
  /** Runs when the product's link is clicked. */
  onClick?: (event: MouseEvent) => void;
}

export interface ProductCardProps
  extends Omit<HTMLAttributes<HTMLElement>, "class" | "title">, ProductLabelProps {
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
  headingLevel?: HeadingLevel;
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
  /** Runs with the product's id when its add button is pressed. */
  onProductAdd?: (id: string) => void;
  /** Shows the add button as pending, while the caller's request runs. */
  adding?: boolean;
  /** Beside the add button: a wishlist toggle, a quick-view button. */
  actions?: Snippet;
  /** Renders the product's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<article>`. */
  as?: string;
  class?: string;
}

// ── ProductGrid ─────────────────────────────────────────────────────────────

/** One product of a ProductGrid: a ProductCard's, and whether it has actions of its own. */
export interface ProductGridProduct extends Product {
  /**
   * Marks the product as having actions beside its add button, and is what
   * the block's `productActions` snippet draws them from: an id, a flag, or
   * `true`. The block calls `productActions` only for products whose `actions`
   * is set, and renders no wrapper for the rest.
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

export interface ProductGridProps<Item extends ProductGridProduct = ProductGridProduct>
  extends BlockSectionProps, BlockHeadingProps, ProductLabelProps {
  /** The products, in the order to show them. The block doesn't sort, page or filter them. */
  products: Item[];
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
  /** Runs with a product's id when its add button is pressed. */
  onProductAdd?: (id: string) => void;
  /** The id of the one product whose add button shows as pending. */
  addingId?: string;
  /**
   * A Select in the toolbar, to choose the order. The block only reports the
   * choice: the caller sorts `products`.
   */
  sort?: ProductGridSort;
  /** The chosen order. Bindable: `bind:sortValue`. */
  sortValue?: string;
  /** The order chosen at first, when `sortValue` isn't given. */
  defaultSortValue?: string;
  /** Runs with the chosen order's value. */
  onSortChange?: (value: string) => void;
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
  /** In the toolbar, before the sort: a button that opens the filters, a view switch. */
  toolbar?: Snippet;
  /**
   * A product's own actions, beside its add button, drawn from its `actions`
   * field: called with the product and its index, only for products whose
   * `actions` is set.
   */
  productActions?: Snippet<[Item, number]>;
  /** Shown in place of the list when `products` is empty, such as a line and a link. */
  noProducts?: Snippet;
  /** Under the list, such as a Pagination or a "Load more" button. */
  footer?: Snippet;
  /** Renders every product's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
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

/** What `onAddToCart` is given: the selection and the quantity. */
export type ProductHeaderAddToCart = BlockAddToCartData;

interface ProductHeaderBaseProps
  extends
    BlockSectionProps,
    Omit<BlockHeadingProps, "title" | "actions" | "headingLevel">,
    ProductLabelProps {
  /** The product's name. */
  title: string;
  /** The title's heading level. Defaults to 1: a product's page is about the product. */
  headingLevel?: HeadingLevel;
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
  /** Short labels over the title, such as "New". Drawn as Tags. */
  badges?: BlockProductBadgeData[];
  /** A line about availability, such as "Only 3 left". */
  stock?: string;
  /** What the buyer chooses between, such as a size and a colour. */
  options?: ProductHeaderOption[];
  /** The selection: each option's `name` against a value. Bindable: `bind:selection`. */
  selection?: ProductHeaderSelection;
  /**
   * The selection at first, when `selection` isn't given. Defaults to each
   * option's first value that isn't disabled.
   */
  defaultSelection?: ProductHeaderSelection;
  /** Runs with the whole selection whenever one option changes. */
  onSelectionChange?: (selection: ProductHeaderSelection) => void;
  /** The quantity. Bindable: `bind:quantity`. */
  quantity?: number;
  /** The quantity at first, when `quantity` isn't given. Defaults to 1. */
  defaultQuantity?: number;
  /** Runs with the quantity, from 1 to `maxQuantity`, whenever it changes. */
  onQuantityChange?: (quantity: number) => void;
  /** The most the buyer may add at once. Defaults to 99. */
  maxQuantity?: number;
  /** The add button's text, such as "Add to cart". */
  addLabel: string;
  /** Shows the add button's pending state while the caller's request runs. */
  adding?: boolean;
  /**
   * Runs with the selection and the quantity when the buyer adds the product:
   * by the button, or by Enter in the quantity field.
   */
  onAddToCart?: (order: ProductHeaderAddToCart) => void;
  /** A second button beside the add button, such as "Buy now". */
  actions?: Snippet;
  /** Under the buy box: delivery notes, or an Accordion of details. */
  details?: Snippet;
  /** Below everything, across the section's width. */
  children?: Snippet;
  /** Renders the rating's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** The quantity field, on by default, and its visible label. */
interface ProductHeaderWithQuantity {
  /** Whether the buyer can set a quantity. Defaults to true. */
  showQuantity?: true;
  /** The quantity field's label, such as "Quantity". Required while the field shows. */
  quantityLabel: string;
}

/** No quantity field: the product is added one at a time, at `quantity` or 1. */
interface ProductHeaderWithoutQuantity {
  showQuantity: false;
  quantityLabel?: string;
}

/** In stock, or its availability unknown: the add button works. */
interface ProductHeaderAvailable {
  /** Out of stock: the add button is disabled and says `unavailableLabel`. */
  unavailable?: false;
  unavailableLabel?: string;
}

/** Out of stock, and the words the disabled button shows for it. */
interface ProductHeaderUnavailable {
  unavailable: true;
  /** The disabled button's text, such as "Sold out". Required with `unavailable`. */
  unavailableLabel: string;
}

export type ProductHeaderProps = ProductHeaderBaseProps &
  (ProductHeaderWithQuantity | ProductHeaderWithoutQuantity) &
  (ProductHeaderAvailable | ProductHeaderUnavailable);

// ── CategoryFilters ─────────────────────────────────────────────────────────

/** One group of filters: checkboxes, radios or a range. */
export type CategoryFiltersGroup = BlockFilterGroupData;

/**
 * What is chosen, by group id: a `checkbox` group's ticked values, a `radio`
 * group's one value in a list, or a `range` group's `[low, high]`. A group
 * with nothing chosen is absent.
 */
export type CategoryFiltersValue = BlockFiltersValueData;

interface CategoryFiltersBaseProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** The groups, in the order to show them. Each opens and closes, and starts open. */
  groups: CategoryFiltersGroup[];
  /** What is chosen. Bindable: `bind:value`. */
  value?: CategoryFiltersValue;
  /** What is chosen at first, when `value` isn't given. Defaults to nothing, `{}`. */
  defaultValue?: CategoryFiltersValue;
  /**
   * Runs with the whole value whenever a filter changes. A range reports as
   * it is dragged, so hold a request back until the changes stop.
   */
  onFiltersChange?: (value: CategoryFiltersValue) => void;
  /** The panel's heading, and the Sheet's title, such as "Filters". */
  title: string;
  /** The title's heading level. Each group's is one below. Defaults to 2. */
  headingLevel?: HeadingLevel;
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
  /**
   * What the filters narrow, such as a ProductGrid. Given it, the block lays
   * it out beside the panel from 45rem, and under the trigger below that.
   */
  children?: Snippet;
  /** The element to render instead of `<div>`. */
  as?: string;
  class?: string;
}

/** Always in place: nothing folds away, so there is no button or Sheet to name. */
interface CategoryFiltersInline {
  /**
   * `inline` keeps the panel in place at every width. `responsive` keeps it
   * in place where the block is 45rem wide or more, and narrower puts it in
   * a Sheet behind a button. Defaults to `responsive`.
   */
  variant: "inline";
  triggerLabel?: string;
  applyLabel?: string;
}

/** Folds behind a button into a Sheet where there isn't room. */
interface CategoryFiltersResponsive {
  variant?: Exclude<BlockCategoryFiltersVariant, "inline">;
  /** The text of the button that opens the Sheet, such as "Filters". */
  triggerLabel: string;
  /** The text of the button at the Sheet's foot that closes it, such as "Show results". */
  applyLabel: string;
}

export type CategoryFiltersProps = CategoryFiltersBaseProps &
  (CategoryFiltersInline | CategoryFiltersResponsive);

// ── Cart ────────────────────────────────────────────────────────────────────

/** One line of a cart. Every amount is the text to show: the block does no sums. */
export type CartLine = BlockCartLineData;

export interface CartProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * `drawer` opens the cart in a Sheet from the edge, from the caller's
   * `trigger` or the `open` prop. `page` is a section of a page, with the sums
   * beside the lines from the `lg` breakpoint. Defaults to `drawer`.
   *
   * A drawer takes `class` and any other attribute on the Sheet's popup, and
   * has no use for `tone`, `padding`, `width`, `actions`, `headingLevel`
   * or `as`.
   */
  variant?: BlockCartVariant;
  /** The cart's lines, in order. With none, `empty` shows in their place. */
  lines: CartLine[];
  /** The order's sums, formatted: its rows, then the total. */
  summary?: BlockOrderSummaryData;
  /** The Sheet's title, or the section's heading. */
  title: string;
  /** `drawer` only: whether it is open. Bindable: `bind:open`. */
  open?: boolean;
  /** `drawer` only: whether it starts open, when `open` isn't given. Defaults to false. */
  defaultOpen?: boolean;
  /** `drawer` only: runs when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * `drawer` only: the element that opens it, such as a `<Button>`: spread
   * `props()` on it, as the library SheetTrigger's `asChild` hands them over.
   *
   * ```svelte
   * {#snippet trigger(props)}
   *   <Button intent="secondary" {...props()}>Cart</Button>
   * {/snippet}
   * ```
   */
  trigger?: Snippet<[SheetPropsFn]>;
  /**
   * Runs with a line's id and its new quantity, from 1 to the line's
   * `maxQuantity`. The block holds no cart: set the line's `quantity` from here.
   */
  onLineQuantityChange?: (id: string, quantity: number) => void;
  /**
   * Runs with a line's id when its remove button is pressed. Once the line
   * leaves `lines`, focus moves to the next line's remove button, or the
   * previous one's, or the empty state.
   */
  onLineRemove?: (id: string) => void;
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
  /** Where checkout lives. With it the button is a link, through `link` when set. */
  checkoutHref?: string;
  /** Runs when the checkout button is pressed. */
  onCheckout?: () => void;
  /** Shows the checkout button loading, while the caller's request runs. */
  checkingOut?: boolean;
  /** A second button back to the shop. Without it there is none. */
  continueLabel?: string;
  /** Where the shop lives. With it the second button is a link. */
  continueHref?: string;
  /** Runs when the second button is pressed. Without a `continueHref`, a drawer also closes. */
  onContinue?: () => void;
  /** What shows when there are no lines, such as an `<EmptyState>`. */
  empty?: Snippet;
  /** Above the sums: a promo-code field, a shipping note. */
  note?: Snippet;
  /** Under the buttons: payment marks, small print. */
  footer?: Snippet;
  /**
   * What just happened, in the caller's words, such as "Basil pod removed".
   * It is announced politely when it changes, and never drawn.
   */
  statusLabel?: string;
  /** Renders the line and button links your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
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
 * the caller's own content, drawn by the block's `sectionContent` snippet.
 */
export interface CheckoutSection extends BlockCheckoutSectionData {
  /**
   * Marks a group with neither `fields` nor `choices` as holding the caller's
   * own content, such as the payment provider's element, and is what the
   * block's `sectionContent` snippet draws it from: an id, a flag, or `true`.
   * The block calls `sectionContent` only for sections whose `content` is set.
   * The block never draws a card field.
   */
  content?: unknown;
}

/** One line of the order a Checkout summarises. Every amount is the text to show. */
export type CheckoutLine = BlockCheckoutLineData;

export interface CheckoutProps<Section extends CheckoutSection = CheckoutSection>
  extends BlockSectionProps, BlockHeadingProps {
  /**
   * `split` sets the order beside the form from the `md` breakpoint, where it
   * stays in view as the form scrolls. `stacked` is one column, the order over
   * the form. Defaults to `split`.
   */
  layout?: BlockCheckoutLayout;
  /** The form's groups, in order. Each is a `<fieldset>` named by its title. */
  sections: Section[];
  /** Every field's and choice's value by name. Bindable: `bind:values`. */
  values?: Record<string, string>;
  /**
   * The values the form starts with, when `values` isn't given, over each
   * field's own `defaultValue`.
   */
  defaultValues?: Record<string, string>;
  /** Runs with every value whenever one changes. */
  onValuesChange?: (values: Record<string, string>) => void;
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
  /** Between the order's lines and its sums: a promo-code field. */
  summaryNote?: Snippet;
  /** The submit button's text, such as "Pay £54.95". */
  submitLabel: string;
  /**
   * Where the request is, which the caller sets. `submitting` shows the button
   * loading and stops a second submit; the fields stay editable. `error` shows
   * `errorMessage` over the button. Defaults to `idle`.
   */
  status?: BlockCheckoutStatus;
  /** What went wrong, shown in an Alert when `status` is `error`. */
  errorMessage?: Snippet;
  /**
   * Runs with the trimmed values when the form submits and every control is
   * valid. Taking the payment is the caller's: set `status` as it goes.
   */
  onCheckoutSubmit?: (values: Record<string, string>) => void;
  /** Small print over the button, such as a line with a link to the terms. */
  terms?: Snippet;
  /**
   * A section's own content, drawn from its `content` field: called with the
   * section and its index, only for sections whose `content` is set. Where the
   * payment provider's element goes.
   */
  sectionContent?: Snippet<[Section, number]>;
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
  /** Renders the lines' links your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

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
 * Its press is the block's `onResend`.
 */
export interface AuthResend {
  /** The button's text. */
  label: string;
  /** Whether it can't be pressed, as while the caller's own timer runs. */
  disabled?: boolean;
  /** A line beside it, such as "You can ask again in 30 seconds". */
  note?: string;
}

export interface AuthFormProps extends BlockSectionProps {
  /**
   * Which form it is: `sign-in`, `sign-up`, `forgot-password`,
   * `reset-password`, or `verify` (a one-time code). It sets the fields the
   * form has when `fields` is not given, and is handed back in the submission.
   */
  mode: BlockAuthMode;
  /**
   * `centered` is a card in the middle of the section. `split` sets the form
   * beside `media` from the `md` breakpoint. Defaults to `centered`.
   */
  layout?: BlockAuthLayout;
  /** The form's title, and the section's accessible name. */
  title: string;
  /** A sentence under the title. */
  description?: string;
  /** Above the title: the product's logo. */
  logo?: Snippet;
  /** The title's heading level. Defaults to 1: a sign-in page's title is the page's. */
  headingLevel?: HeadingLevel;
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
   * The values by field name. Bindable: `bind:values`. A password or a code in
   * it is shown only once the form has mounted, never in markup a server
   * renders.
   */
  values?: Record<string, string>;
  /**
   * The values the form starts with, by field name, when `values` isn't
   * given. A password or a code always starts empty, whatever this says.
   */
  defaultValues?: Record<string, string>;
  /** Runs with every value whenever one changes. */
  onValuesChange?: (values: Record<string, string>) => void;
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
  /**
   * Under the form: the caller's own buttons for signing in another way. The
   * block draws no provider's button or mark of its own.
   */
  providers?: Snippet;
  /** The text of the divider over `providers`, such as "or". Without it the divider is a plain rule. */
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
   * form and shows the button loading. `error` shows `errorMessage` in an
   * Alert and keeps what was typed. `success` shows `successMessage` in place
   * of the form and moves focus to it. Defaults to `idle`.
   */
  status?: BlockAuthStatus;
  /** The error Alert's message, shown on `error`. */
  errorMessage?: Snippet;
  /** Shown in place of the form on `success`, such as "Check your email for a link". */
  successMessage?: Snippet;
  /**
   * Runs with the mode and the values when the form submits and every field
   * is valid. Text is trimmed; a password or a code is as typed. Signing in is
   * the caller's: set `status` as it goes.
   */
  onAuthSubmit?: (submission: BlockAuthSubmission) => void;
  /**
   * Whether a `code` field submits the form by itself once every box is
   * filled. Defaults to true.
   */
  autoSubmit?: boolean;
  /** `verify` only: a second action under the code, such as "Send a new code". */
  resend?: AuthResend;
  /** Runs when the `resend` button is pressed. Sending the code, and any wait before the next, are the caller's. */
  onResend?: () => void;
  /** Small print under the button, such as a line about terms with a link. */
  terms?: Snippet;
  /** `split` only: the panel beside the form, such as a picture. Not drawn below the `md` breakpoint. */
  media?: Snippet;
  /** `split` only: which side of the form the media is on. Defaults to `end`. */
  mediaPosition?: "start" | "end";
  /**
   * Whether the section is at least as tall as the window (`100svh`), for a
   * page that is only this form. Without it the section fills the height it is
   * given. Defaults to false.
   */
  fill?: boolean;
  /** Renders the form's links your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── SettingsSection ─────────────────────────────────────────────────────────

export interface SettingsSectionProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** The group's title, and the section's accessible name. */
  title: string;
  /** A sentence under the title, saying what the settings change. */
  description?: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** Beside the heading: a status tag, or one small action. */
  actions?: Snippet;
  /**
   * `default` draws the group on the page. `card` draws it in a Card.
   * `danger` is a Card in the destructive colours, for an action that can't be
   * undone; it has no save footer, and its action goes in `footer`. Defaults
   * to `default`.
   */
  variant?: BlockSettingsVariant;
  /**
   * `side` sets the heading beside the controls once the section is 45rem
   * wide, and above them narrower. `stacked` always sets it above. Defaults to
   * `side`.
   */
  layout?: BlockSettingsLayout;
  /** The controls. The block draws no fields of its own. */
  children?: Snippet;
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
  /** Runs when the save button is pressed, or the section's form is submitted. Saving is the caller's. */
  onSettingsSave?: () => void;
  /** The reset button's text, such as "Cancel". The button shows only when this is given. */
  resetLabel?: string;
  /** Runs when the reset button is pressed. Putting the values back is the caller's. */
  onSettingsReset?: () => void;
  /**
   * The footer's line for `dirty`, `saved` and `error`, such as "Unsaved
   * changes". There are no defaults: a status without a message says nothing.
   * Each is announced when it arrives, an `error` at once.
   */
  statusMessages?: BlockSettingsStatusMessagesData;
  /**
   * Wraps the controls and the footer in a `<form>`, so Enter in a field
   * saves. The submit is prevented, and reported through `onSettingsSave`.
   * Defaults to false.
   */
  form?: boolean;
  /**
   * At the start of the footer: a note such as "Changes apply to everyone".
   * In a `danger` section, the action itself: the caller's Button, which opens
   * their own confirmation.
   */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── BillingOverview ─────────────────────────────────────────────────────────

/** The plan an account is on. */
export type BillingPlan = BlockBillingPlanData;

/** One metered allowance, such as seats or storage. */
export type BillingUsageMeter = BlockUsageMeterData;

/** The saved way of paying, as a summary. Never a card number in full, and never a field. */
export interface BillingPaymentMethod extends Omit<BlockPaymentMethodData, "icon"> {
  /** A registered icon's name, or an icon component. */
  icon?: IconName | IconComponent;
}

/** The next invoice: its rows, its total and a line under them. */
export type BillingUpcoming = BlockBillingUpcomingData;

export interface BillingOverviewProps extends BlockSectionProps, BlockHeadingProps {
  /** The plan the account is on: its name, price and what it includes. */
  plan: BillingPlan;
  /** Buttons under the plan, such as Change plan and Cancel. */
  planActions?: Snippet;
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
  /** Buttons under the payment method, such as Update. */
  paymentActions?: Snippet;
  /** The next invoice: a title, the rows that make it up and the total. */
  upcoming?: BillingUpcoming;
  /** The page's own table of past invoices, under `invoicesTitle`. */
  invoices?: Snippet;
  /** The heading over `invoices`, such as "Invoices". */
  invoicesTitle?: string;
  /** Above everything: an Alert for a failed payment or a trial about to end. */
  notice?: Snippet;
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
  padding?: BlockSectionProps["padding"];
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockSectionProps["width"];
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ProfileHeader ───────────────────────────────────────────────────────────

/** One short fact under a profile's bio, such as a place or a joined date. */
export interface ProfileHeaderDetail extends Pick<BlockLink, "href" | "onClick"> {
  /** The fact, as it is shown. With an `href`, the link's text. */
  label: string;
  /** An icon before it: a registered name, or an icon component. Decoration. */
  icon?: IconName | IconComponent;
}

/** One figure under a profile, such as "Followers" and "1,284". */
export interface ProfileHeaderStat extends BlockStatItemData, Pick<BlockLink, "onClick"> {}

/** Who a ProfileHeader shows. */
export interface ProfileHeaderProfile extends Omit<BlockProfileData, "details"> {
  /** Short facts in a row, such as a place or a joined date. */
  details?: ProfileHeaderDetail[];
}

export interface ProfileHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** Who the header shows: a name, and whatever else is known of them. */
  profile: ProfileHeaderProfile;
  /**
   * `plain` is the avatar beside the name. `cover` puts `cover` across the
   * top, with the avatar riding up over its lower edge. Defaults to `plain`.
   */
  layout?: BlockProfileHeaderLayout;
  /**
   * `cover` only: what fills the band across the top, such as an image or a
   * gradient. It is cropped to the band. Decoration unless it carries its own
   * alternative text.
   */
  cover?: Snippet;
  /** The name's heading level. Defaults to 1, since a profile's name is usually its page's title. */
  headingLevel?: HeadingLevel;
  /** The avatar's size: 48px (`lg`) or 64px (`xl`). Defaults to `xl`. */
  avatarSize?: BlockProfileAvatarSize;
  /** Figures under the profile, such as followers and posts. A figure with an `href` is a link. */
  stats?: ProfileHeaderStat[];
  /** The stats' accessible name. Defaults to "Stats". */
  statsLabel?: string;
  /** Buttons beside the name, such as Follow, Message or a menu. */
  actions?: Snippet;
  /**
   * The page's own Tabs list, at the header's foot with nothing under it, so
   * the tabs' rule is the header's lower edge.
   */
  tabs?: Snippet;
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
  /** Renders the detail and stat links your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<header>`. */
  as?: string;
  class?: string;
}

// ── ResourcePage ────────────────────────────────────────────────────────────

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
 * The edit panel: a Sheet whose body is the caller's own form, the block's
 * `editContent` snippet. Its primary button is the block's `onEditSubmit`.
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
 * The delete panel: an AlertDialog with a destructive action, which is the
 * block's `onRemoveConfirm`.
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

export interface ResourcePageProps
  extends Omit<BlockSectionProps, "padding" | "width">, Omit<BlockHeadingProps, "title"> {
  /**
   * Vertical padding. Defaults to `none`: an app's shell already pads the
   * page this block sits in.
   */
  padding?: BlockSectionProps["padding"];
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockSectionProps["width"];
  /** The page's name, as a heading at `headingLevel`. */
  title: string;
  /** The primary action beside the title, such as a "New order" button. */
  actions?: Snippet;
  /** The title's heading level. Defaults to 1: this block is usually the page. */
  headingLevel?: HeadingLevel;
  /** Saved views of the list, each a tab under the heading. The page narrows its own table. */
  views?: ResourcePageView[];
  /** The chosen view's id. Bindable: `bind:view`. */
  view?: string;
  /** The view chosen at first, when `view` isn't given. Defaults to the first one. */
  defaultView?: string;
  /** Runs with a view's id whenever another is chosen. */
  onViewChange?: (view: string) => void;
  /** The views' accessible name. Defaults to "Views". */
  viewsLabel?: string;
  /** Shows a search box at the toolbar's start. The page narrows its own table by the text. */
  search?: ResourcePageSearch;
  /** The search text. Bindable: `bind:query`. */
  query?: string;
  /** The search text at first, when `query` isn't given. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /** Controls at the toolbar's end, such as filters or a columns button. */
  toolbar?: Snippet;
  /** The page's own table. The block draws none, and reads nothing from it. */
  table: Snippet;
  /** Under the table, such as its pagination. */
  footer?: Snippet;
  /** The table region's accessible name. Defaults to the title. */
  tableLabel?: string;
  /**
   * How many records are selected. Over 0, a bar above the table says so
   * (`selectedLabel`) and holds `bulkActions` and the clear button. The count
   * is a polite live region.
   */
  selectedCount?: number;
  /** The count's words; `{count}` is the number. Defaults to "Selected: {count}". */
  selectedLabel?: string;
  /** Buttons that act on the selection, in the bar above the table. Give `clearSelectionLabel` with them. */
  bulkActions?: Snippet;
  /** The clear button's text, such as "Clear selection". The button shows only when this is given. */
  clearSelectionLabel?: string;
  /** Runs when the clear button is pressed. The page empties its own selection. */
  onBulkClear?: () => void;
  /**
   * What the table region shows. `loading`, `empty` and `error` each draw
   * their snippet in place of the table, or leave the table when the block has
   * no such snippet. `loading` also marks the region `aria-busy`. Defaults to
   * `ready`.
   */
  state?: ResourcePageState;
  /** In place of the table while `state` is `loading`, such as a Skeleton. */
  loading?: Snippet;
  /** In place of the table when `state` is `empty`, such as an EmptyState. */
  empty?: Snippet;
  /** In place of the table when `state` is `error`, such as an Alert with a retry. */
  error?: Snippet;
  /**
   * Which panel is open over the list. Bindable: `bind:panel`. The buttons
   * that open one are the page's own (a row action, say), so a page nearly
   * always holds this.
   */
  panel?: ResourcePagePanel;
  /** The panel open at first, when `panel` isn't given. Defaults to `none`. */
  defaultPanel?: ResourcePagePanel;
  /** Runs with `none` when a panel asks to close: its cancel or close button, Escape, a confirmed delete. */
  onPanelChange?: (panel: ResourcePagePanel) => void;
  /** The edit panel, open while `panel` is `edit`. */
  edit?: ResourcePageEdit;
  /** The edit sheet's body: the caller's fields. The block draws none. */
  editContent?: Snippet;
  /**
   * Runs when the edit sheet's primary button is pressed. The sheet stays
   * open, since a save can fail: close it by setting `panel` to `none`.
   */
  onEditSubmit?: () => void;
  /** The delete panel, open while `panel` is `delete`. */
  remove?: ResourcePageRemove;
  /**
   * Runs when the delete dialog's destructive button is pressed, and then the
   * block asks to close the dialog (`onPanelChange("none")`). A page that
   * deletes on a server holds `panel` at `delete` and sets `confirming` until
   * it is done.
   */
  onRemoveConfirm?: () => void;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── DashboardPanel ──────────────────────────────────────────────────────────

/** A headline figure in a DashboardPanel's header. */
export type DashboardPanelStat = BlockPanelStatData;

/** A DashboardPanel's range control: its choices, and its accessible name. */
export type DashboardPanelRange = BlockDashboardRangeData;

export interface DashboardPanelProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /**
   * What the panel shows, as a heading at `headingLevel`. It also names the
   * panel, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** A line under the title, such as what the figures compare against. */
  description?: string;
  /** The title's heading level. Defaults to 3: a panel sits under a page's sections. */
  headingLevel?: HeadingLevel;
  /** Buttons at the end of the header, such as a menu or an export button. */
  actions?: Snippet;
  /** Headline figures under the title, each a label, a value and how it moved. */
  stats?: DashboardPanelStat[];
  /**
   * The hidden word read before a figure's change, for each way it can move.
   * Defaults to "Up", "Down" and "No change".
   */
  changeLabels?: Partial<Record<"up" | "down" | "flat", string>>;
  /** A control in the header that picks the period the panel covers. */
  range?: DashboardPanelRange;
  /** The chosen range. Bindable: `bind:rangeValue`. */
  rangeValue?: string;
  /** The range chosen at first, when `rangeValue` isn't given. Defaults to the first option. */
  defaultRangeValue?: string;
  /** Runs with the range the reader picks. Load the panel's data from here. */
  onRangeChange?: (value: string) => void;
  /**
   * `segmented` draws every choice side by side; `select` folds them into a
   * menu, for more than three or four. Defaults to `segmented`.
   */
  rangeControl?: BlockDashboardRangeControl;
  /** The body: the page's own chart, table or list. Not rendered unless `state` is `ready`. */
  children?: Snippet;
  /**
   * What the body shows: `children` (`ready`), the `loading` snippet or a
   * skeleton, the `empty` snippet, or the `error` snippet. Defaults to `ready`.
   */
  state?: BlockDashboardPanelState;
  /** The body while `loading`, in place of the default skeleton. */
  loading?: Snippet;
  /** The body when `empty`, such as an EmptyState. */
  empty?: Snippet;
  /** The body on `error`, such as an Alert with a way to try again. */
  error?: Snippet;
  /** The default skeleton's height. A number is pixels. Defaults to 15rem. */
  skeletonHeight?: number | string;
  /** Under the body, past a rule: a "View all" link or a legend. */
  footer?: Snippet;
  /**
   * The body's inline padding. `none` lets a table run to the card's edges.
   * Defaults to `md`.
   */
  padding?: BlockDashboardPanelPadding;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── ServiceStatus ───────────────────────────────────────────────────────────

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
  /** Shown in place of the incidents when there are none, such as "No incidents in the last 14 days". */
  noIncidents?: Snippet;
  /** Planned maintenance windows. */
  maintenance?: ServiceStatusIncident[];
  /** A heading over the maintenance windows, such as "Scheduled maintenance". */
  maintenanceTitle?: string;
  /**
   * The tick colours with their words, under the services. Defaults to true;
   * it shows only when a service has ticks.
   */
  legend?: boolean;
  /** Under everything, such as a way to subscribe to updates. */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

// ── ActivityFeed ────────────────────────────────────────────────────────────

/** One thing that happened. */
export interface ActivityFeedItem extends Omit<BlockActivityItemData, "icon"> {
  /**
   * An icon, for an item with no actor or the timeline's marker: its native
   * name in the active library, or an icon component.
   */
  icon?: IconName | IconComponent;
}

/** A run of items under one heading, such as "Today". */
export interface ActivityFeedGroup extends Omit<BlockActivityGroupData, "items"> {
  items: ActivityFeedItem[];
}

export interface ActivityFeedProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** What the feed is, such as "Activity" or "Notifications". It names the section. */
  title: string;
  /** The title's heading level. A group's title is one below it. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** A line under the title. */
  description?: string;
  /** Buttons at the end of the header, such as a link to settings. */
  actions?: Snippet;
  /** Rows with avatars (`feed`) or a rail of markers (`timeline`). Defaults to `feed`. */
  variant?: BlockActivityFeedVariant;
  /** Items under day headings, newest first. Give this or `items`. */
  groups?: ActivityFeedGroup[];
  /** One list with no headings, newest first. Give this or `groups`. */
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
  /** Runs when "mark all as read" is pressed. Clear the items' `unread` from here. */
  onMarkAllRead?: () => void;
  /**
   * Runs with an item's id when it is followed or pressed. An item with no
   * `href` is a button while this is set.
   */
  onItemActivate?: (id: string) => void;
  /** Shown in place of the list when there is nothing, such as an EmptyState. */
  empty?: Snippet;
  /** Under the list, such as a "Load more" button. */
  footer?: Snippet;
  /** Appends skeleton rows and marks the list busy, while more loads. */
  loading?: boolean;
  /** Renders every item's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── CommentThread ───────────────────────────────────────────────────────────

/** One comment, with one level of replies. */
export type CommentThreadComment = BlockCommentData;

/** What a composer says: its field's label, its placeholder and its buttons. */
export type CommentThreadComposer = BlockCommentComposerData;

export interface CommentThreadProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** What the thread is, such as "Comments". It names the section. */
  title: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** Beside the title, your own words for how many there are, such as "12 comments". */
  countLabel?: string;
  /** The comments, oldest first, each with its replies. */
  comments: CommentThreadComment[];
  /**
   * Runs with the trimmed text, and the comment it replies to, when a
   * composer is sent. Add the comment from here; set `status` meanwhile.
   */
  onCommentSubmit?: (submission: BlockCommentSubmission) => void;
  /** The new-comment composer's words. */
  composer: CommentThreadComposer;
  /** A reply composer's words. Defaults to `composer`'s. */
  replyComposer?: CommentThreadComposer;
  /** Draws a reply button on each comment. Defaults to true. */
  allowReplies?: boolean;
  /** The reply button's text, such as "Reply". Required while replies are allowed. */
  replyLabel?: string;
  /** The delete button's text, drawn on each comment marked `deletable`. */
  deleteLabel?: string;
  /** Runs with a comment's id when its delete button is pressed. Remove it from here. */
  onCommentDelete?: (id: string) => void;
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
  /** Shown in place of the list when there are no comments yet. */
  empty?: Snippet;
  /** Shown in place of the composer, such as a sign-in link. It also hides the reply buttons. */
  signedOut?: Snippet;
  /** The name of a comment's list of replies, with `{name}` in it. Defaults to "Replies to {name}". */
  repliesLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── ChatPanel ───────────────────────────────────────────────────────────────

/** One conversation in the list. */
export type ChatPanelConversation = BlockConversationData;

/** One message in the thread. */
export interface ChatPanelMessage extends BlockChatMessageData {
  /**
   * Marks a message as having rich content, which the panel's
   * `messageContent` snippet draws in place of its bubble: Markdown, a Trace,
   * attachments. The snippet is called only for messages whose `content` is set.
   */
  content?: unknown;
  /**
   * Marks a message as having actions under it, which the panel's
   * `messageActions` snippet draws. Called only for messages whose `actions` is set.
   */
  actions?: unknown;
}

/** A reply the reader can send with one press. */
export type ChatPanelSuggestion = BlockChatSuggestionData;

/** What the composer says: its field's accessible name, its placeholder and its button's names. */
export type ChatPanelComposer = BlockChatComposerData;

export interface ChatPanelProps<Message extends ChatPanelMessage = ChatPanelMessage> extends Omit<
  HTMLAttributes<HTMLElement>,
  "class" | "title"
> {
  /** A conversation list beside the thread (`split`), or the thread alone (`single`). Defaults to `split`. */
  layout?: BlockChatLayout;
  /**
   * The panel's name, which names the section: a hidden heading in a `split`
   * panel, and the thread's heading in a `single` one unless `threadTitle`
   * says otherwise. It can stand in for the thread's title in the message
   * log's accessible name (`logLabel`).
   */
  title: string;
  /** The panel's heading level. The list's and thread's headings are one below it in a `split` panel. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** The conversations, newest first. */
  conversations?: ChatPanelConversation[];
  /**
   * The open conversation. `null` opens none; unset, the panel holds it,
   * starting from `defaultConversationId`. Bindable: `bind:conversationId`.
   */
  conversationId?: string | null;
  /** The conversation open at first, when the panel holds it. Defaults to the first. */
  defaultConversationId?: string | null;
  /** Runs with a conversation's id when the reader opens it. Load its messages from here. */
  onConversationChange?: (id: string) => void;
  /** The list's heading, such as "Inbox". A `split` panel should have one. */
  listTitle?: string;
  /** Buttons beside the list's heading, such as New. */
  listActions?: Snippet;
  /** Over the list, such as a search field or filters. */
  listHeader?: Snippet;
  /** Shown in place of the list when there are no conversations. */
  emptyConversations?: Snippet;
  /** A conversation's unread count in words, with `{count}` in it. Defaults to "Unread: {count}". */
  unreadCountLabel?: string;
  /** The thread's heading. Defaults to the open conversation's title, or the panel's `title`. */
  threadTitle?: string;
  /** A line under the thread's heading, such as who it is with. */
  threadDescription?: string;
  /** Buttons at the end of the thread's header, such as Close or Assign. */
  threadActions?: Snippet;
  /** The open conversation's messages, oldest first. */
  messages: Message[];
  /**
   * Rich content for a message, in place of its text in a bubble. Called
   * with the message and its index, only for messages whose `content` is set.
   */
  messageContent?: Snippet<[Message, number]>;
  /**
   * Under a message, beside its time: copy, retry, a reaction. Called with
   * the message and its index, only for messages whose `actions` is set.
   */
  messageActions?: Snippet<[Message, number]>;
  /** Shown in the thread while it has no messages. */
  emptyMessages?: Snippet;
  /** The other side is writing: a row with the typing indicator and this label, said once. */
  typing?: BlockChatTypingData;
  /** The composer's words. */
  composer: ChatPanelComposer;
  /** The text being written. Unset, the panel holds it. Bindable: `bind:draft`. */
  draft?: string;
  /** The text to start with, when the panel holds it. */
  defaultDraft?: string;
  /** Runs on every change to the text, and with "" once it is sent. */
  onDraftChange?: (draft: string) => void;
  /** Runs with the text when the reader sends it, by Enter, the send button or a suggestion. */
  onMessageSend?: (text: string) => void;
  /** Where the reply is: `idle`, `sending`, `streaming` or `error`. Defaults to `idle`. */
  status?: BlockChatStatus;
  /** Runs when Stop is pressed while a reply is on its way. */
  onStop?: () => void;
  /** Shown under the composer while `status` is `error`. */
  errorMessage?: string;
  /** Replies the reader can send with one press, over the composer. */
  suggestions?: ChatPanelSuggestion[];
  /** The suggestions' accessible name. Defaults to "Suggested replies". */
  suggestionsLabel?: string;
  /** The message log's accessible name; `{title}` is the thread's title. Defaults to "Messages: {title}". */
  logLabel?: string;
  /** Beside the send button, at the start: attach, saved replies. */
  composerTools?: Snippet;
  /** Turns the composer and suggestions off. */
  disabled?: boolean;
  /** Shown under a disabled composer, saying why. */
  disabledNote?: string;
  /** The narrow step's back button's accessible name, from the thread to the list. Required in a `split` panel. */
  backLabel?: string;
  /** A details column at the far end, from the wide step. `split` only. */
  aside?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── KanbanBoard ─────────────────────────────────────────────────────────────

/** One card on a board. */
export type KanbanBoardCard = BlockKanbanCardData;

/** One column of a board, with its cards in order. */
export type KanbanBoardColumn = BlockKanbanColumnData;

/** What a KanbanBoard reports when a card is moved. */
export type KanbanBoardMove = BlockKanbanMove;

export interface KanbanBoardProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "class" | "title" | "draggable"
> {
  /** What the board is, such as "Launch". It names the section. */
  title: string;
  /** The title's heading level. Columns are one below it, cards two. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** A line under the title. */
  description?: string;
  /** Buttons at the end of the header, such as "New card". */
  actions?: Snippet;
  /** The columns, each with its cards in order. The board holds none of its own. */
  columns: KanbanBoardColumn[];
  /**
   * Runs when the reader moves a card, from its Move menu or by dragging it.
   * Nothing moves until you pass the new `columns`: `kanbanMove` makes them.
   */
  onCardMove?: (move: KanbanBoardMove) => void;
  /** Runs with a card's id when its title is followed or pressed. A card with no `href` gets a button for a title while this is set. */
  onCardActivate?: (cardId: string) => void;
  /** More on a card, under its tags, such as a checklist's progress. Called for every card, with the card and its column. */
  cardContent?: Snippet<[KanbanBoardCard, KanbanBoardColumn]>;
  /** At the end of a column's header, such as "Add a card". Called for every column. */
  columnActions?: Snippet<[KanbanBoardColumn]>;
  /** Under a column's cards. Called for every column. */
  columnFooter?: Snippet<[KanbanBoardColumn]>;
  /** Drawn in every column that has no cards. */
  emptyColumn?: Snippet;
  /** A Move button's accessible name, with `{title}` in it. Defaults to "Move {title}". */
  moveLabel?: string;
  /** A menu item that moves the card to another column, with `{column}` in it. Defaults to "Move to {column}". */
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
   * What is said once a move has landed, with `{title}`, `{column}`,
   * `{position}` and `{count}`. Defaults to "{title} moved to {column}, position {position} of {count}".
   */
  movedLabel?: string;
  /** Hidden words that describe every Move button, saying the card can also be dragged. */
  dragLabel?: string;
  /** Lets a mouse drag cards between and within columns. Defaults to true. */
  draggable?: boolean;
  /** Draws no Move buttons and allows no dragging. Defaults to false. */
  readOnly?: boolean;
  /** Renders every card's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── TodoList ────────────────────────────────────────────────────────────────

/** One task. */
export type TodoListItem = BlockTodoItemData;

/** Which tasks a TodoList shows. */
export type TodoListFilter = BlockTodoFilter;

/** The field a TodoList adds tasks from. */
export type TodoListAdd = BlockTodoAddData;

export interface TodoListProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** What the list is, such as "Today". It names the section. */
  title: string;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** A line under the title. */
  description?: string;
  /** Buttons at the end of the header. */
  actions?: Snippet;
  /** The tasks, in order. The list holds none of its own. */
  items: TodoListItem[];
  /** Runs when a task is ticked or unticked. Set its `completed` from here. */
  onItemCheckedChange?: (id: string, completed: boolean) => void;
  /** A field over the list to add a task from. */
  add?: TodoListAdd;
  /** Runs with the trimmed text when a task is added. Add it from here. */
  onItemAdd?: (label: string) => void;
  /** Runs with a task's id when it is removed. Given, every task gets a remove button. */
  onItemRemove?: (id: string) => void;
  /** A remove button's accessible name, with `{label}` in it. Defaults to "Remove {label}". */
  removeLabel?: string;
  /** The tasks shown. Unset, the list holds it. Bindable: `bind:filter`. */
  filter?: TodoListFilter;
  /** The filter at first, when the list holds it. Defaults to `all`. */
  defaultFilter?: TodoListFilter;
  /** Runs with the filter the reader picks. */
  onFilterChange?: (filter: TodoListFilter) => void;
  /** The filter's words. Given, the filter is drawn. */
  filterLabels?: Record<TodoListFilter, string>;
  /** The filter's accessible name. Defaults to "Show". */
  filterLabel?: string;
  /** The tasks left in words, with `{count}` in it, under the list. */
  remainingLabel?: string;
  /** A button under the list that clears the done tasks, shown while there are some. */
  clearCompletedLabel?: string;
  /** Runs when the done tasks are cleared. Remove them from here. */
  onClearCompleted?: () => void;
  /** Shown when there are no tasks. */
  empty?: Snippet;
  /** Shown when there are tasks, but none under the filter. */
  emptyFiltered?: Snippet;
  /** Said in a polite live region whenever it changes, such as "Task added". Never on the first render. */
  statusLabel?: string;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── EventCalendar ───────────────────────────────────────────────────────────

/** One event. */
export type EventCalendarEvent = BlockCalendarEventData;

/** How an EventCalendar shows its time. */
export type EventCalendarView = BlockCalendarView;

/** The days an EventCalendar is showing. */
export type EventCalendarRange = BlockCalendarRange;

export interface EventCalendarProps<
  Event extends EventCalendarEvent = EventCalendarEvent,
> extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** What the calendar is, such as "Team calendar". It names the section. */
  title: string;
  /** The title's heading level. An agenda's dates are one below it. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** At the end of the toolbar, such as "New event". */
  actions?: Snippet;
  /** The events. The calendar places them; it holds none of its own. */
  events: Event[];
  /** The view shown. Unset, the calendar holds it. Bindable: `bind:view`. */
  view?: EventCalendarView;
  /** The view at first, when the calendar holds it. Defaults to `month`. */
  defaultView?: EventCalendarView;
  /** Runs with the view the reader switches to. */
  onViewChange?: (view: EventCalendarView) => void;
  /** The views offered, in order. One view draws no switch. Defaults to all four. */
  views?: EventCalendarView[];
  /** Each view's name on the switch. */
  viewLabels: Record<EventCalendarView, string>;
  /** The switch's accessible name. Defaults to "View". */
  viewLabel?: string;
  /** The day shown, `YYYY-MM-DD`. Unset, the calendar holds it. Bindable: `bind:date`. */
  date?: string;
  /** The day at first, when the calendar holds it. */
  defaultDate?: string;
  /** Runs with the day the reader moves to. */
  onDateChange?: (date: string) => void;
  /** Today, `YYYY-MM-DD`: marked, and what the Today button goes to. */
  today?: string;
  /** The time now, `HH:mm`, drawn as a line across today in the week and day views. */
  now?: string;
  /** Runs with the days shown once mounted and after every move. Load events from here. */
  onRangeChange?: (range: EventCalendarRange) => void;
  /** The previous button's accessible name. */
  previousLabel: string;
  /** The next button's accessible name. */
  nextLabel: string;
  /** The Today button's text. Drawn only with `today`. */
  todayLabel?: string;
  /** The range's heading, such as "December 2026". */
  formatTitle: (range: EventCalendarRange) => string;
  /** A weekday's name, `short` or `long`. */
  formatWeekday: (date: string, style: "short" | "long") => string;
  /** A day's full name, such as "Wednesday 2 December". */
  formatDay: (date: string) => string;
  /** A time, from `HH:mm`. */
  formatTime: (time: string) => string;
  /** A day's number. Defaults to the day of the month. */
  formatDayNumber?: (date: string) => string;
  /** The first day of a week: 0 is Sunday. Defaults to 1. */
  weekStartsOn?: BlockCalendarWeekday;
  /** The first hour the week and day views show. Defaults to 7. */
  dayStartHour?: number;
  /** The hour the week and day views end at. Defaults to 19. */
  dayEndHour?: number;
  /** Runs with an event's id when it is pressed. Given, every event is a button. */
  onEventActivate?: (id: string) => void;
  /** Runs with a day (`YYYY-MM-DD`) or an hour (`YYYY-MM-DDTHH:mm`) when pressed. Given, they are buttons. */
  onSlotActivate?: (start: string) => void;
  /** The most events a month's day shows before a "more" button. Defaults to 3. */
  maxEventsPerDay?: number;
  /** The "more" button's text, with `{count}` in it. Defaults to "{count} more". */
  moreLabel?: string;
  /** Runs with a day when its "more" is pressed. Unset, the calendar shows that day. */
  onMoreActivate?: (date: string) => void;
  /** An event's name, with `{title}`, `{start}` and `{end}`. Defaults to "{title}, {start} to {end}". */
  eventLabel?: string;
  /** The words for an all-day event. */
  allDayLabel?: string;
  /** The words for a day with no events. */
  noEventsLabel?: string;
  /** Said of an event on the days after its first. Defaults to "Continued". */
  continuedLabel?: string;
  /** More inside every event, drawn and hidden from assistive technology. Called with the event. */
  eventContent?: Snippet<[Event]>;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

// ── OnboardingChecklist ─────────────────────────────────────────────────────

/** One step of getting started. */
export type OnboardingChecklistTask = BlockOnboardingTaskData;

export interface OnboardingChecklistProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "class" | "title"
> {
  /** What the checklist is, such as "Get started". It names the section. */
  title: string;
  /** The title's heading level. Tasks are one below it. Defaults to 3. */
  headingLevel?: HeadingLevel;
  /** A line under the title. */
  description?: string;
  /** The tasks, in order. Their `completed` is the page's. */
  tasks: OnboardingChecklistTask[];
  /** The progress in words, with `{completed}`, `{total}` and `{percent}`. */
  progressLabel: string;
  /** Runs with a task's id when its action (with no `href`) is pressed. */
  onTaskAction?: (id: string) => void;
  /** Runs when a `checkable` task is ticked or unticked. Set its `completed` from here. */
  onTaskCheckedChange?: (id: string, completed: boolean) => void;
  /** The hidden words for a done task. Defaults to "Completed". */
  completedLabel?: string;
  /** The hidden words for a task not done. Defaults to "Not completed". */
  incompleteLabel?: string;
  /** Lets the header fold the steps away. Defaults to true. */
  collapsible?: boolean;
  /** Whether the steps show. Unset, the checklist holds it. Bindable: `bind:open`. */
  open?: boolean;
  /** Whether the steps show at first, when the checklist holds it. Defaults to true. */
  defaultOpen?: boolean;
  /** Runs when the steps are shown or folded away. */
  onOpenChange?: (open: boolean) => void;
  /** Hidden words in the header's toggle. Defaults to "Show steps". */
  toggleLabel?: string;
  /** A close button's accessible name. Given, the button is drawn. */
  dismissLabel?: string;
  /** Runs when the close button is pressed. Stop rendering the checklist from here. */
  onDismiss?: () => void;
  /** Shown in place of the tasks once every one is done. */
  complete?: Snippet;
  /** Under the tasks. */
  footer?: Snippet;
  /** Shows only the first task not done open, and the rest one at a time. Defaults to true. */
  expandFirstIncomplete?: boolean;
  /** Renders every task's link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
  class?: string;
}

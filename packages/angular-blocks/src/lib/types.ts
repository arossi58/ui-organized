/*
 * The data the blocks' lists are made of, and the contexts their templates
 * get. The shapes are blocks-core's, with every text field a `string`; each one
 * here adds only what Angular passes another way (BLOCKS.md, "Ports"): a
 * link's `onClick`, and the field an item template reads, such as a feature's
 * `media` or a logo's `logo`.
 */
import type {
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockCalendarView,
  BlockCalendarWeekday,
} from "@ui-organized/blocks-core";
import type {
  BlockActionData,
  BlockAddToCartData,
  BlockAwardItemData,
  BlockBannerCountdownData,
  BlockBlogPostData,
  BlockButtonIntent,
  BlockBylineData,
  BlockCareersJobData,
  BlockCartLineData,
  BlockCategoryData,
  BlockChangelogChangeData,
  BlockChangelogReleaseData,
  BlockCheckoutChoiceData,
  BlockCheckoutLineData,
  BlockCheckoutSectionData,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockContactFieldData,
  BlockContactMethodData,
  BlockContactTopicsData,
  BlockDetailCountdownData,
  BlockEventData,
  BlockFaqItemData,
  BlockFeatureItemData,
  BlockFeatureTabsItemData,
  BlockFilterGroupData,
  BlockFiltersValueData,
  BlockFooterColumnData,
  BlockGalleryImageData,
  BlockHeaderNavGroupData,
  BlockHeaderNavLinkData,
  BlockIconLinkData,
  BlockImageData,
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockLinkData,
  BlockLinkPageItemData,
  BlockLinkPageSocialData,
  BlockLocationData,
  BlockLocationDetailData,
  BlockLogoCloudItemData,
  BlockMetaItemData,
  BlockMetricItemData,
  BlockPortfolioItemData,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockProductData,
  BlockProductOptionData,
  BlockProductPriceData,
  BlockProductSelectionData,
  BlockReviewItemData,
  BlockReviewSummaryData,
  BlockSortOptionData,
  BlockTeamMemberData,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
  BlockTimelineItemData,
  BlockTone,
  BlockWizardStepData,
  BlockAuthFieldData,
  BlockBillingPlanData,
  BlockBillingUpcomingData,
  BlockDashboardRangeData,
  BlockIncidentData,
  BlockPanelStatData,
  BlockPaymentMethodData,
  BlockProfileData,
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
  BlockServiceData,
  BlockServiceState,
  BlockStatItemData,
  BlockUptimeTickData,
  BlockUsageMeterData,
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
  BlockReviewSummaryData,
  BlockReviewsLayout,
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

/** A title's heading level, as blocks-core has it. */
export type { BlockHeadingLevel } from "@ui-organized/blocks-core";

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

// ── FeatureTabs ─────────────────────────────────────────────────────────────

/** One feature in a FeatureTabs block. */
export interface FeatureTabsItem extends Omit<BlockFeatureTabsItemData, "action"> {
  /** A link under the description, such as "See how it works". */
  action?: BlockLink;
  /**
   * What the item's media shows, for the block's
   * `ng-template[uioFeatureTabsItemMedia]` to draw: an image's address, a
   * chart's data, or anything else the template reads. An item without it
   * gets no media, and neither does any item while the block has no template.
   */
  media?: unknown;
}

/**
 * What an `ng-template[uioFeatureTabsItemMedia]` gets: the item, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface FeatureTabsItemContext {
  $implicit: FeatureTabsItem;
  index: number;
}

// ── Team ────────────────────────────────────────────────────────────────────

/**
 * One of a member's links, such as a profile, a site or an email address.
 * With an `icon` it is drawn as the icon alone, and its `label` is the link's
 * accessible name; without one it is a text link reading `label`.
 */
export interface TeamMemberLink extends BlockIconLinkData {
  /** Runs on click, before any handler the link's element has of its own. */
  onClick?: (event: MouseEvent) => void;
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

// ── Timeline ────────────────────────────────────────────────────────────────

/** One entry in a Timeline. */
export interface TimelineItem extends BlockTimelineItemData {
  /**
   * What the entry's media shows, for the block's
   * `ng-template[uioTimelineItemMedia]` to draw under its text. An entry
   * without it gets no media, and neither does any entry while the block has
   * no template.
   */
  media?: unknown;
}

/**
 * What an `ng-template[uioTimelineItemMedia]` gets: the entry, as `let-item`,
 * and its place in the list, as `let-index="index"`.
 */
export interface TimelineItemContext {
  $implicit: TimelineItem;
  index: number;
}

// ── Gallery ─────────────────────────────────────────────────────────────────

/** One image in a Gallery. */
export type GalleryImage = BlockGalleryImageData;

// ── Banner ──────────────────────────────────────────────────────────────────

/**
 * A Banner's surface: a section's four tones, plus `brand`, the brand fill
 * with its own label colour, which the link, the timer and the dismiss button
 * take too.
 */
export type BannerTone = BlockTone | "brand";

/** A countdown a Banner shows, through Timer. */
export type BannerCountdown = BlockBannerCountdownData;

// ── Awards ──────────────────────────────────────────────────────────────────

/** One award. */
export interface AwardItem extends BlockAwardItemData {
  /**
   * What the block's `ng-template[uioAwardsItemLogo]` draws: the badge's or
   * the issuer's logo. It is decoration, hidden from a screen reader, because
   * the title and issuer already say what it shows. An award without it gets
   * no logo, and neither does any award while the block has no template.
   */
  logo?: unknown;
  /** Runs on a linked award's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * What an `ng-template[uioAwardsItemLogo]` gets: the award, as `let-item`, and
 * its place in the list, as `let-index="index"`.
 */
export interface AwardItemContext {
  $implicit: AwardItem;
  index: number;
}

// ── Integrations ────────────────────────────────────────────────────────────

/** One integration. */
export interface IntegrationItem extends Omit<BlockIntegrationItemData, "action"> {
  /**
   * Where to read about it or set it up. Makes a `grid` tile one link, named
   * by the integration's name, and a `cards` card's link, reading its label.
   */
  action?: BlockLink;
  /**
   * What the block's `ng-template[uioIntegrationsItemLogo]` draws: the
   * product's logo. Decoration, hidden from a screen reader beside the name.
   * An item without it shows its `icon` in a FeaturedIcon, when it has one.
   */
  logo?: unknown;
}

/**
 * What an `ng-template[uioIntegrationsItemLogo]` gets: the integration, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface IntegrationItemContext {
  $implicit: IntegrationItem;
  index: number;
}

/** The category filter over an Integrations block. */
export interface IntegrationsFilter {
  /** The categories, in order. An item names the ones it belongs to by `id`. */
  categories: BlockIntegrationCategoryData[];
  /** The first option, which shows every category, such as "All". */
  allLabel: string;
}

/** The search box over an Integrations block. */
export interface IntegrationsSearch {
  /** The box's placeholder, such as "Search integrations". */
  placeholder?: string;
  /** The box's accessible name. Defaults to "Search". */
  label?: string;
}

// ── Contact ─────────────────────────────────────────────────────────────────

/** One field of a Contact form. The block holds its value and validates it. */
export type ContactField = BlockContactFieldData;

/** The question above the fields that sorts the message, answered with a SegmentedControl. */
export type ContactTopics = BlockContactTopicsData;

/** A way to get in touch beside or above the form: an address, a number, an office. */
export interface ContactMethod extends Omit<BlockContactMethodData, "action"> {
  /** The address or number itself, as a link (`mailto:`, `tel:`). */
  action?: BlockLink;
}

// ── Locations ───────────────────────────────────────────────────────────────

/** A line of a place's details, such as its hours or its phone number. */
export type LocationDetail = BlockLocationDetailData;

/** One place in a Locations block. */
export interface Location extends Omit<BlockLocationData, "action"> {
  /** A link at the foot of the place, such as "Get directions". */
  action?: BlockLink;
}

// ── Wizard ──────────────────────────────────────────────────────────────────

/**
 * One step of a Wizard. Its content is the block's
 * `ng-template[uioWizardStepContent]`, drawn for the current step.
 */
export type WizardStep = BlockWizardStepData;

/**
 * What an `ng-template[uioWizardStepContent]` gets: the current step, as
 * `let-step`, and its place in the list, as `let-index="index"`.
 */
export interface WizardStepContext {
  $implicit: WizardStep;
  index: number;
}

// ── CookieConsent ───────────────────────────────────────────────────────────

/** One kind of cookie a visitor can allow. A `required` one is always on. */
export type ConsentCategory = BlockConsentCategoryData;

/** Each category's choice, by its id. */
export type Consent = BlockConsentData;

/** Which button saved the choices. */
export type ConsentSource = BlockConsentSource;

/** What `(consentSave)` carries: every category's choice, and the button that saved it. */
export interface ConsentSave {
  consent: Consent;
  source: ConsentSource;
}

// ── StatusPage ──────────────────────────────────────────────────────────────

/** A way out of a StatusPage. The first is `primary` and the rest `secondary`, unless it says. */
export type StatusPageAction = BlockLink & {
  /** The Button's intent. */
  intent?: BlockButtonIntent;
};

// ── Reviews ─────────────────────────────────────────────────────────────────

/** The numbers over a Reviews block: the average, how many, and how they spread. */
export type ReviewSummary = BlockReviewSummaryData;

/** One review. */
export type Review = BlockReviewItemData;

// ── CollectionHeader ────────────────────────────────────────────────────────

/** The search box beside a CollectionHeader's filter. */
export interface CollectionHeaderSearch {
  /** The box's placeholder, such as "Search posts". */
  placeholder?: string;
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
}

// ── DetailHeader ────────────────────────────────────────────────────────────

/** One step of the trail above a DetailHeader's title. The last is the current page. */
export type DetailHeaderBreadcrumb = BlockLink;

/** Who wrote or is hosting the entry, and when. */
export type DetailHeaderByline = BlockBylineData;

/** When a DetailHeader's countdown ends, and the units it shows. */
export type DetailHeaderCountdown = BlockDetailCountdownData;

/** A label and a value in a DetailHeader's row of facts. */
export interface DetailHeaderMetaItem extends BlockMetaItemData {
  /** Runs when the value's link is followed, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * What an `ng-template[uioDetailHeaderCrumb]` gets: the crumb, as `let-crumb`,
 * and its place in the trail, as `let-index="index"`.
 */
export interface DetailHeaderCrumbContext {
  $implicit: DetailHeaderBreadcrumb;
  index: number;
}

// ── BlogPosts ───────────────────────────────────────────────────────────────

/** One post. Its title is the link to it. */
export interface BlogPost extends BlockBlogPostData {
  /** Runs on a linked post's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

// ── Portfolio ───────────────────────────────────────────────────────────────

/** One project. Its title is the link to it. */
export interface PortfolioItem extends BlockPortfolioItemData {
  /** Runs on a linked project's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** The category filter over a Portfolio. */
export interface PortfolioFilter {
  /** The categories, in order. A project names the ones it belongs to by `id`. */
  categories: BlockCategoryData[];
  /** The first tab, which shows every category, such as "All". */
  allLabel: string;
}

// ── Careers ─────────────────────────────────────────────────────────────────

/** One opening. Its title is the link to it. */
export interface CareersJob extends BlockCareersJobData {
  /** Runs on a linked job's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

// ── Events ──────────────────────────────────────────────────────────────────

/** One event. Its title is the link to it. */
export interface EventItem extends Omit<BlockEventData, "action"> {
  /** The button beside or under the event, such as "Register". */
  action?: BlockLink;
  /** Runs on a linked event's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

// ── Changelog ───────────────────────────────────────────────────────────────

/** One line in a release. */
export type ChangelogChange = BlockChangelogChangeData;

/** One release. */
export interface ChangelogRelease extends BlockChangelogReleaseData {
  /**
   * What the block's `ng-template[uioChangelogItemContent]` draws under the
   * summary: longer prose, upgrade notes, an image. A release without it gets
   * none, and neither does any release while the block has no template.
   */
  content?: unknown;
}

/**
 * What an `ng-template[uioChangelogItemContent]` gets: the release, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface ChangelogItemContext {
  $implicit: ChangelogRelease;
  index: number;
}

// ── LinkPage ────────────────────────────────────────────────────────────────

/** One of a LinkPage's stacked links. */
export interface LinkPageItem extends BlockLinkPageItemData {
  /** Runs on click, before any handler the link's element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** One of the icon links under a LinkPage's stack, such as a social profile. */
export interface LinkPageSocial extends BlockLinkPageSocialData {
  /** Runs on click, before any handler the link's element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

// The commerce blocks' shapes and unions, as blocks-core has them.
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

// ── ProductCard and ProductGrid ─────────────────────────────────────────────

/** A product, as ProductCard draws it. Its title is the link to it. */
export interface Product extends BlockProductData {
  /** Runs on a linked product's click, before any handler its link element has of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** A product in a ProductGrid. */
export interface ProductGridProduct extends Product {
  /**
   * What the grid's `ng-template[uioProductGridProductActions]` draws beside
   * this product's add button: a flag, an id, or anything else the template
   * reads. A product without it gets no more actions, and neither does any
   * product while the grid has no template.
   */
  actions?: unknown;
}

/** The sort Select in a ProductGrid's toolbar. */
export interface ProductGridSort {
  /** The orders to choose between. */
  options: BlockSortOptionData[];
  /** The Select's label, such as "Sort by". It names the Select and isn't shown. */
  label: string;
}

/**
 * What an `ng-template[uioProductGridProductActions]` gets: the product, as
 * `let-product`, and its place in the list, as `let-index="index"`.
 */
export interface ProductGridProductContext {
  $implicit: ProductGridProduct;
  index: number;
}

// ── ProductHeader ───────────────────────────────────────────────────────────

/** A product's price, as text: the amount, the price it was, and a note. */
export type ProductHeaderPrice = BlockProductPriceData;

/** One of a product's pictures. */
export type ProductHeaderImage = BlockImageData;

/** Something the buyer chooses between: buttons, swatches or a Select. */
export type ProductHeaderOption = BlockProductOptionData;

/** What is chosen, by option name. */
export type ProductHeaderSelection = BlockProductSelectionData;

/** What a ProductHeader's buy box reports: what is chosen, and how many. */
export type ProductHeaderAddToCart = BlockAddToCartData;

// ── CategoryFilters ─────────────────────────────────────────────────────────

/** A group of filters: checkboxes, radios or a range. */
export type CategoryFiltersGroup = BlockFilterGroupData;

/** What is chosen, by group id: option values, or a range's two ends. */
export type CategoryFiltersValue = BlockFiltersValueData;

// ── Cart ────────────────────────────────────────────────────────────────────

/** One line of a cart. Every amount is the text to show. */
export type CartLine = BlockCartLineData;

/** What `(lineQuantityChange)` reports: the line, and the quantity asked for. */
export interface CartLineQuantityChange {
  id: string;
  quantity: number;
}

// ── Checkout ────────────────────────────────────────────────────────────────

/** One field of a Checkout section: Contact's field. */
export type CheckoutField = BlockContactFieldData;

/** One of a section's radio cards, such as a delivery method. */
export type CheckoutChoice = BlockCheckoutChoiceData;

/** One titled group of a Checkout's form: fields, radio cards, or your own content. */
export interface CheckoutSection extends BlockCheckoutSectionData {
  /**
   * For a section with neither `fields` nor `choices`: what the block's
   * `ng-template[uioCheckoutSectionContent]` draws in it, such as the key a
   * payment provider's element mounts with. The block draws no card field.
   */
  content?: unknown;
}

/** One line of the order a Checkout pays for. */
export type CheckoutLine = BlockCheckoutLineData;

/**
 * What an `ng-template[uioCheckoutSectionContent]` gets: the section, as
 * `let-section`, and its place in the form, as `let-index="index"`.
 */
export interface CheckoutSectionContext {
  $implicit: CheckoutSection;
  index: number;
}

// ── Wave 5: the app blocks ──────────────────────────────────────────────────

// Their shapes and unions, as blocks-core has them.
export type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthLinkData,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthStatus,
  BlockAuthSubmission,
  BlockBillingColumns,
  BlockBillingPlanData,
  BlockBillingRowData,
  BlockBillingUpcomingData,
  BlockContentState,
  BlockDashboardPanelPadding,
  BlockDashboardPanelState,
  BlockDashboardRangeControl,
  BlockDashboardRangeData,
  BlockIncidentData,
  BlockIncidentUpdateData,
  BlockPanelStatData,
  BlockPasswordStrengthData,
  BlockPaymentMethodData,
  BlockProfileAvatarSize,
  BlockProfileData,
  BlockProfileHeaderLayout,
  BlockRangeOptionData,
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
  BlockServiceData,
  BlockServiceState,
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
  BlockStatItemData,
  BlockStatusTone,
  BlockUptimeTickData,
  BlockUsageMeterData,
} from "@ui-organized/blocks-core";

// ── AuthForm ────────────────────────────────────────────────────────────────

/** One field of an AuthForm: text, an email, a password or a one-time code. */
export type AuthField = BlockAuthFieldData;

/** A link an AuthForm draws: "Forgot password?" beside a password, or the footer's. */
export type AuthLink = BlockLink;

/** The line at the foot of the panel: a sentence, then its link. */
export interface AuthFooterLink {
  /** The words before the link, such as "No account?". */
  text?: string;
  link: AuthLink;
}

/** The "Remember me" box under a sign-in's fields. */
export interface AuthRemember {
  label: string;
  /** Whether the box starts ticked. Defaults to false. */
  defaultChecked?: boolean;
}

/**
 * A `verify` form's "Resend code" button, under the code. Pressing it emits
 * `(resend)`: the block sends nothing itself.
 */
export interface AuthResend {
  label: string;
  /** Whether the button is off, as while a cooldown runs. */
  disabled?: boolean;
  /** A line under the button, such as "You can ask again in 30 seconds." */
  note?: string;
}

// ── BillingOverview ─────────────────────────────────────────────────────────

/** The plan an account is on. */
export type BillingPlan = BlockBillingPlanData;

/** One metered allowance, such as seats or storage. */
export type BillingUsageMeter = BlockUsageMeterData;

/** The saved way of paying, as a summary. Its `icon` is a registered icon's name. */
export type BillingPaymentMethod = BlockPaymentMethodData;

/** The next invoice: its title, rows, total and a line under them. */
export type BillingUpcoming = BlockBillingUpcomingData;

// ── ProfileHeader ───────────────────────────────────────────────────────────

/** A short fact under a profile's bio. With an `href` its label is a link. */
export interface ProfileHeaderDetail {
  label: string;
  /** A registered icon's name, drawn before the label. */
  icon?: string;
  href?: string;
  /** Runs on the link's click, before any handler of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** A figure in a ProfileHeader's stats. With an `href` its value is a link. */
export interface ProfileHeaderStat extends BlockStatItemData {
  /** Runs on the link's click, before any handler of its own. */
  onClick?: (event: MouseEvent) => void;
}

/** Who a ProfileHeader is about. */
export interface ProfileHeaderProfile extends Omit<BlockProfileData, "details"> {
  details?: ProfileHeaderDetail[];
}

// ── ResourcePage ────────────────────────────────────────────────────────────

/** Which of a ResourcePage's panels is open: `none`, `edit` or `delete`. */
export type ResourcePagePanel = BlockResourcePanel;

/** What a ResourcePage's table region shows. */
export type ResourcePageState = BlockResourcePageState;

/** One saved view of a ResourcePage's list, a tab of its own. */
export type ResourcePageView = BlockResourceViewData;

/** A ResourcePage's search box. */
export interface ResourcePageSearch {
  /** The box's accessible name. Defaults to "Search". */
  label?: string;
  placeholder?: string;
}

/**
 * A ResourcePage's edit sheet: its text and state. Its body is the
 * `[uioResourcePageEditContent]` slot, and its submit button emits
 * `(editSubmit)`.
 */
export interface ResourcePageEdit {
  title: string;
  description?: string;
  submitLabel: string;
  cancelLabel: string;
  /** Whether the save is under way: the submit button is busy. */
  submitting?: boolean;
}

/** A ResourcePage's delete dialog: its text and state. Confirming emits `(removeConfirm)`. */
export interface ResourcePageRemove {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Whether the delete is under way: the confirm button is busy. */
  confirming?: boolean;
}

// ── DashboardPanel ──────────────────────────────────────────────────────────

/** A headline figure of a DashboardPanel. */
export type DashboardPanelStat = BlockPanelStatData;

/** A DashboardPanel's range control: its choices, and its accessible name. */
export type DashboardPanelRange = BlockDashboardRangeData;

/** The hidden word read with a figure's change, by the way it moved. */
export type DashboardPanelChangeLabels = Partial<Record<"up" | "down" | "flat", string>>;

// ── ServiceStatus ───────────────────────────────────────────────────────────

/** A service's state. */
export type ServiceStatusState = BlockServiceState;

/** One tick of a service's history. */
export type ServiceStatusTick = BlockUptimeTickData;

/** One service and its history. */
export type ServiceStatusService = BlockServiceData;

/** An incident, or a maintenance window. */
export type ServiceStatusIncident = BlockIncidentData;

/** ServiceStatus's banner: how everything together is doing, in the page's own words. */
export interface ServiceStatusOverall {
  state: ServiceStatusState;
  title: string;
  description?: string;
  /** When the page was last updated, as the text to show. */
  updated?: string;
  /** The same moment, machine-readable, for the `<time>`. */
  updatedDateTime?: string;
}

// ── ActivityFeed and OnboardingChecklist: the contract's shapes ─────────────

import type {
  BlockActivityGroupData,
  BlockActivityItemData,
  BlockOnboardingTaskData,
} from "@ui-organized/blocks-core";
export type {
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
  BlockOnboardingTaskData,
  BlockPersonData,
} from "@ui-organized/blocks-core";

// ── ActivityFeed ────────────────────────────────────────────────────────────

/** One thing that happened, in an ActivityFeed. `icon` is a registered icon's name. */
export type ActivityFeedItem = BlockActivityItemData;

/** A titled run of an ActivityFeed's items, such as a day's. */
export type ActivityFeedGroup = BlockActivityGroupData;

// ── OnboardingChecklist ─────────────────────────────────────────────────────

/** One step of an OnboardingChecklist. */
export type OnboardingChecklistTask = BlockOnboardingTaskData;

/** What `(taskCheckedChange)` reports: the task, and whether it is now done. */
export interface OnboardingChecklistTaskCheckedChange {
  id: string;
  completed: boolean;
}
// ── CommentThread ───────────────────────────────────────────────────────────

/** A comment, with one level of replies, as blocks-core has it. */
export type CommentThreadComment = BlockCommentData;

/** A composer's words: its field's label and placeholder, and its buttons' text. */
export type CommentComposer = BlockCommentComposerData;

/** What `(commentSubmit)` hands you: the trimmed text, and the comment it replies to. */
export type CommentThreadSubmission = BlockCommentSubmission;

/** Where the last send is: `idle`, `submitting` or `error`. */
export type CommentThreadStatus = BlockCommentThreadStatus;

/** The reader, beside the thread's composer: a name and an optional avatar. */
export type CommentThreadPerson = Pick<BlockPersonData, "name" | "avatar">;

// ── TodoList ────────────────────────────────────────────────────────────────

/** A task, as blocks-core has it. */
export type TodoListItem = BlockTodoItemData;

/** Which tasks a TodoList shows: `all`, `active` or `completed`. */
export type TodoListFilter = BlockTodoFilter;

/** The add form's words: the field's name and placeholder, and the button's text. */
export type TodoListAdd = BlockTodoAddData;

/** What `(itemCheckedChange)` hands you: the task's id, and whether it is now done. */
export interface TodoListCheckedChange {
  id: string;
  completed: boolean;
}

import type {
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentSubmission,
  BlockCommentThreadStatus,
  BlockPersonData,
  BlockTodoAddData,
  BlockTodoFilter,
  BlockTodoItemData,
} from "@ui-organized/blocks-core";
// ── ChatPanel ───────────────────────────────────────────────────────────────

/** `split`: the conversation list beside the thread; `single`: the thread alone. */
export type ChatPanelLayout = import("@ui-organized/blocks-core").BlockChatLayout;

/** Where a ChatPanel's reply is: `idle`, `sending`, `streaming` or `error`. */
export type ChatPanelStatus = import("@ui-organized/blocks-core").BlockChatStatus;

/** A conversation in a ChatPanel's list. */
export type ChatPanelConversation = import("@ui-organized/blocks-core").BlockConversationData;

/** A message in a ChatPanel's thread. */
export type ChatPanelMessage = import("@ui-organized/blocks-core").BlockChatMessageData;

/** A reply the reader can send with one press. */
export type ChatPanelSuggestion = import("@ui-organized/blocks-core").BlockChatSuggestionData;

/** A ChatPanel composer's words: its field's label and placeholder, Send's and Stop's names. */
export type ChatPanelComposer = import("@ui-organized/blocks-core").BlockChatComposerData;

/** A ChatPanel's typing indicator: `{ label: "Rowan is typing" }`. */
export type ChatPanelTyping = import("@ui-organized/blocks-core").BlockChatTypingData;

/** What a ChatPanel's per-message templates get: the message, and its place. */
export interface ChatPanelMessageContext {
  $implicit: ChatPanelMessage;
  index: number;
// ── KanbanBoard ─────────────────────────────────────────────────────────────

import type {
  BlockKanbanCardData,
  BlockKanbanColumnData,
  BlockKanbanMove,
  BlockKanbanTagData,
} from "@ui-organized/blocks-core";

/** One card on a board. */
export type KanbanBoardCard = BlockKanbanCardData;

/** A short label on a card, such as "Bug". */
export type KanbanBoardTag = BlockKanbanTagData;

/** One column of a board, with its cards in order. */
export type KanbanBoardColumn = BlockKanbanColumnData;

/** What a KanbanBoard reports when a card is moved. */
export type KanbanBoardMove = BlockKanbanMove;

/** What `ng-template[uioKanbanBoardCardContent]` gets: the card, and its column. */
export interface KanbanBoardCardContext {
  $implicit: KanbanBoardCard;
  column: KanbanBoardColumn;
}

/** What a KanbanBoard's per-column templates get: the column. */
export interface KanbanBoardColumnContext {
  $implicit: KanbanBoardColumn;
// ── EventCalendar ───────────────────────────────────────────────────────────

/** One event: an all-day one by date, a timed one by local date and time. */
export type EventCalendarEvent = BlockCalendarEventData;

/** The days an EventCalendar shows, reported when the reader moves. */
export type EventCalendarRange = BlockCalendarRange;

/** How an EventCalendar shows its time: `month`, `week`, `day` or `agenda`. */
export type EventCalendarView = BlockCalendarView;

/** The first day of a week: 0 is Sunday, 1 Monday, and so on to 6. */
export type EventCalendarWeekday = BlockCalendarWeekday;

/** What `ng-template[uioEventCalendarEventContent]` is given: the event as `let-event`. */
export interface EventCalendarEventContext {
  $implicit: EventCalendarEvent;
}

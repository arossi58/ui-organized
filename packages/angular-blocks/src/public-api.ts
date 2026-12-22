/*
 * The blocks in Angular: `[uioSection]`, `[uioContainer]`, `[uioGrid]` and the
 * marketing blocks, on any host element (React's `render`: `<footer uioFooter>`,
 * `<article uioProse>`), the same props and markup as
 * `@ui-organized/react-blocks`. A block's slots are elements marked with its
 * directives (`<div uioHeroBadge>`), and its links render through an optional
 * `ng-template[uioBlockLink]`.
 * Add `@ui-organized/angular-blocks/styles.css` to angular.json's `styles`,
 * after the component library's.
 */
export { UioSection } from "./lib/section";
export { UioContainer } from "./lib/container";
export { UioGrid } from "./lib/grid";
// The container-query breakpoints the blocks lay out by and the widest each
// Container `width` gets: the stylesheet's values, for an app sizing its own
// content to match.
export { BLOCK_BREAKPOINTS, BLOCK_WIDTHS } from "@ui-organized/blocks-core";
export {
  UioSplitSection,
  UioSplitSectionMedia,
  UioSplitSectionActions,
  UioSplitSectionContent,
} from "./lib/split-section";
export { UioHero, UioHeroBadge, UioHeroActions, UioHeroMedia, UioHeroContent } from "./lib/hero";
export {
  UioFeatureGrid,
  UioFeatureGridActions,
  UioFeatureGridFooter,
  UioFeatureGridItemMedia,
} from "./lib/feature-grid";
export { UioMetrics, UioMetricsActions, UioMetricsFooter } from "./lib/metrics";
export {
  UioCallToAction,
  UioCallToActionActions,
  UioCallToActionForm,
  UioCallToActionMedia,
} from "./lib/call-to-action";
export { UioProse } from "./lib/prose";
export { UioFooter, UioFooterBrand, UioFooterNewsletter, UioFooterSocial } from "./lib/footer";
export { UioPricing, UioPricingActions, UioPricingFooter } from "./lib/pricing";
export { UioFAQ, UioFAQActions, UioFAQFooter } from "./lib/faq";
export { UioLogoCloud, UioLogoCloudItemLogo } from "./lib/logo-cloud";
export {
  UioTestimonials,
  UioTestimonialsActions,
  UioTestimonialsFooter,
  UioTestimonialsItemLogo,
} from "./lib/testimonials";
export {
  UioComparisonTable,
  UioComparisonTableActions,
  UioComparisonTableFooter,
} from "./lib/comparison-table";
export {
  UioHeaderNav,
  UioHeaderNavActions,
  UioHeaderNavBrand,
  UioHeaderNavLink,
  UioHeaderNavMenuLink,
  type HeaderNavLinkContext,
} from "./lib/header-nav";
export { UioFeatureTabs, UioFeatureTabsActions, UioFeatureTabsItemMedia } from "./lib/feature-tabs";
export { UioTeam, UioTeamActions, UioTeamInvite } from "./lib/team";
export { UioTimeline, UioTimelineActions, UioTimelineItemMedia } from "./lib/timeline";
export { UioGallery, UioGalleryActions } from "./lib/gallery";
export { UioBanner } from "./lib/banner";
export { UioAwards, UioAwardsActions, UioAwardsItemLogo } from "./lib/awards";
export {
  UioIntegrations,
  UioIntegrationsActions,
  UioIntegrationsItemLogo,
  UioIntegrationsNoResults,
} from "./lib/integrations";
export {
  UioContact,
  UioContactActions,
  UioContactCaptcha,
  UioContactDialog,
  UioContactDialogTrigger,
  UioContactErrorMessage,
  UioContactMedia,
  UioContactNote,
  UioContactSuccessMessage,
} from "./lib/contact";
export { UioLocations, UioLocationsActions, UioLocationsMap } from "./lib/locations";
export { UioWizard, UioWizardActions, UioWizardFooter, UioWizardStepContent } from "./lib/wizard";
export { UioCookieConsent, UioCookieConsentMessage } from "./lib/cookie-consent";
export { UioStatusPage, UioStatusPageContent, UioStatusPageMedia } from "./lib/status-page";
export {
  UioReviews,
  UioReviewsAction,
  UioReviewsActions,
  UioReviewsFooter,
  UioReviewsNoReviews,
} from "./lib/reviews";
export { UioBlockLink, UioBlockLinkButton } from "./lib/block-link";
export {
  UioCollectionHeader,
  UioCollectionHeaderActions,
  UioCollectionHeaderFeatured,
} from "./lib/collection-header";
export {
  UioDetailHeader,
  UioDetailHeaderActions,
  UioDetailHeaderCrumb,
  UioDetailHeaderCrumbLink,
  UioDetailHeaderMedia,
} from "./lib/detail-header";
export {
  UioBlogPosts,
  UioBlogPostsActions,
  UioBlogPostsFooter,
  UioBlogPostsNoPosts,
} from "./lib/blog-posts";
export { UioPortfolio, UioPortfolioActions, UioPortfolioNoResults } from "./lib/portfolio";
export { UioCareers, UioCareersActions, UioCareersFooter, UioCareersNoJobs } from "./lib/careers";
export { UioEvents, UioEventsActions, UioEventsFooter, UioEventsNoEvents } from "./lib/events";
export {
  UioChangelog,
  UioChangelogActions,
  UioChangelogFooter,
  UioChangelogItemContent,
} from "./lib/changelog";
export { UioLinkPage, UioLinkPageFooter } from "./lib/link-page";
export { UioPageLoader, UioPageLoaderContent } from "./lib/page-loader";
export { UioProductCard, UioProductCardActions } from "./lib/product-card";
export {
  UioProductGrid,
  UioProductGridActions,
  UioProductGridFooter,
  UioProductGridNoProducts,
  UioProductGridProductActions,
  UioProductGridToolbar,
} from "./lib/product-grid";
export {
  UioProductHeader,
  UioProductHeaderActions,
  UioProductHeaderContent,
  UioProductHeaderDetails,
} from "./lib/product-header";
export { UioCategoryFilters, UioCategoryFiltersContent } from "./lib/category-filters";
export {
  UioCart,
  UioCartActions,
  UioCartEmpty,
  UioCartFooter,
  UioCartNote,
  UioCartTrigger,
} from "./lib/cart";
export {
  UioCheckout,
  UioCheckoutActions,
  UioCheckoutErrorMessage,
  UioCheckoutSectionContent,
  UioCheckoutSummaryNote,
  UioCheckoutTerms,
} from "./lib/checkout";
export {
  UioAuthForm,
  UioAuthFormErrorMessage,
  UioAuthFormLogo,
  UioAuthFormMedia,
  UioAuthFormProviders,
  UioAuthFormSuccessMessage,
  UioAuthFormTerms,
} from "./lib/auth-form";
export {
  UioSettingsSection,
  UioSettingsSectionActions,
  UioSettingsSectionContent,
  UioSettingsSectionFooter,
} from "./lib/settings-section";
export {
  UioBillingOverview,
  UioBillingOverviewActions,
  UioBillingOverviewInvoices,
  UioBillingOverviewNotice,
  UioBillingOverviewPaymentActions,
  UioBillingOverviewPlanActions,
} from "./lib/billing-overview";
export {
  UioProfileHeader,
  UioProfileHeaderActions,
  UioProfileHeaderCover,
  UioProfileHeaderTabs,
} from "./lib/profile-header";
export {
  UioResourcePage,
  UioResourcePageActions,
  UioResourcePageBulkActions,
  UioResourcePageEditContent,
  UioResourcePageEmpty,
  UioResourcePageError,
  UioResourcePageFooter,
  UioResourcePageLoading,
  UioResourcePageTable,
  UioResourcePageToolbar,
} from "./lib/resource-page";
export {
  UioDashboardPanel,
  UioDashboardPanelActions,
  UioDashboardPanelContent,
  UioDashboardPanelEmpty,
  UioDashboardPanelError,
  UioDashboardPanelFooter,
  UioDashboardPanelLoading,
} from "./lib/dashboard-panel";
export {
  UioServiceStatus,
  UioServiceStatusActions,
  UioServiceStatusFooter,
  UioServiceStatusNoIncidents,
} from "./lib/service-status";
// The worst of several services' states, for a page working out its banner's.
export { worstServiceState } from "@ui-organized/blocks-core";
export type {
  AuthField,
  AuthFooterLink,
  AuthLink,
  AuthRemember,
  AuthResend,
  BillingPaymentMethod,
  BillingPlan,
  BillingUpcoming,
  BillingUsageMeter,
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
  DashboardPanelChangeLabels,
  DashboardPanelRange,
  DashboardPanelStat,
  ProfileHeaderDetail,
  ProfileHeaderProfile,
  ProfileHeaderStat,
  ResourcePageEdit,
  ResourcePagePanel,
  ResourcePageRemove,
  ResourcePageSearch,
  ResourcePageState,
  ResourcePageView,
  ServiceStatusIncident,
  ServiceStatusOverall,
  ServiceStatusService,
  ServiceStatusState,
  ServiceStatusTick,
} from "./lib/types";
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
  Consent,
  ConsentCategory,
  ConsentSave,
  ConsentSource,
  ContactField,
  ContactMethod,
  ContactTopics,
  Location,
  LocationDetail,
  Review,
  ReviewSummary,
  StatusPageAction,
  WizardStep,
  WizardStepContext,
  AwardItem,
  AwardItemContext,
  BannerCountdown,
  BannerTone,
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
  FeatureTabsItem,
  FeatureTabsItemContext,
  GalleryImage,
  IntegrationItem,
  IntegrationItemContext,
  IntegrationsFilter,
  IntegrationsSearch,
  TeamMember,
  TeamMemberLink,
  TimelineItem,
  TimelineItemContext,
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
  ComparisonAction,
  ComparisonFeature,
  ComparisonGroup,
  ComparisonPlan,
  FAQItem,
  HeaderNavGroup,
  HeaderNavItem,
  HeaderNavLink,
  LogoCloudItem,
  LogoCloudItemContext,
  PricingAction,
  PricingPeriod,
  PricingPrice,
  PricingTier,
  PricingTierSelect,
  TestimonialAuthor,
  TestimonialItem,
  TestimonialItemContext,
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
  BlockHeadingLevel,
  BlockLink,
  BlockLinkContext,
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
  FeatureGridItemContext,
  FeatureItem,
  FooterColumn,
  MetricItem,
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
  BlogPost,
  CareersJob,
  ChangelogChange,
  ChangelogItemContext,
  ChangelogRelease,
  CollectionHeaderSearch,
  DetailHeaderBreadcrumb,
  DetailHeaderByline,
  DetailHeaderCountdown,
  DetailHeaderCrumbContext,
  DetailHeaderMetaItem,
  EventItem,
  LinkPageItem,
  LinkPageSocial,
  PortfolioFilter,
  PortfolioItem,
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
  CartLine,
  CartLineQuantityChange,
  CategoryFiltersGroup,
  CategoryFiltersValue,
  CheckoutChoice,
  CheckoutField,
  CheckoutLine,
  CheckoutSection,
  CheckoutSectionContext,
  Product,
  ProductGridProduct,
  ProductGridProductContext,
  ProductGridSort,
  ProductHeaderAddToCart,
  ProductHeaderImage,
  ProductHeaderOption,
  ProductHeaderPrice,
  ProductHeaderSelection,
} from "./lib/types";

// Wave 6: the collaboration and productivity app blocks.
export {
  UioActivityFeed,
  UioActivityFeedActions,
  UioActivityFeedEmpty,
  UioActivityFeedFooter,
} from "./lib/activity-feed";
export {
  UioOnboardingChecklist,
  UioOnboardingChecklistComplete,
  UioOnboardingChecklistFooter,
} from "./lib/onboarding-checklist";
export type {
  ActivityFeedGroup,
  ActivityFeedItem,
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
  BlockOnboardingTaskData,
  BlockPersonData,
  OnboardingChecklistTask,
  OnboardingChecklistTaskCheckedChange,
} from "./lib/types";
export {
  UioCommentThread,
  UioCommentThreadEmpty,
  UioCommentThreadSignedOut,
} from "./lib/comment-thread";
export type {
  CommentComposer,
  CommentThreadComment,
  CommentThreadPerson,
  CommentThreadStatus,
  CommentThreadSubmission,
} from "./lib/types";
export {
  UioTodoList,
  UioTodoListActions,
  UioTodoListEmpty,
  UioTodoListEmptyFiltered,
} from "./lib/todo-list";
export type { TodoListAdd, TodoListCheckedChange, TodoListFilter, TodoListItem } from "./lib/types";
export {
  UioChatPanel,
  UioChatPanelAside,
  UioChatPanelComposerTools,
  UioChatPanelEmptyConversations,
  UioChatPanelEmptyMessages,
  UioChatPanelListActions,
  UioChatPanelListHeader,
  UioChatPanelMessageActions,
  UioChatPanelMessageContent,
  UioChatPanelThreadActions,
} from "./lib/chat-panel";
export type {
  ChatPanelComposer,
  ChatPanelConversation,
  ChatPanelLayout,
  ChatPanelMessage,
  ChatPanelMessageContext,
  ChatPanelStatus,
  ChatPanelSuggestion,
  ChatPanelTyping,
} from "./lib/types";
export {
  UioKanbanBoard,
  UioKanbanBoardActions,
  UioKanbanBoardCardContent,
  UioKanbanBoardColumnActions,
  UioKanbanBoardColumnFooter,
  UioKanbanBoardEmptyColumn,
} from "./lib/kanban-board";
// The caller applies a move with the same function the board makes it with:
// `(cardMove)="columns.set(kanbanMove(columns(), …)!.columns)"`.
export { kanbanMove } from "@ui-organized/blocks-core";
export type {
  KanbanBoardCard,
  KanbanBoardCardContext,
  KanbanBoardColumn,
  KanbanBoardColumnContext,
  KanbanBoardMove,
  KanbanBoardTag,
} from "./lib/types";
export {
  UioEventCalendar,
  UioEventCalendarActions,
  UioEventCalendarEventContent,
} from "./lib/event-calendar";
export type {
  EventCalendarEvent,
  EventCalendarEventContext,
  EventCalendarRange,
  EventCalendarView,
  EventCalendarWeekday,
} from "./lib/types";

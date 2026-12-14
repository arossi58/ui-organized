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
export { UioBlockLink, UioBlockLinkButton } from "./lib/block-link";
export type {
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
} from "./lib/types";

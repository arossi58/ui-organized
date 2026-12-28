// The stylesheet, in cascade order. esbuild strips these imports from the JS
// bundle and concatenates them into `dist/index.css`, which is what makes
// `@ui-organized/blocks-core/styles` a single import, as in table-core.
import "./styles/section.css";
import "./styles/container.css";
import "./styles/grid.css";
import "./styles/split.css";
import "./styles/hero.css";
import "./styles/feature-grid.css";
import "./styles/pricing.css";
import "./styles/metrics.css";
import "./styles/call-to-action.css";
import "./styles/faq.css";
import "./styles/logo-cloud.css";
import "./styles/testimonials.css";
import "./styles/comparison.css";
import "./styles/prose.css";
import "./styles/footer.css";
import "./styles/header-nav.css";
import "./styles/feature-tabs.css";
import "./styles/team.css";
import "./styles/timeline.css";
import "./styles/gallery.css";
import "./styles/banner.css";
import "./styles/awards.css";
import "./styles/integrations.css";
import "./styles/contact.css";
import "./styles/locations.css";
import "./styles/wizard.css";
import "./styles/cookie-consent.css";
import "./styles/status-page.css";
import "./styles/reviews.css";
import "./styles/collection-header.css";
import "./styles/detail-header.css";
import "./styles/entry.css";
import "./styles/blog-posts.css";
import "./styles/portfolio.css";
import "./styles/careers.css";
import "./styles/events.css";
import "./styles/changelog.css";
import "./styles/link-page.css";
import "./styles/page-loader.css";
import "./styles/product.css";
import "./styles/product-card.css";
import "./styles/product-grid.css";
import "./styles/product-header.css";
import "./styles/category-filters.css";
import "./styles/cart.css";
import "./styles/checkout.css";
import "./styles/auth-form.css";
import "./styles/settings-section.css";
import "./styles/billing-overview.css";
import "./styles/profile-header.css";
import "./styles/resource-page.css";
import "./styles/dashboard-panel.css";
import "./styles/service-status.css";
import "./styles/activity-feed.css";
import "./styles/comment-thread.css";
import "./styles/chat-panel.css";
import "./styles/kanban-board.css";
import "./styles/todo-list.css";
import "./styles/event-calendar.css";
import "./styles/onboarding-checklist.css";
import "./styles/heading.css";

export {
  BLOCK_BREAKPOINTS,
  BLOCK_HOOKS,
  BLOCK_WIDTHS,
  type BlockAlign,
  type BlockBreakpoint,
  type BlockFeatureSpan,
  type BlockFeatureVariant,
  type BlockFooterVariant,
  type BlockHeaderNavCollapse,
  type BlockHook,
  type BlockGridColumns,
  type BlockGridGap,
  type BlockMediaPosition,
  type BlockMetricsVariant,
  type BlockCallToActionVariant,
  type BlockFaqLayout,
  type BlockLogoCloudColumns,
  type BlockLogoCloudVariant,
  type BlockTestimonialsColumns,
  type BlockTestimonialsVariant,
  type BlockPadding,
  type BlockProseSize,
  type BlockTone,
  type BlockWidth,
} from "./layout.js";

// Class joining for the adapters, so they need no class library of their own.
export { cx } from "class-variance-authority";

export {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockFeatureGridStyles,
  blockFooterStyles,
  blockGridStyles,
  blockHeaderNavStyles,
  blockHeroStyles,
  blockMetricsStyles,
  blockCallToActionStyles,
  blockFaqStyles,
  blockLogoCloudStyles,
  logoCloudColumns,
  blockTestimonialsStyles,
  testimonialsColumns,
  testimonialStars,
  testimonialRating,
  blockComparisonStyles,
  comparisonValue,
  blockProseStyles,
  blockPricingStyles,
  blockSectionStyles,
  blockSplitStyles,
  blockToneAttributes,
  featureSpanClass,
  metricsColumns,
  pricingColumns,
  type BlockContainerVariants,
  type BlockFeatureGridVariants,
  type BlockFooterVariants,
  type BlockGridVariants,
  type BlockHeaderNavVariants,
  type BlockHeroVariants,
  type BlockMetricsVariants,
  type BlockCallToActionVariants,
  type BlockFaqVariants,
  type BlockLogoCloudVariants,
  type BlockTestimonialsVariants,
  type BlockComparisonVariants,
  type BlockProseVariants,
  type BlockPricingVariants,
  type BlockSectionVariants,
  type BlockSplitVariants,
} from "./styles.js";

export { resolveTierPrice, type BlockPriceShape } from "./pricing.js";

export type {
  BlockActionData,
  BlockButtonIntent,
  BlockComparisonFeatureData,
  BlockComparisonGroupData,
  BlockComparisonPlanData,
  BlockFaqItemData,
  BlockFeatureItemData,
  BlockFooterColumnData,
  BlockHeaderNavGroupData,
  BlockHeaderNavItemData,
  BlockHeaderNavLinkData,
  BlockLinkData,
  BlockLogoCloudItemData,
  BlockMetricItemData,
  BlockPriceData,
  BlockPricingPeriodData,
  BlockPricingTierData,
  BlockTestimonialAuthorData,
  BlockTestimonialItemData,
} from "./data.js";

// What several blocks' logic shares: the heading level under a title, a label with a count.
export * from "./shared.js";

// Where focus goes when the control that has it is disabled or taken away.
export * from "./focus.js";

// The category filter Integrations, Portfolio, Careers and CollectionHeader share.
export * from "./filter.js";

// The countdown Banner and DetailHeader share.
export * from "./countdown.js";

// Wave 1: each block's shared types, then its recipe and pure logic.
export type * from "./showcase.js";
export * from "./feature-tabs.js";
export * from "./team.js";
export * from "./timeline.js";
export * from "./gallery.js";
export * from "./banner.js";
export * from "./awards.js";
export * from "./integrations.js";

// Wave 2: each block's shared types, then its recipe and pure logic.
export type * from "./forms.js";
export * from "./contact.js";
export * from "./locations.js";
export * from "./wizard.js";
export * from "./cookie-consent.js";
export * from "./status-page.js";
export * from "./reviews.js";

// Wave 3: each block's shared types, then its recipe and pure logic.
export type * from "./content.js";
export * from "./collection-header.js";
export * from "./detail-header.js";
export * from "./entry.js";
export * from "./blog-posts.js";
export * from "./portfolio.js";
export * from "./careers.js";
export * from "./events.js";
export * from "./changelog.js";
export * from "./link-page.js";
export * from "./page-loader.js";

// Wave 4: each block's shared types, then its recipe and pure logic.
export type * from "./commerce.js";
export * from "./product.js";
export * from "./product-card.js";
export * from "./product-grid.js";
export * from "./product-header.js";
export * from "./category-filters.js";
export * from "./cart.js";
export * from "./checkout.js";

// Wave 5: each block's shared types, then its recipe and pure logic.
export type * from "./app.js";
export * from "./auth-form.js";
export * from "./settings-section.js";
export * from "./billing-overview.js";
export * from "./profile-header.js";
export * from "./resource-page.js";
export * from "./dashboard-panel.js";
export * from "./service-status.js";

// Wave 6: each block's shared types, then its recipe and pure logic.
export type * from "./collab.js";
export * from "./activity-feed.js";
export * from "./comment-thread.js";
export * from "./chat-panel.js";
export * from "./kanban-board.js";
export * from "./todo-list.js";
export * from "./event-calendar.js";
export * from "./onboarding-checklist.js";

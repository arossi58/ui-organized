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
export { UioBlockLink, UioBlockLinkButton } from "./lib/block-link";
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

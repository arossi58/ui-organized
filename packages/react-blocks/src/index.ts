// One stylesheet import for consumers: tsup inlines blocks-core's stylesheet
// into this package's dist/index.css (see tsup.config.ts).
import "@ui-organized/blocks-core/styles";

export { Section, type SectionProps } from "./components/Section/index.js";
export { Container, type ContainerProps } from "./components/Container/index.js";
export { Grid, type GridProps } from "./components/Grid/index.js";
export { SplitSection, type SplitSectionProps } from "./components/SplitSection/index.js";
export { Hero, type HeroProps } from "./components/Hero/index.js";
export {
  FeatureGrid,
  type FeatureGridProps,
  type FeatureItem,
} from "./components/FeatureGrid/index.js";
export {
  Pricing,
  type PricingAction,
  type PricingPeriod,
  type PricingPrice,
  type PricingProps,
  type PricingTier,
} from "./components/Pricing/index.js";
export { Metrics, type MetricItem, type MetricsProps } from "./components/Metrics/index.js";
export { CallToAction, type CallToActionProps } from "./components/CallToAction/index.js";
export { FAQ, type FAQItem, type FAQProps } from "./components/FAQ/index.js";
export {
  LogoCloud,
  type LogoCloudItem,
  type LogoCloudProps,
} from "./components/LogoCloud/index.js";
export {
  Testimonials,
  type TestimonialAuthor,
  type TestimonialItem,
  type TestimonialsProps,
} from "./components/Testimonials/index.js";
export {
  ComparisonTable,
  type ComparisonAction,
  type ComparisonFeature,
  type ComparisonGroup,
  type ComparisonPlan,
  type ComparisonTableProps,
} from "./components/ComparisonTable/index.js";
export { Prose, type ProseProps } from "./components/Prose/index.js";
export { Footer, type FooterColumn, type FooterProps } from "./components/Footer/index.js";
export {
  HeaderNav,
  type HeaderNavGroup,
  type HeaderNavItem,
  type HeaderNavLink,
  type HeaderNavProps,
} from "./components/HeaderNav/index.js";
export * from "./components/FeatureTabs/index.js";
export * from "./components/Team/index.js";
export * from "./components/Timeline/index.js";
export * from "./components/Gallery/index.js";
export * from "./components/Banner/index.js";
export * from "./components/Awards/index.js";
export * from "./components/Integrations/index.js";
export { BLOCK_BREAKPOINTS, BLOCK_WIDTHS } from "@ui-organized/blocks-core";
export type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFaqLayout,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterVariant,
  BlockHeaderNavCollapse,
  BlockLogoCloudColumns,
  BlockLogoCloudVariant,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeadingProps,
  BlockLink,
  BlockMediaPosition,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockSectionProps,
  BlockTone,
  BlockWidth,
  RenderLink,
} from "./types.js";

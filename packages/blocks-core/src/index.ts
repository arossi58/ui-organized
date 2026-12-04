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
import "./styles/footer.css";
import "./styles/header-nav.css";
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
  type BlockPadding,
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
  type BlockPricingVariants,
  type BlockSectionVariants,
  type BlockSplitVariants,
} from "./styles.js";

export { resolveTierPrice, type BlockPriceShape } from "./pricing.js";

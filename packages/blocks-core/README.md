# @ui-organized/blocks-core

The framework-free half of the ui-organized blocks, the marketing and app
sections. The adapters are [`@ui-organized/react-blocks`](../react-blocks),
[`@ui-organized/svelte-blocks`](../svelte-blocks),
[`@ui-organized/vue-blocks`](../vue-blocks) and
[`@ui-organized/angular-blocks`](../angular-blocks). Unless you are writing an
adapter, install your library's, not this.

What it holds:

- **The stylesheet**, as `@ui-organized/blocks-core/styles`. Every class starts
  with `block-`, and every layout rule is a named container query, so a block
  takes its narrow layout in a narrow frame whatever the window's width.
- **The class recipes**: `blockSectionStyles`, `blockContainerStyles`,
  `blockGridStyles`, `blockSplitStyles`, `blockHeroStyles`,
  `blockFeatureGridStyles`, `blockPricingStyles`, `blockMetricsStyles`,
  `blockCallToActionStyles`, `blockFaqStyles`, `blockLogoCloudStyles`, `blockTestimonialsStyles`, `blockComparisonStyles`, `blockProseStyles`, `blockFooterStyles` and `blockHeaderNavStyles`, with `featureSpanClass()` for
  bento spans, `pricingColumns()` for a row of plans, `metricsColumns()` for
  a row of figures, `logoCloudColumns()` for a grid of logos and
  `testimonialsColumns()` for a grid of quotes, `testimonialStars()` and
  `testimonialRating()` for a quote's rating, `comparisonValue()` for
  whether a comparison cell is a check, a dash or text, plus
  `blockToneAttributes(tone)`, which sets `data-tone="inverse"` for the
  tokens' inverse rules.
- **`resolveTierPrice(price, period)`**, which picks the price a pricing tier
  shows for a billing period. Amounts arrive formatted; it does no currency
  maths.
- **`BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS`**, the values the stylesheet uses,
  and the shared types (`BlockTone`, `BlockWidth`, `BlockPadding` and the rest).
- **The data shapes** every adapter takes, with text as strings:
  `BlockLinkData`, `BlockFeatureItemData`, `BlockMetricItemData`,
  `BlockFooterColumnData`, Pricing's `BlockPricingTierData` (with
  `BlockPriceData`, `BlockPricingPeriodData` and `BlockActionData`),
  `BlockFaqItemData`, `BlockLogoCloudItemData`, `BlockTestimonialItemData`
  (with `BlockTestimonialAuthorData`), ComparisonTable's
  `BlockComparisonPlanData`, `BlockComparisonGroupData` and
  `BlockComparisonFeatureData`, and HeaderNav's `BlockHeaderNavItemData` (a
  `BlockHeaderNavLinkData` or a `BlockHeaderNavGroupData`). Each adapter
  extends them with its own slot fields; React's types widen the text to
  `ReactNode`.

It uses only tokens in `@ui-organized/core`'s contract, so every theme that
styles the components styles the blocks too.

BLOCKS.md in the repository explains the design.

---
"@ui-organized/blocks-core": minor
---

The data shapes of Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav, with text as strings: `BlockPricingTierData`, `BlockPriceData`, `BlockPricingPeriodData` and `BlockActionData` (with `BlockButtonIntent`), `BlockFaqItemData`, `BlockLogoCloudItemData`, `BlockTestimonialItemData` and `BlockTestimonialAuthorData`, `BlockComparisonPlanData`, `BlockComparisonGroupData` and `BlockComparisonFeatureData`, and `BlockHeaderNavItemData`, a `BlockHeaderNavLinkData` or a `BlockHeaderNavGroupData`. A logo, in LogoCloud and Testimonials, is markup, so it stays a slot each adapter adds. react-blocks' own types widen the text to `ReactNode`, so data written to these shapes is valid in every framework.

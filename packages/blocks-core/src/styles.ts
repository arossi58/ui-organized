/**
 * The block class contract.
 *
 * Every class is prefixed `block-`: `.section`, `.container`, `.grid` and
 * `.hero` are exactly the names a page's own CSS, Tailwind or Bootstrap already
 * use, and a block has to render the same wherever it lands.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockFeatureSpan,
  BlockGridColumns,
  BlockLogoCloudColumns,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
} from "./layout.js";

export const blockSectionStyles = cva("block-section", {
  variants: {
    tone: {
      default: "block-section--default",
      subtle: "block-section--subtle",
      inverse: "block-section--inverse",
      none: "block-section--none",
    },
    padding: {
      none: "block-section--padding-none",
      sm: "block-section--padding-sm",
      md: "block-section--padding-md",
      lg: "block-section--padding-lg",
    },
  },
  defaultVariants: { tone: "default", padding: "md" },
});

export type BlockSectionVariants = VariantProps<typeof blockSectionStyles>;

/** A Section's inner column: a Container that also carries the padding. */
export const BLOCK_SECTION_INNER_CLASS = "block-section__inner";

export const blockContainerStyles = cva("block-container", {
  variants: {
    width: {
      sm: "block-container--sm",
      md: "block-container--md",
      lg: "block-container--lg",
      full: "block-container--full",
    },
  },
  defaultVariants: { width: "lg" },
});

export type BlockContainerVariants = VariantProps<typeof blockContainerStyles>;

export const blockGridStyles = cva("block-grid", {
  variants: {
    columns: {
      1: "block-grid--cols-1",
      2: "block-grid--cols-2",
      3: "block-grid--cols-3",
      4: "block-grid--cols-4",
    },
    gap: {
      md: "block-grid--gap-md",
      lg: "block-grid--gap-lg",
    },
  },
  defaultVariants: { columns: 3, gap: "md" },
});

export type BlockGridVariants = VariantProps<typeof blockGridStyles>;

/**
 * A SplitSection's root, on top of the section classes: where the media sits,
 * and how the two columns line up when they sit side by side.
 */
export const blockSplitStyles = cva("block-split", {
  variants: {
    mediaPosition: {
      start: "block-split--media-start",
      end: "block-split--media-end",
      top: "block-split--media-top",
    },
    align: {
      start: "block-split--align-start",
      center: "block-split--align-center",
    },
  },
  defaultVariants: { mediaPosition: "end", align: "center" },
});

export type BlockSplitVariants = VariantProps<typeof blockSplitStyles>;

/**
 * A Hero's root, on top of the section classes: whether the text centres on
 * the column, with the media under it, or starts at the edge, with the media
 * beside it once the section is wide enough.
 */
export const blockHeroStyles = cva("block-hero", {
  variants: {
    align: {
      center: "block-hero--center",
      start: "block-hero--start",
    },
  },
  defaultVariants: { align: "center" },
});

export type BlockHeroVariants = VariantProps<typeof blockHeroStyles>;

/**
 * A FeatureGrid's root, on top of the section classes: how its items are drawn
 * and whether the heading and items centre.
 */
export const blockFeatureGridStyles = cva("block-feature-grid", {
  variants: {
    variant: {
      plain: "block-feature-grid--plain",
      cards: "block-feature-grid--cards",
      bento: "block-feature-grid--bento",
    },
    align: {
      start: "block-feature-grid--align-start",
      center: "block-feature-grid--align-center",
    },
  },
  defaultVariants: { variant: "plain", align: "start" },
});

export type BlockFeatureGridVariants = VariantProps<typeof blockFeatureGridStyles>;

/**
 * The classes for a bento item's span in a grid of `columns`, or `undefined`
 * for a one-cell item.
 *
 * The column span is clamped to `columns` here. The stylesheet then clamps it
 * to 2 while the grid shows two columns, and applies a row span only from the
 * lg breakpoint, so a narrow grid stays a plain list. Items keep their order:
 * there is no `dense` packing, so focus order matches what's on screen.
 */
export function featureSpanClass(
  span: BlockFeatureSpan | undefined,
  columns: BlockGridColumns,
): string | undefined {
  if (!span) return undefined;
  const classes: string[] = [];
  const across = Math.min(span.columns ?? 1, columns);
  if (across > 1) classes.push(`block-feature--span-${across}`);
  if (span.rows === 2) classes.push("block-feature--rows-2");
  return classes.length > 0 ? classes.join(" ") : undefined;
}

/**
 * A Pricing block's root, on top of the section classes: whether the heading
 * and the period switch centre or start at the edge.
 */
export const blockPricingStyles = cva("block-pricing", {
  variants: {
    align: {
      start: "block-pricing--align-start",
      center: "block-pricing--align-center",
    },
  },
  defaultVariants: { align: "center" },
});

export type BlockPricingVariants = VariantProps<typeof blockPricingStyles>;

/**
 * The Grid columns for `count` tiers: one per tier, up to four.
 *
 * The stylesheet keeps two and three tiers in one column, at most 32rem wide,
 * until all of them fit side by side, so a narrow section never leaves a tier
 * alone under a row of two.
 */
export function pricingColumns(count: number): BlockGridColumns {
  return Math.min(Math.max(Math.trunc(count), 1), 4) as BlockGridColumns;
}

/**
 * A Metrics block's root, on top of the section classes: whether each number
 * sits on the section or in a Card, and whether the heading and the numbers
 * centre.
 */
export const blockMetricsStyles = cva("block-metrics", {
  variants: {
    variant: {
      plain: "block-metrics--plain",
      cards: "block-metrics--cards",
    },
    align: {
      start: "block-metrics--align-start",
      center: "block-metrics--align-center",
    },
  },
  defaultVariants: { variant: "plain", align: "start" },
});

export type BlockMetricsVariants = VariantProps<typeof blockMetricsStyles>;

/**
 * The Grid columns for `count` numbers: one per number, from two to four.
 *
 * Numbers are narrow, so the stylesheet sets two side by side from sm, a step
 * ahead of Grid, and all the columns from md.
 */
export function metricsColumns(count: number): 2 | 3 | 4 {
  return Math.min(Math.max(Math.trunc(count) || 2, 2), 4) as 2 | 3 | 4;
}

/**
 * A CallToAction's root, on top of the section classes: whether its content
 * sits on the section or in a panel, and whether it centres or starts at the
 * edge with the actions beside the heading.
 */
export const blockCallToActionStyles = cva("block-cta", {
  variants: {
    variant: {
      plain: "block-cta--plain",
      card: "block-cta--card",
    },
    align: {
      start: "block-cta--align-start",
      center: "block-cta--align-center",
    },
  },
  defaultVariants: { variant: "plain", align: "center" },
});

export type BlockCallToActionVariants = VariantProps<typeof blockCallToActionStyles>;

/**
 * An FAQ's root, on top of the section classes: the heading centred over the
 * questions, or beside them.
 */
export const blockFaqStyles = cva("block-faq", {
  variants: {
    layout: {
      stacked: "block-faq--stacked",
      split: "block-faq--split",
    },
  },
  defaultVariants: { layout: "stacked" },
});

export type BlockFaqVariants = VariantProps<typeof blockFaqStyles>;

/**
 * A LogoCloud's root, on top of the section classes: the logos in a grid or a
 * marquee, and the title centred over them or beside them at the start.
 */
export const blockLogoCloudStyles = cva("block-logo-cloud", {
  variants: {
    variant: {
      grid: "block-logo-cloud--grid",
      marquee: "block-logo-cloud--marquee",
    },
    align: {
      center: "block-logo-cloud--align-center",
      start: "block-logo-cloud--align-start",
    },
  },
  defaultVariants: { variant: "grid", align: "center" },
});

export type BlockLogoCloudVariants = VariantProps<typeof blockLogoCloudStyles>;

/**
 * The grid columns for `count` logos at the widest. Up to six, one each, so
 * they fit in a row; past that, four, five or six, whichever leaves the
 * fewest gaps in the last row, and the more columns on a tie.
 */
export function logoCloudColumns(count: number): BlockLogoCloudColumns {
  const n = Math.max(Math.trunc(count) || 2, 2);
  if (n <= 6) return n as BlockLogoCloudColumns;
  let best: 4 | 5 | 6 = 6;
  for (const cols of [6, 5, 4] as const) {
    const gaps = (cols - (n % cols)) % cols;
    if (gaps < (best - (n % best)) % best) best = cols;
  }
  return best;
}

/**
 * A Testimonials block's root, on top of the section classes: how the quotes
 * are shown, and whether the heading (and a featured quote) centres or starts
 * at the edge.
 */
export const blockTestimonialsStyles = cva("block-testimonials", {
  variants: {
    variant: {
      grid: "block-testimonials--grid",
      carousel: "block-testimonials--carousel",
      marquee: "block-testimonials--marquee",
      featured: "block-testimonials--featured",
    } satisfies Record<BlockTestimonialsVariant, string>,
    align: {
      center: "block-testimonials--align-center",
      start: "block-testimonials--align-start",
    },
  },
  defaultVariants: { variant: "grid", align: "center" },
});

export type BlockTestimonialsVariants = VariantProps<typeof blockTestimonialsStyles>;

/**
 * The grid columns for `count` quotes at the widest: two for up to two, or for
 * four (two rows of two, rather than three and one), and three otherwise.
 */
export function testimonialsColumns(count: number): BlockTestimonialsColumns {
  const n = Math.trunc(count) || 0;
  return n <= 2 || n === 4 ? 2 : 3;
}

/**
 * The stars a rating draws, in order: `true` for a filled one. The rating is
 * rounded to a whole star and held between none and `max`, so the stars and
 * the words a screen reader hears (`testimonialRating`) always agree.
 */
export function testimonialStars(rating: number, max = 5): boolean[] {
  const total = Math.max(Math.trunc(max) || 0, 0);
  const filled = testimonialRating(rating, total);
  return Array.from({ length: total }, (_, i) => i < filled);
}

/** A rating as the whole number of stars it draws, from none to `max`. */
export function testimonialRating(rating: number, max = 5): number {
  return Math.min(Math.max(Math.round(Number.isFinite(rating) ? rating : 0), 0), max);
}

/**
 * A ComparisonTable's root, on top of the section classes: whether the heading
 * centres or starts at the edge. The table itself always fills the column.
 */
export const blockComparisonStyles = cva("block-comparison", {
  variants: {
    align: {
      center: "block-comparison--align-center",
      start: "block-comparison--align-start",
    },
  },
  defaultVariants: { align: "center" },
});

export type BlockComparisonVariants = VariantProps<typeof blockComparisonStyles>;

/**
 * How a ComparisonTable draws one plan's value for a feature: `true` is a
 * check (`included`); `false`, or no value at all, is a dash (`excluded`); and
 * anything else, such as "10 GB" or "Unlimited", is shown as it is
 * (`content`).
 */
export function comparisonValue(value: unknown): "included" | "excluded" | "content" {
  if (value === true) return "included";
  if (value === false || value == null) return "excluded";
  return "content";
}

/**
 * A Prose block's root: type for the rich text inside it, in body-medium
 * (`md`) or body-large (`lg`). Not a section, so it carries no section classes.
 */
export const blockProseStyles = cva("block-prose", {
  variants: {
    size: {
      md: "block-prose--md",
      lg: "block-prose--lg",
    },
  },
  defaultVariants: { size: "md" },
});

export type BlockProseVariants = VariantProps<typeof blockProseStyles>;

/**
 * A Footer's root, on top of the section classes: columns of links under
 * headings beside the brand, one row of links above a legal row, or
 * everything on one row.
 */
export const blockFooterStyles = cva("block-footer", {
  variants: {
    variant: {
      simple: "block-footer--simple",
      columns: "block-footer--columns",
      inline: "block-footer--inline",
    },
  },
  defaultVariants: { variant: "columns" },
});

export type BlockFooterVariants = VariantProps<typeof blockFooterStyles>;

/**
 * A HeaderNav's root, on top of the section classes: the breakpoint below
 * which its links fold behind a menu button, and whether it sticks to the top
 * of the page as it scrolls.
 */
export const blockHeaderNavStyles = cva("block-header-nav", {
  variants: {
    collapseBelow: {
      md: "block-header-nav--collapse-md",
      lg: "block-header-nav--collapse-lg",
    },
    sticky: {
      true: "block-header-nav--sticky",
      false: "",
    },
  },
  defaultVariants: { collapseBelow: "md", sticky: false },
});

export type BlockHeaderNavVariants = VariantProps<typeof blockHeaderNavStyles>;

/**
 * The attribute an inverse section carries. Only `inverse` sets one: the
 * attribute is the tokens' contract (`INVERSE_TONE` in `@ui-organized/tokens`),
 * and `default`, `subtle` and `none` are styled by class.
 */
export function blockToneAttributes(tone: BlockTone | undefined): { "data-tone"?: "inverse" } {
  return tone === "inverse" ? { "data-tone": "inverse" } : {};
}

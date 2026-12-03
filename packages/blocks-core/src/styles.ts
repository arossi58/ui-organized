/**
 * The block class contract.
 *
 * Every class is prefixed `block-`: `.section`, `.container`, `.grid` and
 * `.hero` are exactly the names a page's own CSS, Tailwind or Bootstrap already
 * use, and a block has to render the same wherever it lands.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockTone } from "./layout.js";

export const blockSectionStyles = cva("block-section", {
  variants: {
    tone: {
      default: "block-section--default",
      subtle: "block-section--subtle",
      inverse: "block-section--inverse",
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
 * The attribute an inverse section carries. Only `inverse` sets one: the
 * attribute is the tokens' contract (`INVERSE_TONE` in `@ui-organized/tokens`),
 * and `default` and `subtle` are plain surfaces, styled by class.
 */
export function blockToneAttributes(tone: BlockTone | undefined): { "data-tone"?: "inverse" } {
  return tone === "inverse" ? { "data-tone": "inverse" } : {};
}

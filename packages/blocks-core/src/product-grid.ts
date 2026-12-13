/**
 * ProductGrid: a heading and a toolbar over a list of products, each drawn as
 * a ProductCard (`product-card.ts`). Its class recipe and the small decisions
 * every adapter shares. The markup each adapter renders is written out at the
 * top of `styles/product-grid.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockProductCardLayout,
  BlockProductGridColumns,
  BlockProductGridVariant,
} from "./commerce.js";
import { blockHeadingLevelBelow, type BlockHeadingLevel } from "./shared.js";

/** A ProductGrid's root, on top of the section classes: cards in a grid, or a row each. */
export const blockProductGridStyles = cva("block-product-grid", {
  variants: {
    variant: {
      grid: "block-product-grid--grid",
      list: "block-product-grid--list",
    } satisfies Record<BlockProductGridVariant, string>,
  },
  defaultVariants: { variant: "grid" },
});

export type BlockProductGridVariants = VariantProps<typeof blockProductGridStyles>;

/** The columns of a `grid` at its widest: `columns`, or three. */
export function productGridColumns(columns?: BlockProductGridColumns): BlockProductGridColumns {
  return columns ?? 3;
}

/** How each card of the block is laid out: a `row` in a `list`, `stacked` in a `grid`. */
export function productGridCardLayout(variant?: BlockProductGridVariant): BlockProductCardLayout {
  return variant === "list" ? "row" : "stacked";
}

/**
 * The heading level of the block's product titles: one below the section's
 * title, or the section's own level when it has no title. Never past 6.
 */
export function productGridCardLevel(
  headingLevel: BlockHeadingLevel,
  hasTitle: boolean,
): BlockHeadingLevel {
  return blockHeadingLevelBelow(headingLevel, hasTitle);
}

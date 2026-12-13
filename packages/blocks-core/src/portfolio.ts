/**
 * Portfolio: its class recipes, and the filtering every adapter shares, so a
 * category finds the same projects in all four frameworks. Its projects are
 * drawn as the entry card BlogPosts defines (`blockEntryStyles`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import { entryKey, type EntryKeyFields } from "./blog-posts.js";
import type { BlockPortfolioColumns, BlockPortfolioVariant } from "./content.js";
import type { BlockGalleryAspectRatio } from "./gallery.js";

/**
 * A Portfolio's root, on top of the section classes: how it lays out its
 * projects, whether the heading centres or starts at the edge, and the shape
 * a `grid` crops each image to.
 */
export const blockPortfolioStyles = cva("block-portfolio", {
  variants: {
    variant: {
      grid: "block-portfolio--grid",
      masonry: "block-portfolio--masonry",
    } satisfies Record<BlockPortfolioVariant, string>,
    align: {
      start: "block-portfolio--align-start",
      center: "block-portfolio--align-center",
    },
    aspectRatio: {
      square: "block-portfolio--aspect-square",
      landscape: "block-portfolio--aspect-landscape",
      portrait: "block-portfolio--aspect-portrait",
    } satisfies Record<BlockGalleryAspectRatio, string>,
  },
  defaultVariants: { variant: "grid", align: "start", aspectRatio: "landscape" },
});

export type BlockPortfolioVariants = VariantProps<typeof blockPortfolioStyles>;

/**
 * The list a Portfolio sets its projects in: equal cells, or CSS columns the
 * projects flow down, and the columns it has at its widest. One at first, two
 * from 30rem, and three from 60rem when it has them.
 */
export const blockPortfolioListStyles = cva("block-portfolio__list", {
  variants: {
    variant: {
      grid: "block-portfolio__list--grid",
      masonry: "block-portfolio__list--masonry",
    } satisfies Record<BlockPortfolioVariant, string>,
    columns: {
      2: "block-portfolio__list--cols-2",
      3: "block-portfolio__list--cols-3",
    } satisfies Record<BlockPortfolioColumns, string>,
  },
  defaultVariants: { variant: "grid", columns: 3 },
});

export type BlockPortfolioListVariants = VariantProps<typeof blockPortfolioListStyles>;

/** A project's key in its list: its `id`, its `href`, its title, or its place. */
export function portfolioKey(item: EntryKeyFields, index = 0): string {
  return entryKey(item, index);
}

/**
 * The projects in `category`, in their own order, or all of them for `null`.
 * The projects come back as they went in, so an adapter can filter its own
 * richer items.
 */
export function filterPortfolio<T extends { categories?: readonly string[] }>(
  items: readonly T[],
  category?: string | null,
): T[] {
  if (category == null) return [...items];
  return items.filter((item) => (item.categories ?? []).includes(category));
}

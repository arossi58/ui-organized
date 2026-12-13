/**
 * CollectionHeader: its class recipe, and the arithmetic between a category
 * and the tab that stands for it, so a filter chooses the same category in all
 * four frameworks.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCategoryData, BlockCollectionHeaderAlign } from "./content.js";

/**
 * A CollectionHeader's root, on top of the section classes: whether the
 * heading, the featured entry and the controls start at the edge or centre.
 */
export const blockCollectionHeaderStyles = cva("block-collection-header", {
  variants: {
    align: {
      start: "block-collection-header--align-start",
      center: "block-collection-header--align-center",
    } satisfies Record<BlockCollectionHeaderAlign, string>,
  },
  defaultVariants: { align: "start" },
});

export type BlockCollectionHeaderVariants = VariantProps<typeof blockCollectionHeaderStyles>;

/** The value of the filter's first tab, which shows every category. */
export const COLLECTION_HEADER_ALL = "all";

/**
 * The category the filter shows as chosen: `category` when the filter lists
 * it, or `null`, every category, when it doesn't. The filter and the page's
 * list then agree, rather than an unknown id leaving no tab selected.
 */
export function resolveCollectionCategory(
  categories: readonly BlockCategoryData[],
  category: string | null | undefined,
): string | null {
  if (category == null) return null;
  return categories.some((entry) => entry.id === category) ? category : null;
}

/**
 * The tab that stands for `category`: "all" for `null` or an id the filter
 * doesn't list, else the category's position as a string ("0", "1", …). Tabs
 * go by position, not id, so an id with a space or a quote in it is safe in
 * the tab's own element id.
 */
export function collectionCategoryTab(
  categories: readonly BlockCategoryData[],
  category: string | null | undefined,
): string {
  const index = category == null ? -1 : categories.findIndex((entry) => entry.id === category);
  return index === -1 ? COLLECTION_HEADER_ALL : String(index);
}

/**
 * The category a tab stands for: `null` for "all" or a value that is no
 * category's position, else that category's id.
 */
export function collectionTabCategory(
  categories: readonly BlockCategoryData[],
  tab: string | number,
): string | null {
  const value = String(tab);
  if (!/^\d+$/.test(value)) return null;
  return categories[Number(value)]?.id ?? null;
}

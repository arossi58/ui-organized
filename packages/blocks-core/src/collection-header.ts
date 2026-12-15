/**
 * CollectionHeader: its class recipe. Which category is chosen, and the tab
 * that stands for it, are the shared filter's (`filter.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCollectionHeaderAlign } from "./content.js";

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

/**
 * ProductCard: one product as a card. Its class recipe; its price and its
 * rating are the commerce blocks' shared ones (`product.ts`). The markup each
 * adapter renders is written out at the top of `styles/product-card.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockProductCardLayout } from "./commerce.js";
import type { BlockGalleryAspectRatio } from "./gallery.js";

/**
 * A ProductCard's root: the image over the text or beside it, the shape the
 * image is cropped to, whether the title is a link (stretched over the whole
 * card) and whether there is an image for the badges to sit on.
 */
export const blockProductCardStyles = cva("block-product-card", {
  variants: {
    layout: {
      stacked: "block-product-card--stacked",
      row: "block-product-card--row",
    } satisfies Record<BlockProductCardLayout, string>,
    aspectRatio: {
      square: "block-product-card--aspect-square",
      landscape: "block-product-card--aspect-landscape",
      portrait: "block-product-card--aspect-portrait",
    } satisfies Record<BlockGalleryAspectRatio, string>,
    linked: { true: "block-product-card--linked", false: "" },
    media: { true: "block-product-card--media", false: "" },
  },
  defaultVariants: { layout: "stacked", aspectRatio: "square", linked: false, media: false },
});

export type BlockProductCardVariants = VariantProps<typeof blockProductCardStyles>;

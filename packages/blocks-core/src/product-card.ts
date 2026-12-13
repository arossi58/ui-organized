/**
 * ProductCard: one product as a card. Its class recipe and the pure logic
 * every adapter shares, so a rating's stars, its words and a reduced price's
 * hidden words agree in all four frameworks. The markup each adapter renders
 * is written out at the top of `styles/product-card.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockProductCardLayout, BlockProductRatingData } from "./commerce.js";
import type { BlockGalleryAspectRatio } from "./gallery.js";
import { reviewStars } from "./reviews.js";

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

/** A rating's scale: its `max` as a whole number of stars, five without one. */
export function productRatingMax(rating: Pick<BlockProductRatingData, "max">): number {
  const max = rating.max;
  return typeof max === "number" && Number.isFinite(max) && max >= 1 ? Math.trunc(max) : 5;
}

/**
 * The stars a product's rating fills: to the nearest half, held between none
 * and the scale's top. Reviews' star maths, on a product's rating.
 */
export function productCardStars(rating: Pick<BlockProductRatingData, "value" | "max">): number {
  return reviewStars(rating.value, productRatingMax(rating));
}

/**
 * A rating's value as its words say it: held to the scale and to one decimal,
 * with no trailing zero, so 4.66 reads "4.7" and 4 reads "4".
 */
export function productRatingValue(rating: Pick<BlockProductRatingData, "value" | "max">): string {
  const value = Number.isFinite(rating.value) ? rating.value : 0;
  const held = Math.min(Math.max(value, 0), productRatingMax(rating));
  return String(Number(held.toFixed(1)));
}

/**
 * A rating in words: every `{value}` and `{max}` in `template` replaced, as in
 * "4.5 out of 5 stars".
 */
export function productRatingLabel(
  template: string,
  rating: Pick<BlockProductRatingData, "value" | "max">,
): string {
  return template
    .split("{value}")
    .join(productRatingValue(rating))
    .split("{max}")
    .join(String(productRatingMax(rating)));
}

/** How many reviews a rating is the average of, in words: every `{count}` in `template` replaced. */
export function productReviewsLabel(template: string, count: number): string {
  return template.split("{count}").join(String(count));
}

/**
 * The words either side of a price, from a template such as "Was {price}":
 * what comes before the first `{price}`, and what comes after it. The price
 * itself stays the visible text between the two, so it is written once. A
 * template with no `{price}` is all `before`.
 */
export function productPriceLabelParts(template: string): { before: string; after: string } {
  const at = template.indexOf("{price}");
  if (at < 0) return { before: template, after: "" };
  return { before: template.slice(0, at), after: template.slice(at + "{price}".length) };
}

/** A price in words: every `{price}` in `template` replaced, as in "Was £30.00". */
export function productPriceLabel(template: string, price: string): string {
  return template.split("{price}").join(price);
}

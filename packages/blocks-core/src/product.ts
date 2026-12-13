/**
 * A product's price and its rating, as ProductCard, ProductHeader, Cart and
 * Checkout all draw them: the two recipes and the pure logic every adapter
 * shares, so the stars a rating fills, its words and a reduced price's hidden
 * words agree in every block and in all four frameworks. The markup each
 * adapter renders is written out at the top of `styles/product.css`.
 *
 * Money is text: nothing here reads, formats or adds a price.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockProductPriceData, BlockProductRatingData } from "./commerce.js";
import { reviewStars } from "./reviews.js";
import { blockCountLabel } from "./shared.js";

/**
 * A price's root, and the size of its type: `sm` is a line of a Cart or a
 * Checkout (the type of the line it is in), `md` a ProductCard's and `lg` a
 * ProductHeader's.
 */
export const blockProductPriceStyles = cva("block-product__price", {
  variants: {
    size: {
      sm: "block-product__price--sm",
      md: "block-product__price--md",
      lg: "block-product__price--lg",
    },
  },
  defaultVariants: { size: "md" },
});

export type BlockProductPriceVariants = VariantProps<typeof blockProductPriceStyles>;

/**
 * A rating's root, and the size of its review count: `sm` is a ProductCard's
 * and `md` a ProductHeader's.
 */
export const blockProductRatingStyles = cva("block-product__rating", {
  variants: {
    size: {
      sm: "block-product__rating--sm",
      md: "block-product__rating--md",
    },
  },
  defaultVariants: { size: "sm" },
});

export type BlockProductRatingVariants = VariantProps<typeof blockProductRatingStyles>;

/** The English defaults of a price's and a rating's screen-reader strings. */
export const PRODUCT_LABELS = {
  /** A rating in words. `{value}` is the rating and `{max}` its scale. */
  rating: "{value} out of {max} stars",
  /** How many reviews a rating is the average of. `{count}` is the number. */
  reviews: "Reviews: {count}",
  /** Read with a struck-through price. `{price}` is the old price. */
  compareAt: "Was {price}",
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  price: "Now {price}",
} as const;

/** A rating's scale: its `max` as a whole number of stars, five without a usable one. */
export function productRatingMax(rating: Pick<BlockProductRatingData, "max">): number {
  const max = rating.max;
  return typeof max === "number" && Number.isFinite(max) && max >= 1 ? Math.trunc(max) : 5;
}

/**
 * The stars a product's rating fills: to the nearest half, held between none
 * and the scale's top. Reviews' star maths (`reviewStars`), on a product's
 * rating.
 */
export function productRatingStars(rating: Pick<BlockProductRatingData, "value" | "max">): number {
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
 * "4.5 out of 5 stars". The value is `productRatingValue`'s.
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
  return blockCountLabel(template, count);
}

/**
 * Whether a price is reduced: it has a `compareAt` to strike through. Only
 * then are the old price and the hidden words drawn.
 */
export function productPriceReduced(price: Pick<BlockProductPriceData, "compareAt">): boolean {
  return price.compareAt != null && price.compareAt !== "";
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

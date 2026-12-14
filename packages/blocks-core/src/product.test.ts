import { describe, expect, it } from "vitest";
import {
  PRODUCT_LABELS,
  blockProductPriceStyles,
  blockProductRatingStyles,
  productPriceLabelParts,
  productPriceReduced,
  productRatingLabel,
  productRatingMax,
  productRatingStars,
  productRatingValue,
  productReviewsLabel,
} from "./product.js";
import * as core from "./index.js";

describe("a product's price and rating", () => {
  it("names the price and its size, a card's unless told otherwise", () => {
    expect(blockProductPriceStyles()).toBe("block-product__price block-product__price--md");
    expect(blockProductPriceStyles({ size: "sm" })).toBe(
      "block-product__price block-product__price--sm",
    );
    expect(blockProductPriceStyles({ size: "lg" })).toBe(
      "block-product__price block-product__price--lg",
    );
  });

  it("names the rating and its size, a card's unless told otherwise", () => {
    expect(blockProductRatingStyles()).toBe("block-product__rating block-product__rating--sm");
    expect(blockProductRatingStyles({ size: "md" })).toBe(
      "block-product__rating block-product__rating--md",
    );
  });

  it("holds the English defaults of the four labels", () => {
    expect(PRODUCT_LABELS).toEqual({
      rating: "{value} out of {max} stars",
      reviews: "Reviews: {count}",
      compareAt: "Was {price}",
      price: "Now {price}",
    });
  });

  it("takes a rating's scale from its max, and five without a usable one", () => {
    expect(productRatingMax({})).toBe(5);
    expect(productRatingMax({ max: 10 })).toBe(10);
    expect(productRatingMax({ max: 4.9 })).toBe(4);
    expect(productRatingMax({ max: 0 })).toBe(5);
    expect(productRatingMax({ max: Number.NaN })).toBe(5);
  });

  it("fills stars to the nearest half, held to the scale", () => {
    expect(productRatingStars({ value: 4.6 })).toBe(4.5);
    expect(productRatingStars({ value: 4.8 })).toBe(5);
    expect(productRatingStars({ value: 4.2 })).toBe(4);
    expect(productRatingStars({ value: 7 })).toBe(5);
    expect(productRatingStars({ value: -1 })).toBe(0);
    expect(productRatingStars({ value: Number.NaN })).toBe(0);
    expect(productRatingStars({ value: 7.3, max: 10 })).toBe(7.5);
  });

  it("says a rating's value to one decimal, with no trailing zero", () => {
    expect(productRatingValue({ value: 4 })).toBe("4");
    expect(productRatingValue({ value: 4.66 })).toBe("4.7");
    expect(productRatingValue({ value: 4.04 })).toBe("4");
    expect(productRatingValue({ value: 9 })).toBe("5");
    expect(productRatingValue({ value: -2 })).toBe("0");
    expect(productRatingValue({ value: Number.POSITIVE_INFINITY })).toBe("0");
  });

  it("puts a rating and its count into words", () => {
    expect(productRatingLabel(PRODUCT_LABELS.rating, { value: 4.5 })).toBe("4.5 out of 5 stars");
    expect(productRatingLabel(PRODUCT_LABELS.rating, { value: 4.66 })).toBe("4.7 out of 5 stars");
    expect(productRatingLabel("{value}/{max} ({value})", { value: 8, max: 10 })).toBe("8/10 (8)");
    expect(productRatingLabel("Rated", { value: 3 })).toBe("Rated");
    expect(productReviewsLabel(PRODUCT_LABELS.reviews, 128)).toBe("Reviews: 128");
    expect(productReviewsLabel(PRODUCT_LABELS.reviews, 0)).toBe("Reviews: 0");
    expect(productReviewsLabel("{count} / {count}", 1)).toBe("1 / 1");
  });

  it("calls a price reduced only when it has an old price to strike through", () => {
    expect(productPriceReduced({})).toBe(false);
    expect(productPriceReduced({ compareAt: "" })).toBe(false);
    expect(productPriceReduced({ compareAt: "£30.00" })).toBe(true);
  });

  it("splits a price template into the words either side of the price", () => {
    expect(productPriceLabelParts(PRODUCT_LABELS.compareAt)).toEqual({ before: "Was ", after: "" });
    expect(productPriceLabelParts(PRODUCT_LABELS.price)).toEqual({ before: "Now ", after: "" });
    expect(productPriceLabelParts("{price} avant")).toEqual({ before: "", after: " avant" });
    expect(productPriceLabelParts("De {price} à l'origine")).toEqual({
      before: "De ",
      after: " à l'origine",
    });
    expect(productPriceLabelParts("{price}")).toEqual({ before: "", after: "" });
    // No placeholder: the words lead the price.
    expect(productPriceLabelParts("Was")).toEqual({ before: "Was", after: "" });
    // Only the first placeholder is the price's place.
    expect(productPriceLabelParts("a {price} b {price}")).toEqual({
      before: "a ",
      after: " b {price}",
    });
  });

  it("exports its recipes and its logic from the index", () => {
    expect(core.blockProductPriceStyles).toBe(blockProductPriceStyles);
    expect(core.blockProductRatingStyles).toBe(blockProductRatingStyles);
    expect(core.PRODUCT_LABELS).toBe(PRODUCT_LABELS);
    expect(core.productRatingMax).toBe(productRatingMax);
    expect(core.productRatingStars).toBe(productRatingStars);
    expect(core.productRatingValue).toBe(productRatingValue);
    expect(core.productRatingLabel).toBe(productRatingLabel);
    expect(core.productReviewsLabel).toBe(productReviewsLabel);
    expect(core.productPriceReduced).toBe(productPriceReduced);
    expect(core.productPriceLabelParts).toBe(productPriceLabelParts);
  });
});

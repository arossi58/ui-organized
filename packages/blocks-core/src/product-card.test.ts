import { describe, expect, it } from "vitest";
import {
  blockProductCardStyles,
  productCardStars,
  productPriceLabel,
  productPriceLabelParts,
  productRatingLabel,
  productRatingMax,
  productRatingValue,
  productReviewsLabel,
} from "./product-card.js";
import * as core from "./index.js";

describe("ProductCard", () => {
  it("defaults to a stacked card with a square image, unlinked and without media", () => {
    expect(blockProductCardStyles()).toBe(
      "block-product-card block-product-card--stacked block-product-card--aspect-square",
    );
    expect(
      blockProductCardStyles({
        layout: "row",
        aspectRatio: "portrait",
        linked: true,
        media: true,
      }),
    ).toBe(
      "block-product-card block-product-card--row block-product-card--aspect-portrait block-product-card--linked block-product-card--media",
    );
    expect(blockProductCardStyles({ aspectRatio: "landscape" })).toContain(
      "block-product-card--aspect-landscape",
    );
  });

  it("takes a rating's scale from its max, and five without a usable one", () => {
    expect(productRatingMax({})).toBe(5);
    expect(productRatingMax({ max: 10 })).toBe(10);
    expect(productRatingMax({ max: 4.9 })).toBe(4);
    expect(productRatingMax({ max: 0 })).toBe(5);
    expect(productRatingMax({ max: Number.NaN })).toBe(5);
  });

  it("fills stars to the nearest half, held to the scale", () => {
    expect(productCardStars({ value: 4.6 })).toBe(4.5);
    expect(productCardStars({ value: 4.8 })).toBe(5);
    expect(productCardStars({ value: 4.2 })).toBe(4);
    expect(productCardStars({ value: 7 })).toBe(5);
    expect(productCardStars({ value: -1 })).toBe(0);
    expect(productCardStars({ value: Number.NaN })).toBe(0);
    expect(productCardStars({ value: 7.3, max: 10 })).toBe(7.5);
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
    expect(productRatingLabel("{value} out of {max} stars", { value: 4.5 })).toBe(
      "4.5 out of 5 stars",
    );
    expect(productRatingLabel("{value}/{max} ({value})", { value: 8, max: 10 })).toBe("8/10 (8)");
    expect(productRatingLabel("Rated", { value: 3 })).toBe("Rated");
    expect(productReviewsLabel("Reviews: {count}", 128)).toBe("Reviews: 128");
    expect(productReviewsLabel("Reviews: {count}", 0)).toBe("Reviews: 0");
    expect(productReviewsLabel("{count} / {count}", 1)).toBe("1 / 1");
  });

  it("splits a price template into the words either side of the price", () => {
    expect(productPriceLabelParts("Was {price}")).toEqual({ before: "Was ", after: "" });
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
    expect(productPriceLabel("Was {price}", "£30.00")).toBe("Was £30.00");
  });

  it("exports its recipe and its logic from the index", () => {
    expect(core.blockProductCardStyles).toBe(blockProductCardStyles);
    expect(core.productCardStars).toBe(productCardStars);
    expect(core.productRatingMax).toBe(productRatingMax);
    expect(core.productRatingValue).toBe(productRatingValue);
    expect(core.productRatingLabel).toBe(productRatingLabel);
    expect(core.productReviewsLabel).toBe(productReviewsLabel);
    expect(core.productPriceLabelParts).toBe(productPriceLabelParts);
    expect(core.productPriceLabel).toBe(productPriceLabel);
  });
});

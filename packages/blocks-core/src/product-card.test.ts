import { describe, expect, it } from "vitest";
import { blockProductCardStyles } from "./product-card.js";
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

  it("exports its recipe from the index", () => {
    expect(core.blockProductCardStyles).toBe(blockProductCardStyles);
  });
});

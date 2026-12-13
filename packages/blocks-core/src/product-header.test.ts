import { describe, expect, it } from "vitest";
import type { BlockProductOptionData } from "./commerce.js";
import {
  PRODUCT_MAX_QUANTITY,
  blockProductHeaderStyles,
  clampQuantity,
  defaultProductSelection,
  productHeaderPriceLabel,
  productHeaderRatingLabel,
  productHeaderRatingMax,
  productHeaderReviewsLabel,
  productHeaderStars,
  productImageKey,
  productImageLabel,
  productOptionType,
  productOptionValueLabel,
  productSelectionLabel,
} from "./product-header.js";

const SIZE: BlockProductOptionData = {
  name: "size",
  label: "Size",
  values: [
    { value: "s", label: "Small", disabled: true },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
  ],
};
const GLAZE: BlockProductOptionData = {
  name: "glaze",
  label: "Glaze",
  type: "swatch",
  values: [
    { value: "moss", label: "Moss", color: "#6f8f6a" },
    { value: "clay", label: "Clay", color: "#b9714f", disabled: true },
  ],
};
const GONE: BlockProductOptionData = {
  name: "saucer",
  label: "Saucer",
  type: "select",
  values: [{ value: "cork", label: "Cork mat", disabled: true }],
};

describe("blockProductHeaderStyles", () => {
  it("defaults to the gallery at the start", () => {
    expect(blockProductHeaderStyles()).toBe(
      "block-product-header block-product-header--media-start",
    );
  });

  it("names the other side", () => {
    expect(blockProductHeaderStyles({ mediaPosition: "end" })).toBe(
      "block-product-header block-product-header--media-end",
    );
  });
});

describe("productOptionType", () => {
  it("is the option's type, or buttons", () => {
    expect(productOptionType(SIZE)).toBe("button");
    expect(productOptionType(GLAZE)).toBe("swatch");
    expect(productOptionType(GONE)).toBe("select");
  });
});

describe("defaultProductSelection", () => {
  it("takes each option's first value that isn't disabled", () => {
    expect(defaultProductSelection([SIZE, GLAZE])).toEqual({ size: "m", glaze: "moss" });
  });

  it("leaves out an option with nothing to choose", () => {
    expect(defaultProductSelection([SIZE, GONE, { ...GONE, name: "none", values: [] }])).toEqual({
      size: "m",
    });
  });

  it("keeps a given value the option lists, disabled or not, and fills in the rest", () => {
    expect(defaultProductSelection([SIZE, GLAZE], { size: "l" })).toEqual({
      size: "l",
      glaze: "moss",
    });
    // A caller may hold a disabled value: it is theirs to say.
    expect(defaultProductSelection([SIZE, GLAZE], { glaze: "clay" })).toEqual({
      size: "m",
      glaze: "clay",
    });
  });

  it("drops a value the option doesn't list, and a key that is no option's", () => {
    expect(defaultProductSelection([SIZE], { size: "xxl", colour: "red" })).toEqual({ size: "m" });
  });

  it("is empty without options", () => {
    expect(defaultProductSelection(undefined)).toEqual({});
    expect(defaultProductSelection([], { size: "m" })).toEqual({});
    expect(defaultProductSelection([SIZE], null)).toEqual({ size: "m" });
  });

  it("leaves what it was given alone", () => {
    const given = { size: "l" };
    defaultProductSelection([SIZE, GLAZE], given);
    expect(given).toEqual({ size: "l" });
  });
});

describe("clampQuantity", () => {
  it("holds a quantity between 1 and the most", () => {
    expect(clampQuantity(3)).toBe(3);
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-4)).toBe(1);
    expect(clampQuantity(120)).toBe(PRODUCT_MAX_QUANTITY);
    expect(clampQuantity(12, 10)).toBe(10);
    expect(clampQuantity(10, 10)).toBe(10);
  });

  it("rounds a fraction down", () => {
    expect(clampQuantity(2.9)).toBe(2);
    expect(clampQuantity(0.4)).toBe(1);
    expect(clampQuantity(5, 3.8)).toBe(3);
  });

  it("is 1 for anything that isn't a number", () => {
    for (const value of [null, undefined, Number.NaN, Infinity, "4", {}]) {
      expect(clampQuantity(value)).toBe(1);
    }
  });

  it("never lets the most fall below 1, and ignores one that isn't a number", () => {
    expect(clampQuantity(5, 0)).toBe(1);
    expect(clampQuantity(5, -2)).toBe(1);
    expect(clampQuantity(500, Number.NaN)).toBe(PRODUCT_MAX_QUANTITY);
  });
});

describe("productSelectionLabel", () => {
  it("joins the chosen labels in the options' order", () => {
    expect(productSelectionLabel([SIZE, GLAZE], { glaze: "moss", size: "l" })).toBe("Large, Moss");
  });

  it("skips an option with nothing chosen, or a value it doesn't list", () => {
    expect(productSelectionLabel([SIZE, GLAZE], { glaze: "moss" })).toBe("Moss");
    expect(productSelectionLabel([SIZE, GLAZE], { size: "xxl", glaze: "moss" })).toBe("Moss");
  });

  it("takes another separator", () => {
    expect(productSelectionLabel([SIZE, GLAZE], { size: "m", glaze: "moss" }, " / ")).toBe(
      "Medium / Moss",
    );
  });

  it("is empty with nothing to say", () => {
    expect(productSelectionLabel(undefined, { size: "m" })).toBe("");
    expect(productSelectionLabel([SIZE], null)).toBe("");
    expect(productSelectionLabel([SIZE], {})).toBe("");
  });
});

describe("productOptionValueLabel", () => {
  it("is the chosen value's label", () => {
    expect(productOptionValueLabel(GLAZE, { glaze: "clay" })).toBe("Clay");
    expect(productOptionValueLabel(GLAZE, { glaze: "pink" })).toBeUndefined();
    expect(productOptionValueLabel(GLAZE, undefined)).toBeUndefined();
  });
});

describe("productImageKey and productImageLabel", () => {
  it("keys an image by its position and src, so one picture can appear twice", () => {
    expect(productImageKey({ src: "/a.jpg" }, 0)).toBe("0:/a.jpg");
    expect(productImageKey({ src: "/a.jpg" }, 2)).toBe("2:/a.jpg");
  });

  it("names a thumbnail by its position, from 1", () => {
    expect(productImageLabel("Show image {index} of {count}", 0, 4)).toBe("Show image 1 of 4");
    expect(productImageLabel("{count}: {index}, {index}", 3, 4)).toBe("4: 4, 4");
    expect(productImageLabel("Picture", 1, 2)).toBe("Picture");
  });
});

describe("the rating and price helpers", () => {
  it("fills stars to the nearest half, within the scale", () => {
    expect(productHeaderStars(4.6)).toBe(4.5);
    expect(productHeaderStars(4.8)).toBe(5);
    expect(productHeaderStars(4.2)).toBe(4);
    expect(productHeaderStars(7)).toBe(5);
    expect(productHeaderStars(-1)).toBe(0);
    expect(productHeaderStars(Number.NaN)).toBe(0);
    expect(productHeaderStars(8.4, 10)).toBe(8.5);
  });

  it("scales out of 5 unless told", () => {
    expect(productHeaderRatingMax()).toBe(5);
    expect(productHeaderRatingMax(10)).toBe(10);
    expect(productHeaderRatingMax(4.9)).toBe(4);
    expect(productHeaderRatingMax(-3)).toBe(0);
  });

  it("says a rating as it is given, not as its stars round it", () => {
    expect(productHeaderRatingLabel("{value} out of {max} stars", 4.6)).toBe("4.6 out of 5 stars");
    expect(productHeaderRatingLabel("{value}/{max}", "4,6", 10)).toBe("4,6/10");
  });

  it("says how many reviews", () => {
    expect(productHeaderReviewsLabel("Reviews: {count}", 128)).toBe("Reviews: 128");
    expect(productHeaderReviewsLabel("Reviews: {count}", 0)).toBe("Reviews: 0");
  });

  it("puts a price in its words without touching it", () => {
    expect(productHeaderPriceLabel("Was {price}", "£30.00")).toBe("Was £30.00");
    expect(productHeaderPriceLabel("Now {price}", "1.299,00 €")).toBe("Now 1.299,00 €");
    expect(productHeaderPriceLabel("Reduced", "£1")).toBe("Reduced");
  });
});

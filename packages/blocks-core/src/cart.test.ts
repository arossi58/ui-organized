import { describe, expect, it } from "vitest";
import {
  CART_LABELS,
  CART_MAX_QUANTITY,
  blockCartStyles,
  blockOrderSummaryRowStyles,
  blockOrderSummaryStyles,
  cartLineCount,
  cartLineMax,
  cartPriceLabels,
  cartQuantity,
  formatCartLabel,
  nextCartFocus,
} from "./cart.js";

describe("blockCartStyles", () => {
  it("is a drawer unless told otherwise", () => {
    expect(blockCartStyles()).toBe("block-cart block-cart--drawer");
    expect(blockCartStyles({ variant: "page" })).toBe("block-cart block-cart--page");
  });
});

describe("the order summary's recipes", () => {
  it("names the list, and marks the total's row", () => {
    expect(blockOrderSummaryStyles()).toBe("block-order-summary");
    expect(blockOrderSummaryRowStyles().trim()).toBe("block-order-summary__row");
    expect(blockOrderSummaryRowStyles({ total: true })).toBe(
      "block-order-summary__row block-order-summary__row--total",
    );
  });
});

describe("formatCartLabel", () => {
  it("puts each value where its name is", () => {
    expect(formatCartLabel("Remove {title}", { title: "Basil pod" })).toBe("Remove Basil pod");
    expect(formatCartLabel("{title}: {count}, {title}", { title: "A", count: 2 })).toBe("A: 2, A");
  });

  it("leaves a name it has no value for, and text without one", () => {
    expect(formatCartLabel("Was {price} {other}", { price: "£3" })).toBe("Was £3 {other}");
    expect(formatCartLabel("Quantity", { title: "Basil pod" })).toBe("Quantity");
  });

  it("does not read a value as a pattern, or an inherited name as a value", () => {
    expect(formatCartLabel("Remove {title}", { title: "$& {title}" })).toBe("Remove $& {title}");
    expect(formatCartLabel("{toString}", {})).toBe("{toString}");
  });
});

describe("cartLineCount", () => {
  it("sums the quantities", () => {
    expect(cartLineCount([])).toBe(0);
    expect(cartLineCount([{ quantity: 2 }, { quantity: 1 }, { quantity: 4 }])).toBe(7);
  });

  it("counts nothing for a quantity that isn't a positive number", () => {
    expect(
      cartLineCount([{ quantity: 0 }, { quantity: -2 }, { quantity: NaN }, { quantity: 2.9 }]),
    ).toBe(2);
    expect(cartLineCount([{ quantity: Infinity }, { quantity: 1 }])).toBe(1);
  });
});

describe("cartLineMax", () => {
  it("is the line's own, or 99", () => {
    expect(cartLineMax({})).toBe(CART_MAX_QUANTITY);
    expect(cartLineMax({ maxQuantity: 5 })).toBe(5);
  });

  it("is a whole number, and never below 1", () => {
    expect(cartLineMax({ maxQuantity: 0 })).toBe(1);
    expect(cartLineMax({ maxQuantity: -3 })).toBe(1);
    expect(cartLineMax({ maxQuantity: 4.7 })).toBe(4);
    expect(cartLineMax({ maxQuantity: NaN })).toBe(CART_MAX_QUANTITY);
  });
});

describe("cartQuantity", () => {
  it("is the value when it is a whole number from 1 to the most", () => {
    expect(cartQuantity(1, 99)).toBe(1);
    expect(cartQuantity(99, 99)).toBe(99);
    expect(cartQuantity(3, 5)).toBe(3);
  });

  it("is nothing to report when empty, out of range or not whole", () => {
    expect(cartQuantity(null, 99)).toBeNull();
    expect(cartQuantity(undefined, 99)).toBeNull();
    expect(cartQuantity(0, 99)).toBeNull();
    expect(cartQuantity(-1, 99)).toBeNull();
    expect(cartQuantity(6, 5)).toBeNull();
    expect(cartQuantity(2.5, 99)).toBeNull();
    expect(cartQuantity(NaN, 99)).toBeNull();
  });
});

describe("nextCartFocus", () => {
  const lines = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("is the line after the one removed", () => {
    expect(nextCartFocus(lines, "a")).toBe("b");
    expect(nextCartFocus(lines, "b")).toBe("c");
  });

  it("is the line before when the last is removed", () => {
    expect(nextCartFocus(lines, "c")).toBe("b");
  });

  it("is null, the empty state, when the only line is removed", () => {
    expect(nextCartFocus([{ id: "a" }], "a")).toBeNull();
    expect(nextCartFocus([], "a")).toBeNull();
  });

  it("is the first line for an id the cart doesn't hold", () => {
    expect(nextCartFocus(lines, "z")).toBe("a");
  });
});

describe("cartPriceLabels", () => {
  it("is null without a price struck through", () => {
    expect(cartPriceLabels({ amount: "£24.00" })).toBeNull();
    expect(cartPriceLabels({ amount: "£24.00", compareAt: "" })).toBeNull();
  });

  it("words both prices, with the English defaults", () => {
    expect(cartPriceLabels({ amount: "£24.00", compareAt: "£30.00" })).toEqual({
      compareAt: "Was £30.00",
      amount: "Now £24.00",
    });
    expect(CART_LABELS.compareAt).toBe("Was {price}");
    expect(CART_LABELS.price).toBe("Now {price}");
  });

  it("takes the caller's words", () => {
    expect(
      cartPriceLabels(
        { amount: "24 €", compareAt: "30 €" },
        { compareAtLabel: "Avant {price}", priceLabel: "Maintenant {price}" },
      ),
    ).toEqual({ compareAt: "Avant 30 €", amount: "Maintenant 24 €" });
  });
});

describe("CART_LABELS", () => {
  it("names a line's controls by its title", () => {
    expect(formatCartLabel(CART_LABELS.quantity, { title: "Basil pod" })).toBe(
      "Quantity: Basil pod",
    );
    expect(formatCartLabel(CART_LABELS.remove, { title: "Basil pod" })).toBe("Remove Basil pod");
  });
});

/**
 * Cart: a drawer or a page of lines, each with its quantity and a remove
 * button, over the order's sums.
 *
 * The recipe for the block's root, the order summary Cart and Checkout share,
 * and the pure logic every adapter shares, so a quantity is accepted, a label
 * is worded and focus moves after a removal the same way in all four
 * frameworks. The markup each adapter renders is written out at the top of
 * `styles/cart.css`.
 *
 * Money is text: nothing here adds or formats a price. The one number is a
 * quantity.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCartLineData, BlockCartVariant, BlockProductPriceData } from "./commerce.js";

/** A Cart's root: the Sheet's popup (`drawer`), or the section (`page`). */
export const blockCartStyles = cva("block-cart", {
  variants: {
    variant: {
      drawer: "block-cart--drawer",
      page: "block-cart--page",
    } satisfies Record<BlockCartVariant, string>,
  },
  defaultVariants: { variant: "drawer" },
});

export type BlockCartVariants = VariantProps<typeof blockCartStyles>;

/**
 * The order summary Cart and Checkout share: a `<dl>` of rows, each a label
 * and a formatted amount, the last drawn heavier. `total` marks that last row.
 */
export const blockOrderSummaryStyles = cva("block-order-summary");

/** One row of an order summary. */
export const blockOrderSummaryRowStyles = cva("block-order-summary__row", {
  variants: {
    total: { true: "block-order-summary__row--total", false: "" },
  },
  defaultVariants: { total: false },
});

/** The most a line's quantity may be when the line doesn't say. */
export const CART_MAX_QUANTITY = 99;

/** The English defaults of a Cart's screen-reader strings. */
export const CART_LABELS = {
  /** Names a line's quantity field. `{title}` is the line's title. */
  quantity: "Quantity: {title}",
  /** Names a line's remove button. `{title}` is the line's title. */
  remove: "Remove {title}",
  /** Read in place of a struck-through price. `{price}` is the old price. */
  compareAt: "Was {price}",
  /** Read in place of the price beside a struck-through one. `{price}` is the price. */
  price: "Now {price}",
} as const;

/**
 * A label with its values in: every `{name}` in `template` that `values` has
 * is replaced, and any other is left as written.
 */
export function formatCartLabel(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

/**
 * How many things are in the cart: the sum of the lines' quantities. A
 * quantity that isn't a positive number counts for nothing.
 */
export function cartLineCount(lines: readonly Pick<BlockCartLineData, "quantity">[]): number {
  let count = 0;
  for (const line of lines) {
    if (Number.isFinite(line.quantity) && line.quantity > 0) count += Math.floor(line.quantity);
  }
  return count;
}

/** The most a line's quantity may be: its `maxQuantity`, or 99, and never below 1. */
export function cartLineMax(line: Pick<BlockCartLineData, "maxQuantity">): number {
  const max = line.maxQuantity;
  if (max == null || !Number.isFinite(max)) return CART_MAX_QUANTITY;
  return Math.max(1, Math.floor(max));
}

/**
 * The quantity a field's value stands for, or `null` when it is not one to
 * report: empty, not a whole number, below 1 or above `max`. Zero is not a
 * removal, which has its own button.
 */
export function cartQuantity(value: number | null | undefined, max: number): number | null {
  if (value == null || !Number.isInteger(value)) return null;
  return value >= 1 && value <= max ? value : null;
}

/**
 * Where focus goes once the line `removedId` is gone: the id of the line after
 * it, or of the line before it when it was the last, or `null` when it was the
 * only one, which sends focus to the empty state. `lines` is the list as it
 * was before the removal.
 */
export function nextCartFocus(
  lines: readonly Pick<BlockCartLineData, "id">[],
  removedId: string,
): string | null {
  const index = lines.findIndex((line) => line.id === removedId);
  if (index === -1) return lines[0]?.id ?? null;
  return lines[index + 1]?.id ?? lines[index - 1]?.id ?? null;
}

/**
 * What a screen reader hears for a reduced price, in place of two bare
 * numbers: the old price's words and the price's. `null` when nothing is
 * struck through, and the amount is read as it is.
 */
export function cartPriceLabels(
  price: Pick<BlockProductPriceData, "amount" | "compareAt">,
  labels: { compareAtLabel?: string; priceLabel?: string } = {},
): { compareAt: string; amount: string } | null {
  if (price.compareAt == null || price.compareAt === "") return null;
  return {
    compareAt: formatCartLabel(labels.compareAtLabel ?? CART_LABELS.compareAt, {
      price: price.compareAt,
    }),
    amount: formatCartLabel(labels.priceLabel ?? CART_LABELS.price, { price: price.amount }),
  };
}

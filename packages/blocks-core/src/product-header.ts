/**
 * ProductHeader: the top of a product's page, a gallery beside its title,
 * price, options, quantity and the button that adds it to a cart.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter,
 * so a selection defaults, a quantity clamps and a label reads the same in all
 * four frameworks. The markup each adapter renders is written out at the top
 * of `styles/product-header.css`.
 *
 * Money is text here as everywhere in the commerce blocks: nothing in this
 * file reads, formats or adds a price.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockImageData } from "./content.js";
import type {
  BlockProductHeaderMediaPosition,
  BlockProductOptionData,
  BlockProductOptionValueData,
  BlockProductSelectionData,
} from "./commerce.js";

/**
 * A ProductHeader's root, on top of the section classes: which side its
 * gallery takes from the `md` breakpoint.
 */
export const blockProductHeaderStyles = cva("block-product-header", {
  variants: {
    mediaPosition: {
      start: "block-product-header--media-start",
      end: "block-product-header--media-end",
    } satisfies Record<BlockProductHeaderMediaPosition, string>,
  },
  defaultVariants: { mediaPosition: "start" },
});

export type BlockProductHeaderVariants = VariantProps<typeof blockProductHeaderStyles>;

/** The most a quantity field takes when the block is given no `maxQuantity`. */
export const PRODUCT_MAX_QUANTITY = 99;

/** How an option's values are drawn: `type`, or labelled buttons when it has none. */
export function productOptionType(
  option: Pick<BlockProductOptionData, "type">,
): NonNullable<BlockProductOptionData["type"]> {
  return option.type ?? "button";
}

const valueOf = (
  option: BlockProductOptionData,
  value: string | undefined,
): BlockProductOptionValueData | undefined =>
  value === undefined ? undefined : option.values.find((entry) => entry.value === value);

/**
 * The selection a ProductHeader starts from, and the one it shows: for each
 * option, `given`'s value when the option lists it, else the option's first
 * value that isn't disabled. An option whose every value is disabled, or that
 * has none, is left out, so nothing unavailable is ever chosen for the buyer.
 * A key in `given` that is no option's name is dropped.
 */
export function defaultProductSelection(
  options: readonly BlockProductOptionData[] | undefined,
  given?: BlockProductSelectionData | null,
): BlockProductSelectionData {
  const selection: BlockProductSelectionData = {};
  for (const option of options ?? []) {
    const chosen =
      valueOf(option, given?.[option.name]) ?? option.values.find((entry) => !entry.disabled);
    if (chosen) selection[option.name] = chosen.value;
  }
  return selection;
}

/**
 * A quantity as the field holds it: a whole number from 1 to `max`. Anything
 * that isn't a number (an emptied field) is 1, a fraction is rounded down, and
 * a `max` below 1 is 1.
 */
export function clampQuantity(quantity: unknown, max: number = PRODUCT_MAX_QUANTITY): number {
  const top = Number.isFinite(max) ? Math.max(Math.trunc(max), 1) : PRODUCT_MAX_QUANTITY;
  if (typeof quantity !== "number" || !Number.isFinite(quantity)) return 1;
  return Math.min(Math.max(Math.trunc(quantity), 1), top);
}

/**
 * A selection in words, as a cart line shows it: each chosen value's label in
 * the options' order, joined by `separator` ("Large, Moss"). An option with
 * nothing chosen, or a value it doesn't list, is skipped.
 */
export function productSelectionLabel(
  options: readonly BlockProductOptionData[] | undefined,
  selection: BlockProductSelectionData | null | undefined,
  separator = ", ",
): string {
  return (options ?? [])
    .map((option) => valueOf(option, selection?.[option.name])?.label)
    .filter((label): label is string => label != null)
    .join(separator);
}

/** The label of the value an option has chosen, or `undefined` when it has none. */
export function productOptionValueLabel(
  option: BlockProductOptionData,
  selection: BlockProductSelectionData | null | undefined,
): string | undefined {
  return valueOf(option, selection?.[option.name])?.label;
}

/** A gallery image's key, and its slide's id in the carousel: its `src` and its position. */
export function productImageKey(image: Pick<BlockImageData, "src">, index: number): string {
  return `${index}:${image.src}`;
}

/**
 * A thumbnail button's name: every `{index}` (from 1) and `{count}` in
 * `template` replaced.
 */
export function productImageLabel(template: string, index: number, count: number): string {
  return template
    .split("{index}")
    .join(String(index + 1))
    .split("{count}")
    .join(String(count));
}

/* ── Shared with ProductCard ──────────────────────────────────────────────────
 *
 * The four helpers below are the price and rating presentation ProductCard
 * has too. They carry ProductHeader's name so the two files can be written
 * apart; one shared module should replace both sets.
 */

/** The scale a rating is out of: `max`, or 5. A whole number, none at the least. */
export function productHeaderRatingMax(max?: number): number {
  return Math.max(Math.trunc(max ?? 5) || 0, 0);
}

/**
 * The stars a rating fills: rounded to the nearest half and held between none
 * and `max`, so 4.6 fills four and a half. Reviews' `reviewStars`, by the
 * same arithmetic.
 */
export function productHeaderStars(value: number, max?: number): number {
  const halves = Math.round((Number.isFinite(value) ? value : 0) * 2) / 2;
  return Math.min(Math.max(halves, 0), productHeaderRatingMax(max));
}

/**
 * A rating in words: every `{value}` and `{max}` in `template` replaced. The
 * value goes in as it is given, so 4.6 reads "4.6", not the 4.5 its stars show.
 */
export function productHeaderRatingLabel(
  template: string,
  value: number | string,
  max?: number,
): string {
  return template
    .split("{value}")
    .join(String(value))
    .split("{max}")
    .join(String(productHeaderRatingMax(max)));
}

/** How many reviews, in words: every `{count}` in `template` replaced. */
export function productHeaderReviewsLabel(template: string, count: number): string {
  return template.split("{count}").join(String(count));
}

/**
 * A price in words, for the two a reduced price shows ("Was £30.00", "Now
 * £24.00"): every `{price}` in `template` replaced by the formatted amount.
 */
export function productHeaderPriceLabel(template: string, price: string): string {
  return template.split("{price}").join(price);
}

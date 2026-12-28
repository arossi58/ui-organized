/**
 * ProductHeader: the top of a product's page, a gallery beside its title,
 * price, options, quantity and the button that adds it to a cart.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter,
 * so a selection defaults, a quantity clamps and a label reads the same in all
 * four frameworks. Its price and its rating are the commerce blocks' shared
 * ones (`product.ts`). The markup each adapter renders is written out at the
 * top of `styles/product-header.css`.
 *
 * Money is text here as everywhere in the commerce blocks: nothing in this
 * file reads, formats or adds a price.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockImageData } from "./content.js";
import type { BlockFocusElement } from "./focus.js";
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

/**
 * Where focus goes when one of the gallery's arrows is disabled under it
 * (`blockFocusFallback`): the other arrow. Next disables itself on the last
 * picture and Previous on the first, each while it has focus, and the other
 * is then the one that does something. `null` for any other control.
 */
export function productHeaderFocusFallback(lost: BlockFocusElement): BlockFocusElement | null {
  const other = lost.matches('[data-part="next-trigger"]')
    ? "prev-trigger"
    : lost.matches('[data-part="prev-trigger"]')
      ? "next-trigger"
      : null;
  const carousel = lost.closest(".block-product-header__carousel") as BlockFocusElement | null;
  if (other == null || carousel == null) return null;
  return (carousel.querySelectorAll(`[data-part="${other}"]`)[0] as BlockFocusElement) ?? null;
}

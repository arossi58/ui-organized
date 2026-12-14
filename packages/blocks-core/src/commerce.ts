/**
 * Wave 4's commerce blocks (ProductCard, ProductGrid, ProductHeader,
 * CategoryFilters, Cart and Checkout): their variants, and the data their
 * lists are made of, with every text field a `string`.
 *
 * The same convention as `data.ts`, `showcase.ts`, `forms.ts` and
 * `content.ts`: each adapter re-exports these shapes and extends them with its
 * own slot fields and its own way to render a link (BLOCKS.md, "Ports").
 *
 * **Money is text.** A block never formats, adds or converts a price: every
 * amount arrives as the string to show ("£24.00"), from the caller's own
 * formatter and currency. The one number a block works with is a quantity.
 * Blocks hold no cart, take no payment and never draw a card field.
 */

import type { BlockImageData } from "./content.js";
import type { BlockContactFieldData, BlockContactMessagesData } from "./forms.js";

// ── Shared ──────────────────────────────────────────────────────────────────

/**
 * A product's price as it is shown. Not `BlockPriceData`, which is Pricing's
 * shape (`data.ts`).
 */
export interface BlockProductPriceData {
  /** What the buyer pays, formatted, such as "£24.00". */
  amount: string;
  /** The price it was before a reduction, formatted. Drawn struck through. */
  compareAt?: string;
  /** A short note after the price, such as "per month" or "from". */
  note?: string;
}

/** A product's rating, drawn as read-only stars. */
export interface BlockProductRatingData {
  /** The average, from 0 to `max`. Shown to the nearest half star. */
  value: number;
  /** How many reviews it is the average of. */
  count?: number;
  /** The scale's top. Defaults to 5. */
  max?: number;
}

/** A short label on a product, such as "New" or "Sale". */
export interface BlockProductBadgeData {
  label: string;
  /** The Tag's colour. Defaults to `neutral`. */
  variant?: "neutral" | "brand" | "success" | "caution" | "error";
}

/** A product as a card or a row shows it. Its title is the link to it. */
export interface BlockProductData {
  /** A stable key, and what the block's callbacks name the product by. */
  id: string;
  title: string;
  /** Where the product's page lives. Without it, the card is not a link. */
  href?: string;
  /** A line under the title, such as the variant or the category. */
  description?: string;
  image?: BlockImageData;
  price: BlockProductPriceData;
  rating?: BlockProductRatingData;
  badges?: BlockProductBadgeData[];
  /** A line about availability, such as "Only 3 left" or "Back in May". */
  stock?: string;
  /** Out of stock: the add button is disabled and says the block's `unavailableLabel`. */
  unavailable?: boolean;
}

// ── ProductCard ─────────────────────────────────────────────────────────────

/** How a ProductCard lays itself out: image over text (`stacked`) or image beside text (`row`). */
export type BlockProductCardLayout = "stacked" | "row";

// ── ProductGrid ─────────────────────────────────────────────────────────────

/** How a ProductGrid lays out its products: cards in a grid (`grid`) or a row each (`list`). */
export type BlockProductGridVariant = "grid" | "list";

/** The columns a ProductGrid shows at its widest. */
export type BlockProductGridColumns = 2 | 3 | 4;

/** One way to order a ProductGrid, as an option of its sort Select. The caller does the sorting. */
export interface BlockSortOptionData {
  value: string;
  label: string;
}

// ── ProductHeader ───────────────────────────────────────────────────────────

/** Where a ProductHeader puts its gallery from the `md` breakpoint. */
export type BlockProductHeaderMediaPosition = "start" | "end";

/** One value of a product option, such as "Large" or "Moss". */
export interface BlockProductOptionValueData {
  value: string;
  label: string;
  /** Not available in this combination: shown, but it can't be chosen. */
  disabled?: boolean;
  /** A CSS colour. Draws the value as a swatch named by its label. `swatch` options only. */
  color?: string;
}

/** One thing the buyer chooses about a product, such as its size. */
export interface BlockProductOptionData {
  /** The key the choice is stored under in the block's `selection`. */
  name: string;
  /** The group's visible label, such as "Size". */
  label: string;
  /** How the values are drawn: labelled buttons (`button`), colour swatches (`swatch`) or a Select (`select`). Defaults to `button`. */
  type?: "button" | "swatch" | "select";
  values: BlockProductOptionValueData[];
}

/** What the buyer has chosen: each option's name against the chosen value. */
export type BlockProductSelectionData = Record<string, string>;

/** What a ProductHeader hands the caller when the buyer adds to the cart. */
export interface BlockAddToCartData {
  selection: BlockProductSelectionData;
  quantity: number;
}

// ── CategoryFilters ─────────────────────────────────────────────────────────

/** One choice in a filter group, such as "Herbs". */
export interface BlockFilterOptionData {
  value: string;
  label: string;
  /** How many products it matches, shown after the label. */
  count?: number;
  disabled?: boolean;
}

/** A group of choices where any number may be ticked, such as categories. */
export interface BlockFilterChoiceGroupData {
  type: "checkbox";
  /** The key its chosen values are stored under. */
  id: string;
  label: string;
  options: BlockFilterOptionData[];
}

/** A group where one choice is made, such as a minimum rating. */
export interface BlockFilterSingleGroupData {
  type: "radio";
  id: string;
  label: string;
  options: BlockFilterOptionData[];
}

/** A group that is a range between two numbers, such as price. */
export interface BlockFilterRangeGroupData {
  type: "range";
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  /** Text around each end's number, with `{value}` for the number: "£{value}". Defaults to "{value}". */
  valueLabel?: string;
}

/** One group of a CategoryFilters block. */
export type BlockFilterGroupData =
  | BlockFilterChoiceGroupData
  | BlockFilterSingleGroupData
  | BlockFilterRangeGroupData;

/**
 * What is chosen, by group id: the ticked values of a `checkbox` group, the
 * one value of a `radio` group in a one-item list, or a `range` group's two
 * ends as `[low, high]`. A group with nothing chosen is absent.
 */
export type BlockFiltersValueData = Record<string, string[] | [number, number]>;

/** One chosen filter as a removable chip: its group, its value, and the text to show. */
export interface BlockActiveFilterData {
  group: string;
  /** The chosen value, or "range" for a range group. */
  value: string;
  label: string;
}

/**
 * How CategoryFilters shows itself: always in place (`inline`), or in place
 * where there is room and behind a button that opens a Sheet where there
 * isn't (`responsive`).
 */
export type BlockCategoryFiltersVariant = "inline" | "responsive";

// ── Cart ────────────────────────────────────────────────────────────────────

/** How a Cart shows itself: in a Sheet from the edge (`drawer`) or as a section of a page (`page`). */
export type BlockCartVariant = "drawer" | "page";

/** One line of a cart. */
export interface BlockCartLineData {
  /** A stable key, and what the block's callbacks name the line by. */
  id: string;
  title: string;
  /** Where the product's page lives. */
  href?: string;
  /** What was chosen, such as "Large, Moss". */
  description?: string;
  image?: BlockImageData;
  /** One unit's price, formatted. */
  price: BlockProductPriceData;
  quantity: number;
  /** The most the buyer may set. Defaults to 99. */
  maxQuantity?: number;
  /** The line's total, formatted. Shown instead of the unit price where the layout has one column for money. */
  total?: string;
  /** A note under the line, such as "Ships in 3 days". */
  note?: string;
}

/** One row of an order's sums: a label and a formatted amount. */
export interface BlockSummaryRowData {
  label: string;
  /** Formatted, such as "£6.95" or "Free". */
  value: string;
  /** A quieter line under the label, such as "Standard, 3 to 5 days". */
  detail?: string;
}

/** An order's sums: its rows, then the total. */
export interface BlockOrderSummaryData {
  /** Subtotal, shipping, tax, a discount: in the order they are read. */
  rows?: BlockSummaryRowData[];
  /** The last row, drawn heavier. */
  total: BlockSummaryRowData;
}

// ── Checkout ────────────────────────────────────────────────────────────────

/** How a Checkout arranges itself: the form beside the summary (`split`) or over it (`stacked`). */
export type BlockCheckoutLayout = "split" | "stacked";

/** One delivery or payment choice in a Checkout, drawn as a radio card. */
export interface BlockCheckoutChoiceData {
  value: string;
  label: string;
  description?: string;
  /** Formatted, at the card's end, such as "£6.95" or "Free". */
  price?: string;
  disabled?: boolean;
}

/** One line of the order a Checkout summarises. A cart line without its controls. */
export type BlockCheckoutLineData = Omit<BlockCartLineData, "maxQuantity">;

/** Where a Checkout's request is. `error` shows the block's error message. */
export type BlockCheckoutStatus = "idle" | "submitting" | "error";

/**
 * One group of a Checkout's form, as data: a `<fieldset>` named by its title.
 * It holds `fields` (Contact's), or `choices` under a `name` (radio cards), or
 * neither, when an adapter fills it from a slot. Each adapter widens the text
 * and adds that slot.
 */
export interface BlockCheckoutSectionData {
  /** A stable key, and what the adapters' per-section slot is matched by. */
  id: string;
  /** The group's `<legend>`. */
  title: string;
  /** A line under the title. */
  description?: string;
  /** The group's fields, drawn and checked as Contact's are. */
  fields?: BlockContactFieldData[];
  /** The group's choices, drawn as radio cards. Needs `name`. */
  choices?: BlockCheckoutChoiceData[];
  /** The key the chosen choice's value is stored under. */
  name?: string;
  /** Whether one of the `choices` must be chosen before the form submits. */
  required?: boolean;
}

/** The messages a Checkout shows under a control it won't submit: Contact's, and one for choices. */
export interface BlockCheckoutMessagesData extends BlockContactMessagesData {
  /** Under a required group of choices with none chosen. Defaults to "Choose an option." */
  choice?: string;
}

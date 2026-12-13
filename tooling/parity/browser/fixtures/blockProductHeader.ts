/**
 * The cases ProductHeader is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package.
 *
 * Slot content follows blockMarketing.ts's "Slot content" rules exactly:
 * `props.slots` maps a slot name to text, a present slot renders as
 * `<div class="parity-slot" data-slot="<name>">text</div>`, and an absent one
 * passes nothing. ProductHeader has three slots: `actions` (beside the add
 * button), `details` (under the buy box) and `children` (under both columns).
 *
 * Every other piece of text is a string, as in blocks-core's commerce types:
 * React's widening of `title`, `eyebrow`, `description`, `addLabel` and
 * `unavailableLabel` to a node is React's own. Callbacks are not in these
 * cases; the block keeps its own selection and quantity without them, and
 * that is what the scenarios drive. `as` is not a case either: the root is
 * Section's, whose cases cover it.
 *
 * The pictures are tiny inline SVGs, so nothing is fetched, and each has a
 * `width` and `height`, so its box is the same whether or not it has decoded
 * when a framework is captured. Two or more pictures are the library
 * Carousel, whose `data-inview` is measured after the mount: the browser
 * scenarios for those cases wait for it.
 */
import type {
  BlockImageData,
  BlockPadding,
  BlockProductBadgeData,
  BlockProductHeaderMediaPosition,
  BlockProductOptionData,
  BlockProductRatingData,
  BlockProductSelectionData,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions` (beside the add button), `details` (under the buy box), `children` (under both columns). */
export type ProductHeaderCaseProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  images?: BlockImageData[];
  galleryLabel?: string;
  imageLabel?: string;
  mediaPosition?: BlockProductHeaderMediaPosition;
  price: { amount: string; compareAt?: string; note?: string };
  rating?: BlockProductRatingData;
  ratingHref?: string;
  badges?: BlockProductBadgeData[];
  stock?: string;
  unavailable?: boolean;
  unavailableLabel?: string;
  options?: BlockProductOptionData[];
  selection?: BlockProductSelectionData;
  defaultSelection?: BlockProductSelectionData;
  quantity?: number;
  defaultQuantity?: number;
  maxQuantity?: number;
  showQuantity?: boolean;
  quantityLabel?: string;
  addLabel: string;
  adding?: boolean;
  ratingLabel?: string;
  reviewsLabel?: string;
  compareAtLabel?: string;
  priceLabel?: string;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** A flat square of one colour as a data URI. */
const picture = (fill: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23${fill}'/%3E%3C/svg%3E`;

const image = (fill: string, alt: string): BlockImageData => ({
  src: picture(fill),
  alt,
  width: 400,
  height: 400,
});

/** Four pictures, so the gallery is a carousel with four thumbnails. */
export const PRODUCT_HEADER_IMAGES: BlockImageData[] = [
  image("dce8d4", "The planter from the front"),
  image("f2d7c6", "The planter from the side"),
  image("cfe1ee", "The planter from above"),
  image("efe1c4", "The planter on a shelf"),
];

/** Labelled buttons, the default kind. The last can't be chosen. */
export const PRODUCT_HEADER_SIZE: BlockProductOptionData = {
  name: "size",
  label: "Size",
  values: [
    { value: "s", label: "Small" },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
    { value: "xl", label: "Extra large", disabled: true },
  ],
};

/** Swatches. The first can't be chosen, so the default selection is the second. */
export const PRODUCT_HEADER_GLAZE: BlockProductOptionData = {
  name: "glaze",
  label: "Glaze",
  type: "swatch",
  values: [
    { value: "sand", label: "Sand", color: "#d9c7a3", disabled: true },
    { value: "moss", label: "Moss", color: "#5d7f58" },
    { value: "clay", label: "Clay", color: "#b5623c" },
    { value: "slate", label: "Slate", color: "#4f5d6b" },
  ],
};

/** A Select. */
export const PRODUCT_HEADER_SAUCER: BlockProductOptionData = {
  name: "saucer",
  label: "Saucer",
  type: "select",
  values: [
    { value: "none", label: "No saucer" },
    { value: "matching", label: "Matching saucer" },
    { value: "cork", label: "Cork mat", disabled: true },
  ],
};

const BUY = { quantityLabel: "Quantity", addLabel: "Add to order" };

const FULL: ProductHeaderCaseProps = {
  ...BUY,
  eyebrow: "Planters",
  title: "Ridge planter",
  description: "Stoneware with a drainage hole and a matching saucer.",
  images: PRODUCT_HEADER_IMAGES,
  price: { amount: "$32.00" },
  rating: { value: 4.6, count: 128 },
  ratingHref: "#reviews",
  badges: [{ label: "New", variant: "brand" }, { label: "Handmade" }],
  stock: "In stock",
  options: [PRODUCT_HEADER_SIZE, PRODUCT_HEADER_GLAZE],
};

export const PRODUCT_HEADER_CASES: BlockCase<ProductHeaderCaseProps>[] = [
  // The carousel and its thumbnails, a linked rating, badges, a stock line and
  // two options: the first size, and the first glaze that can be chosen.
  { name: "default", props: FULL },
  // A title, a price and the buy box. No gallery, so no media column.
  { name: "bare", props: { ...BUY, title: "Gift card", price: { amount: "$50.00" } } },
  // Both prices in words, the old one struck through, and a note after them.
  // The gallery is still first in the DOM; `media-end` is a class.
  {
    name: "compareAt, price note, mediaPosition/end",
    props: {
      ...BUY,
      title: "Ridge planter",
      images: PRODUCT_HEADER_IMAGES.slice(0, 3),
      mediaPosition: "end",
      price: { amount: "$24.00", compareAt: "$32.00", note: "until Sunday" },
      options: [PRODUCT_HEADER_SIZE],
    },
  },
  // One picture is an <img> alone: no carousel and no thumbnails.
  {
    name: "one image",
    props: {
      ...BUY,
      title: "Ridge planter",
      images: PRODUCT_HEADER_IMAGES.slice(0, 1),
      price: { amount: "$32.00" },
    },
  },
  // Everything in the buy box is disabled, the button says why, and `adding`
  // is ignored. `actions` stays as the caller wrote it.
  {
    name: "unavailable, adding",
    props: {
      ...FULL,
      images: PRODUCT_HEADER_IMAGES.slice(0, 1),
      stock: "Back in May",
      unavailable: true,
      unavailableLabel: "Sold out",
      adding: true,
      slots: { actions: "Tell me when it is back" },
    },
  },
  // The add button is loading.
  {
    name: "adding",
    props: { ...BUY, title: "Gift card", price: { amount: "$50.00" }, adding: true },
  },
  // All three kinds of option, with a selection to start from. A value the
  // caller names is kept even when it can't be chosen ("xl"), and "flat" is
  // no option, so it is dropped.
  {
    name: "option kinds, defaultSelection",
    props: {
      ...BUY,
      title: "Ridge planter",
      price: { amount: "$32.00" },
      options: [PRODUCT_HEADER_SIZE, PRODUCT_HEADER_GLAZE, PRODUCT_HEADER_SAUCER],
      defaultSelection: { size: "xl", glaze: "clay", saucer: "matching", flat: "yes" },
    },
  },
  // The caller's selection and quantity, which nothing in the block changes.
  {
    name: "selection, quantity",
    props: {
      ...BUY,
      title: "Ridge planter",
      price: { amount: "$44.00" },
      options: [PRODUCT_HEADER_SIZE, PRODUCT_HEADER_GLAZE],
      selection: { size: "l", glaze: "slate" },
      quantity: 2,
    },
  },
  // The field starts at 3 and stops there: its increment button is disabled.
  {
    name: "defaultQuantity, maxQuantity",
    props: {
      ...BUY,
      title: "Ridge planter",
      price: { amount: "$32.00" },
      defaultQuantity: 3,
      maxQuantity: 3,
    },
  },
  // No quantity field, and so no `quantityLabel`.
  {
    name: "showQuantity/false, headingLevel/2",
    props: {
      title: "Gift card",
      headingLevel: 2,
      price: { amount: "$50.00" },
      showQuantity: false,
      addLabel: "Add to order",
    },
  },
  // A rating that is not a link, out of ten, and every `*Label` in other words.
  {
    name: "rating without a link, labels",
    props: {
      ...BUY,
      title: "Ridge planter",
      images: PRODUCT_HEADER_IMAGES.slice(0, 2),
      galleryLabel: "Pictures of the planter",
      imageLabel: "Picture {index} of {count}",
      price: { amount: "$24.00", compareAt: "$32.00" },
      rating: { value: 9, count: 12, max: 10 },
      ratingLabel: "Rated {value} of {max}",
      reviewsLabel: "{count} reviews",
      compareAtLabel: "Before: {price}",
      priceLabel: "Today: {price}",
    },
  },
  // A rating with no count has no count and no words for one.
  {
    name: "rating without a count",
    props: { ...BUY, title: "Ridge planter", price: { amount: "$32.00" }, rating: { value: 4 } },
  },
  {
    name: "slots",
    props: {
      ...BUY,
      title: "Ridge planter",
      images: PRODUCT_HEADER_IMAGES.slice(0, 1),
      price: { amount: "$32.00" },
      slots: {
        actions: "Save for later",
        details: "Care and delivery",
        children: "More about this planter",
      },
    },
  },
  // Named by the caller, so the title's id is not used for the name.
  {
    name: "aria-label",
    props: {
      ...BUY,
      "aria-label": "Buy the Ridge planter",
      title: "Ridge planter",
      price: { amount: "$32.00" },
    },
  },
  {
    name: "tone/inverse, padding/sm, width/md",
    props: { ...FULL, tone: "inverse", padding: "sm", width: "md" },
  },
];

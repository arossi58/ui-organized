/**
 * The cases ProductCard is compared in, shared by the SSR spec
 * (`src/cases/ProductCard.tsx`) and the browser scenarios. Playwright loads
 * the scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package. ProductGrid's cases
 * (`blockProductGrid.ts`) are built from the products here.
 *
 * Text is passed as strings, and a product's link as its `href`. A router link
 * (React's `render` and `renderLink`) and an `onClick` are not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it. `as` stands for React's `render`, as in `blockLayout.ts`. A card is not
 * a section, so it has no tone, padding or width.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ProductCard has one:
 *    `actions` (beside the add button).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - ProductCard has no per-item rich field: a product's title and
 *    description are text, and its image is a URL.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The root is an `<article>` with `blockProductCardStyles`: `linked` when the
 * product has an `href`, `media` when it has an image. Inside it:
 *
 *  - a library Card with `padding="none"`;
 *  - each badge a Tag, `sm` and solid, in the badge's `variant` (`neutral`
 *    without one);
 *  - the title a heading with an id of the framework's own, holding the
 *    block's link Button (`link-neutral`, class `block-product-card__link`)
 *    when the product has an `href`;
 *  - the rating and the price the commerce blocks' shared ones (blocks-core's
 *    `product.ts`, markup at the top of `styles/product.css`), the rating
 *    `sm` and the price `md`: the stars a read-only RatingGroup (`allowHalf`,
 *    `sm`, `count` from `productRatingMax`, `value` from `productRatingStars`)
 *    in an `aria-hidden`, `inert` span, with the words from
 *    `productRatingLabel` and `productReviewsLabel` beside it;
 *  - the price's hidden words from `productPriceLabelParts`, drawn only
 *    when `productPriceReduced`, and an empty part draws no span;
 *  - the add button a library Button, `sm`, with `aria-describedby` naming
 *    the title's id: primary, and `loading` while `adding`; or `secondary` and
 *    `disabled` for an `unavailable` product, saying `unavailableLabel` (or
 *    `addLabel` without one), and never loading.
 *
 * The pictures here are flat data URIs, so no image is fetched.
 */
import type {
  BlockGalleryAspectRatio,
  BlockImageData,
  BlockProductCardLayout,
  BlockProductData,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`. */
export type ProductCardCaseProps = {
  product: BlockProductData;
  layout?: BlockProductCardLayout;
  aspectRatio?: BlockGalleryAspectRatio;
  headingLevel?: HeadingLevel;
  addLabel?: string;
  unavailableLabel?: string;
  adding?: boolean;
  ratingLabel?: string;
  reviewsLabel?: string;
  compareAtLabel?: string;
  priceLabel?: string;
  /** React's `render`: the host element's tag. */
  as?: string;
  class?: string;
  slots?: ParitySlots;
};

/** A flat square picture of one colour, as a data URI. */
const picture = (fill: string, alt = ""): BlockImageData => ({
  src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 1200'%3E%3Crect width='1200' height='1200' fill='%23${fill}'/%3E%3C/svg%3E`,
  alt,
  width: 1200,
  height: 1200,
});

/** Linked, with every field: a reduced price with a note, a rating with a count, two badges. */
export const PRODUCT_LAMP: BlockProductData = {
  id: "desk-lamp",
  title: "Arc desk lamp",
  href: "#desk-lamp",
  description: "Lighting",
  image: picture("f3d9c6"),
  price: { amount: "$84.00", compareAt: "$105.00", note: "each" },
  rating: { value: 4.6, count: 128 },
  badges: [{ label: "Sale", variant: "error" }, { label: "Last few" }],
  stock: "Only 3 left",
};

/** A plain price, an image with alt text, a whole rating with no count, one badge. */
export const PRODUCT_NOTEBOOK: BlockProductData = {
  id: "notebook",
  title: "Dot grid notebook",
  href: "#notebook",
  image: picture("dde8d5", "A notebook open on a desk"),
  price: { amount: "$16.00" },
  rating: { value: 5 },
  badges: [{ label: "New", variant: "brand" }],
};

/** Out of stock, with a stock line. */
export const PRODUCT_THROW: BlockProductData = {
  id: "throw",
  title: "Wool throw",
  href: "#throw",
  description: "Textiles",
  image: picture("cdc7e8"),
  price: { amount: "$120.00" },
  rating: { value: 4.8, count: 203 },
  stock: "Back in May",
  unavailable: true,
};

/** A title and a price, and nothing else: no link, no image. */
export const PRODUCT_BARE: BlockProductData = {
  id: "refill",
  title: "Candle refill",
  price: { amount: "$12.00" },
};

/** No image and no link, with badges that lead the text, and a rating out of ten. */
export const PRODUCT_GIFT: BlockProductData = {
  id: "gift-card",
  title: "Gift card",
  description: "Sent by email",
  price: { amount: "$25.00", note: "and up" },
  rating: { value: 7.26, count: 0, max: 10 },
  badges: [
    { label: "Digital", variant: "success" },
    { label: "Instant", variant: "caution" },
  ],
};

const ADD = { addLabel: "Add to cart", unavailableLabel: "Sold out" };

export const PRODUCT_CARD_CASES: BlockCase<ProductCardCaseProps>[] = [
  { name: "default", props: { product: PRODUCT_LAMP } },
  { name: "add button", props: { product: PRODUCT_LAMP, ...ADD } },
  { name: "layout/row", props: { layout: "row", product: PRODUCT_LAMP, ...ADD } },
  { name: "aspectRatio/landscape", props: { aspectRatio: "landscape", product: PRODUCT_NOTEBOOK } },
  {
    name: "aspectRatio/portrait, layout/row",
    props: { aspectRatio: "portrait", layout: "row", product: PRODUCT_NOTEBOOK },
  },
  { name: "plain price, whole rating", props: { product: PRODUCT_NOTEBOOK, ...ADD } },
  { name: "unavailable", props: { product: PRODUCT_THROW, ...ADD } },
  // Without its own label, the disabled button keeps the add label.
  {
    name: "unavailable, no unavailableLabel",
    props: { product: PRODUCT_THROW, addLabel: "Add to cart" },
  },
  // Unavailable wins over adding: disabled, and never pending.
  { name: "unavailable, adding", props: { product: PRODUCT_THROW, ...ADD, adding: true } },
  { name: "adding", props: { product: PRODUCT_LAMP, ...ADD, adding: true } },
  { name: "bare", props: { product: PRODUCT_BARE } },
  { name: "bare, add button", props: { product: PRODUCT_BARE, ...ADD } },
  { name: "no image, badges, rating of ten", props: { product: PRODUCT_GIFT, ...ADD } },
  { name: "actions", props: { product: PRODUCT_LAMP, ...ADD, slots: { actions: "Save" } } },
  // The actions row without an add button.
  { name: "actions, no add button", props: { product: PRODUCT_BARE, slots: { actions: "Save" } } },
  { name: "headingLevel/2", props: { headingLevel: 2, product: PRODUCT_LAMP } },
  {
    name: "labels",
    props: {
      product: PRODUCT_LAMP,
      ratingLabel: "{value} of {max}",
      reviewsLabel: "{count} reviews",
      // Words after the amount, and on both sides of it.
      priceLabel: "{price} now",
      compareAtLabel: "down from {price}, reduced",
    },
  },
  // A template with no words draws no hidden span.
  {
    name: "labels, empty",
    props: { product: PRODUCT_LAMP, priceLabel: "{price}", compareAtLabel: "{price}" },
  },
  { name: "as/li, class", props: { as: "li", class: "mine", product: PRODUCT_NOTEBOOK } },
];

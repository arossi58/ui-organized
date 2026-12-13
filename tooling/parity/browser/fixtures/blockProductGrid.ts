/**
 * The cases ProductGrid is compared in, shared by the SSR spec
 * (`src/cases/ProductGrid.tsx`) and the browser scenarios. Playwright loads
 * the scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package (the products come
 * from `blockProductCard.ts`, which follows the same rule).
 *
 * Text is passed as strings, and a product's link as its `href`. A router link
 * (React's `render` and `renderLink`) and an `onClick` are not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it. A block has one tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ProductGrid has four:
 *    `actions` (beside the heading), `toolbar` (in the toolbar, before the
 *    sort), `noProducts` (in place of an empty list) and `footer` (under the
 *    list).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - ProductGrid has one per-item rich field, React's `productActions`: a
 *    product here carries it as the string `actions`, and it renders as
 *    `<div class="parity-slot" data-slot="item-actions">text</div>` beside
 *    that product's add button. A product without the field gets nothing for
 *    it, so its card has no `block-product-card__extra`. The field is the
 *    fixture's to read: the block is given the product without it.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Each product is a ProductCard in a `<li>`: `productGridCardLayout` for its
 * layout, `productGridCardLevel` for its title's level, the block's
 * `aspectRatio`, add button props and `*Label`s handed on, and `adding` for
 * the one product whose id is `addingId`. A `grid`'s list takes
 * `blockGridStyles` with `productGridColumns` and the `md` gap; a `list`'s
 * takes neither. The sort is a library Select, `sm`, labelled by `sort.label`,
 * with `sortValue` as its value and `defaultSortValue` as its default. The
 * count is a `<p>` holding `countLabel` from the first render, with
 * `role="status"` only when `announceCount` is set.
 */
import type {
  BlockGalleryAspectRatio,
  BlockPadding,
  BlockProductData,
  BlockProductGridColumns,
  BlockProductGridVariant,
  BlockSortOptionData,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";
import {
  PRODUCT_BARE,
  PRODUCT_GIFT,
  PRODUCT_LAMP,
  PRODUCT_NOTEBOOK,
  PRODUCT_THROW,
} from "./blockProductCard.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A product, and the text of its `item-actions` slot when it has one. */
export type ParityProduct = BlockProductData & { actions?: string };

/** Slots: `actions`, `toolbar`, `noProducts`, `footer`; per product, `item-actions`. */
export type ProductGridCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  products: ParityProduct[];
  variant?: BlockProductGridVariant;
  columns?: BlockProductGridColumns;
  aspectRatio?: BlockGalleryAspectRatio;
  addLabel?: string;
  unavailableLabel?: string;
  addingId?: string;
  sort?: { options: BlockSortOptionData[]; label: string };
  sortValue?: string;
  defaultSortValue?: string;
  countLabel?: string;
  announceCount?: boolean;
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

export const PRODUCTS: ParityProduct[] = [
  PRODUCT_LAMP,
  PRODUCT_NOTEBOOK,
  PRODUCT_THROW,
  PRODUCT_BARE,
  PRODUCT_GIFT,
];

export const PRODUCT_SORT = {
  label: "Sort by",
  options: [
    { value: "featured", label: "Featured" },
    { value: "price-asc", label: "Price, low to high" },
    { value: "rating", label: "Top rated" },
  ],
};

const HEADING = {
  eyebrow: "Shop",
  title: "For the desk",
  description: "Small things for a long day at a desk.",
};

const ADD = { addLabel: "Add to cart", unavailableLabel: "Sold out" };

export const PRODUCT_GRID_CASES: BlockCase<ProductGridCaseProps>[] = [
  { name: "default", props: { ...HEADING, products: PRODUCTS } },
  { name: "add button", props: { ...HEADING, ...ADD, products: PRODUCTS } },
  { name: "variant/list", props: { ...HEADING, ...ADD, variant: "list", products: PRODUCTS } },
  { name: "columns/2", props: { title: "Shop", columns: 2, products: PRODUCTS } },
  { name: "columns/4", props: { title: "Shop", columns: 4, products: PRODUCTS } },
  // A list takes no columns.
  {
    name: "variant/list, columns/4",
    props: { title: "Shop", variant: "list", columns: 4, products: [PRODUCT_LAMP, PRODUCT_BARE] },
  },
  {
    name: "aspectRatio/portrait",
    props: { title: "Shop", aspectRatio: "portrait", products: [PRODUCT_LAMP, PRODUCT_NOTEBOOK] },
  },
  {
    name: "aspectRatio/landscape, variant/list",
    props: {
      title: "Shop",
      aspectRatio: "landscape",
      variant: "list",
      products: [PRODUCT_LAMP, PRODUCT_NOTEBOOK],
    },
  },
  { name: "one product", props: { title: "Shop", ...ADD, products: [PRODUCT_LAMP] } },
  {
    name: "addingId",
    props: { title: "Shop", ...ADD, addingId: "notebook", products: PRODUCTS },
  },
  // The pending product is out of stock: its button stays disabled.
  {
    name: "addingId, unavailable",
    props: { title: "Shop", ...ADD, addingId: "throw", products: [PRODUCT_LAMP, PRODUCT_THROW] },
  },
  // Plain text: no role.
  { name: "countLabel", props: { title: "Shop", countLabel: "5 products", products: PRODUCTS } },
  // The count as a polite live region.
  {
    name: "countLabel, announceCount",
    props: { title: "Shop", countLabel: "5 products", announceCount: true, products: PRODUCTS },
  },
  // Nothing to announce from without a count.
  {
    name: "announceCount, no countLabel",
    props: { title: "Shop", announceCount: true, products: PRODUCTS },
  },
  {
    name: "sort",
    props: { title: "Shop", sort: PRODUCT_SORT, defaultSortValue: "featured", products: PRODUCTS },
  },
  {
    name: "sort, controlled",
    props: { title: "Shop", sort: PRODUCT_SORT, sortValue: "rating", products: PRODUCTS },
  },
  // No value: the Select shows nothing chosen.
  { name: "sort, no value", props: { title: "Shop", sort: PRODUCT_SORT, products: PRODUCTS } },
  {
    name: "toolbar",
    props: { title: "Shop", products: PRODUCTS, slots: { toolbar: "Filters" } },
  },
  {
    name: "countLabel, toolbar, sort",
    props: {
      ...HEADING,
      ...ADD,
      countLabel: "5 products",
      sort: PRODUCT_SORT,
      defaultSortValue: "featured",
      products: PRODUCTS,
      slots: { toolbar: "Filters" },
    },
  },
  {
    name: "product actions",
    props: {
      title: "Shop",
      ...ADD,
      products: [
        { ...PRODUCT_LAMP, actions: "Save lamp" },
        PRODUCT_NOTEBOOK,
        { ...PRODUCT_THROW, actions: "Tell me" },
      ],
    },
  },
  // Per-product actions without an add button.
  {
    name: "product actions, no add button",
    props: { title: "Shop", products: [{ ...PRODUCT_BARE, actions: "Save" }, PRODUCT_GIFT] },
  },
  { name: "actions", props: { ...HEADING, products: PRODUCTS, slots: { actions: "View all" } } },
  {
    name: "footer",
    props: {
      title: "Shop",
      products: [PRODUCT_LAMP, PRODUCT_NOTEBOOK],
      slots: { footer: "Load more" },
    },
  },
  {
    name: "no products",
    props: {
      title: "Shop",
      countLabel: "0 products",
      sort: PRODUCT_SORT,
      defaultSortValue: "featured",
      products: [],
      slots: { noProducts: "Nothing matches" },
    },
  },
  // Empty with no `noProducts`: the heading and the footer alone.
  {
    name: "no products, footer",
    props: { title: "Shop", products: [], slots: { footer: "Back to the shop" } },
  },
  // A list that isn't empty never shows `noProducts`.
  {
    name: "noProducts unused",
    props: { title: "Shop", products: [PRODUCT_BARE], slots: { noProducts: "Nothing matches" } },
  },
  // No title: no SectionHeader, and the products' titles are h2.
  { name: "no title", props: { "aria-label": "Products", ...ADD, products: PRODUCTS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, products: PRODUCTS } },
  // The products' titles stop at h6.
  { name: "headingLevel/6", props: { title: "Shop", headingLevel: 6, products: [PRODUCT_LAMP] } },
  {
    name: "labels",
    props: {
      title: "Shop",
      products: [PRODUCT_LAMP, PRODUCT_GIFT],
      ratingLabel: "{value} of {max}",
      reviewsLabel: "{count} reviews",
      priceLabel: "{price} now",
      compareAtLabel: "down from {price}",
    },
  },
  {
    name: "tone/inverse",
    props: {
      tone: "inverse",
      title: "You might also like",
      ...ADD,
      countLabel: "3 products",
      sort: PRODUCT_SORT,
      defaultSortValue: "featured",
      products: [PRODUCT_LAMP, PRODUCT_NOTEBOOK, PRODUCT_THROW],
    },
  },
  {
    name: "padding/sm, width/md",
    props: { padding: "sm", width: "md", title: "Shop", products: [PRODUCT_LAMP, PRODUCT_BARE] },
  },
];

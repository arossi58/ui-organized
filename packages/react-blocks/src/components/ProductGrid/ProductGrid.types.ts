import type { ReactElement, ReactNode } from "react";
import type {
  BlockGalleryAspectRatio,
  BlockProductGridColumns,
  BlockProductGridVariant,
  BlockSortOptionData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps, RenderLink } from "../../types.js";
import type { Product, ProductLabelProps } from "../ProductCard/ProductCard.types.js";

/** A ProductGrid's sort: the orders to choose from, and the Select's name. */
export interface ProductGridSort {
  /** The orders, as the Select's options. */
  options: BlockSortOptionData[];
  /** The Select's accessible name, such as "Sort by". */
  label: string;
}

export interface ProductGridProps extends BlockSectionProps, BlockHeadingProps, ProductLabelProps {
  /** The products, in the order to show them. The block doesn't sort, page or filter them. */
  products: Product[];
  /**
   * `grid` sets the products in equal cards. `list` gives each a row, its
   * image at the start. Defaults to `grid`.
   */
  variant?: BlockProductGridVariant;
  /**
   * The columns of a `grid` at the widest: one at first, two from 30rem, then
   * as Grid steps them. Defaults to 3.
   */
  columns?: BlockProductGridColumns;
  /**
   * The shape every card's image is cropped to: 1:1 (`square`), 4:3
   * (`landscape`) or 3:4 (`portrait`). Defaults to `square`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /**
   * Each card's add button text, such as "Add to cart". Without it the cards
   * have no add button.
   */
  addLabel?: ReactNode;
  /**
   * The add button's text for a product that is `unavailable`, such as "Sold
   * out"; the button is disabled. Give it with `addLabel` whenever a product
   * can be unavailable: without it, the disabled button keeps `addLabel`.
   */
  unavailableLabel?: ReactNode;
  /** Runs with a product's id when its add button is pressed. */
  onProductAdd?: (id: string) => void;
  /** The id of the one product whose add button shows as pending. */
  addingId?: string;
  /**
   * A Select in the toolbar, to choose the order. The block only reports the
   * choice: the caller sorts `products`.
   */
  sort?: ProductGridSort;
  /** The chosen order, controlled. */
  sortValue?: string;
  /** The order chosen at first, uncontrolled. */
  defaultSortValue?: string;
  /** Runs with the chosen order's value. */
  onSortChange?: (value: string) => void;
  /**
   * Text at the toolbar's start, such as "24 products", in the caller's own
   * words. Plain text: see `announceCount`.
   */
  countLabel?: string;
  /**
   * Makes the count a polite live region (`role="status"`), so a change to
   * `countLabel` is announced. Off by default, because a page usually has
   * something that already announces the result, such as CategoryFilters'
   * `resultsLabel`, and the count would be heard twice. Set it when nothing
   * else on the page does.
   */
  announceCount?: boolean;
  /** In the toolbar, before the sort: a button that opens the filters, a view switch. */
  toolbar?: ReactNode;
  /** Beside a product's add button: a wishlist toggle, a quick-view button. */
  productActions?: (product: Product) => ReactNode;
  /** Shown in place of the list when `products` is empty, such as a line and a link. */
  noProducts?: ReactNode;
  /** Under the list, such as a Pagination or a "Load more" button. */
  footer?: ReactNode;
  /** A fallback for products without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

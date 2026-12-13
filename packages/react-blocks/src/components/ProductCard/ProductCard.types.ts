import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockGalleryAspectRatio,
  BlockProductCardLayout,
  BlockProductData,
} from "@ui-organized/blocks-core";
import type { BlockLink, RenderLink } from "../../types.js";

/** One product. Its title is the link to it. */
export interface Product
  extends Omit<BlockProductData, "title" | "description">, Pick<BlockLink, "render" | "onClick"> {
  /** The product's name, drawn as a heading. */
  title: ReactNode;
  /** A line under the title, such as the variant or the category. */
  description?: ReactNode;
}

/** The screen-reader words a product's rating and reduced price are read by. */
export interface ProductLabelProps {
  /**
   * The rating in words, with `{value}` for the rating and `{max}` for the
   * scale's top. Read once; the stars are a picture. Defaults to
   * "{value} out of {max} stars".
   */
  ratingLabel?: string;
  /**
   * How many reviews the rating is the average of, in words, with `{count}`
   * for the number. Defaults to "Reviews: {count}".
   */
  reviewsLabel?: string;
  /**
   * How the price before a reduction is read, with `{price}` for the amount,
   * so a screen reader hears more than a struck-through number. Used only for
   * a price with a `compareAt`. Defaults to "Was {price}".
   */
  compareAtLabel?: string;
  /**
   * How the price to pay is read beside a `compareAt`, with `{price}` for the
   * amount. Used only for a price with a `compareAt`. Defaults to "Now {price}".
   */
  priceLabel?: string;
}

export interface ProductCardProps
  extends Omit<HTMLAttributes<HTMLElement>, "title">, ProductLabelProps {
  /** The product to show. Every amount in it is text, formatted by the caller. */
  product: Product;
  /**
   * `stacked` sets the image over the text. `row` sets it at the card's start,
   * beside the text, at every width. Defaults to `stacked`.
   */
  layout?: BlockProductCardLayout;
  /**
   * The shape the image is cropped to: 1:1 (`square`), 4:3 (`landscape`) or
   * 3:4 (`portrait`). Defaults to `square`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /** The title's heading level. Defaults to 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The add button's text, such as "Add to cart". Without it the card has no
   * add button.
   */
  addLabel?: ReactNode;
  /**
   * The add button's text for a product that is `unavailable`, such as "Sold
   * out"; the button is disabled. Give it with `addLabel` whenever a product
   * can be unavailable: without it, the disabled button keeps `addLabel`.
   */
  unavailableLabel?: ReactNode;
  /** Runs with the product's id when its add button is pressed. */
  onProductAdd?: (id: string) => void;
  /** Shows the add button as pending, while the caller's request runs. */
  adding?: boolean;
  /** Beside the add button: a wishlist toggle, a quick-view button. */
  actions?: ReactNode;
  /** A fallback for a product without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<article>`. Its own children are replaced. */
  render?: ReactElement;
}

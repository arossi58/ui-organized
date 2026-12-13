import type { ReactElement, ReactNode } from "react";
import type {
  BlockAddToCartData,
  BlockImageData,
  BlockProductBadgeData,
  BlockProductHeaderMediaPosition,
  BlockProductOptionData,
  BlockProductPriceData,
  BlockProductRatingData,
  BlockProductSelectionData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps, RenderLink } from "../../types.js";

/** A price as it is shown: the amount, the old price struck through, and a note. */
export type ProductHeaderPrice = BlockProductPriceData;

/** One picture in a ProductHeader's gallery. */
export type ProductHeaderImage = BlockImageData;

/** One thing the buyer chooses about the product, such as its size. */
export type ProductHeaderOption = BlockProductOptionData;

/** What the buyer has chosen: each option's `name` against the chosen value. */
export type ProductHeaderSelection = BlockProductSelectionData;

/** What `onAddToCart` is given: the selection and the quantity. */
export type ProductHeaderAddToCart = BlockAddToCartData;

interface ProductHeaderBaseProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions" | "headingLevel"> {
  /** The product's name. */
  title: ReactNode;
  /** The title's heading level. Defaults to 1: a product's page is about the product. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The product's pictures, in order. Two or more are a carousel with a
   * thumbnail each; one is shown alone, with no controls. Each needs `alt`
   * text, and its `width` and `height` so the page holds its space.
   */
  images?: ProductHeaderImage[];
  /** What a screen reader calls the gallery. Defaults to "Product images". */
  galleryLabel?: string;
  /**
   * What a screen reader calls each thumbnail's button, with `{index}` for its
   * position and `{count}` for how many there are. Defaults to
   * "Show image {index} of {count}".
   */
  imageLabel?: string;
  /** Which side the gallery takes from 45rem. Narrower, it is always on top. Defaults to `start`. */
  mediaPosition?: BlockProductHeaderMediaPosition;
  /**
   * The price, as text: the block formats nothing. Pass the price for the
   * current selection when it changes with it.
   */
  price: ProductHeaderPrice;
  /** The average rating, drawn as stars to the nearest half and read once, in words. */
  rating?: BlockProductRatingData;
  /** Makes the rating a link, such as to the reviews further down the page. */
  ratingHref?: string;
  /** Short labels over the title, such as "New". Drawn as Tags. */
  badges?: BlockProductBadgeData[];
  /** A line about availability, such as "Only 3 left". */
  stock?: string;
  /** What the buyer chooses between, such as a size and a colour. */
  options?: ProductHeaderOption[];
  /** The selection, controlled: each option's `name` against a value. */
  selection?: ProductHeaderSelection;
  /** The selection at first. Defaults to each option's first value that isn't disabled. */
  defaultSelection?: ProductHeaderSelection;
  /** Runs with the whole selection whenever one option changes. */
  onSelectionChange?: (selection: ProductHeaderSelection) => void;
  /** The quantity, controlled. */
  quantity?: number;
  /** The quantity at first. Defaults to 1. */
  defaultQuantity?: number;
  /** Runs with the quantity, from 1 to `maxQuantity`, whenever it changes. */
  onQuantityChange?: (quantity: number) => void;
  /** The most the buyer may add at once. Defaults to 99. */
  maxQuantity?: number;
  /** The add button's text, such as "Add to cart". */
  addLabel: ReactNode;
  /** Shows the add button's pending state while the caller's request runs. */
  adding?: boolean;
  /**
   * Runs with the selection and the quantity when the buyer adds the product:
   * by the button, or by Enter in the quantity field.
   */
  onAddToCart?: (order: ProductHeaderAddToCart) => void;
  /** A second button beside the add button, such as "Buy now". */
  actions?: ReactNode;
  /** Under the buy box: delivery notes, or an Accordion of details. */
  details?: ReactNode;
  /** Below everything, across the section's width. */
  children?: ReactNode;
  /**
   * The rating in words, with `{value}` and `{max}`. Defaults to
   * "{value} out of {max} stars".
   */
  ratingLabel?: string;
  /** How many reviews in words, with `{count}`. Defaults to "Reviews: {count}". */
  reviewsLabel?: string;
  /**
   * What a screen reader hears for the old price, with `{price}`, in place of
   * a bare struck-through number. Defaults to "Was {price}".
   */
  compareAtLabel?: string;
  /**
   * What a screen reader hears for the price when there is an old one beside
   * it, with `{price}`. Defaults to "Now {price}".
   */
  priceLabel?: string;
  /** A fallback for the rating's link, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** The quantity field, on by default, and its visible label. */
interface ProductHeaderWithQuantity {
  /** Whether the buyer can set a quantity. Defaults to true. */
  showQuantity?: true;
  /** The quantity field's label, such as "Quantity". Required while the field shows. */
  quantityLabel: string;
}

/** No quantity field: the product is added one at a time, at `quantity` or 1. */
interface ProductHeaderWithoutQuantity {
  showQuantity: false;
  quantityLabel?: string;
}

/** In stock, or its availability unknown: the add button works. */
interface ProductHeaderAvailable {
  /** Out of stock: the add button is disabled and says `unavailableLabel`. */
  unavailable?: false;
  unavailableLabel?: ReactNode;
}

/**
 * Out of stock, or possibly: `unavailable` is true, or a boolean worked out
 * from the stock (`unavailable={stock === 0}`), and the words the disabled
 * button shows when it is.
 */
interface ProductHeaderUnavailable {
  unavailable: boolean;
  /**
   * The disabled button's text, such as "Sold out". Required whenever
   * `unavailable` is anything but a plain `false`, since it may be true.
   */
  unavailableLabel: ReactNode;
}

export type ProductHeaderProps = ProductHeaderBaseProps &
  (ProductHeaderWithQuantity | ProductHeaderWithoutQuantity) &
  (ProductHeaderAvailable | ProductHeaderUnavailable);

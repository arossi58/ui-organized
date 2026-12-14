import { version, type ReactElement, type ReactNode } from "react";
import { RatingGroup } from "@ui-organized/react";
import {
  PRODUCT_LABELS,
  blockProductPriceStyles,
  blockProductRatingStyles,
  cx,
  productPriceLabelParts,
  productPriceReduced,
  productRatingLabel,
  productRatingMax,
  productRatingStars,
  productReviewsLabel,
  type BlockProductPriceData,
  type BlockProductPriceVariants,
  type BlockProductRatingData,
  type BlockProductRatingVariants,
} from "@ui-organized/blocks-core";
import type { RenderLink } from "../types.js";
import { blockLink } from "./link.js";

/**
 * `inert` on the stars. React 19 knows the attribute as a boolean; 18 does
 * not, and passes it through as a string, where an empty one is the attribute
 * being present. As in Reviews.
 */
const INERT = (Number.parseInt(version, 10) >= 19 ? { inert: true } : { inert: "" }) as object;

/** Words only a screen reader gets. Nothing is drawn for an empty string. */
function Sr({ children }: { children: string }): ReactNode {
  return children === "" ? null : <span className="block-product__sr">{children}</span>;
}

export interface ProductPriceProps {
  price: BlockProductPriceData;
  /** The size of its type: a cart line's (`sm`), a card's (`md`) or a product page's (`lg`). */
  size: NonNullable<BlockProductPriceVariants["size"]>;
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  priceLabel?: string;
  /** Read with a struck-through price. `{price}` is the old price. */
  compareAtLabel?: string;
  /** The block's own class on the price's root, after the shared ones. */
  className?: string;
}

/**
 * A price, as ProductCard, ProductHeader, Cart and Checkout draw it: the
 * amount, the price it was (struck through) and a note. Beside a `compareAt`,
 * each amount carries hidden words ("Now", "Was") around it, so the two are
 * told apart by more than a line through one of them, and each amount is
 * written once.
 */
export function ProductPrice({
  price,
  size,
  priceLabel = PRODUCT_LABELS.price,
  compareAtLabel = PRODUCT_LABELS.compareAt,
  className,
}: ProductPriceProps): ReactElement {
  const reduced = productPriceReduced(price);
  const now = productPriceLabelParts(priceLabel);
  const was = productPriceLabelParts(compareAtLabel);
  return (
    <p className={cx(blockProductPriceStyles({ size }), className)}>
      <span className="block-product__amount">
        {reduced && <Sr>{now.before}</Sr>}
        {price.amount}
        {reduced && <Sr>{now.after}</Sr>}
      </span>
      {reduced && (
        <s className="block-product__compare">
          <Sr>{was.before}</Sr>
          {price.compareAt}
          <Sr>{was.after}</Sr>
        </s>
      )}
      {price.note != null && <span className="block-product__note">{price.note}</span>}
    </p>
  );
}

export interface ProductRatingProps {
  rating: BlockProductRatingData;
  /** The size of its count: a card's (`sm`) or a product page's (`md`). */
  size: NonNullable<BlockProductRatingVariants["size"]>;
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  ratingLabel?: string;
  /** The count in words. `{count}` is the number. */
  reviewsLabel?: string;
  /** Where the rating leads, such as the reviews. With it, the rating is a link. */
  href?: string;
  /** The block's `renderLink`, for a rating that is a link. */
  renderLink?: RenderLink;
}

/**
 * A rating, as ProductCard and ProductHeader draw it: RatingGroup's stars, to
 * the nearest half, and the count. Both are a picture (`aria-hidden`, and the
 * stars `inert`, since a read-only RatingGroup still takes focus); the words
 * beside them say each once.
 */
export function ProductRating({
  rating,
  size,
  ratingLabel = PRODUCT_LABELS.rating,
  reviewsLabel = PRODUCT_LABELS.reviews,
  href,
  renderLink,
}: ProductRatingProps): ReactElement {
  const className = blockProductRatingStyles({ size });
  const content = (
    <>
      <span className="block-product__stars" aria-hidden="true" {...INERT}>
        <RatingGroup
          readOnly
          allowHalf
          count={productRatingMax(rating)}
          value={productRatingStars(rating)}
          size="sm"
        />
      </span>
      <Sr>{productRatingLabel(ratingLabel, rating)}</Sr>
      {rating.count != null && (
        <>
          <span className="block-product__reviews" aria-hidden="true">
            {rating.count}
          </span>
          <Sr>{productReviewsLabel(reviewsLabel, rating.count)}</Sr>
        </>
      )}
    </>
  );
  return href != null ? (
    blockLink({ href, label: content }, renderLink, { className })
  ) : (
    <div className={className}>{content}</div>
  );
}

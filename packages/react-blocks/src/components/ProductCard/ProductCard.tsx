import { createElement, forwardRef, useId, version, type ReactNode } from "react";
import { Button, Card, RatingGroup, Tag } from "@ui-organized/react";
import {
  blockProductCardStyles,
  cx,
  productCardStars,
  productPriceLabelParts,
  productRatingLabel,
  productRatingMax,
  productReviewsLabel,
  type BlockProductData,
  type BlockProductRatingData,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import type { ProductCardProps } from "./ProductCard.types.js";

/**
 * `inert` on the stars. React 19 knows the attribute as a boolean; 18 does
 * not, and passes it through as a string, where an empty one is the attribute
 * being present.
 */
const INERT = (Number.parseInt(version, 10) >= 19 ? { inert: true } : { inert: "" }) as object;

/**
 * A product's price. Taken off the product, because the index's
 * `BlockPriceData` is Pricing's older shape of the same name.
 */
type ProductPrice = BlockProductData["price"];

/** Words only a screen reader gets. Nothing is drawn for an empty string. */
function Sr({ children }: { children: string }): ReactNode {
  return children === "" ? null : <span className="block-product-card__sr">{children}</span>;
}

/**
 * A rating: RatingGroup's stars, to the nearest half, and the rating in words.
 * The stars are a picture, so they are `aria-hidden` and `inert` (a read-only
 * RatingGroup still takes focus), and the words say it once.
 */
function Rating({
  rating,
  ratingLabel,
  reviewsLabel,
}: {
  rating: BlockProductRatingData;
  ratingLabel: string;
  reviewsLabel: string;
}): ReactNode {
  return (
    <div className="block-product-card__rating">
      <span className="block-product-card__stars" aria-hidden="true" {...INERT}>
        <RatingGroup
          readOnly
          allowHalf
          count={productRatingMax(rating)}
          value={productCardStars(rating)}
          size="sm"
        />
      </span>
      <Sr>{productRatingLabel(ratingLabel, rating)}</Sr>
      {rating.count != null && (
        <>
          <span className="block-product-card__reviews text-default-body-small" aria-hidden="true">
            {rating.count}
          </span>
          <Sr>{productReviewsLabel(reviewsLabel, rating.count)}</Sr>
        </>
      )}
    </div>
  );
}

/**
 * A price: the amount, the price it was (struck through) and a note. Beside a
 * `compareAt`, each amount carries hidden words ("Now", "Was"), so the two
 * are told apart by more than a line through one of them.
 */
function Price({
  price,
  priceLabel,
  compareAtLabel,
}: {
  price: ProductPrice;
  priceLabel: string;
  compareAtLabel: string;
}): ReactNode {
  const reduced = price.compareAt != null;
  const now = productPriceLabelParts(priceLabel);
  const was = productPriceLabelParts(compareAtLabel);
  return (
    <p className="block-product-card__price">
      <span className="block-product-card__amount text-strong-body-large">
        {reduced && <Sr>{now.before}</Sr>}
        {price.amount}
        {reduced && <Sr>{now.after}</Sr>}
      </span>
      {reduced && (
        <s className="block-product-card__compare text-default-body-medium">
          <Sr>{was.before}</Sr>
          {price.compareAt}
          <Sr>{was.after}</Sr>
        </s>
      )}
      {price.note != null && (
        <span className="block-product-card__note text-default-body-small">{price.note}</span>
      )}
    </p>
  );
}

/**
 * One product: its image, badges, title, rating, price and stock line, with
 * an add button and a slot for more actions.
 *
 * The card is an `<article>` whose title is a heading. A product with a link
 * is one link, its title, stretched over the whole card; the buttons sit
 * above it and still work. Every amount is the caller's text: the card
 * formats nothing, and holds no cart. The add button reports the product's
 * id and is described by the product's title, so a row of them reads apart.
 */
export const ProductCard = forwardRef<HTMLElement, ProductCardProps>(function ProductCard(
  {
    product,
    layout = "stacked",
    aspectRatio = "square",
    headingLevel = 3,
    addLabel,
    unavailableLabel,
    onProductAdd,
    adding = false,
    actions,
    ratingLabel = "{value} out of {max} stars",
    reviewsLabel = "Reviews: {count}",
    compareAtLabel = "Was {price}",
    priceLabel = "Now {price}",
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const { image, badges, rating } = product;
  const linked = product.href != null || product.render != null;
  const unavailable = product.unavailable === true;
  const hasAdd = addLabel != null;

  return renderHost(
    "article",
    render,
    {
      ...props,
      className: cx(
        blockProductCardStyles({ layout, aspectRatio, linked, media: image != null }),
        className,
      ),
      ref: ref as never,
    },
    <Card padding="none" className="block-product-card__card">
      {image != null && (
        <div className="block-product-card__media">
          <img
            className="block-product-card__image"
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
      <div className="block-product-card__body">
        {badges != null && badges.length > 0 && (
          <ul className="block-product-card__badges">
            {badges.map((badge, index) => (
              <li key={`${index}-${badge.label}`}>
                <Tag variant={badge.variant ?? "neutral"} size="sm">
                  {badge.label}
                </Tag>
              </li>
            ))}
          </ul>
        )}
        {createElement(
          `h${headingLevel}`,
          { id: titleId, className: "block-product-card__title text-strong-body-large" },
          linked
            ? blockLink(
                {
                  id: product.id,
                  label: product.title,
                  href: product.href,
                  render: product.render,
                  onClick: product.onClick,
                },
                renderLink,
                { className: "block-product-card__link" },
              )
            : product.title,
        )}
        {product.description != null && (
          <p className="block-product-card__description text-default-body-small">
            {product.description}
          </p>
        )}
        {rating != null && (
          <Rating rating={rating} ratingLabel={ratingLabel} reviewsLabel={reviewsLabel} />
        )}
        <Price price={product.price} priceLabel={priceLabel} compareAtLabel={compareAtLabel} />
        {product.stock != null && (
          <p className="block-product-card__stock text-default-body-small">{product.stock}</p>
        )}
        {(hasAdd || actions != null) && (
          <div className="block-product-card__actions">
            {hasAdd &&
              (unavailable ? (
                <Button
                  className="block-product-card__add"
                  intent="secondary"
                  size="sm"
                  disabled
                  aria-describedby={titleId}
                >
                  {unavailableLabel ?? addLabel}
                </Button>
              ) : (
                <Button
                  className="block-product-card__add"
                  size="sm"
                  loading={adding}
                  aria-describedby={titleId}
                  onClick={() => onProductAdd?.(product.id)}
                >
                  {addLabel}
                </Button>
              ))}
            {actions != null && <div className="block-product-card__extra">{actions}</div>}
          </div>
        )}
      </div>
    </Card>,
  );
});

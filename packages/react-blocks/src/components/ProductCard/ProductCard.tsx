import { createElement, forwardRef, useId } from "react";
import { Button, Card, Tag } from "@ui-organized/react";
import { PRODUCT_LABELS, blockProductCardStyles, cx } from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import { ProductPrice, ProductRating } from "../../internal/product.js";
import type { ProductCardProps } from "./ProductCard.types.js";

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
    ratingLabel = PRODUCT_LABELS.rating,
    reviewsLabel = PRODUCT_LABELS.reviews,
    compareAtLabel = PRODUCT_LABELS.compareAt,
    priceLabel = PRODUCT_LABELS.price,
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
          <ProductRating
            rating={rating}
            size="sm"
            ratingLabel={ratingLabel}
            reviewsLabel={reviewsLabel}
          />
        )}
        <ProductPrice
          price={product.price}
          size="md"
          priceLabel={priceLabel}
          compareAtLabel={compareAtLabel}
        />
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

import {
  forwardRef,
  useId,
  useState,
  version,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Button,
  Carousel,
  NumberField,
  RatingGroup,
  SectionHeader,
  SegmentedControl,
  Select,
  Tag,
} from "@ui-organized/react";
import {
  PRODUCT_MAX_QUANTITY,
  blockProductHeaderStyles,
  clampQuantity,
  cx,
  defaultProductSelection,
  productHeaderPriceLabel,
  productHeaderRatingLabel,
  productHeaderRatingMax,
  productHeaderReviewsLabel,
  productHeaderStars,
  productImageKey,
  productImageLabel,
  productOptionType,
  productOptionValueLabel,
  type BlockProductRatingData,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type {
  ProductHeaderImage,
  ProductHeaderOption,
  ProductHeaderPrice,
  ProductHeaderProps,
  ProductHeaderSelection,
} from "./ProductHeader.types.js";

/**
 * `inert` on the stars. React 19 knows the attribute as a boolean; 18 does
 * not, and passes it through as a string, where an empty one is the attribute
 * being present. As in Reviews.
 */
const INERT = (Number.parseInt(version, 10) >= 19 ? { inert: true } : { inert: "" }) as object;

/** A picture. Lazy, with its `width` and `height` holding its space until it loads. */
function Picture({ image, className }: { image: ProductHeaderImage; className: string }) {
  return (
    <img
      className={className}
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * The price: what the buyer pays, the old price struck through, and a note.
 * With an old price each amount is read in words ("Now £24.00", "Was
 * £30.00"), because a screen reader says nothing for a strike-through.
 */
function Price({
  price,
  priceLabel,
  compareAtLabel,
}: {
  price: ProductHeaderPrice;
  priceLabel: string;
  compareAtLabel: string;
}) {
  const reduced = price.compareAt != null;
  return (
    <p className="block-product-header__price">
      <span className="block-product-header__amount">
        {reduced ? (
          <>
            <span className="block-product-header__sr">
              {productHeaderPriceLabel(priceLabel, price.amount)}
            </span>
            <span aria-hidden="true">{price.amount}</span>
          </>
        ) : (
          price.amount
        )}
      </span>
      {reduced && (
        <s className="block-product-header__compare-at">
          <span className="block-product-header__sr">
            {productHeaderPriceLabel(compareAtLabel, price.compareAt!)}
          </span>
          <span aria-hidden="true">{price.compareAt}</span>
        </s>
      )}
      {price.note != null && (
        <span className="block-product-header__price-note text-default-body-medium">
          {price.note}
        </span>
      )}
    </p>
  );
}

/**
 * The rating: RatingGroup's stars, to the nearest half, and the count. Both
 * are a picture (`aria-hidden`, and the stars `inert`, since a read-only
 * RatingGroup still takes focus); the words beside them say it once.
 */
function ratingContent(
  rating: BlockProductRatingData,
  ratingLabel: string,
  reviewsLabel: string,
): ReactNode {
  const max = productHeaderRatingMax(rating.max);
  return (
    <>
      <span className="block-product-header__stars" aria-hidden="true" {...INERT}>
        <RatingGroup
          readOnly
          allowHalf
          count={max}
          value={productHeaderStars(rating.value, max)}
          size="sm"
        />
      </span>
      <span className="block-product-header__sr">
        {productHeaderRatingLabel(ratingLabel, rating.value, max)}
      </span>
      {rating.count != null && (
        <>
          <span
            className="block-product-header__reviews text-default-body-medium"
            aria-hidden="true"
          >
            {rating.count}
          </span>
          <span className="block-product-header__sr">
            {productHeaderReviewsLabel(reviewsLabel, rating.count)}
          </span>
        </>
      )}
    </>
  );
}

/**
 * One option. `button` is a SegmentedControl, the library's radio group of
 * labelled buttons; `swatch` is a group of native radios, each drawn as its
 * colour and named by its label; `select` is a Select.
 */
function Option({
  option,
  value,
  disabled,
  onChoose,
}: {
  option: ProductHeaderOption;
  value: string | undefined;
  disabled: boolean;
  onChoose: (value: string) => void;
}) {
  const labelId = useId();
  const type = productOptionType(option);

  if (type === "select") {
    return (
      <div className="block-product-header__option block-product-header__option--select">
        <Select
          label={option.label}
          options={option.values.map((entry) => ({
            value: entry.value,
            label: entry.label,
            disabled: entry.disabled,
          }))}
          value={value ?? ""}
          onValueChange={onChoose}
          disabled={disabled}
        />
      </div>
    );
  }

  if (type === "swatch") {
    return (
      <div className="block-product-header__option block-product-header__option--swatch">
        <p className="block-product-header__option-label text-emphasis-body-medium">
          <span id={labelId}>{option.label}</span>
          {value !== undefined && (
            <span className="block-product-header__option-value" aria-hidden="true">
              {productOptionValueLabel(option, { [option.name]: value })}
            </span>
          )}
        </p>
        <div className="block-product-header__swatches" role="radiogroup" aria-labelledby={labelId}>
          {option.values.map((entry) => (
            <label key={entry.value} className="block-product-header__swatch">
              <input
                className="block-product-header__swatch-input"
                type="radio"
                name={option.name}
                value={entry.value}
                checked={entry.value === value}
                disabled={disabled || entry.disabled}
                onChange={() => onChoose(entry.value)}
              />
              <span
                className="block-product-header__swatch-chip"
                aria-hidden="true"
                style={
                  entry.color != null
                    ? ({ "--block-product-header-swatch": entry.color } as CSSProperties)
                    : undefined
                }
              />
              <span className="block-product-header__sr">{entry.label}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="block-product-header__option block-product-header__option--button">
      {/* The control carries the same words as its name, so these are for the eye. */}
      <p
        className="block-product-header__option-label text-emphasis-body-medium"
        aria-hidden="true"
      >
        {option.label}
      </p>
      <SegmentedControl
        aria-label={option.label}
        items={option.values.map((entry) => ({
          value: entry.value,
          label: entry.label,
          disabled: entry.disabled,
        }))}
        value={value ?? ""}
        onValueChange={onChoose}
        disabled={disabled}
      />
    </div>
  );
}

/**
 * The top of a product's page: its pictures, and beside them its name, price,
 * options, quantity and the button that adds it to a cart.
 *
 * The buy box is a form, so Enter in the quantity field adds to the cart; the
 * submit is prevented and reported through `onAddToCart`. The block holds no
 * cart and formats no money: the price is the text it is given, and a price
 * or stock line that changes with the selection is the caller's to pass.
 */
export const ProductHeader = forwardRef<HTMLElement, ProductHeaderProps>(function ProductHeader(
  {
    eyebrow,
    title,
    description,
    headingLevel = 1,
    images = [],
    galleryLabel = "Product images",
    imageLabel = "Show image {index} of {count}",
    mediaPosition = "start",
    price,
    rating,
    ratingHref,
    badges = [],
    stock,
    unavailable = false,
    unavailableLabel,
    options = [],
    selection,
    defaultSelection,
    onSelectionChange,
    quantity,
    defaultQuantity = 1,
    onQuantityChange,
    maxQuantity = PRODUCT_MAX_QUANTITY,
    showQuantity = true,
    quantityLabel,
    addLabel,
    adding = false,
    onAddToCart,
    actions,
    details,
    children,
    ratingLabel = "{value} out of {max} stars",
    reviewsLabel = "Reviews: {count}",
    compareAtLabel = "Was {price}",
    priceLabel = "Now {price}",
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  // The gallery's page: the carousel's, and the thumbnail marked as shown.
  const [page, setPage] = useState(0);
  const shown = Math.min(page, Math.max(images.length - 1, 0));

  const [ownSelection, setOwnSelection] = useState<ProductHeaderSelection>(
    () => defaultSelection ?? {},
  );
  // Whatever is held, an option always shows a value it lists.
  const chosen = defaultProductSelection(options, selection ?? ownSelection);
  const choose = (name: string, value: string) => {
    if (chosen[name] === value) return;
    const next = { ...chosen, [name]: value };
    if (selection === undefined) setOwnSelection(next);
    onSelectionChange?.(next);
  };

  const [ownQuantity, setOwnQuantity] = useState(defaultQuantity);
  // An emptied field stays empty while it is typed in; the quantity is the
  // last number it held.
  const [emptied, setEmptied] = useState(false);
  const count = clampQuantity(quantity ?? ownQuantity, maxQuantity);
  const changeQuantity = (next: number | null) => {
    if (next == null || Number.isNaN(next)) {
      setEmptied(true);
      return;
    }
    setEmptied(false);
    const held = clampQuantity(next, maxQuantity);
    if (held === count) return;
    if (quantity === undefined) setOwnQuantity(held);
    onQuantityChange?.(held);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unavailable || adding) return;
    onAddToCart?.({ selection: chosen, quantity: count });
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      {...props}
      className={cx(blockProductHeaderStyles({ mediaPosition }), className)}
    >
      <div className="block-product-header__layout">
        {images.length > 0 && (
          <div className="block-product-header__media">
            {images.length > 1 ? (
              <>
                <Carousel
                  className="block-product-header__carousel"
                  label={galleryLabel}
                  page={shown}
                  onPageChange={setPage}
                  showIndicators={false}
                  slides={images.map((image, index) => ({
                    id: productImageKey(image, index),
                    content: <Picture image={image} className="block-product-header__image" />,
                  }))}
                />
                <ul className="block-product-header__thumbs">
                  {images.map((image, index) => (
                    <li key={productImageKey(image, index)} className="block-product-header__thumb">
                      <button
                        type="button"
                        className="block-product-header__thumb-button"
                        aria-label={productImageLabel(imageLabel, index, images.length)}
                        aria-current={index === shown ? "true" : undefined}
                        onClick={() => setPage(index)}
                      >
                        {/* The button is named by its position; the picture is the large one's. */}
                        <img
                          className="block-product-header__thumb-image"
                          src={image.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Picture image={images[0]!} className="block-product-header__image" />
            )}
          </div>
        )}
        <div className="block-product-header__info">
          {badges.length > 0 && (
            <ul className="block-product-header__badges">
              {badges.map((badge, index) => (
                <li key={`${index}:${badge.label}`} className="block-product-header__badge">
                  <Tag variant={badge.variant ?? "neutral"} appearance="subtle" size="sm">
                    {badge.label}
                  </Tag>
                </li>
              ))}
            </ul>
          )}
          <SectionHeader
            size="lg"
            align="start"
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            headingLevel={headingLevel}
          />
          {rating != null &&
            (ratingHref != null ? (
              blockLink(
                { href: ratingHref, label: ratingContent(rating, ratingLabel, reviewsLabel) },
                renderLink,
                { className: "block-product-header__rating" },
              )
            ) : (
              <div className="block-product-header__rating">
                {ratingContent(rating, ratingLabel, reviewsLabel)}
              </div>
            ))}
          <Price price={price} priceLabel={priceLabel} compareAtLabel={compareAtLabel} />
          {stock != null && (
            <p className="block-product-header__stock text-default-body-medium">{stock}</p>
          )}
          <form className="block-product-header__buy" onSubmit={submit}>
            {options.length > 0 && (
              <div className="block-product-header__options">
                {options.map((option) => (
                  <Option
                    key={option.name}
                    option={option}
                    value={chosen[option.name]}
                    disabled={unavailable}
                    onChoose={(value) => choose(option.name, value)}
                  />
                ))}
              </div>
            )}
            <div className="block-product-header__purchase">
              {showQuantity && (
                <NumberField
                  className="block-product-header__quantity"
                  label={quantityLabel}
                  size="lg"
                  value={emptied ? null : count}
                  onValueChange={changeQuantity}
                  min={1}
                  max={clampQuantity(maxQuantity, maxQuantity)}
                  disabled={unavailable}
                />
              )}
              <div className="block-product-header__actions">
                <Button
                  type="submit"
                  size="lg"
                  className="block-product-header__add"
                  disabled={unavailable}
                  loading={adding && !unavailable}
                >
                  {unavailable ? unavailableLabel : addLabel}
                </Button>
                {actions}
              </div>
            </div>
          </form>
          {details != null && <div className="block-product-header__details">{details}</div>}
        </div>
      </div>
      {children != null && <div className="block-product-header__extra">{children}</div>}
    </Section>
  );
});

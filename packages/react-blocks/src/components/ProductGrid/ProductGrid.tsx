import { forwardRef, useId } from "react";
import { SectionHeader, Select } from "@ui-organized/react";
import {
  blockGridStyles,
  blockProductGridStyles,
  cx,
  productGridCardLayout,
  productGridCardLevel,
  productGridColumns,
} from "@ui-organized/blocks-core";
import { ProductCard } from "../ProductCard/ProductCard.js";
import { Section } from "../Section/Section.js";
import type { ProductGridProps } from "./ProductGrid.types.js";

/**
 * A heading and a toolbar over a list of products: equal cards, or a row each.
 *
 * The products are a list, so a screen reader hears how many there are, and
 * each is a ProductCard whose title is a heading one level below the
 * section's. The toolbar holds the caller's count, a slot and a sort Select.
 * The count is plain text unless `announceCount` makes it a live region, for a
 * page where nothing else (a CategoryFilters, say) announces the result.
 * The block shows the products it is given: it doesn't fetch, sort, page or
 * filter them, and it reports the chosen order rather than applying it.
 */
export const ProductGrid = forwardRef<HTMLElement, ProductGridProps>(function ProductGrid(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    products,
    variant = "grid",
    columns,
    aspectRatio = "square",
    addLabel,
    unavailableLabel,
    onProductAdd,
    addingId,
    sort,
    sortValue,
    defaultSortValue,
    onSortChange,
    countLabel,
    announceCount = false,
    toolbar,
    productActions,
    noProducts,
    footer,
    ratingLabel,
    reviewsLabel,
    compareAtLabel,
    priceLabel,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const cardLevel = productGridCardLevel(headingLevel, hasTitle);
  const cardLayout = productGridCardLayout(variant);
  const hasTools = toolbar != null || sort != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockProductGridStyles({ variant }), className)}
    >
      <div className="block-product-grid__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        <div className="block-product-grid__body">
          {(countLabel != null || hasTools) && (
            <div className="block-product-grid__toolbar">
              {countLabel != null && (
                <p
                  className="block-product-grid__count text-default-body-medium"
                  role={announceCount ? "status" : undefined}
                >
                  {countLabel}
                </p>
              )}
              {hasTools && (
                <div className="block-product-grid__tools">
                  {toolbar != null && (
                    <div className="block-product-grid__toolbar-slot">{toolbar}</div>
                  )}
                  {sort != null && (
                    <div className="block-product-grid__sort">
                      <Select
                        size="sm"
                        label={sort.label}
                        options={sort.options}
                        value={sortValue}
                        defaultValue={defaultSortValue}
                        onValueChange={onSortChange}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {products.length > 0 ? (
            <ul
              className={cx(
                variant !== "list" &&
                  blockGridStyles({ columns: productGridColumns(columns), gap: "md" }),
                "block-product-grid__list",
              )}
            >
              {products.map((product) => (
                <li key={product.id} className="block-product-grid__item">
                  <ProductCard
                    product={product}
                    layout={cardLayout}
                    aspectRatio={aspectRatio}
                    headingLevel={cardLevel}
                    addLabel={addLabel}
                    unavailableLabel={unavailableLabel}
                    onProductAdd={onProductAdd}
                    adding={addingId != null && addingId === product.id}
                    actions={productActions?.(product)}
                    ratingLabel={ratingLabel}
                    reviewsLabel={reviewsLabel}
                    compareAtLabel={compareAtLabel}
                    priceLabel={priceLabel}
                    renderLink={renderLink}
                  />
                </li>
              ))}
            </ul>
          ) : (
            noProducts != null && <div className="block-product-grid__empty">{noProducts}</div>
          )}
        </div>
        {footer != null && <div className="block-product-grid__footer">{footer}</div>}
      </div>
    </Section>
  );
});

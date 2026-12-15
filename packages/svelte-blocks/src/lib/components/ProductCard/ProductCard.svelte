<!--
  One product: its image, badges, title, rating, price and stock line, with an
  add button and a slot for more actions.

  The card is an `<article>` whose title is a heading. A product with a link is
  one link, its title, stretched over the whole card; the buttons sit above it
  and still work. Every amount is the caller's text: the card formats nothing,
  and holds no cart. The add button reports the product's id and is described
  by the product's title, so a row of them reads apart. React's ProductCard
  renders the same markup.
-->
<script lang="ts">
  import { Button, Card, Tag } from "@ui-organized/svelte";
  import { PRODUCT_LABELS, blockProductCardStyles, cx } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import ProductPrice from "../../internal/ProductPrice.svelte";
  import ProductRating from "../../internal/ProductRating.svelte";
  import type { ProductCardProps } from "../../types.js";

  let {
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
    link,
    as = "article",
    class: className,
    ...rest
  }: ProductCardProps = $props();

  const titleId = $props.id();
  const image = $derived(product.image);
  const badges = $derived(product.badges);
  const rating = $derived(product.rating);
  const linked = $derived(product.href != null);
  const unavailable = $derived(product.unavailable === true);
  const hasAdd = $derived(addLabel != null);
</script>

<svelte:element
  this={as}
  {...rest}
  class={cx(
    blockProductCardStyles({ layout, aspectRatio, linked, media: image != null }),
    className,
  )}
>
  <Card padding="none" class="block-product-card__card">
    {#if image != null}
      <div class="block-product-card__media">
        <img
          class="block-product-card__image"
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading="lazy"
          decoding="async"
        />
      </div>
    {/if}
    <div class="block-product-card__body">
      {#if badges != null && badges.length > 0}
        <ul class="block-product-card__badges">
          {#each badges as badge, index (`${index}-${badge.label}`)}
            <li><Tag variant={badge.variant ?? "neutral"} size="sm">{badge.label}</Tag></li>
          {/each}
        </ul>
      {/if}
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-product-card__title text-strong-body-large"
      >
        {#if linked}
          <BlockLinkButton
            link={{
              id: product.id,
              label: product.title,
              href: product.href,
              onClick: product.onClick,
            }}
            render={link}
            class="block-product-card__link"
          />
        {:else}
          {product.title}
        {/if}
      </svelte:element>
      {#if product.description != null}
        <p class="block-product-card__description text-default-body-small">
          {product.description}
        </p>
      {/if}
      {#if rating != null}
        <ProductRating {rating} size="sm" {ratingLabel} {reviewsLabel} />
      {/if}
      <ProductPrice price={product.price} size="md" {priceLabel} {compareAtLabel} />
      {#if product.stock != null}
        <p class="block-product-card__stock text-default-body-small">{product.stock}</p>
      {/if}
      {#if hasAdd || actions}
        <div class="block-product-card__actions">
          {#if hasAdd}
            {#if unavailable}
              <Button
                class="block-product-card__add"
                intent="secondary"
                size="sm"
                disabled
                aria-describedby={titleId}
              >
                {unavailableLabel ?? addLabel}
              </Button>
            {:else}
              <Button
                class="block-product-card__add"
                size="sm"
                loading={adding}
                aria-describedby={titleId}
                onclick={() => onProductAdd?.(product.id)}
              >
                {addLabel}
              </Button>
            {/if}
          {/if}
          {#if actions}
            <div class="block-product-card__extra">{@render actions()}</div>
          {/if}
        </div>
      {/if}
    </div>
  </Card>
</svelte:element>

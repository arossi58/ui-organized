<!--
  A rating, as ProductCard and ProductHeader draw it: RatingGroup's stars, to
  the nearest half, and the count. Both are a picture (`aria-hidden`, and the
  stars `inert`, since a read-only RatingGroup still takes focus); the words
  beside them say each once. With an `href` it is the block's link. React's
  internal ProductRating renders the same markup.
-->
<script lang="ts">
  import { RatingGroup } from "@ui-organized/svelte";
  import {
    PRODUCT_LABELS,
    blockProductRatingStyles,
    productRatingLabel,
    productRatingMax,
    productRatingStars,
    productReviewsLabel,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "./BlockLinkButton.svelte";
  import type { ProductRatingProps } from "./types.js";

  let {
    rating,
    size,
    ratingLabel = PRODUCT_LABELS.rating,
    reviewsLabel = PRODUCT_LABELS.reviews,
    href,
    render,
  }: ProductRatingProps = $props();

  const className = $derived(blockProductRatingStyles({ size }));
  const words = $derived(productRatingLabel(ratingLabel, rating));
  const reviews = $derived(
    rating.count != null ? productReviewsLabel(reviewsLabel, rating.count) : "",
  );
</script>

{#snippet content()}
  <span class="block-product__stars" aria-hidden="true" inert>
    <RatingGroup
      readOnly
      allowHalf
      count={productRatingMax(rating)}
      value={productRatingStars(rating)}
      size="sm"
    />
  </span>
  {#if words !== ""}<span class="block-product__sr">{words}</span>{/if}
  {#if rating.count != null}
    <span class="block-product__reviews" aria-hidden="true">{rating.count}</span>
    {#if reviews !== ""}<span class="block-product__sr">{reviews}</span>{/if}
  {/if}
{/snippet}

{#if href != null}
  <BlockLinkButton link={{ href, label: "" }} {render} class={className}>
    {@render content()}
  </BlockLinkButton>
{:else}
  <div class={className}>{@render content()}</div>
{/if}

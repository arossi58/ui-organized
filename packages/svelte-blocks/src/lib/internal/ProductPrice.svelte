<!--
  A price, as ProductCard, ProductHeader, Cart and Checkout draw it: the
  amount, the price it was (struck through) and a note. Beside a `compareAt`,
  each amount carries hidden words ("Now", "Was") around it, so the two are
  told apart by more than a line through one of them, and each amount is
  written once. Nothing is drawn for an empty word. React's internal
  ProductPrice renders the same markup.
-->
<script lang="ts">
  import {
    PRODUCT_LABELS,
    blockProductPriceStyles,
    cx,
    productPriceLabelParts,
    productPriceReduced,
  } from "@ui-organized/blocks-core";
  import type { ProductPriceProps } from "./types.js";

  let {
    price,
    size,
    priceLabel = PRODUCT_LABELS.price,
    compareAtLabel = PRODUCT_LABELS.compareAt,
    class: className,
  }: ProductPriceProps = $props();

  const reduced = $derived(productPriceReduced(price));
  const now = $derived(productPriceLabelParts(priceLabel));
  const was = $derived(productPriceLabelParts(compareAtLabel));
</script>

<!-- Words only a screen reader gets. Each is written against the amount, with
     no white space of the template's own between them. -->
{#snippet sr(words: string)}{#if words !== ""}<span class="block-product__sr">{words}</span>{/if}{/snippet}

<p class={cx(blockProductPriceStyles({ size }), className)}>
  <span class="block-product__amount">{#if reduced}{@render sr(now.before)}{/if}{price.amount}{#if reduced}{@render sr(now.after)}{/if}</span>
  {#if reduced}
    <s class="block-product__compare">{@render sr(was.before)}{price.compareAt}{@render sr(was.after)}</s>
  {/if}
  {#if price.note != null}
    <span class="block-product__note">{price.note}</span>
  {/if}
</p>

<!--
  A heading and a toolbar over a list of products: equal cards, or a row each.

  The products are a list, so a screen reader hears how many there are, and
  each is a ProductCard whose title is a heading one level below the section's.
  The toolbar holds the caller's count, a slot and a sort Select. The count is
  plain text unless `announceCount` makes it a live region, for a page where
  nothing else (a CategoryFilters, say) announces the result. The block shows
  the products it is given: it doesn't fetch, sort, page or filter them, and it
  reports the chosen order rather than applying it. React's ProductGrid renders
  the same markup.
-->
<script lang="ts" generics="Item extends ProductGridProduct = ProductGridProduct">
  import { Select } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockProductGridStyles,
    cx,
    productGridCardLayout,
    productGridCardLevel,
    productGridColumns,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import ProductCard from "../ProductCard/ProductCard.svelte";
  import Section from "../Section/Section.svelte";
  import type { ProductGridProduct, ProductGridProps } from "../../types.js";

  let {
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
    sortValue = $bindable(),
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
    link,
    class: className,
    ...rest
  }: ProductGridProps<Item> = $props();

  // The order chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => sortValue, (next) => (sortValue = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const cardLevel = $derived(productGridCardLevel(headingLevel, hasTitle));
  const cardLayout = $derived(productGridCardLayout(variant));
  const hasTools = $derived(toolbar != null || sort != null);

  // The order chosen before any is given or picked: read once, as the Select's
  // own `defaultValue` is.
  // svelte-ignore state_referenced_locally
  const initialSort = defaultSortValue;
  // The Select's value: still the block's to decide, so an order the caller
  // holds stays chosen whatever is picked.
  const order = heldValue<string | undefined>(
    () => (kept.current !== undefined ? kept.current : initialSort),
    (next) => {
      if (next === undefined) return;
      kept.current = next;
      onSortChange?.(next);
    },
  );
</script>

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockProductGridStyles({ variant }), className)}
>
  <div class="block-product-grid__layout">
    {#if title != null}
      <BlockHeader {titleId} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-product-grid__body">
      {#if countLabel != null || hasTools}
        <div class="block-product-grid__toolbar">
          {#if countLabel != null}
            <p
              class="block-product-grid__count text-default-body-medium"
              role={announceCount ? "status" : undefined}
            >
              {countLabel}
            </p>
          {/if}
          {#if hasTools}
            <div class="block-product-grid__tools">
              {#if toolbar}
                <div class="block-product-grid__toolbar-slot">{@render toolbar()}</div>
              {/if}
              {#if sort != null}
                <div class="block-product-grid__sort">
                  <Select
                    size="sm"
                    label={sort.label}
                    options={sort.options}
                    bind:value={order.get, order.set}
                  />
                </div>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
      {#if products.length > 0}
        <ul
          class={cx(
            variant !== "list" &&
              blockGridStyles({ columns: productGridColumns(columns), gap: "md" }),
            "block-product-grid__list",
          )}
        >
          {#each products as product, index (product.id)}
            <!-- A product's own actions: drawn only for a product whose `actions` is set. -->
            {#snippet own()}{@render productActions?.(product, index)}{/snippet}
            <li class="block-product-grid__item">
              <ProductCard
                {product}
                layout={cardLayout}
                {aspectRatio}
                headingLevel={cardLevel}
                {addLabel}
                {unavailableLabel}
                {onProductAdd}
                adding={addingId != null && addingId === product.id}
                actions={productActions && product.actions != null ? own : undefined}
                {ratingLabel}
                {reviewsLabel}
                {compareAtLabel}
                {priceLabel}
                {link}
              />
            </li>
          {/each}
        </ul>
      {:else if noProducts}
        <div class="block-product-grid__empty">{@render noProducts()}</div>
      {/if}
    </div>
    {#if footer}
      <div class="block-product-grid__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>

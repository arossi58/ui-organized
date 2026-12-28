<!--
  The top of a product's page: its pictures, and beside them its name, price,
  options, quantity and the button that adds it to a cart.

  The buy box is a form, so Enter in the quantity field adds to the cart; the
  submit is prevented and reported through `onAddToCart`. The block holds no
  cart and formats no money: the price is the text it is given, and a price or
  stock line that changes with the selection is the caller's to pass. React's
  ProductHeader renders the same markup.
-->
<script lang="ts">
  import { tick } from "svelte";
  import {
    Button,
    Carousel,
    NumberField,
    SegmentedControl,
    Select,
    Tag,
  } from "@ui-organized/svelte";
  import {
    PRODUCT_LABELS,
    PRODUCT_MAX_QUANTITY,
    blockFocusFallback,
    blockProductHeaderStyles,
    clampQuantity,
    cx,
    defaultProductSelection,
    productImageKey,
    productHeaderFocusFallback,
    productImageLabel,
    productOptionType,
    productOptionValueLabel,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import EachSnippet from "../../internal/EachSnippet.svelte";
  import ProductPrice from "../../internal/ProductPrice.svelte";
  import ProductRating from "../../internal/ProductRating.svelte";
  import Section from "../Section/Section.svelte";
  import type {
    ProductHeaderImage,
    ProductHeaderOption,
    ProductHeaderProps,
    ProductHeaderSelection,
  } from "../../types.js";

  let {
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
    selection = $bindable(),
    defaultSelection,
    onSelectionChange,
    quantity = $bindable(),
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
    ratingLabel = PRODUCT_LABELS.rating,
    reviewsLabel = PRODUCT_LABELS.reviews,
    compareAtLabel = PRODUCT_LABELS.compareAt,
    priceLabel = PRODUCT_LABELS.price,
    link,
    class: className,
    ...rest
  }: ProductHeaderProps = $props();

  // The options and quantity chosen, kept past a change to a spread caller's props.
  const keptSelection = keptValue(() => selection, (next) => (selection = next));
  const keptQuantity = keptValue(() => quantity, (next) => (quantity = next));

  // One id for the title, and one from it for each swatch option's label.
  const titleId = $props.id();
  // Next disables itself on the last picture and Previous on the first, each
  // with focus still on it: focus goes to the other one.
  let layout: HTMLElement | undefined = $state();
  $effect(() => {
    if (layout) return blockFocusFallback(layout, productHeaderFocusFallback);
  });
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // The gallery's page: the carousel's, and the thumbnail marked as shown.
  let page = $state(0);
  const shown = $derived(Math.min(page, Math.max(images.length - 1, 0)));

  // What is chosen, and how many, before either is given or changed: read
  // once, as React's `useState` reads them.
  // svelte-ignore state_referenced_locally
  const initialSelection: ProductHeaderSelection = defaultSelection ?? {};
  // svelte-ignore state_referenced_locally
  const initialQuantity = defaultQuantity;

  // Whatever is held, an option always shows a value it lists.
  const chosen = $derived(
    defaultProductSelection(options, keptSelection.current ?? initialSelection),
  );
  function choose(name: string, value: string) {
    if (chosen[name] === value) return;
    const next = { ...chosen, [name]: value };
    keptSelection.current = next;
    onSelectionChange?.(next);
  }

  // A native radio checks itself when it is pressed. Should the caller hold
  // the selection, the group goes back to what is chosen.
  function chooseSwatch(option: ProductHeaderOption, value: string, group: Element | null) {
    choose(option.name, value);
    void tick().then(() => {
      for (const input of group?.querySelectorAll<HTMLInputElement>("input[type=radio]") ?? []) {
        input.checked = input.value === chosen[option.name];
      }
    });
  }

  // An emptied field stays empty while it is typed in; the quantity is the
  // last number it held.
  let emptied = $state(false);
  const count = $derived(clampQuantity(keptQuantity.current ?? initialQuantity, maxQuantity));
  function changeQuantity(next: number | null | undefined) {
    if (next == null || Number.isNaN(next)) {
      emptied = true;
      return;
    }
    emptied = false;
    const held = clampQuantity(next, maxQuantity);
    if (held === count) return;
    keptQuantity.current = held;
    onQuantityChange?.(held);
  }

  // The field's value: still the block's to decide, so a quantity the caller
  // holds comes back once the field is left.
  const amount = heldValue<number | null>(
    () => (emptied ? null : count),
    (next) => changeQuantity(next),
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (unavailable || adding) return;
    onAddToCart?.({ selection: chosen, quantity: count });
  }
</script>

<!-- A picture. Lazy, with its `width` and `height` holding its space until it loads. -->
{#snippet picture(image: ProductHeaderImage)}
  <img
    class="block-product-header__image"
    src={image.src}
    alt={image.alt}
    width={image.width}
    height={image.height}
    loading="lazy"
    decoding="async"
  />
{/snippet}

<!--
  One option. `button` is a SegmentedControl, the library's radio group of
  labelled buttons; `swatch` is a group of native radios, each drawn as its
  colour and named by its label; `select` is a Select.
-->
{#snippet choice(option: ProductHeaderOption, index: number)}
  {@const type = productOptionType(option)}
  {@const value = chosen[option.name]}
  <!-- The block still decides the value (`heldValue`): a control whose
       change the caller doesn't make goes back to what is chosen. -->
  {@const held = heldValue<string>(
    () => chosen[option.name] ?? "",
    (next) => {
      if (next != null) choose(option.name, next);
    },
  )}
  {#if type === "select"}
    <div class="block-product-header__option block-product-header__option--select">
      <Select
        label={option.label}
        options={option.values.map((entry) => ({
          value: entry.value,
          label: entry.label,
          disabled: entry.disabled,
        }))}
        bind:value={held.get, held.set}
        disabled={unavailable}
      />
    </div>
  {:else if type === "swatch"}
    {@const labelId = `${titleId}-option-${index}`}
    <div class="block-product-header__option block-product-header__option--swatch">
      <p class="block-product-header__option-label text-emphasis-body-medium">
        <span id={labelId}>{option.label}</span>
        {#if value !== undefined}
          <span class="block-product-header__option-value" aria-hidden="true">
            {productOptionValueLabel(option, { [option.name]: value })}
          </span>
        {/if}
      </p>
      <div class="block-product-header__swatches" role="radiogroup" aria-labelledby={labelId}>
        {#each option.values as entry (entry.value)}
          <label class="block-product-header__swatch">
            <input
              class="block-product-header__swatch-input"
              type="radio"
              name={option.name}
              value={entry.value}
              checked={entry.value === value}
              disabled={unavailable || entry.disabled}
              onchange={(event) =>
                chooseSwatch(option, entry.value, event.currentTarget.closest("[role=radiogroup]"))}
            />
            <span
              class="block-product-header__swatch-chip"
              aria-hidden="true"
              style:--block-product-header-swatch={entry.color}
            ></span>
            <span class="block-product__sr">{entry.label}</span>
          </label>
        {/each}
      </div>
    </div>
  {:else}
    <div class="block-product-header__option block-product-header__option--button">
      <!-- The control carries the same words as its name, so these are for the eye. -->
      <p class="block-product-header__option-label text-emphasis-body-medium" aria-hidden="true">
        {option.label}
      </p>
      <SegmentedControl
        aria-label={option.label}
        items={option.values.map((entry) => ({
          value: entry.value,
          label: entry.label,
          disabled: entry.disabled,
        }))}
        bind:value={held.get, (next) => held.set(next ?? undefined)}
        disabled={unavailable}
      />
    </div>
  {/if}
{/snippet}

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockProductHeaderStyles({ mediaPosition }), className)}
>
  <div bind:this={layout} class="block-product-header__layout">
    {#if images.length > 0}
      <div class="block-product-header__media">
        {#if images.length > 1}
          <EachSnippet list={images} each={picture}>
            {#snippet children(pictures)}
              <Carousel
                class="block-product-header__carousel"
                label={galleryLabel}
                bind:page={() => shown, (next) => (page = next ?? 0)}
                showIndicators={false}
                slides={images.map((image, index) => ({
                  id: productImageKey(image, index),
                  content: pictures[index],
                }))}
              />
            {/snippet}
          </EachSnippet>
          <ul class="block-product-header__thumbs">
            {#each images as image, index (productImageKey(image, index))}
              <li class="block-product-header__thumb">
                <button
                  type="button"
                  class="block-product-header__thumb-button"
                  aria-label={productImageLabel(imageLabel, index, images.length)}
                  aria-current={index === shown ? "true" : undefined}
                  onclick={() => (page = index)}
                >
                  <!-- The button is named by its position; the picture is the large one's. -->
                  <img
                    class="block-product-header__thumb-image"
                    src={image.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          {@render picture(images[0]!)}
        {/if}
      </div>
    {/if}
    <div class="block-product-header__info">
      {#if badges.length > 0}
        <ul class="block-product-header__badges">
          {#each badges as badge, index (`${index}:${badge.label}`)}
            <li class="block-product-header__badge">
              <Tag variant={badge.variant ?? "neutral"} appearance="subtle" size="sm">
                {badge.label}
              </Tag>
            </li>
          {/each}
        </ul>
      {/if}
      <BlockHeader {titleId} align="start" {title} {description} {headingLevel} />
      {#if rating != null}
        <ProductRating
          {rating}
          size="md"
          {ratingLabel}
          {reviewsLabel}
          href={ratingHref}
          render={link}
        />
      {/if}
      <ProductPrice {price} size="lg" {priceLabel} {compareAtLabel} />
      {#if stock != null}
        <p class="block-product-header__stock text-default-body-medium">{stock}</p>
      {/if}
      <form class="block-product-header__buy" onsubmit={submit}>
        {#if options.length > 0}
          <div class="block-product-header__options">
            {#each options as option, index (option.name)}
              {@render choice(option, index)}
            {/each}
          </div>
        {/if}
        <div class="block-product-header__purchase">
          {#if showQuantity}
            <NumberField
              class="block-product-header__quantity"
              label={quantityLabel}
              size="lg"
              bind:value={amount.get, amount.set}
              min={1}
              max={clampQuantity(maxQuantity, maxQuantity)}
              disabled={unavailable}
            />
          {/if}
          <div class="block-product-header__actions">
            <Button
              type="submit"
              size="lg"
              class="block-product-header__add"
              disabled={unavailable}
              loading={adding && !unavailable}
            >
              {unavailable ? unavailableLabel : addLabel}
            </Button>
            {@render actions?.()}
          </div>
        </div>
      </form>
      {#if details}
        <div class="block-product-header__details">{@render details()}</div>
      {/if}
    </div>
  </div>
  {#if children}
    <div class="block-product-header__extra">{@render children()}</div>
  {/if}
</Section>

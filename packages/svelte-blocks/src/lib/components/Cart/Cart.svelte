<!--
  A cart: its lines, each with a quantity field and a remove button, over the
  order's sums and the button that goes to pay. In a Sheet from the edge, or as
  a section of a page.

  The block holds no cart and does no sums. Every amount arrives as the text to
  show, and a change is reported by the line's id for the caller to make:
  `onLineQuantityChange`, `onLineRemove`. Once a removed line is gone, focus
  moves to the next line's remove button, or to the empty state. The drawer's
  popup is rendered only while it is open. React's Cart renders the same
  markup.
-->
<script lang="ts">
  import {
    Button,
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
    internalGlyph as glyph,
    type SheetContentProps,
  } from "@ui-organized/svelte";
  import {
    CART_LABELS,
    blockCartStyles,
    cx,
    formatCartLabel,
    nextCartFocus,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import OrderSummary from "../../internal/OrderSummary.svelte";
  import ProductPrice from "../../internal/ProductPrice.svelte";
  import Section from "../Section/Section.svelte";
  import CartQuantity from "./CartQuantity.svelte";
  import type { CartLine, CartProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  /** What the empty state's first tab stop may be. */
  const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");

  let {
    variant = "drawer",
    lines,
    summary,
    title,
    description,
    actions,
    headingLevel = 2,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    trigger,
    onLineQuantityChange,
    onLineRemove,
    quantityLabel = CART_LABELS.quantity,
    removeLabel = CART_LABELS.remove,
    compareAtLabel = CART_LABELS.compareAt,
    priceLabel = CART_LABELS.price,
    checkoutLabel,
    checkoutHref,
    onCheckout,
    checkingOut = false,
    continueLabel,
    continueHref,
    onContinue,
    empty,
    note,
    footer,
    statusLabel,
    link,
    as,
    tone,
    padding,
    width,
    class: className,
    ...rest
  }: CartProps = $props();

  // Whether the cart is open, kept past a change to a spread caller's props.
  const kept = keptValue(() => open, (next) => (open = next));

  const titleId = $props.id();
  const drawer = $derived(variant === "drawer");
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // Whether it is open before that is given or changed: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialOpen = defaultOpen;
  const isOpen = $derived(kept.current ?? initialOpen);
  function changeOpen(next: boolean) {
    kept.current = next;
    onOpenChange?.(next);
  }

  // Where focus goes once a removed line has left `lines`: decided when the
  // button is pressed, while the line's neighbours are still known.
  let main: HTMLDivElement | undefined = $state();
  let emptyRegion: HTMLDivElement | undefined = $state();
  let pending: { removed: string; next: string | null } | null = null;
  $effect(() => {
    const now = lines;
    const move = pending;
    if (move == null || now.some((line) => line.id === move.removed)) return;
    pending = null;
    const buttons = [
      ...(main?.querySelectorAll<HTMLElement>("[data-cart-line] .block-cart__remove") ?? []),
    ];
    const target =
      buttons.find(
        (button) => button.closest<HTMLElement>("[data-cart-line]")?.dataset.cartLine === move.next,
      ) ?? buttons[0];
    if (target != null) {
      target.focus();
      return;
    }
    (emptyRegion?.querySelector<HTMLElement>(FOCUSABLE) ?? emptyRegion)?.focus();
  });

  function remove(id: string) {
    pending = { removed: id, next: nextCartFocus(lines, id) };
    onLineRemove?.(id);
  }

  // A drawer's lines sit under the Sheet's h2; a page's, a level below its heading.
  const lineLevel = $derived(drawer ? 3 : Math.min(headingLevel + 1, 6));
</script>

<!-- One line: the picture, the title and what was chosen, the money, and the two controls. -->
{#snippet row(line: CartLine)}
  <li class="block-cart__line" data-cart-line={line.id}>
    {#if line.image != null}
      <div class="block-cart__media">
        <img
          class="block-cart__image"
          src={line.image.src}
          alt={line.image.alt}
          width={line.image.width}
          height={line.image.height}
          loading="lazy"
          decoding="async"
        />
      </div>
    {/if}
    <div class="block-cart__text">
      <svelte:element this={`h${lineLevel}`} class="block-cart__title text-emphasis-body-medium">
        {#if line.href != null}
          <BlockLinkButton
            link={{ label: line.title, href: line.href }}
            render={link}
            class="block-cart__link"
          />
        {:else}
          {line.title}
        {/if}
      </svelte:element>
      {#if line.description != null}
        <p class="block-cart__description text-default-body-small">{line.description}</p>
      {/if}
      {#if line.note != null}
        <p class="block-cart__note text-default-body-small">{line.note}</p>
      {/if}
    </div>
    {#if line.total != null}
      <ProductPrice
        price={line.price}
        size="sm"
        class="block-cart__unit text-default-body-medium"
        {compareAtLabel}
        {priceLabel}
      />
    {/if}
    <div class="block-cart__controls">
      <CartQuantity
        {line}
        label={formatCartLabel(quantityLabel, { title: line.title })}
        onQuantityChange={onLineQuantityChange}
      />
      <Button
        intent="ghost"
        size="sm"
        icon={glyph("trash")}
        aria-label={formatCartLabel(removeLabel, { title: line.title })}
        class="block-cart__remove"
        onclick={() => remove(line.id)}
      />
    </div>
    {#if line.total != null}
      <p class="block-cart__money text-emphasis-body-medium">{line.total}</p>
    {:else}
      <ProductPrice
        price={line.price}
        size="sm"
        class="block-cart__money text-emphasis-body-medium"
        {compareAtLabel}
        {priceLabel}
      />
    {/if}
  </li>
{/snippet}

{#snippet body()}
  {#if lines.length > 0}
    <div bind:this={main} class="block-cart__main">
      <ul class="block-cart__lines">
        {#each lines as line (line.id)}
          {@render row(line)}
        {/each}
      </ul>
    </div>
    <div class="block-cart__aside">
      {#if note}
        <div class="block-cart__note-slot">{@render note()}</div>
      {/if}
      {#if summary != null}
        <OrderSummary {summary} />
      {/if}
      <div class="block-cart__actions">
        {#if checkoutHref != null}
          <BlockLinkButton
            link={{
              label: checkoutLabel,
              href: checkoutHref,
              onClick: onCheckout ? () => onCheckout() : undefined,
            }}
            render={link}
            intent="primary"
            loading={checkingOut}
            class="block-cart__checkout"
          />
        {:else}
          <Button class="block-cart__checkout" loading={checkingOut} onclick={() => onCheckout?.()}>
            {checkoutLabel}
          </Button>
        {/if}
        {#if continueLabel != null}
          {#if continueHref != null}
            <BlockLinkButton
              link={{
                label: continueLabel,
                href: continueHref,
                onClick: onContinue ? () => onContinue() : undefined,
              }}
              render={link}
              intent="secondary"
              class="block-cart__continue"
            />
          {:else}
            <Button
              intent="secondary"
              class="block-cart__continue"
              onclick={() => {
                if (drawer) changeOpen(false);
                onContinue?.();
              }}
            >
              {continueLabel}
            </Button>
          {/if}
        {/if}
      </div>
      {#if footer}
        <div class="block-cart__footer">{@render footer()}</div>
      {/if}
    </div>
  {:else}
    <div bind:this={emptyRegion} class="block-cart__empty" tabindex="-1">{@render empty?.()}</div>
  {/if}
  <p class="block-cart__status" role="status">{statusLabel}</p>
{/snippet}

{#if drawer}
  <Sheet open={isOpen} onOpenChange={changeOpen}>
    {#if trigger}
      <SheetTrigger>
        {#snippet asChild(props)}{@render trigger(props)}{/snippet}
      </SheetTrigger>
    {/if}
    {#if isOpen}
      <SheetContent
        side="end"
        size="md"
        {...rest as SheetContentProps}
        class={cx(blockCartStyles({ variant }), className)}
      >
        <div class="block-cart__header">
          <SheetTitle>{title}</SheetTitle>
          {#if description != null}
            <SheetDescription>{description}</SheetDescription>
          {/if}
        </div>
        {@render body()}
      </SheetContent>
    {/if}
  </Sheet>
{:else}
  <Section
    aria-labelledby={named ? undefined : titleId}
    {...rest}
    {tone}
    {padding}
    {width}
    {as}
    class={cx(blockCartStyles({ variant }), className)}
  >
    <div class="block-cart__layout">
      <BlockHeader {titleId} {title} {description} {actions} {headingLevel} />
      <div class="block-cart__body">{@render body()}</div>
    </div>
  </Section>
{/if}

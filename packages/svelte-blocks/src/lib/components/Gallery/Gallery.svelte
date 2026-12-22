<!--
  A grid of images, a masonry of them at their own heights, or a carousel,
  under a heading, each with its caption.

  The images are a list, so a screen reader hears how many there are, and
  each with a caption is a figure. With `lightbox`, each is a button that
  opens a dialog holding every image in a carousel, at the one pressed. The
  dialog is only rendered while open, and closing it puts focus on the button
  of the image it closed on. React's Gallery renders the same markup.
-->
<script lang="ts">
  import { Carousel, Dialog, DialogContent } from "@ui-organized/svelte";
  import {
    blockGalleryListStyles,
    blockGalleryStyles,
    cx,
    galleryKeyIndex,
    returnGalleryFocus,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import EachSnippet from "../../internal/EachSnippet.svelte";
  import Section from "../Section/Section.svelte";
  import type { GalleryImage, GalleryProps } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    images,
    variant = "grid",
    columns = 3,
    aspectRatio = "landscape",
    align = "center",
    lightbox = false,
    lightboxLabel = "Image viewer",
    label = "Gallery",
    class: className,
    ...rest
  }: GalleryProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // The carousel's page, held here so the lightbox can leave it on the image
  // it closed on, and so only that slide's button is in the tab order.
  let page = $state(0);
  // The lightbox: whether it is open, the image it shows, the button that
  // opened it, and what had focus then (the button, or in Safari, which never
  // focuses a clicked button, whatever had it before).
  let open = $state(false);
  let index = $state(0);
  let opener: HTMLButtonElement | null = null;
  let focused: Element | null = null;
  let cancelFocus: (() => void) | undefined;
  $effect(() => () => cancelFocus?.());

  // Each image's button, filed under the key its image is drawn by: its id,
  // or failing that its place in the list. Not by place alone, since a grid
  // keyed by id moves an image's button along with it when the list changes,
  // and Svelte never moves a `bind:this` made inside a snippet: an array of
  // buttons by place goes stale, and closing would focus another image's.
  const buttons = new Map<string | number, HTMLButtonElement>();
  const keyOf = (image: GalleryImage | undefined, at: number) => image?.id ?? at;

  /** Files a button under its image's key, and again whenever that key changes. */
  function fileButton(button: HTMLButtonElement, key: string | number) {
    // Another button may have taken the key since, if the images moved round:
    // the key is then that one's to keep.
    const drop = () => {
      if (buttons.get(key) === button) buttons.delete(key);
    };
    buttons.set(key, button);
    return {
      update(next: string | number) {
        drop();
        key = next;
        buttons.set(key, button);
      },
      destroy: drop,
    };
  }

  const count = $derived(images.length);
  const current = $derived(Math.min(index, count - 1));
  const showing = $derived(lightbox && open && count > 0);

  function openAt(at: number, button: HTMLButtonElement) {
    cancelFocus?.();
    opener = button;
    focused = button.ownerDocument.activeElement;
    index = at;
    open = true;
  }

  function close() {
    const closedOn = current;
    open = false;
    if (variant === "carousel") page = closedOn;
    const target = buttons.get(keyOf(images[closedOn], closedOn));
    if (target) cancelFocus = returnGalleryFocus(target, [opener, focused]);
  }

  // The arrows move from anywhere in the dialog. A key the carousel's own
  // parts have already handled (its dots, or its track once focused) is
  // marked handled, and left alone here.
  function onViewerKeyDown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
    if (event.defaultPrevented) return;
    const dir = getComputedStyle(event.currentTarget).direction === "rtl" ? "rtl" : "ltr";
    const next = galleryKeyIndex(event, current, count, dir);
    if (next == null) return;
    event.preventDefault();
    index = next;
  }
</script>

<!-- The picture itself. Lazy, so a long gallery loads as it is scrolled to;
     its `width` and `height` hold its space until then. -->
{#snippet picture(image: GalleryImage, className: string)}
  <img
    class={className}
    src={image.src}
    alt={image.alt}
    width={image.width}
    height={image.height}
    loading="lazy"
    decoding="async"
  />
{/snippet}

{#snippet figure(image: GalleryImage, at: number)}
  <figure class="block-gallery__figure">
    {#if lightbox}
      <!-- A slide out of view is hidden from screen readers, so its button
           leaves the tab order too. -->
      <button
        use:fileButton={keyOf(image, at)}
        type="button"
        class="block-gallery__open"
        aria-haspopup="dialog"
        tabindex={variant === "carousel" && at !== page ? -1 : undefined}
        onclick={(event) => openAt(at, event.currentTarget)}
      >
        {@render picture(image, "block-gallery__image")}
      </button>
    {:else}
      {@render picture(image, "block-gallery__image")}
    {/if}
    {#if image.caption != null}
      <figcaption class="block-gallery__caption text-default-body-small">{image.caption}</figcaption>
    {/if}
  </figure>
{/snippet}

{#snippet view(image: GalleryImage)}
  <figure class="block-gallery__view">
    {@render picture(image, "block-gallery__view-image")}
    {#if image.caption != null}
      <figcaption class="block-gallery__view-caption text-default-body-medium">
        {image.caption}
      </figcaption>
    {/if}
  </figure>
{/snippet}

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockGalleryStyles({ variant, align, aspectRatio }), className)}
>
  <div class="block-gallery__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if variant === "carousel"}
      <EachSnippet list={images} each={figure}>
        {#snippet children(figures)}
          <Carousel
            class="block-gallery__carousel"
            {label}
            bind:page
            slides={images.map((image, at) => ({
              id: image.id ?? String(at),
              content: figures[at],
            }))}
          />
        {/snippet}
      </EachSnippet>
    {:else}
      <ul class={blockGalleryListStyles({ variant, columns })}>
        {#each images as image, at (image.id ?? at)}
          <li class="block-gallery__item">{@render figure(image, at)}</li>
        {/each}
      </ul>
    {/if}
  </div>
  {#if showing}
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        size="lg"
        class="block-gallery__lightbox"
        aria-label={lightboxLabel}
        onkeydown={onViewerKeyDown}
      >
        <EachSnippet list={images} each={view}>
          {#snippet children(views)}
            <Carousel
              class="block-gallery__viewer"
              page={current}
              onPageChange={(next) => (index = next)}
              slides={images.map((image, at) => ({
                id: image.id ?? String(at),
                content: views[at],
              }))}
            />
          {/snippet}
        </EachSnippet>
      </DialogContent>
    </Dialog>
  {/if}
</Section>

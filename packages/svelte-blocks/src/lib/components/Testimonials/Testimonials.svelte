<!--
  A heading over what customers say: each quote with who said it, and their
  rating if there is one.

  Each quote is a figure, its words a blockquote and its author the caption,
  so a screen reader hears who said what. A rating's stars are decoration; the
  rating is also written out. A marquee pauses from its button or while
  hovered, and for readers who prefer less motion, does not move at all.
  React's Testimonials renders the same markup.
-->
<script lang="ts" generics="Item extends TestimonialItem">
  import {
    AvatarLabel,
    Card,
    Carousel,
    Icon,
    internalGlyph as glyph,
    Marquee,
  } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockTestimonialsStyles,
    cx,
    testimonialRating,
    testimonialsColumns,
    testimonialStars,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import EachSnippet from "../../internal/EachSnippet.svelte";
  import Section from "../Section/Section.svelte";
  import type { TestimonialItem, TestimonialsProps } from "../../types.js";

  const defaultRatingLabel = (rating: number, max: number) => `Rated ${rating} out of ${max}`;

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    align = "center",
    columns,
    perSlide = 1,
    ratingMax = 5,
    ratingLabel = defaultRatingLabel,
    label = "Testimonials",
    speed = 30,
    pauseLabel = "Pause testimonials",
    playLabel = "Play testimonials",
    itemLogo,
    footer,
    class: className,
    ...rest
  }: TestimonialsProps<Item> = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  /* By id, else by place: two quotes by one author with no ids would share a
     key, which Svelte throws on. */
  const key = (item: Item, index: number) => item.id ?? String(index);

  /** A carousel's slides: `perSlide` quotes each, with their indices in `items`. */
  const slides = $derived.by(() => {
    if (variant !== "carousel") return [];
    const groups: { id: string; start: number; items: Item[] }[] = [];
    for (let start = 0; start < items.length; start += perSlide) {
      const group = items.slice(start, start + perSlide);
      groups.push({ id: group.map((item, at) => key(item, start + at)).join("|"), start, items: group });
    }
    return groups;
  });
</script>

<!-- One quote, as a figure: what was said, then who said it. -->
{#snippet quote(item: Item, index: number, featured: boolean)}
  <figure class={cx("block-testimonial", featured && "block-testimonial--featured")}>
    {#if item.logo != null && itemLogo}
      <div class="block-testimonial__logo">{@render itemLogo(item, index)}</div>
    {/if}
    {#if item.rating != null}
      <div class="block-testimonial__rating">
        <span class="block-testimonial__stars" aria-hidden="true">
          {#each testimonialStars(item.rating, ratingMax) as filled, star (star)}
            <span
              class={cx("block-testimonial__star", filled && "block-testimonial__star--filled")}
            >
              <Icon name={glyph("star")} size={featured ? 24 : 20} />
            </span>
          {/each}
        </span>
        <span class="block-testimonial__sr">
          {ratingLabel(testimonialRating(item.rating, ratingMax), ratingMax)}
        </span>
      </div>
    {/if}
    <blockquote
      class={cx(
        "block-testimonial__quote",
        featured ? "text-default-heading-medium" : "text-default-body-large",
      )}
    >
      <p>{item.quote}</p>
    </blockquote>
    <figcaption class="block-testimonial__author">
      <AvatarLabel
        name={item.author.name}
        description={item.author.description}
        src={item.author.avatar}
        size={featured ? "lg" : "md"}
      />
    </figcaption>
  </figure>
{/snippet}

{#snippet card(item: Item, index: number)}
  <Card padding="none" class="block-testimonials__card">{@render quote(item, index, false)}</Card>
{/snippet}

{#snippet slide(group: { start: number; items: Item[] })}
  <div class={cx("block-testimonials__slide", `block-testimonials__slide--${perSlide}`)}>
    {#each group.items as item, offset (item.id ?? offset)}
      {#if perSlide === 1}
        {@render quote(item, group.start + offset, true)}
      {:else}
        {@render card(item, group.start + offset)}
      {/if}
    {/each}
  </div>
{/snippet}

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockTestimonialsStyles({ variant, align }), className)}
>
  <div class="block-testimonials__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if variant === "carousel"}
      <EachSnippet list={slides} each={slide}>
        {#snippet children(contents)}
          <Carousel
            class="block-testimonials__carousel"
            {label}
            slides={slides.map((group, index) => ({ id: group.id, content: contents[index] }))}
            spacing="var(--spacing-space-06)"
          />
        {/snippet}
      </EachSnippet>
    {:else if variant === "marquee"}
      <!-- The cards sit space-06 apart, as a slide's do. The pause button is
           the Marquee's own, named for what it holds. -->
      <EachSnippet list={items} each={card}>
        {#snippet children(cards)}
          <Marquee
            class="block-testimonials__marquee"
            items={items.map((item, index) => ({ id: key(item, index), content: cards[index] }))}
            {speed}
            spacing="var(--spacing-space-06)"
            pauseOnInteraction
            {pauseLabel}
            {playLabel}
          />
        {/snippet}
      </EachSnippet>
    {:else if variant === "featured"}
      <div class="block-testimonials__featured">
        {#each items as item, index (item.id ?? index)}
          {@render quote(item, index, true)}
        {/each}
      </div>
    {:else}
      <ul
        class={cx(
          blockGridStyles({ columns: columns ?? testimonialsColumns(items.length), gap: "md" }),
          "block-testimonials__list",
        )}
      >
        {#each items as item, index (item.id ?? index)}
          <li class="block-testimonials__item">{@render card(item, index)}</li>
        {/each}
      </ul>
    {/if}
    {#if footer != null}
      <div class="block-testimonials__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>

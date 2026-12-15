<!--
  The entry card BlogPosts and Portfolio share: an `<article>` holding a Card
  with the picture, the tags, the title and the text.

  With a link, the title is the link, stretched over the whole card by CSS, so
  the card is one tab stop named by its title. The picture is lazy, and its
  `width` and `height` hold its space until it loads. React's internal Entry
  renders the same markup.
-->
<script lang="ts">
  import { Card, Tag } from "@ui-organized/svelte";
  import { blockEntryStyles, cx } from "@ui-organized/blocks-core";
  import BlockLinkButton from "./BlockLinkButton.svelte";
  import type { BlockEntryProps } from "./types.js";

  let {
    layout,
    level,
    image,
    tags,
    tagsFirst,
    title,
    text,
    link,
    render,
    children,
  }: BlockEntryProps = $props();

  const linked = $derived(link.href != null);
</script>

<!-- The entry's tags, each a subtle neutral Tag, as a list. -->
{#snippet tagList()}
  {#if tags != null && tags.length > 0}
    <ul class="block-entry__tags">
      {#each tags as tag, index (index)}
        <li><Tag variant="neutral" appearance="subtle" size="sm">{tag}</Tag></li>
      {/each}
    </ul>
  {/if}
{/snippet}

<article class={blockEntryStyles({ layout, linked })}>
  <Card padding="none" class="block-entry__card">
    {#if image != null}
      <div class="block-entry__media">
        <img
          class="block-entry__image"
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading="lazy"
          decoding="async"
        />
      </div>
    {/if}
    <div class="block-entry__body">
      {#if tagsFirst}{@render tagList()}{/if}
      <svelte:element
        this={`h${level}`}
        class={cx(
          "block-entry__title",
          layout === "feature" ? "text-strong-heading-medium" : "text-strong-heading-small",
        )}
      >
        {#if linked}
          <BlockLinkButton
            link={{ id: link.id, label: title, href: link.href, onClick: link.onClick }}
            {render}
            class="block-entry__link"
          />
        {:else}
          {title}
        {/if}
      </svelte:element>
      {#if text != null}
        <p class="block-entry__text text-default-body-medium">{text}</p>
      {/if}
      {#if !tagsFirst}{@render tagList()}{/if}
      {@render children?.()}
    </div>
  </Card>
</article>

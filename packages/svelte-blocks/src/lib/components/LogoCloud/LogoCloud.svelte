<!--
  The names a product is known by, as a row of logos under or beside a line
  that says who they are.

  Each logo is a picture named by its `name`, so a screen reader hears the
  names, not the file names. In a grid they are a list, and a logo with an
  `href` is a link. Each picture is `itemLogo`, or without it the logo's own
  `logo`, as React draws it. In a marquee every copy the marquee draws holds
  every logo, each drawn again. React's LogoCloud renders the same markup.
-->
<script lang="ts" generics="Item extends LogoCloudItem">
  import { Marquee } from "@ui-organized/svelte";
  import { blockLogoCloudStyles, cx, logoCloudColumns } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import EachSnippet from "../../internal/EachSnippet.svelte";
  import Section from "../Section/Section.svelte";
  import type { LogoCloudItem, LogoCloudProps } from "../../types.js";

  let {
    title,
    headingLevel = 2,
    logos,
    itemLogo,
    variant = "grid",
    align = "center",
    columns,
    speed,
    link,
    class: className,
    ...rest
  }: LogoCloudProps<Item> = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const key = (logo: Item) => logo.id ?? logo.name;
</script>

<!-- The logo as a picture with a name, whatever it is drawn with. -->
{#snippet mark(logo: Item, index: number)}
  <span class="block-logo-cloud__logo" role="img" aria-label={logo.name}>
    {#if itemLogo}
      {@render itemLogo(logo, index)}
    {:else if typeof logo.logo === "function"}
      {@render logo.logo()}
    {:else}
      {logo.logo}
    {/if}
  </span>
{/snippet}

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockLogoCloudStyles({ variant, align }), className)}
>
  <div class="block-logo-cloud__layout">
    {#if title != null}
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-logo-cloud__title text-emphasis-body-large"
      >
        {title}
      </svelte:element>
    {/if}
    {#if variant === "marquee"}
      <!-- The logos sit four space-06 steps apart, about as far as a grid's
           are at its widest. -->
      <EachSnippet list={logos} each={mark}>
        {#snippet children(marks)}
          <Marquee
            class="block-logo-cloud__marquee"
            items={logos.map((logo, index) => ({ id: key(logo), content: marks[index] }))}
            {speed}
            spacing="calc(var(--spacing-space-06) * 4)"
            pauseOnInteraction
          />
        {/snippet}
      </EachSnippet>
    {:else}
      <ul
        class={cx(
          "block-logo-cloud__list",
          `block-logo-cloud__list--cols-${columns ?? logoCloudColumns(logos.length)}`,
        )}
      >
        {#each logos as logo, index (logo.id ?? index)}
          <li class="block-logo-cloud__item">
            {#if logo.href != null}
              <BlockLinkButton link={{ ...logo, label: logo.name }} render={link}>
                {@render mark(logo, index)}
              </BlockLinkButton>
            {:else}
              {@render mark(logo, index)}
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</Section>

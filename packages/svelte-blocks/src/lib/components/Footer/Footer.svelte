<!--
  The foot of a page: the brand, the site's links, and a legal row. The `inline`
  variant puts them all on one row that wraps, for a small site.

  It renders a `<footer>`, which is the page's footer landmark when it isn't
  inside an `<article>`, `<main>` or `<section>`. Its links are a nav named
  "Footer", and in the `columns` variant each column's title is a heading, so
  the columns can be jumped between. React's Footer renders the same markup.
-->
<script lang="ts">
  import { blockFooterStyles, cx } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { BlockLink, FooterProps } from "../../types.js";

  let {
    variant: variantProp,
    brand,
    tagline,
    newsletter,
    columns,
    links,
    social,
    legal,
    legalLinks,
    navLabel = "Footer",
    headingLevel = 2,
    link,
    as = "footer",
    class: className,
    ...rest
  }: FooterProps = $props();

  const variant = $derived(variantProp ?? (columns ? "columns" : "simple"));
  const hasBrand = $derived(brand != null || tagline != null || newsletter != null);
  const hasNav = $derived(
    variant === "columns" ? (columns?.length ?? 0) > 0 : (links?.length ?? 0) > 0,
  );
  const hasLegalLinks = $derived((legalLinks?.length ?? 0) > 0);
  const hasBottom = $derived(legal != null || hasLegalLinks || social != null);
</script>

{#snippet linkList(list: BlockLink[], className?: string)}
  <ul class={cx("block-footer__list", className)}>
    {#each list as item, index (item.id ?? index)}
      <li><BlockLinkButton link={item} render={link} size="sm" /></li>
    {/each}
  </ul>
{/snippet}

{#snippet nav()}
  <nav class="block-footer__nav" aria-label={navLabel}>
    {#if variant === "columns"}
      <div class="block-footer__columns">
        {#each columns ?? [] as column, index (column.id ?? index)}
          <div class="block-footer__column">
            <svelte:element
              this={`h${headingLevel}`}
              class="block-footer__column-title text-strong-body-medium"
            >
              {column.title}
            </svelte:element>
            {@render linkList(column.links)}
          </div>
        {/each}
      </div>
    {:else}
      {@render linkList(links ?? [], "block-footer__links")}
    {/if}
  </nav>
{/snippet}

{#snippet legalParts()}
  {#if legal != null}
    <p class="block-footer__legal text-default-body-medium">{legal}</p>
  {/if}
  {#if hasLegalLinks}
    {@render linkList(legalLinks ?? [], "block-footer__legal-links")}
  {/if}
  {#if social != null}
    <div class="block-footer__social">{@render social()}</div>
  {/if}
{/snippet}

<Section {as} {...rest} class={cx(blockFooterStyles({ variant }), className)}>
  <div class="block-footer__layout">
    {#if variant === "inline"}
      <!-- One row of the parts themselves, with no top and bottom rows to rule
           apart. The tagline and newsletter belong to the stacked variants. -->
      {#if brand != null}
        <div class="block-footer__logo">{@render brand()}</div>
      {/if}
      {#if hasNav}
        {@render nav()}
      {/if}
      {@render legalParts()}
    {:else}
      {#if hasBrand || hasNav}
        <div class="block-footer__top">
          {#if hasBrand}
            <div class="block-footer__brand">
              {#if brand != null}
                <div class="block-footer__logo">{@render brand()}</div>
              {/if}
              {#if tagline != null}
                <p class="block-footer__tagline text-default-body-medium">{tagline}</p>
              {/if}
              {#if newsletter != null}
                <div class="block-footer__newsletter">{@render newsletter()}</div>
              {/if}
            </div>
          {/if}
          {#if hasNav}
            {@render nav()}
          {/if}
        </div>
      {/if}
      {#if hasBottom}
        <div class="block-footer__bottom">{@render legalParts()}</div>
      {/if}
    {/if}
  </div>
</Section>

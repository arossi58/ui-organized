<!--
  A "link in bio" page: an avatar, a name, a line, a stack of full-width links
  and a row of social icons, in one narrow column.

  A whole small page rather than a band in one, so it is a `<div>` to render
  as the page's `<main>` (`as="main"`), and its name is the page's `<h1>`. The
  links are a list in a navigation landmark; a social link drawn as an icon is
  named by its label. The avatar is hidden from a screen reader, since the
  name is beside it. React's LinkPage renders the same markup.
-->
<script lang="ts">
  import { Avatar } from "@ui-organized/svelte";
  import {
    blockLinkPageStyles,
    blockToneAttributes,
    cx,
    linkPageItemIntent,
    linkPageItemKey,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import type { LinkPageProps } from "../../types.js";

  let {
    name,
    avatar,
    description,
    links,
    socials,
    footer,
    tone = "default",
    fill = true,
    headingLevel = 1,
    linksLabel = "Links",
    socialsLabel = "Social profiles",
    link,
    as = "div",
    class: className,
    ...rest
  }: LinkPageProps = $props();
</script>

<svelte:element
  this={as}
  {...rest}
  {...blockToneAttributes(tone)}
  class={cx(blockLinkPageStyles({ tone, fill }), className)}
>
  <div class="block-link-page__inner">
    <header class="block-link-page__header">
      <Avatar
        class="block-link-page__avatar"
        aria-hidden="true"
        size="xl"
        {name}
        src={avatar}
        alt=""
      />
      <svelte:element
        this={`h${headingLevel}`}
        class="block-link-page__name text-strong-heading-medium"
      >
        {name}
      </svelte:element>
      {#if description != null}
        <p class="block-link-page__description text-default-body-medium">{description}</p>
      {/if}
    </header>
    {#if links.length > 0}
      <nav class="block-link-page__nav" aria-label={linksLabel}>
        <ul class="block-link-page__links">
          {#each links as item (linkPageItemKey(item))}
            <li class="block-link-page__item">
              <BlockLinkButton
                link={item}
                render={link}
                intent={linkPageItemIntent(item)}
                size="lg"
                startIcon={item.icon}
                class="block-link-page__link"
              >
                <span class="block-link-page__text">
                  <span class="block-link-page__label">{item.label}</span>
                  {#if item.description != null}
                    <span class="block-link-page__detail text-default-body-small">
                      {item.description}
                    </span>
                  {/if}
                </span>
              </BlockLinkButton>
            </li>
          {/each}
        </ul>
      </nav>
    {/if}
    {#if socials != null && socials.length > 0}
      <ul class="block-link-page__socials" aria-label={socialsLabel}>
        {#each socials as social (linkPageItemKey(social))}
          <li>
            {#if social.icon != null}
              <BlockLinkButton
                link={social}
                render={link}
                intent="ghost"
                size="md"
                icon={social.icon}
                aria-label={social.label}
              />
            {:else}
              <BlockLinkButton link={social} render={link} />
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if footer}
      <div class="block-link-page__footer text-default-body-small">{@render footer()}</div>
    {/if}
  </div>
</svelte:element>

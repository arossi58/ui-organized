<!--
  The top of one entry's page, such as a post, an event or a case study: a
  trail back to its collection, its tags, its title, who wrote it and when, a
  row of facts, a countdown, actions and a cover.

  The text comes first in the document in every layout, so the title is the
  first thing a screen reader meets. In `cover` the text is laid over the
  media on a scrim, in the dark mode's colours whatever the page's mode.

  The trail is the library Breadcrumb's own markup and classes, written out
  because Breadcrumb draws a crumb as a plain `<a href>` and nothing else: a
  crumb here goes through the block's `link` snippet. A test renders
  Breadcrumb beside it and fails on any difference. React's DetailHeader
  renders the same markup.
-->
<script lang="ts">
  import {
    AvatarLabel,
    DescriptionList,
    DescriptionListItem,
    Icon,
    internalGlyph as glyph,
    Tag,
  } from "@ui-organized/svelte";
  import {
    DETAIL_HEADER_COVER_THEME,
    blockDetailHeaderStyles,
    cx,
    detailHeaderCrumbKey,
    detailHeaderCrumbKind,
    detailHeaderIsCover,
  } from "@ui-organized/blocks-core";
  import BlockCountdown from "../../internal/BlockCountdown.svelte";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { DetailHeaderBreadcrumb, DetailHeaderProps } from "../../types.js";

  let {
    layout = "stacked",
    align = "start",
    breadcrumbs,
    breadcrumbLabel = "Breadcrumb",
    tags,
    eyebrow,
    title,
    description,
    headingLevel = 1,
    byline,
    meta,
    countdown,
    onCountdownComplete,
    actions,
    media,
    mediaPosition = "end",
    link,
    class: className,
    ...rest
  }: DetailHeaderProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const hasMedia = $derived(media != null);
  const cover = $derived(detailHeaderIsCover(layout, hasMedia));
</script>

<!-- A crumb's link: the caller's element with the crumb's class and click, or an `<a href>`. -->
{#snippet crumbLink(crumb: DetailHeaderBreadcrumb)}
  {#if link}
    {#snippet label()}{crumb.label}{/snippet}
    {@render link(
      crumb,
      () => ({
        class: "breadcrumb__link",
        ...(crumb.onClick ? { onclick: crumb.onClick } : {}),
      }),
      label,
    )}
  {:else}
    <a href={crumb.href} class="breadcrumb__link" onclick={crumb.onClick}>{crumb.label}</a>
  {/if}
{/snippet}

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(
    blockDetailHeaderStyles({ layout, align, mediaPosition, media: hasMedia }),
    className,
  )}
>
  <div class="block-detail-header__layout">
    <div class="block-detail-header__body" data-theme={cover ? DETAIL_HEADER_COVER_THEME : undefined}>
      {#if breadcrumbs != null && breadcrumbs.length > 0}
        <nav
          aria-label={breadcrumbLabel}
          class="breadcrumb text-default-body-medium block-detail-header__breadcrumbs"
        >
          <ol class="breadcrumb__list">
            {#each breadcrumbs as crumb, index (detailHeaderCrumbKey(crumb, index))}
              {@const kind = detailHeaderCrumbKind(index, breadcrumbs.length, Boolean(crumb.href))}
              <li class="breadcrumb__item">
                {#if kind === "link"}
                  {@render crumbLink(crumb)}
                {:else}
                  <span
                    class="breadcrumb__current"
                    aria-current={kind === "current" ? "page" : undefined}
                  >
                    {crumb.label}
                  </span>
                {/if}
                {#if kind !== "current"}
                  <span class="breadcrumb__separator" aria-hidden="true">
                    <Icon name={glyph("chevron-right")} size={16} />
                  </span>
                {/if}
              </li>
            {/each}
          </ol>
        </nav>
      {/if}
      <div class="block-detail-header__heading">
        {#if tags != null && tags.length > 0}
          <ul class="block-detail-header__tags">
            {#each tags as tag, index (index)}
              <li><Tag variant="brand" appearance="subtle">{tag}</Tag></li>
            {/each}
          </ul>
        {/if}
        <BlockHeader {titleId} {align} {eyebrow} {title} {description} {headingLevel} />
      </div>
      {#if byline != null}
        <div class="block-detail-header__byline">
          <AvatarLabel
            name={byline.author.name}
            description={byline.author.description}
            src={byline.author.avatar}
            size="md"
          />
          {#if byline.date != null || byline.detail != null}
            <p class="block-detail-header__published text-default-body-medium">
              {#if byline.date != null}
                <time class="block-detail-header__date" datetime={byline.dateTime}>
                  {byline.date}
                </time>
              {/if}
              {#if byline.detail != null}
                <span class="block-detail-header__detail">{byline.detail}</span>
              {/if}
            </p>
          {/if}
        </div>
      {/if}
      {#if meta != null && meta.length > 0}
        <DescriptionList layout="stacked" class="block-detail-header__meta">
          {#each meta as item, index (index)}
            <DescriptionListItem term={item.label}>
              {#if item.href != null}
                <BlockLinkButton
                  link={{ label: item.value, href: item.href, onClick: item.onClick }}
                  render={link}
                  intent="link"
                />
              {:else}
                {item.value}
              {/if}
            </DescriptionListItem>
          {/each}
        </DescriptionList>
      {/if}
      {#if countdown != null}
        <BlockCountdown
          {countdown}
          class="block-detail-header__countdown"
          placeholderClass="block-detail-header__placeholder"
          size="lg"
          variant="boxed"
          onComplete={onCountdownComplete}
        />
      {/if}
      {#if actions}
        <div class="block-detail-header__actions">{@render actions()}</div>
      {/if}
    </div>
    {#if media}
      <div class="block-detail-header__media">{@render media()}</div>
    {/if}
  </div>
</Section>

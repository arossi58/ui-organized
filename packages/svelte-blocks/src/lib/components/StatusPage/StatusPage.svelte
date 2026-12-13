<!--
  A page that says one thing happened, or didn't: a page that wasn't found, an
  error, a success, planned maintenance. An icon, an optional figure such as
  "404", a title, a line of description and the ways out.

  EmptyState at the scale of a page. `status` picks the icon, its colour and
  how the page is announced, and nothing about the copy. The title is an
  `<h1>` unless told otherwise, since this is usually the whole page. React's
  StatusPage renders the same markup.
-->
<script lang="ts">
  import { FeaturedIcon, internalGlyph as glyph } from "@ui-organized/svelte";
  import {
    blockStatusPageStyles,
    cx,
    STATUS_PAGE_ICONS,
    statusPageActionIntent,
    statusPageAlign,
    statusPageRole,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { BlockLink, StatusPageAction, StatusPageProps } from "../../types.js";

  let {
    status = "not-found",
    layout = "centered",
    align: alignProp,
    icon,
    code,
    eyebrow,
    title,
    description,
    actions,
    link,
    media,
    headingLevel = 1,
    padding = "lg",
    class: className,
    children,
    ...rest
  }: StatusPageProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const align = $derived(statusPageAlign(layout, alignProp));
  const look = $derived(STATUS_PAGE_ICONS[status]);

  /** The action without its `intent`, which is the Button's and not the link's. */
  function linkOf(action: StatusPageAction): BlockLink {
    const { intent: _intent, ...own } = action;
    return own;
  }
</script>

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  role={statusPageRole(status) ?? rest.role}
  {padding}
  class={cx(blockStatusPageStyles({ layout, status, align }), className)}
>
  <div class="block-status-page__layout">
    <div class="block-status-page__body">
      <div class="block-status-page__icon">
        <FeaturedIcon icon={icon ?? glyph(look.glyph)} variant={look.color} size="xl" />
      </div>
      {#if code != null}
        <p class="block-status-page__code text-strong-display-large" aria-hidden="true">{code}</p>
      {/if}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {headingLevel} />
      {#if actions != null && actions.length > 0}
        <div class="block-status-page__actions">
          {#each actions as action, index (action.id ?? action.label ?? index)}
            <BlockLinkButton
              link={linkOf(action)}
              render={link}
              intent={statusPageActionIntent(action, index)}
              size="lg"
            />
          {/each}
        </div>
      {/if}
      {#if children}
        <div class="block-status-page__content">{@render children()}</div>
      {/if}
    </div>
    {#if layout === "split" && media}
      <div class="block-status-page__media">{@render media()}</div>
    {/if}
  </div>
</Section>

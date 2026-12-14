<!--
  A list of things that happened, newest first, grouped by day: the body of an
  activity card or a notifications panel.

  The block holds no items. Each group is a section named by its heading, over
  a list; flat `items` are one list. An item's sentence names who did it, so
  the actor's avatar beside it is decorative. Unread is a dot and a hidden
  word, never colour alone. An item with a target is one link or button, its
  sentence, stretched over the whole row. React's ActivityFeed renders the
  same markup.
-->
<script lang="ts">
  import { Button, FeaturedIcon, Skeleton } from "@ui-organized/svelte";
  import {
    ACTIVITY_FEED_LABELS,
    ACTIVITY_FEED_SKELETON_ROWS,
    activityFeedGroups,
    activityHasUnread,
    activityItemCount,
    activityItemMarker,
    activityItemTarget,
    activityItemTone,
    activityUnreadCountLabel,
    blockActivityFeedStyles,
    blockHeadingLevelBelow,
    cx,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import PersonAvatar from "../../internal/PersonAvatar.svelte";
  import UnreadCount from "../../internal/UnreadCount.svelte";
  import type { ActivityFeedItem, ActivityFeedProps } from "../../types.js";

  let {
    title,
    headingLevel = 2,
    description,
    actions,
    variant = "feed",
    groups,
    items,
    unreadLabel = ACTIVITY_FEED_LABELS.unread,
    unreadCount,
    unreadCountLabel = ACTIVITY_FEED_LABELS.unreadCount,
    markAllReadLabel,
    onMarkAllRead,
    onItemActivate,
    empty,
    footer,
    loading = false,
    link,
    as = "section",
    class: className,
    ...rest
  }: ActivityFeedProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const lists = $derived(activityFeedGroups(groups, items));
  const count = $derived(activityItemCount(lists));
  const markAll = $derived(markAllReadLabel != null && activityHasUnread(lists, unreadCount));
  const level = $derived(blockHeadingLevelBelow(headingLevel));
  const unread = $derived(activityUnreadCountLabel(unreadCountLabel, unreadCount));

  // "Mark all as read" leaves once nothing is unread. If focus left with it,
  // it moves to the first item's link or button, else stays with the page.
  let root: HTMLElement | undefined = $state();
  let markedAll = false;
  $effect(() => {
    if (markAll || !markedAll) return;
    markedAll = false;
    root?.querySelector<HTMLElement>(".block-activity-feed__link")?.focus();
  });
  function markAllRead(event: MouseEvent) {
    const button = event.currentTarget as HTMLElement;
    markedAll = button === button.ownerDocument.activeElement;
    onMarkAllRead?.();
  }
</script>

<!-- One row: its marker, its sentence (the link or button when it has a target), its detail and time. -->
{#snippet row(item: ActivityFeedItem)}
  {@const marker = activityItemMarker(variant, item)}
  {@const target = activityItemTarget(item, onItemActivate != null)}
  {@const tone = activityItemTone(item)}
  <li
    class={cx(
      "block-activity-feed__item",
      item.unread && "block-activity-feed__item--unread",
      target !== "none" && "block-activity-feed__item--linked",
    )}
  >
    {#if marker === "avatar" && item.actor != null}
      <div class="block-activity-feed__media">
        <PersonAvatar person={item.actor} />
      </div>
    {/if}
    {#if marker === "icon" && item.icon != null}
      <div class={variant === "timeline" ? "block-timeline__marker" : "block-activity-feed__media"}>
        <FeaturedIcon icon={item.icon} size="sm" variant={tone} />
      </div>
    {/if}
    {#if marker === "dot"}
      <div class="block-timeline__marker">
        <span class={`block-timeline__dot block-activity-feed__dot--${tone}`}></span>
      </div>
    {/if}
    <div class="block-activity-feed__content">
      <p class="block-activity-feed__text text-default-body-medium">
        {#if target === "none"}
          {item.text}
        {:else}
          <BlockLinkButton
            link={{
              label: item.text,
              href: item.href,
              onClick: onItemActivate ? () => onItemActivate(item.id) : undefined,
            }}
            render={item.href != null ? link : undefined}
            class="block-activity-feed__link"
          />
        {/if}
      </p>
      {#if item.detail != null}
        <p class="block-activity-feed__detail text-default-body-small">{item.detail}</p>
      {/if}
      <time class="block-activity-feed__date text-default-body-small" datetime={item.dateTime}>
        {item.date}
      </time>
    </div>
    {#if item.unread}
      <span class="block-activity-feed__unread">
        <span class="block-activity-feed__sr">{unreadLabel}</span>
      </span>
    {/if}
  </li>
{/snippet}

{#snippet list(entries: readonly ActivityFeedItem[])}
  <ul class="block-activity-feed__list">
    {#each entries as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/snippet}

<svelte:element
  this={as}
  bind:this={root}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockActivityFeedStyles({ variant }), className)}
>
  <div class="block-activity-feed__header">
    <div class="block-activity-feed__heading">
      <div class="block-activity-feed__title-row">
        <svelte:element
          this={`h${headingLevel}`}
          class="block-activity-feed__title text-strong-heading-small"
        >
          <span id={titleId}>{title}</span>
        </svelte:element>
        {#if unread !== ""}
          <UnreadCount
            count={unreadCount!}
            label={unread}
            class="block-activity-feed__count"
            srClass="block-activity-feed__sr"
          />
        {/if}
      </div>
      {#if description != null}
        <p class="block-activity-feed__description text-default-body-medium">{description}</p>
      {/if}
    </div>
    {#if markAll || actions}
      <div class="block-activity-feed__actions">
        {#if markAll}
          <Button
            intent="ghost"
            size="sm"
            class="block-activity-feed__mark-read"
            onclick={markAllRead}
          >
            {markAllReadLabel}
          </Button>
        {/if}
        {@render actions?.()}
      </div>
    {/if}
  </div>
  <div class="block-activity-feed__body" aria-busy={loading ? "true" : undefined}>
    {#each lists as group, index (group.id)}
      {#if group.title == null}
        <div class="block-activity-feed__ungrouped">{@render list(group.items)}</div>
      {:else}
        <section
          class="block-activity-feed__group"
          aria-labelledby={`${titleId}-group-${index}`}
        >
          <svelte:element
            this={`h${level}`}
            id={`${titleId}-group-${index}`}
            class="block-activity-feed__group-title text-emphasis-body-small"
          >
            {group.title}
          </svelte:element>
          {@render list(group.items)}
        </section>
      {/if}
    {/each}
    {#if loading}
      <div class="block-activity-feed__loading">
        {#each { length: ACTIVITY_FEED_SKELETON_ROWS }, index (index)}
          <div class="block-activity-feed__skeleton">
            <Skeleton variant="circle" width={32} height={32} />
            <Skeleton variant="text" lines={2} />
          </div>
        {/each}
      </div>
    {/if}
    {#if count === 0 && !loading && empty}
      <div class="block-activity-feed__empty">{@render empty()}</div>
    {/if}
  </div>
  {#if footer}
    <div class="block-activity-feed__footer">{@render footer()}</div>
  {/if}
</svelte:element>

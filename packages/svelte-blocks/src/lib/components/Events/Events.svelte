<!--
  What is coming up: a row each beside a date block, or a card each.

  The events are a list of articles. Each title is a heading one level below
  the section's; with a link, the title is the link, stretched over the whole
  event, and the action stays a button of its own above it. The date block is
  decoration: the whole date is read from a `<time>`. React's Events renders
  the same markup.
-->
<script lang="ts">
  import { Card, Tag } from "@ui-organized/svelte";
  import {
    blockEventsStyles,
    blockGridStyles,
    cx,
    eventKey,
    eventsColumns,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { EventItem, EventsProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    events,
    variant = "list",
    columns,
    align = "start",
    noEvents,
    footer,
    link,
    class: className,
    ...rest
  }: EventsProps = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const cards = $derived(variant === "cards");
</script>

<!--
  The day over the month, for the eye. Hidden from a screen reader, which
  reads the whole date from the `<time>` in the details instead of piecing
  one together from two fragments.
-->
{#snippet dateBlock(event: EventItem)}
  <div class="block-event__date" aria-hidden="true">
    <span class="block-event__day text-strong-heading-small">{event.day}</span>
    <span class="block-event__month text-emphasis-body-small">{event.month}</span>
  </div>
{/snippet}

<!-- The title (the link, when there is one), tags, the date and place, and the description. -->
{#snippet details(event: EventItem)}
  <div class="block-event__body">
    <svelte:element this={`h${itemLevel}`} class="block-event__title text-strong-body-large">
      {#if event.href != null}
        <BlockLinkButton
          link={{ id: event.id, label: event.title, href: event.href, onClick: event.onClick }}
          render={link}
          class="block-event__link"
        />
      {:else}
        {event.title}
      {/if}
    </svelte:element>
    {#if event.tags != null && event.tags.length > 0}
      <div class="block-event__tags">
        {#each event.tags as tag, index (index)}
          <Tag variant="neutral" appearance="subtle" shape="pill" size="sm">{tag}</Tag>
        {/each}
      </div>
    {/if}
    <ul class="block-event__facts text-default-body-medium">
      <li class="block-event__fact block-event__fact--date">
        <time datetime={event.dateTime}>{event.date}</time>
      </li>
      {#if event.location != null}
        <li class="block-event__fact block-event__fact--location">{event.location}</li>
      {/if}
    </ul>
    {#if event.description != null}
      <p class="block-event__description text-default-body-medium">{event.description}</p>
    {/if}
  </div>
{/snippet}

{#snippet action(event: EventItem)}
  {#if event.action != null}
    <div class="block-event__action">
      <BlockLinkButton link={event.action} render={link} intent="secondary" size="sm" />
    </div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockEventsStyles({ variant, align }), className)}
>
  <div class="block-events__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if events.length > 0}
      <ul
        class={cx(
          cards && blockGridStyles({ columns: eventsColumns(columns), gap: "md" }),
          "block-events__list",
        )}
      >
        {#each events as event, index (eventKey(event) || index)}
          <li class="block-events__item">
            <article class={cx("block-event", event.href != null && "block-event--linked")}>
              {#if cards}
                <Card padding="none" class="block-event__card">
                  <div
                    class={cx(
                      "block-event__media",
                      event.image != null && "block-event__media--image",
                    )}
                  >
                    {#if event.image != null}
                      <img
                        class="block-event__image"
                        src={event.image.src}
                        alt={event.image.alt}
                        width={event.image.width}
                        height={event.image.height}
                        loading="lazy"
                        decoding="async"
                      />
                    {/if}
                    {@render dateBlock(event)}
                  </div>
                  {@render details(event)}
                  {@render action(event)}
                </Card>
              {:else}
                {@render dateBlock(event)}
                {@render details(event)}
                {@render action(event)}
              {/if}
            </article>
          </li>
        {/each}
      </ul>
    {:else if noEvents}
      <div class="block-events__empty">{@render noEvents()}</div>
    {/if}
    {#if footer}
      <div class="block-events__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>

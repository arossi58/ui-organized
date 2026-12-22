<!--
  A heading over a product's features, one at a time: a row of tabs over a
  panel of text and media, or an accordion beside the open feature's media.

  In `tabs`, each panel's title is a heading one level below the section's.
  In `accordion`, each trigger sits in a heading at that level instead, and
  one item is always open, so the media column always has something to show.
  React's FeatureTabs renders the same markup.
-->
<script lang="ts" generics="Item extends FeatureTabsItem">
  import { Accordion, Icon, Tabs, type AccordionItem } from "@ui-organized/svelte";
  import {
    blockFeatureTabsStyles,
    cx,
    featureTabsIndex,
    featureTabsValue,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import EachSnippet from "../../internal/EachSnippet.svelte";
  import Section from "../Section/Section.svelte";
  import type { FeatureTabsItem, FeatureTabsProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "tabs",
    mediaPosition = "end",
    align = "start",
    value = $bindable(),
    defaultValue,
    onValueChange,
    itemMedia,
    link,
    class: className,
    ...rest
  }: FeatureTabsProps<Item> = $props();

  // The item chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => value, (next) => (value = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);

  // The block takes and reports items' values; the Tabs and the Accordion
  // underneath are keyed by position (see blocks-core's feature-tabs.ts). The
  // value chosen before any is given or picked is read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultValue;
  const values = $derived(items.map(featureTabsValue));
  const selected = $derived(featureTabsIndex(values, kept.current ?? initial));

  function select(index: number) {
    const next = values[index];
    if (next === undefined || index === selected) return;
    kept.current = next;
    onValueChange?.(next);
  }

  // The Accordion's open item. Closing the open item asks for no item at all,
  // which is refused, so one is always open. The library's Accordion has no
  // way to refuse: it reports the change and then closes the item in its own
  // copy of the value, which it keeps until it is given another. So the same
  // answer is given again, as a new one (`refused`), once it has done that.
  let refused = $state(0);
  const open = $derived.by(() => {
    void refused;
    return selected === -1 ? [] : [String(selected)];
  });
  function setOpen(next: (string | number)[]) {
    const first = next[0];
    if (first === undefined) queueMicrotask(() => (refused += 1));
    else select(Number(first));
  }

  const hasMedia = $derived(itemMedia != null && items.some((item) => item.media != null));
  /** The item an Accordion entry stands for: entries are keyed by position. */
  const at = (entry: AccordionItem) => Number(entry.value);
</script>

<!-- The label, with the item's icon before it. -->
{#snippet label(item: Item)}
  <span class="block-feature-tabs__label">
    {#if item.icon != null}<Icon name={item.icon} size={20} />{/if}{item.label}
  </span>
{/snippet}

<!-- The item's link, under its description. -->
{#snippet action(item: Item)}
  {#if item.action != null}
    <div class="block-feature-tabs__action">
      <BlockLinkButton link={item.action} render={link} intent="link" />
    </div>
  {/if}
{/snippet}

{#snippet media(item: Item | undefined, index: number)}
  {#if item != null && item.media != null && itemMedia}
    <div class="block-feature-tabs__media">{@render itemMedia(item, index)}</div>
  {/if}
{/snippet}

{#snippet tabPanel(item: Item, index: number)}
  <div class="block-feature-tabs__panel">
    <div class="block-feature-tabs__text">
      {#if item.title != null}
        <svelte:element
          this={`h${itemLevel}`}
          class="block-feature-tabs__title text-strong-heading-medium"
        >
          {item.title}
        </svelte:element>
      {/if}
      {#if item.description != null}
        <p class="block-feature-tabs__description text-default-body-large">{item.description}</p>
      {/if}
      {@render action(item)}
    </div>
    {@render media(item, index)}
  </div>
{/snippet}

{#snippet trigger(entry: AccordionItem)}
  {@const item = items[at(entry)]}
  {#if item}{@render label(item)}{/if}
{/snippet}

{#snippet accordionPanel(entry: AccordionItem)}
  {@const item = items[at(entry)]}
  {#if item}
    <div class="block-feature-tabs__panel">
      {#if item.description != null}
        <p class="block-feature-tabs__description text-default-body-medium">{item.description}</p>
      {/if}
      {@render action(item)}
      {@render media(item, at(entry))}
    </div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockFeatureTabsStyles({ variant, mediaPosition, align }), className)}
>
  <div class="block-feature-tabs__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if variant === "accordion"}
      <div class="block-feature-tabs__split">
        <!-- Accordion's triggers sit in headings of level 2 to 6: under a
             level 1 section with no title, they stay at 2. Controlled, and
             never closed: see `open` and `setOpen`. -->
        <Accordion
          class="block-feature-tabs__accordion"
          size="lg"
          multiple={false}
          headingLevel={Math.max(itemLevel, 2) as 2 | 3 | 4 | 5 | 6}
          value={open}
          onValueChange={setOpen}
          items={items.map((_, index) => ({
            value: String(index),
            title: trigger,
            content: accordionPanel,
          }))}
        />
        {#if hasMedia}
          <div class="block-feature-tabs__aside">
            {#key selected}{@render media(items[selected], selected)}{/key}
          </div>
        {/if}
      </div>
    {:else}
      <EachSnippet list={items} each={label}>
        {#snippet children(labels)}
          <EachSnippet list={items} each={tabPanel}>
            {#snippet children(panels)}
              <Tabs
                class="block-feature-tabs__tabs"
                value={String(selected)}
                onValueChange={(next) => select(Number(next))}
                tabs={items.map((_, index) => ({
                  value: String(index),
                  label: labels[index]!,
                  content: panels[index]!,
                }))}
              />
            {/snippet}
          </EachSnippet>
        {/snippet}
      </EachSnippet>
    {/if}
  </div>
</Section>

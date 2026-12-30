<script lang="ts">
  import { tick } from "svelte";
  import { Tabs as ArkTabs } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { tabsStyles } from "@ui-organized/core";
  import {
    NO_INLINE_SCROLL,
    createInlineScroller,
    type InlineScrollState,
    type InlineScroller,
  } from "@ui-organized/core/inline-scroll";
  import Icon from "../Icon/Icon.svelte";
  import Tag from "../Tag/Tag.svelte";
  import { glyph } from "../../icons/glyph.js";
  import { keptValue } from "../../internal/kept.svelte.js";
  import type { TabsProps } from "./Tabs.types.js";
  import "@ui-organized/core/components/Tabs/Tabs.css";

  let {
    tabs,
    value = $bindable(),
    defaultValue,
    onValueChange,
    orientation = "horizontal",
    size = "default",
    variant = "underline",
    class: className,
  }: TabsProps = $props();

  // The chosen tab, kept past a change to a spread caller's props.
  const kept = keptValue(() => value, (next) => (value = next));

  // Zag tabs are keyed by string; coerce at the boundary so numeric tab values
  // keep working.
  const resolvedDefault = $derived(
    defaultValue != null
      ? String(defaultValue)
      : tabs[0] != null
        ? String(tabs[0].value)
        : undefined,
  );

  // A horizontal list wider than the header scrolls, with a button at each end.
  // core's `createInlineScroller` measures and scrolls; this renders its state.
  let header = $state<HTMLDivElement>();
  let scroll = $state<InlineScrollState>(NO_INLINE_SCROLL);
  let scroller: InlineScroller | null = null;

  // After mount and before paint, so a list that mounts overflowing is drawn
  // with its buttons.
  $effect(() => {
    const list = header?.querySelector<HTMLElement>(".tabs__list");
    if (orientation !== "horizontal" || !header || !list) {
      scroll = NO_INLINE_SCROLL;
      return;
    }
    const created = createInlineScroller({
      frame: header,
      row: list,
      onChange: (next) => (scroll = next),
    });
    scroller = created;
    return () => {
      created.destroy();
      scroller = null;
    };
  });

  // Once the list scrolls, the selected tab is in view: on mount, and whenever
  // the header narrows past the tabs. After `tick`, because the render that
  // makes the list a scroller is still to come when this runs. A tab reached by
  // keyboard or click is brought into view by the scroller itself, as it takes
  // focus.
  //
  // Through a `$derived`, so only `overflowing` turning on runs it. `scroll` is
  // replaced whole whenever either end is reached, and reading it here made
  // scrolling back to the first tab jump to the selected one (#376).
  const overflowing = $derived(scroll.overflowing);
  $effect(() => {
    if (!overflowing) return;
    void tick().then(() =>
      scroller?.reveal(header?.querySelector('.tabs__tab[aria-selected="true"]')),
    );
  });

  const scrollBy = (direction: -1 | 1) => scroller?.scrollBy(direction);
</script>

<ArkTabs.Root
  value={kept.current != null ? String(kept.current) : undefined}
  defaultValue={resolvedDefault}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
  {orientation}
  class={clsx(tabsStyles({ orientation, size, variant }), className)}
>
  <div bind:this={header} class="tabs__header" data-overflowing={scroll.overflowing ? "" : undefined}>
    <!-- Focus stays where it was: a button out of the tab order is not somewhere a keyboard can carry on from. -->
    <button
      type="button"
      class="tabs__scroll-button"
      data-direction="start"
      tabindex="-1"
      aria-hidden="true"
      hidden={!scroll.overflowing}
      disabled={!scroll.canScrollStart}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => scrollBy(-1)}
    >
      <Icon name={glyph("chevron-left")} size={16} />
    </button>
    <ArkTabs.List class="tabs__list">
      {#each tabs as tab (tab.value)}
        <ArkTabs.Trigger
          value={String(tab.value)}
          disabled={tab.disabled}
          class="tabs__tab text-emphasis-body-large"
        >
          {#if typeof tab.label === "string"}{tab.label}{:else}{@render tab.label()}{/if}
          {#if tab.count != null}
            <Tag variant="neutral" appearance="subtle" shape="pill" size="sm" class="tabs__count">{tab.count}</Tag>
          {/if}
        </ArkTabs.Trigger>
      {/each}
    </ArkTabs.List>
    <button
      type="button"
      class="tabs__scroll-button"
      data-direction="end"
      tabindex="-1"
      aria-hidden="true"
      hidden={!scroll.overflowing}
      disabled={!scroll.canScrollEnd}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => scrollBy(1)}
    >
      <Icon name={glyph("chevron-right")} size={16} />
    </button>
  </div>
  <div class="tabs__panels">
    {#each tabs as tab (tab.value)}
      <ArkTabs.Content value={String(tab.value)} class="tabs__panel">
        {#if typeof tab.content === "string"}{tab.content}{:else}{@render tab.content()}{/if}
      </ArkTabs.Content>
    {/each}
  </div>
</ArkTabs.Root>

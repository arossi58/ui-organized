<!--
  One card of a dashboard: a title, a control that picks the period, the
  page's actions, a few headline figures, and a body that is the page's own
  chart, table or list.

  It loads nothing. `state` says what the body shows: the children, a
  skeleton while `loading` (when the body is also marked busy and the children
  are not rendered at all), or the page's own `empty` or `error` content.
  Picking a range is reported through `onRangeChange`; fetching is the page's.

  A figure's change takes its colour from whether it is good news, not from
  its direction, and never says so by colour alone: an arrow and a hidden
  word say which way it moved. React's DashboardPanel renders the same markup.
-->
<script lang="ts">
  import { Card, SegmentedControl, Select, Skeleton, Stat } from "@ui-organized/svelte";
  import {
    DASHBOARD_PANEL_SKELETON_HEIGHT,
    blockDashboardPanelStyles,
    cx,
    dashboardPanelBody,
    dashboardPanelChangeLabel,
    dashboardPanelRange,
  } from "@ui-organized/blocks-core";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import type { DashboardPanelProps } from "../../types.js";

  let {
    title,
    description,
    headingLevel = 3,
    actions,
    stats,
    changeLabels,
    range,
    rangeValue = $bindable(),
    defaultRangeValue,
    onRangeChange,
    rangeControl = "segmented",
    children,
    // Not `state` here: beside a variable of that name, `$state` reads as a store.
    state: shown = "ready",
    loading,
    empty,
    error,
    skeletonHeight = DASHBOARD_PANEL_SKELETON_HEIGHT,
    footer,
    padding = "md",
    as = "section",
    class: className,
    ...rest
  }: DashboardPanelProps = $props();

  // The range chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => rangeValue, (next) => (rangeValue = next));

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // The range chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialRange = defaultRangeValue;
  // A range with nothing to choose from is no control.
  const hasRange = $derived(range != null && range.options.length > 0);
  const chosen = $derived(
    range ? dashboardPanelRange(range.options, kept.current ?? initialRange) : undefined,
  );
  function chooseRange(next: string) {
    if (next === chosen) return;
    kept.current = next;
    onRangeChange?.(next);
  }
  // The control's value: still the block's to decide, so a range the caller
  // holds stays chosen whatever is picked.
  const picked = heldValue<string | undefined>(
    () => chosen,
    (next) => {
      if (next != null) chooseRange(next);
    },
  );

  const body = $derived(dashboardPanelBody(shown));
</script>

<svelte:element
  this={as}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockDashboardPanelStyles({ state: shown, padding }), className)}
>
  <Card padding="none" class="block-dashboard-panel__card">
    <div class="block-dashboard-panel__header">
      <div class="block-dashboard-panel__heading">
        <svelte:element
          this={`h${headingLevel}`}
          id={titleId}
          class="block-dashboard-panel__title text-strong-body-large"
        >
          {title}
        </svelte:element>
        {#if description != null}
          <p class="block-dashboard-panel__description text-default-body-small">{description}</p>
        {/if}
      </div>
      {#if hasRange || actions}
        <div class="block-dashboard-panel__controls">
          {#if hasRange && range != null}
            <div class="block-dashboard-panel__range">
              {#if rangeControl === "select"}
                <Select
                  variant="ghost"
                  size="sm"
                  label={range.label}
                  options={range.options}
                  bind:value={picked.get, picked.set}
                />
              {:else}
                <SegmentedControl
                  size="sm"
                  aria-label={range.label}
                  items={range.options}
                  bind:value={picked.get, picked.set}
                />
              {/if}
            </div>
          {/if}
          {#if actions}
            <div class="block-dashboard-panel__actions">{@render actions()}</div>
          {/if}
        </div>
      {/if}
    </div>
    {#if stats != null && stats.length > 0}
      <ul class="block-dashboard-panel__stats">
        {#each stats as stat, index (index)}
          <li class="block-dashboard-panel__stat">
            <Stat
              variant="plain"
              size="sm"
              label={stat.label}
              value={stat.value}
              delta={stat.change}
              trend={stat.trend}
              sentiment={stat.sentiment}
              trendLabel={stat.trend
                ? dashboardPanelChangeLabel(stat.trend, changeLabels)
                : undefined}
            />
          </li>
        {/each}
      </ul>
    {/if}
    <div class="block-dashboard-panel__body" aria-busy={shown === "loading" ? "true" : undefined}>
      {#if body === "children"}
        {@render children?.()}
      {:else if body === "loading"}
        {#if loading}
          {@render loading()}
        {:else}
          <Skeleton variant="rounded" height={skeletonHeight} />
        {/if}
      {:else if body === "empty"}
        {@render empty?.()}
      {:else}
        {@render error?.()}
      {/if}
    </div>
    {#if footer}
      <div class="block-dashboard-panel__footer">{@render footer()}</div>
    {/if}
  </Card>
</svelte:element>

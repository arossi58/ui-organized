<!--
  A heading over a row of numbers, each a Stat: a label, the number, and how it
  has moved.

  The numbers are a list, so a screen reader announces how many there are. A
  delta's arrow is decoration: Stat writes the direction out for a screen reader
  too. React's Metrics renders the same markup.
-->
<script lang="ts">
  import { Stat } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockMetricsStyles,
    cx,
    metricsColumns,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { MetricsProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    columns,
    variant = "plain",
    align = "start",
    footer,
    class: className,
    ...rest
  }: MetricsProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
</script>

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockMetricsStyles({ variant, align }), className)}
>
  <div class="block-metrics__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <ul
      class={cx(
        blockGridStyles({
          columns: columns ?? metricsColumns(items.length),
          gap: variant === "cards" ? "md" : "lg",
        }),
        "block-metrics__list",
      )}
    >
      {#each items as { id, label, ...stat }, index (id ?? index)}
        <li class="block-metrics__item">
          <!-- Stat's own default is `card`, so `plain` is passed too. -->
          <Stat {...stat} {label} size="lg" variant={variant === "cards" ? "card" : "plain"} />
        </li>
      {/each}
    </ul>
    {#if footer != null}
      <div class="block-metrics__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>

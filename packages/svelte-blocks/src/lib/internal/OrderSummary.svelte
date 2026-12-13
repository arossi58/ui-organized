<!--
  An order's sums, which Cart and Checkout share: a `<dl>` with a row per sum,
  then the total, drawn heavier. Every amount is the caller's text. React's
  internal OrderSummary renders the same markup.
-->
<script lang="ts">
  import {
    blockOrderSummaryRowStyles,
    blockOrderSummaryStyles,
    type BlockSummaryRowData,
  } from "@ui-organized/blocks-core";
  import type { OrderSummaryProps } from "./types.js";

  let { summary }: OrderSummaryProps = $props();
</script>

{#snippet line(row: BlockSummaryRowData, total: boolean)}
  <div class={blockOrderSummaryRowStyles({ total })}>
    <dt class="block-order-summary__label">{row.label}{#if row.detail != null}<span class="block-order-summary__detail">{row.detail}</span>{/if}</dt>
    <dd class="block-order-summary__value">{row.value}</dd>
  </div>
{/snippet}

<dl class={blockOrderSummaryStyles()}>
  {#each summary.rows ?? [] as row, index (`${index}-${row.label}`)}
    {@render line(row, false)}
  {/each}
  {@render line(summary.total, true)}
</dl>

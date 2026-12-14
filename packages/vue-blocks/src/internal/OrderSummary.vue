<!--
  An order's sums, which Cart and Checkout share: a `<dl>` with a row per sum,
  then the total, drawn heavier. Every amount is the caller's text. React's
  blocks share the same piece (internal/order.tsx).
-->
<script setup lang="ts">
import { computed } from "vue";
import {
  blockOrderSummaryRowStyles,
  blockOrderSummaryStyles,
  type BlockOrderSummaryData,
} from "@ui-organized/blocks-core";

const props = defineProps<{ summary: BlockOrderSummaryData }>();

const rows = computed(() => [
  ...(props.summary.rows ?? []).map((row) => ({ row, total: false })),
  { row: props.summary.total, total: true },
]);
</script>

<template>
  <dl :class="blockOrderSummaryStyles()">
    <div
      v-for="({ row, total }, index) in rows"
      :key="`${index}-${row.label}`"
      :class="blockOrderSummaryRowStyles({ total })"
    >
      <dt class="block-order-summary__label">
        {{ row.label
        }}<span v-if="row.detail != null" class="block-order-summary__detail">{{
          row.detail
        }}</span>
      </dt>
      <dd class="block-order-summary__value">{{ row.value }}</dd>
    </div>
  </dl>
</template>

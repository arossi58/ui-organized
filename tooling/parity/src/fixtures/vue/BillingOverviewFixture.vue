<script setup lang="ts">
import { BillingOverview } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockBillingOverview.ts. React's `planActions` and `paymentActions` are the
// `plan-actions` and `payment-actions` slots.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <BillingOverview v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.notice !== undefined" #notice
      ><ParitySlot name="notice" :text="slots.notice"
    /></template>
    <template v-if="slots?.planActions !== undefined" #plan-actions
      ><ParitySlot name="planActions" :text="slots.planActions"
    /></template>
    <template v-if="slots?.paymentActions !== undefined" #payment-actions
      ><ParitySlot name="paymentActions" :text="slots.paymentActions"
    /></template>
    <template v-if="slots?.invoices !== undefined" #invoices
      ><ParitySlot name="invoices" :text="slots.invoices"
    /></template>
  </BillingOverview>
</template>

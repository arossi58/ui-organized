<script setup lang="ts">
import { computed, ref } from "vue";
import { Checkout } from "@ui-organized/vue-blocks";
import type { BlockCheckoutStatus } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { CheckoutCaseSection } from "../../../browser/fixtures/blockCheckout.js";
import ParitySlot from "./ParitySlot.vue";
// The Select's and the Alert's glyphs resolve through the stub icon set.
import "./vueIcons.js";
// `slots` and `respond` are the fixture's to read, never the block's: see
// blockCheckout.ts. React's `summaryNote` and `errorMessage` are the
// `summary-note` and `error-message` slots, and each section's `content`
// stays on it, as the text of its `section-content` slot.
const props = defineProps<{
  slots?: ParitySlots;
  respond?: "submitting" | "error";
  status?: BlockCheckoutStatus;
  sections: CheckoutCaseSection[];
}>();

// `respond` plays the caller: the status the block is told once it submits.
const answered = ref<"submitting" | "error">();
const status = computed(() => answered.value ?? props.status);
function onCheckoutSubmit() {
  if (props.respond) answered.value = props.respond;
}
</script>

<template>
  <Checkout
    v-bind="$attrs as any"
    :sections="sections"
    :status="status"
    @checkout-submit="onCheckoutSubmit"
  >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.summaryNote !== undefined" #summary-note
      ><ParitySlot name="summaryNote" :text="slots.summaryNote"
    /></template>
    <template v-if="slots?.terms !== undefined" #terms
      ><ParitySlot name="terms" :text="slots.terms"
    /></template>
    <template v-if="slots?.errorMessage !== undefined" #error-message
      ><ParitySlot name="errorMessage" :text="slots.errorMessage"
    /></template>
    <template #section-content="{ section }"
      ><ParitySlot name="item-content" :text="(section as CheckoutCaseSection).content!"
    /></template>
  </Checkout>
</template>

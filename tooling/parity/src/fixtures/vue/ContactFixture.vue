<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@ui-organized/vue";
import { Contact, ContactDialog } from "@ui-organized/vue-blocks";
import type { BlockContactStatus } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The methods' icons are names, resolved through the stub icon set; so are the
// Alert's, the Select's and the dialog's glyphs.
import "./vueIcons.js";
// `slots`, `dialog`, `trigger` and `respond` are the fixture's to read, never
// the block's: see blockContact.ts. React's `successMessage` and
// `errorMessage` are the `success-message` and `error-message` slots.
const props = defineProps<{
  slots?: ParitySlots;
  dialog?: boolean;
  trigger?: string;
  respond?: "success" | "error";
  status?: BlockContactStatus;
}>();

// `respond` plays the caller: the status the block is told once it submits.
const sent = ref<"success" | "error">();
const status = computed(() => sent.value ?? props.status);
function onContactSubmit() {
  if (props.respond) sent.value = props.respond;
}
</script>

<template>
  <ContactDialog
    v-if="dialog"
    v-bind="$attrs as any"
    :status="status"
    @contact-submit="onContactSubmit"
  >
    <template v-if="trigger !== undefined" #trigger
      ><Button intent="secondary">{{ trigger }}</Button></template
    >
    <template v-if="slots?.captcha !== undefined" #captcha
      ><ParitySlot name="captcha" :text="slots.captcha"
    /></template>
    <template v-if="slots?.note !== undefined" #note
      ><ParitySlot name="note" :text="slots.note"
    /></template>
    <template v-if="slots?.successMessage !== undefined" #success-message
      ><ParitySlot name="successMessage" :text="slots.successMessage"
    /></template>
    <template v-if="slots?.errorMessage !== undefined" #error-message
      ><ParitySlot name="errorMessage" :text="slots.errorMessage"
    /></template>
  </ContactDialog>
  <Contact v-else v-bind="$attrs as any" :status="status" @contact-submit="onContactSubmit">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
    <template v-if="slots?.captcha !== undefined" #captcha
      ><ParitySlot name="captcha" :text="slots.captcha"
    /></template>
    <template v-if="slots?.note !== undefined" #note
      ><ParitySlot name="note" :text="slots.note"
    /></template>
    <template v-if="slots?.successMessage !== undefined" #success-message
      ><ParitySlot name="successMessage" :text="slots.successMessage"
    /></template>
    <template v-if="slots?.errorMessage !== undefined" #error-message
      ><ParitySlot name="errorMessage" :text="slots.errorMessage"
    /></template>
  </Contact>
</template>

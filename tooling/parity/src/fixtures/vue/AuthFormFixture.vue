<script setup lang="ts">
import { computed, ref } from "vue";
import { AuthForm } from "@ui-organized/vue-blocks";
import type { BlockAuthStatus } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The PasswordInput's, the Alert's and the FieldError's glyphs resolve through
// the stub icon set.
import "./vueIcons.js";
// `slots`, `respond` and `resend` are the fixture's to read, never the block's:
// see blockAuthForm.ts. React's `errorMessage` and `successMessage` are the
// `error-message` and `success-message` slots, and its `resend.onResend` the
// `resend` event, which nothing here listens to.
const props = defineProps<{
  slots?: ParitySlots;
  respond?: "submitting" | "error" | "success";
  resend?: { label: string; disabled?: boolean; note?: string };
  status?: BlockAuthStatus;
}>();

// `respond` plays the caller: the status the block is told once it submits.
const answered = ref<"submitting" | "error" | "success">();
const status = computed(() => answered.value ?? props.status);
function onAuthSubmit() {
  if (props.respond) answered.value = props.respond;
}
</script>

<template>
  <AuthForm v-bind="$attrs as any" :resend="resend" :status="status" @auth-submit="onAuthSubmit">
    <template v-if="slots?.logo !== undefined" #logo
      ><ParitySlot name="logo" :text="slots.logo"
    /></template>
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
    <template v-if="slots?.providers !== undefined" #providers
      ><ParitySlot name="providers" :text="slots.providers"
    /></template>
    <template v-if="slots?.terms !== undefined" #terms
      ><ParitySlot name="terms" :text="slots.terms"
    /></template>
    <template v-if="slots?.errorMessage !== undefined" #error-message
      ><ParitySlot name="errorMessage" :text="slots.errorMessage"
    /></template>
    <template v-if="slots?.successMessage !== undefined" #success-message
      ><ParitySlot name="successMessage" :text="slots.successMessage"
    /></template>
  </AuthForm>
</template>

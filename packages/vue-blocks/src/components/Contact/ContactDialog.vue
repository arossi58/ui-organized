<!--
  Contact's form in a dialog, opened by the caller's own trigger. Slots:
  `trigger`, and the form's `captcha`, `note`, `success-message` and
  `error-message`. `class` is added to the dialog's popup.

  The dialog is named by its title, and is only rendered while open, so each
  opening starts a fresh form. It never closes itself: when a submission
  succeeds the caller decides whether to close it or leave the message up.
  React's ContactDialog renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs } from "vue";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-organized/vue";
import { cx } from "@ui-organized/blocks-core";
import ContactForm from "./ContactForm.vue";
import type { BlockContactSubmission, ContactDialogProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
// `open` defaults to undefined: Vue casts an absent Boolean prop to false,
// which would read as controlled and closed.
const props = withDefaults(defineProps<ContactDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  status: "idle",
});
const emit = defineEmits<{
  "update:open": [open: boolean];
  openChange: [open: boolean];
  "update:topic": [topic: string];
  topicChange: [topic: string];
  contactSubmit: [submission: BlockContactSubmission];
}>();
const slots = defineSlots<
  BlockSlots<{
    trigger?: () => unknown;
    captcha?: () => unknown;
    note?: () => unknown;
    "success-message"?: () => unknown;
    "error-message"?: () => unknown;
  }>
>();
useBlockSlots(["trigger", "captcha", "note", "success-message", "error-message"]);
const attrs = useAttrs();

const ownOpen = ref(props.defaultOpen);
const isOpen = computed(() => props.open ?? ownOpen.value);
function change(next: boolean) {
  if (props.open === undefined) ownOpen.value = next;
  emit("update:open", next);
  emit("openChange", next);
}
function onTopicChange(topic: string) {
  emit("update:topic", topic);
  emit("topicChange", topic);
}

type ClassValue = Parameters<typeof cx>[number];
const popupClass = computed(() => cx("block-contact-dialog", attrs.class as ClassValue));
</script>

<template>
  <Dialog :open="isOpen" @open-change="change">
    <DialogTrigger v-if="slots.trigger" as-child><slot name="trigger" /></DialogTrigger>
    <DialogContent v-if="isOpen" size="md" :class="popupClass">
      <div class="block-contact-dialog__header">
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription v-if="description != null">{{ description }}</DialogDescription>
      </div>
      <ContactForm
        :fields="fields"
        :topics="topics"
        :topic="topic"
        :default-topic="defaultTopic"
        :status="status"
        :success-title="successTitle"
        :error-title="errorTitle"
        :errors="errors"
        :messages="messages"
        :honeypot="honeypot"
        :submit-label="submitLabel"
        @topic-change="onTopicChange"
        @contact-submit="(submission: BlockContactSubmission) => emit('contactSubmit', submission)"
      >
        <template v-if="slots.captcha" #captcha><slot name="captcha" /></template>
        <template v-if="slots.note" #note><slot name="note" /></template>
        <template v-if="slots['success-message']" #success-message
          ><slot name="success-message"
        /></template>
        <template v-if="slots['error-message']" #error-message
          ><slot name="error-message"
        /></template>
      </ContactForm>
    </DialogContent>
  </Dialog>
</template>

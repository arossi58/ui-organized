<!--
  A contact form with the other ways to get in touch: beside it, under it, or
  as a row of cards over it. Slots: `actions`, `media` (`split` only), and the
  form's `captcha`, `note`, `success-message` and `error-message`.

  The block holds the form's values and validates them when it submits: each
  error shows under its field, and focus moves to the first. It hands the
  caller a submission only when every field is valid, and sends nothing
  itself: the caller does, and sets `status` as it goes. React's Contact
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { blockContactStyles, contactAlign } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import ContactForm from "./ContactForm.vue";
import ContactMethods from "./ContactMethods.vue";
import type { BlockContactSubmission, BlockHeadingLevel, ContactProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ContactProps>(), {
  headingLevel: 2,
  layout: "split",
  status: "idle",
  as: "section",
});
const emit = defineEmits<{
  "update:topic": [topic: string];
  topicChange: [topic: string];
  contactSubmit: [submission: BlockContactSubmission];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    media?: () => unknown;
    captcha?: () => unknown;
    note?: () => unknown;
    "success-message"?: () => unknown;
    "error-message"?: () => unknown;
  }>
>();
useBlockSlots(["actions", "media", "captcha", "note", "success-message", "error-message"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
const align = computed(() => contactAlign(props.layout, props.align));
// One level under the section's title, or the section's own level without one.
const methodLevel = computed(
  () =>
    (hasTitle.value
      ? Math.min(props.headingLevel + 1, 6)
      : props.headingLevel) as BlockHeadingLevel,
);

const split = computed(() => props.layout === "split");
const hasList = computed(() => props.methods != null && props.methods.length > 0);
const sideMedia = computed(() => split.value && !!slots.media);

function onTopicChange(topic: string) {
  emit("update:topic", topic);
  emit("topicChange", topic);
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockContactStyles({ layout: props.layout, align: align.value }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-contact__layout">
      <div v-if="hasTitle || (split && (hasList || sideMedia))" class="block-contact__intro">
        <BlockHeader
          v-if="title != null"
          :title-id="titleId"
          :align="align"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        >
          <template v-if="slots.actions" #actions><slot name="actions" /></template>
        </BlockHeader>
        <ContactMethods
          v-if="split && hasList"
          :methods="methods!"
          :level="methodLevel"
          :card="false"
          :link-as="linkAs"
        />
        <div v-if="sideMedia" class="block-contact__media"><slot name="media" /></div>
      </div>
      <ContactMethods
        v-if="layout === 'cards' && hasList"
        :methods="methods!"
        :level="methodLevel"
        card
        :link-as="linkAs"
      />
      <div v-if="fields.length > 0" class="block-contact__panel">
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
          @contact-submit="
            (submission: BlockContactSubmission) => emit('contactSubmit', submission)
          "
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
      </div>
      <ContactMethods
        v-if="layout === 'stacked' && hasList"
        :methods="methods!"
        :level="methodLevel"
        :card="false"
        :link-as="linkAs"
      />
    </div>
  </Section>
</template>

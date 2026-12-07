<!-- One turn in a conversation: an avatar beside a header, the content (usually Bubbles) and a footer. Slots: `avatar`, `header`, `footer`. -->
<script setup lang="ts">
import { computed, inject, provide, useAttrs } from "vue";
import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, messageStyles } from "@ui-organized/core";
import { MESSAGE_ALIGN_KEY } from "./context.js";
import type { MessageProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

defineOptions({ inheritAttrs: false });
const props = defineProps<MessageProps>();
const slots = defineSlots<{
  default?: () => unknown;
  avatar?: () => unknown;
  header?: () => unknown;
  footer?: () => unknown;
}>();
const attrs = useAttrs();
const inherited = inject(MESSAGE_ALIGN_KEY, null);
const side = computed(() => props.align ?? inherited?.value ?? "start");
provide(MESSAGE_ALIGN_KEY, side);

const rootClass = computed(() => clsx(messageStyles({ align: side.value }), attrs.class as string | undefined));
</script>

<template>
  <div :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <div v-if="slots.avatar" class="message__avatar"><slot name="avatar" /></div>
    <div class="message__body">
      <div v-if="slots.header" :class="['message__header', MESSAGE_TEXT_CLASS.header]"><slot name="header" /></div>
      <slot />
      <div v-if="slots.footer" :class="['message__footer', MESSAGE_TEXT_CLASS.footer]"><slot name="footer" /></div>
    </div>
  </div>
</template>

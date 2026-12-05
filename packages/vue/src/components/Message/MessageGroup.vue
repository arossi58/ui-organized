<!-- Consecutive messages from one sender: the avatar once, beside the last, and the header once, above the first. Slots: `avatar`, `header`. -->
<script setup lang="ts">
import { computed, provide, useAttrs } from "vue";
import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, messageGroupStyles } from "@ui-organized/core";
import { MESSAGE_ALIGN_KEY } from "./context.js";
import type { MessageGroupProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<MessageGroupProps>(), { align: "start" });
const slots = defineSlots<{ default?: () => unknown; avatar?: () => unknown; header?: () => unknown }>();
const attrs = useAttrs();
provide(
  MESSAGE_ALIGN_KEY,
  computed(() => props.align),
);

const rootClass = computed(() =>
  clsx(messageGroupStyles({ align: props.align }), attrs.class as string | undefined),
);
</script>

<template>
  <div :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <div v-if="slots.avatar" class="message__avatar"><slot name="avatar" /></div>
    <div class="message-group__body">
      <div v-if="slots.header" :class="['message__header', MESSAGE_TEXT_CLASS.header]"><slot name="header" /></div>
      <slot />
    </div>
  </div>
</template>

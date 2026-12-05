<!-- A message's text in a filled shape that points at its sender. Slot: `reactions`. -->
<script setup lang="ts">
import { computed, inject, useAttrs } from "vue";
import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, bubbleStyles } from "@ui-organized/core";
import { MESSAGE_ALIGN_KEY } from "./context.js";
import type { BubbleProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<BubbleProps>(), { variant: "neutral" });
const slots = defineSlots<{ default?: () => unknown; reactions?: () => unknown }>();
const attrs = useAttrs();
const inherited = inject(MESSAGE_ALIGN_KEY, null);
const side = computed(() => props.align ?? inherited?.value ?? "start");

const rootClass = computed(() =>
  clsx(bubbleStyles({ variant: props.variant, align: side.value }), attrs.class as string | undefined),
);
</script>

<template>
  <div :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <div :class="['bubble__content', MESSAGE_TEXT_CLASS.bubble]"><slot /></div>
    <div v-if="slots.reactions" class="bubble__reactions"><slot name="reactions" /></div>
  </div>
</template>

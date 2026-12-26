<!--
  Closes the popover when activated. Pass `asChild` to project a custom element.

  Named by its content: Ark's `aria-label="close"` is dropped when the content
  names the control (any text, or a labelled icon), and kept as "Close" when it
  names nothing (an icon alone). See `closeTriggerLabel`.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { Popover as ArkPopover } from "@ark-ui/vue";
import { closeTriggerLabel } from "@ui-organized/core";
import { watchContentName } from "@ui-organized/core/content-name";
defineProps<{ asChild?: boolean }>();

// Read from the DOM rather than from the slot: its text may sit in a projected
// element or a child component that the vnodes do not show.
const trigger = ref<{ $el?: unknown } | null>(null);
const contentName = ref<string | null>(null);
let stop: (() => void) | undefined;
onMounted(() => {
  const element = trigger.value?.$el;
  if (element instanceof Element) {
    stop = watchContentName(element, (name) => (contentName.value = name));
  }
});
onBeforeUnmount(() => stop?.());
const label = computed(() => closeTriggerLabel(contentName.value));
</script>

<template>
  <ArkPopover.CloseTrigger ref="trigger" :as-child="asChild" v-bind="label"
    ><slot
  /></ArkPopover.CloseTrigger>
</template>

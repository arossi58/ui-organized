<!-- A line in a conversation that isn't a message: a date, an event or a state. React's Marker renders the same markup. -->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { clsx } from "clsx";
import { MARKER_ICON_SIZE, MARKER_TEXT_CLASS, markerStyles } from "@ui-organized/core";
import Icon from "../Icon/Icon.vue";
import type { MarkerProps } from "./Marker.types.js";
import "@ui-organized/core/components/Marker/Marker.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<MarkerProps>(), {
  variant: "default",
  align: "center",
  live: false,
  pending: false,
});
defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const rootClass = computed(() =>
  clsx(
    markerStyles({ variant: props.variant, align: props.align, pending: props.pending }),
    attrs.class as string | undefined,
  ),
);
</script>

<template>
  <div
    :role="live ? 'status' : undefined"
    :class="rootClass"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <span :class="['marker__content', MARKER_TEXT_CLASS]"
      ><Icon v-if="icon" :name="icon" :size="MARKER_ICON_SIZE" class="marker__icon" /><span
        class="marker__label"
        ><slot /></span
    ></span>
  </div>
</template>

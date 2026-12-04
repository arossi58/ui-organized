<!--
  Button that toggles the panel. Pass `as-child` to project a custom element.

  A projected element keeps its own look: it gets the trigger's behaviour and
  ARIA and the caller's class, but not the trigger's classes, as in React.
  `.collapsible__trigger` strips a background and padding, and
  `text-emphasis-body-large` outranks a Button's text class, so a projected
  Button used to lose its look.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { Collapsible as ArkCollapsible } from "@ark-ui/vue";
import { clsx } from "clsx";
import type { CollapsibleTriggerProps } from "./Collapsible.types.js";

defineOptions({ inheritAttrs: false });
const props = defineProps<CollapsibleTriggerProps>();

const attrs = useAttrs();
const triggerClass = computed(() =>
  props.asChild
    ? clsx(attrs.class as string)
    : clsx("collapsible__trigger", "text-emphasis-body-large", attrs.class as string),
);
</script>

<template>
  <ArkCollapsible.Trigger
    :as-child="asChild"
    :class="triggerClass"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </ArkCollapsible.Trigger>
</template>

<!--
  A compact token standing for something the user added — a filter, a facet, a
  recipient — which they can then edit or remove.

  Segmented (Figma 2462:2636): "Name | is greater than | Value" is three
  controls, each opening the menu for the one parameter it shows. Every segment,
  and the dismiss control, is a SIBLING inside a plain `role="group"` wrapper: a
  button nested in a button is invalid HTML and an axe `nested-interactive`
  violation.
-->
<script setup lang="ts">
import { computed, provide } from "vue";
import { clsx } from "clsx";
import { chipStyles } from "@ui-organized/core";
import Icon from "../Icon/Icon.vue";
import ChipSegment from "./ChipSegment.vue";
import { CHIP_DISABLED } from "./chipContext.js";
import type { ChipProps } from "./Chip.types.js";
import "@ui-organized/core/components/Chip/Chip.css";
import { glyph } from "../../icons/glyph.js";

/** The dismiss icon, at the size `Tag`'s icons render. */
const ICON_SIZE = 16;

const props = withDefaults(defineProps<ChipProps>(), {
  selected: false,
  incomplete: false,
  disabled: false,
  removable: false,
});
/** A listener is reason enough to show the button, as `onRemove` is in React (#210). */
const hasRemove = computed(() => props.removable || props.onRemove !== undefined);

provide(
  CHIP_DISABLED,
  computed(() => props.disabled),
);

const rootClass = computed(() =>
  clsx(
    chipStyles(),
    props.selected && "chip--selected",
    props.incomplete && "chip--incomplete",
    props.disabled && "chip--disabled",
  ),
);
</script>

<template>
  <span role="group" :class="rootClass">
    <ChipSegment v-if="label != null" part="label">{{ label }}</ChipSegment>
    <ChipSegment v-if="operator != null" part="operator">{{ operator }}</ChipSegment>
    <ChipSegment v-if="value != null" part="value">{{ value }}</ChipSegment>
    <slot />

    <button
      v-if="hasRemove"
      type="button"
      class="chip__remove"
      :aria-label="removeLabel"
      :disabled="disabled"
      @click="onRemove?.($event)"
    >
      <Icon :name="glyph('close')" :size="ICON_SIZE" />
    </button>
  </span>
</template>

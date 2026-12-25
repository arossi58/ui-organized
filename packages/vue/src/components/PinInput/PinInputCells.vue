<!--
  The cells, and what Backspace does in them (see `pinInputBackspace` in core):
  blank a cell with a digit and stay, or from an empty one move back and blank
  that. zag splices the cell out and moves back instead, so correcting the last
  digit put the next one in the wrong place (#307). React's PinInputCells.

  In the capture phase, so it runs before zag's handler on the cell, which
  returns early on an event that has already been handled. Split out because the
  machine is only reachable below `PinInput.Root`.
-->
<script setup lang="ts">
import { computed } from "vue";
import { PinInput as ArkPinInput, usePinInputContext } from "@ark-ui/vue";
import { OMIT_ARIA, pinInputBackspace } from "@ui-organized/core";

const props = defineProps<{ length: number; labelled: boolean; readOnly?: boolean }>();
const pin = usePinInputContext();
const cellIndexes = computed(() => Array.from({ length: props.length }, (_, i) => i));

function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Backspace" || props.readOnly || event.isComposing) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const index = Number((event.target as HTMLElement).getAttribute("data-index"));
  if (!Number.isInteger(index)) return;
  event.preventDefault();
  const step = pinInputBackspace(pin.value.value, index);
  if (!step) return;
  if (step.focus !== index) {
    (event.currentTarget as HTMLElement)
      .querySelector<HTMLElement>(`[data-index="${step.focus}"]`)
      ?.focus();
  }
  pin.value.setValueAtIndex(step.clear, "");
}
</script>

<template>
  <!--
    zag names the group by the label part whether or not one is rendered. An
    object, because Vue passes an explicit undefined through and it would drop
    the label's id too.
  -->
  <ArkPinInput.Control
    class="pin-input__control"
    v-bind="labelled ? {} : { 'aria-labelledby': OMIT_ARIA }"
    @keydown.capture="onKeydown"
  >
    <ArkPinInput.Input
      v-for="index in cellIndexes"
      :key="index"
      :index="index"
      class="pin-input__cell"
    />
  </ArkPinInput.Control>
</template>

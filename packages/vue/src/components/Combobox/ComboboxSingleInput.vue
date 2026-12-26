<!--
  The text box with one value. Split out because the machine is only reachable
  below `Combobox.Root`: leaving the box puts its text back to the chosen
  option's label (see `comboboxTextOnLeave` in core). React's SingleInput.
-->
<script setup lang="ts">
import { Combobox as ArkCombobox, useComboboxContext } from "@ark-ui/vue";
import { comboboxTextOnLeave } from "@ui-organized/core";
import type { ComboboxOption } from "./Combobox.types.js";

const props = defineProps<{ options: ComboboxOption[]; placeholder?: string }>();
const combobox = useComboboxContext();

/**
 * With the list closed only: open, zag puts the text back itself. Closed is the
 * state it skips, so text left after Escape was sent as if it were an option
 * (#325). Read before zag's own blur handler has changed anything visible here.
 */
function onBlur() {
  const api = combobox.value;
  if (api.open) return;
  const text = comboboxTextOnLeave({
    text: api.inputValue,
    values: api.value,
    options: props.options,
    chosenLabel: api.valueAsString,
  });
  if (text !== null) api.setInputValue(text);
}
</script>

<template>
  <ArkCombobox.Input
    class="field__control combobox-field__input"
    :placeholder="placeholder"
    @blur="onBlur"
  />
</template>

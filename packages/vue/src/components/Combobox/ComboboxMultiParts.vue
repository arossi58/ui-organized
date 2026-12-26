<!--
  The multiple-mode text box and hidden values. Backspace in an empty box
  removes the last value; each value is submitted as its own hidden input,
  because the text box holds the query. React's MultiInput and HiddenValues.

  The browser never validates a hidden input, so with nothing chosen a
  `required` one marks the box itself required, and the query is emptied when
  focus leaves the box: an empty box is then exactly "nothing chosen". The
  hidden inputs are disabled with the field, so a disabled one sends nothing
  (#323).
-->
<script setup lang="ts">
import { Combobox as ArkCombobox, useComboboxContext } from "@ark-ui/vue";
import { comboboxTextOnLeave } from "@ui-organized/core";
import type { ComboboxOption } from "./Combobox.types.js";

const props = defineProps<{
  part: "input" | "values";
  placeholder?: string;
  name?: string;
  options?: ComboboxOption[];
  required?: boolean;
  disabled?: boolean;
}>();
const combobox = useComboboxContext();

/** As ComboboxSingleInput's: with the list closed, leaving empties the query. */
function onBlur() {
  const api = combobox.value;
  if (api.open) return;
  const text = comboboxTextOnLeave({
    text: api.inputValue,
    values: api.value,
    options: props.options ?? [],
    multiple: true,
  });
  if (text !== null) api.setInputValue(text);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Backspace" || combobox.value.inputValue !== "") return;
  const values = combobox.value.value;
  const last = values[values.length - 1];
  if (last != null) combobox.value.clearValue(last);
}
</script>

<template>
  <ArkCombobox.Input
    v-if="part === 'input'"
    class="field__control combobox-field__input"
    :placeholder="combobox.value.length ? undefined : placeholder"
    :required="(required && combobox.value.length === 0) || undefined"
    :aria-required="required || undefined"
    @keydown="onKeydown"
    @blur="onBlur"
  />
  <template v-else-if="name">
    <input
      v-for="v in combobox.value"
      :key="v"
      type="hidden"
      :name="name"
      :value="v"
      :disabled="disabled || undefined"
    />
  </template>
</template>

<!--
  The NumberField's text box: Ark's `NumberInput.Input`, with `value` pinned to
  what the box already shows once it is on the page.

  zag hands the formatted value over as `defaultValue`, a starting value in
  React, but zag-vue renames it `value`, and Vue writes `value` on every render.
  Ark renders on every key, so with a currency format "2" became "$2.00" while
  it was being typed and the next digits landed after the decimals (#306). zag
  writes the box itself whenever the value changes (`syncInputElement`), so all
  this has to do is stop Vue writing it again: before mounting it passes the
  formatted value, and after, whatever the element already holds, which leaves
  Vue nothing to change. Split out because the machine is only reachable below
  `NumberInput.Root`.
-->
<script setup lang="ts">
import { ref } from "vue";
import { NumberInput, useNumberInputContext } from "@ark-ui/vue";

const numberInput = useNumberInputContext();
const part = ref<{ $el?: Element | null } | null>(null);

/**
 * Read in this component's own render, which the machine's context triggers, so
 * it runs in the same flush as the part's own and the text is read as it is at
 * that moment. Vue writes `value` on every render, whether it changed or not.
 */
function shown(): string | undefined {
  const formatted = (numberInput.value.getInputProps() as { value?: string }).value;
  // By tag, not `instanceof`: the server has no HTMLInputElement.
  const el = part.value?.$el as HTMLInputElement | undefined;
  return el?.tagName === "INPUT" ? el.value : formatted;
}
</script>

<template>
  <NumberInput.Input ref="part" :value="shown()" />
</template>

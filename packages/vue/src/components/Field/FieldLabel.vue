<!--
  Names the field's control. Also exported standalone as `Label`, and like
  React's it renders outside any `Field` (#208): a plain
  `<label class="field__label">`, with no Ark attributes.

  Ark's own `Field.Label` reads its field with no fallback, so outside one it
  threw "Cannot read properties of undefined (reading 'getLabelProps')" and
  rendered nothing. React's and Svelte's Ark read the field optionally; here the
  context is checked first and Ark's part is used only inside a field.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { Field as ArkField, useFieldContext } from "@ark-ui/vue";
import { clsx } from "clsx";

defineOptions({ inheritAttrs: false });
const attrs = useAttrs();
const rootClass = computed(() => clsx("field__label", attrs.class as string));
// Passing a fallback, even `undefined`, keeps Vue from warning that nothing
// provides the context.
const field = useFieldContext(undefined);
</script>

<template>
  <ArkField.Label v-if="field" :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <slot />
  </ArkField.Label>
  <label v-else :class="rootClass" v-bind="{ ...$attrs, class: undefined }"><slot /></label>
</template>

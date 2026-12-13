<!--
  One field of a form built from data, as the library's own control: a Select,
  a TextArea, or an Input of the field's type. Contact and Checkout share it,
  so a field is drawn the same way in both. React's blocks share the same piece
  (internal/field.tsx).
-->
<script setup lang="ts">
import { computed } from "vue";
import { Input, Select, TextArea } from "@ui-organized/vue";
import type { BlockContactFieldData } from "@ui-organized/blocks-core";

// `disabled` defaults to undefined: Vue casts an absent Boolean prop to
// false, and a form that never disables its fields passes nothing.
const props = withDefaults(
  defineProps<{
    field: BlockContactFieldData;
    /** The field's value now. */
    value: string;
    /** What is wrong with it, shown under the control. */
    error?: string;
    /** Whether the control takes no input, as while a form is sending. */
    disabled?: boolean;
  }>(),
  { disabled: undefined },
);
const emit = defineEmits<{ valueChange: [value: string] }>();

/** What every control is given, whichever it is. */
const shared = computed(() => ({
  label: props.field.label,
  helperText: props.field.description,
  error: props.error,
  required: props.field.required,
  name: props.field.name,
  placeholder: props.field.placeholder,
  disabled: props.disabled,
}));
</script>

<template>
  <Select
    v-if="field.type === 'select'"
    v-bind="shared"
    :options="field.options ?? []"
    :model-value="value"
    @value-change="(next: string) => emit('valueChange', next)"
  />
  <TextArea
    v-else-if="field.type === 'textarea'"
    v-bind="shared"
    resize="vertical"
    :autocomplete="field.autoComplete"
    :model-value="value"
    @update:model-value="(next: string) => emit('valueChange', next)"
  />
  <Input
    v-else
    v-bind="shared"
    :type="field.type ?? 'text'"
    :autocomplete="field.autoComplete"
    :model-value="value"
    @update:model-value="(next: string) => emit('valueChange', next)"
  />
</template>

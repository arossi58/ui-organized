<!--
  One field of a form built from data, as the library's own control: a Select,
  a TextArea, a PasswordInput, a PinInput, or an Input of the field's type.
  Contact, Checkout and AuthForm share it, so a field is drawn the same way in
  all three. React's blocks share the same piece (internal/field.tsx).

  A `code` field's boxes take digits, and are marked as a one-time code for
  autofill when the field's token says so: PinInput has no `autocomplete` of
  its own. Nor does it tie its error to its boxes, so the message is drawn
  here, as an alert: it is said when it arrives, which is when focus lands on
  the first box.
-->
<script setup lang="ts">
import { computed } from "vue";
import { FieldError, Input, PasswordInput, PinInput, Select, TextArea } from "@ui-organized/vue";
import {
  authCodeLength,
  type BlockAuthFieldData,
  type BlockContactFieldData,
} from "@ui-organized/blocks-core";

// `disabled` defaults to undefined: Vue casts an absent Boolean prop to
// false, and a form that never disables its fields passes nothing.
const props = withDefaults(
  defineProps<{
    field: BlockContactFieldData | BlockAuthFieldData;
    /** The field's value now. */
    value: string;
    /** What is wrong with it, shown under the control. */
    error?: string;
    /** Whether the control takes no input, as while a form is sending. */
    disabled?: boolean;
  }>(),
  { disabled: undefined },
);
const emit = defineEmits<{
  valueChange: [value: string];
  /** A `code` field only: the value once every box is filled. */
  valueComplete: [value: string];
}>();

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
    :options="(field as BlockContactFieldData).options ?? []"
    :model-value="value"
    @value-change="(next: string) => emit('valueChange', next)"
  />
  <PasswordInput
    v-else-if="field.type === 'password'"
    v-bind="shared"
    :autocomplete="field.autoComplete"
    :model-value="value"
    @update:model-value="(next: string) => emit('valueChange', next)"
  />
  <template v-else-if="field.type === 'code'">
    <PinInput
      v-bind="shared"
      :error="error != null && error !== ''"
      :length="authCodeLength(field)"
      :otp="field.autoComplete === 'one-time-code'"
      :model-value="value"
      @value-change="(next: string) => emit('valueChange', next)"
      @value-complete="(next: string) => emit('valueComplete', next)"
    />
    <FieldError role="alert" :message="error" />
  </template>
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

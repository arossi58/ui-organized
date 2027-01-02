<script setup lang="ts">
import { computed, useAttrs, useId, onMounted } from "vue";
import { DEFAULT_LOCALE, NumberInput, Field, useLocaleContext } from "@ark-ui/vue";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  createNumberFieldText,
  numberFieldStyles,
  numberFormValue,
  numberText,
} from "@ui-organized/core";
import { definedOnly } from "../../props.js";
import Icon from "../Icon/Icon.vue";
import FieldError from "../FieldError/FieldError.vue";
import NumberFieldInput from "./NumberFieldInput.vue";
import type { NumberFieldProps } from "./NumberField.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/NumberField/NumberField.css";
import { glyph } from "../../icons/glyph.js";
import { trackFocusModality } from "@ui-organized/core/focus-modality";

// Text fields read pointer vs keyboard for a quiet focus state on click.
onMounted(() => trackFocusModality());

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts
// an absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — see ../../props.ts.
const props = withDefaults(defineProps<NumberFieldProps>(), {
  size: "md",
  disabled: undefined,
  readOnly: undefined,
  required: undefined,
  formValue: "text",
});
const emit = defineEmits<{
  "update:modelValue": [value: number | null];
  valueChange: [value: number | null];
}>();

const attrs = useAttrs();

// The label sits on the Field, the input inside Ark's NumberInput — two machines
// that would otherwise mint unrelated ids, leaving the label pointing at
// nothing. Handing NumberInput the id the label uses is what ties them together.
// React uses useId() here; this is Vue's equivalent.
const generatedId = useId();
// Also the field's control id (`ids` on Field.Root), so Field.Label's own `for`
// names the input. A second `for` on the label was written beside Ark's on the
// server, and the browser kept the wrong one.
const fieldId = computed(() => props.id ?? generatedId);

const isInvalid = computed(() => !!props.error);
const errorMessage = computed(() => (typeof props.error === "string" ? props.error : undefined));
const rootClass = computed(() =>
  clsx(numberFieldStyles({ size: props.size }), attrs.class as string),
);
const rootProps = computed(() => definedOnly({ disabled: props.disabled }));

// Ark reads the value as text typed in the field's locale and format, the
// locale zag takes from the nearest LocaleProvider. So it is written that way.
const locale = useLocaleContext(DEFAULT_LOCALE);
const controlledText = createNumberFieldText();

/**
 * Ark takes the value as a string and reports it as both, so the numeric facade
 * is translated at the boundary: an empty string is the empty value, which the
 * React package spells `null` and so does this one.
 */
const numberInputProps = computed(() =>
  definedOnly({
    modelValue:
      props.modelValue === undefined
        ? undefined
        : controlledText.text(props.modelValue, locale.value.locale, props.format),
    defaultValue:
      props.defaultValue != null
        ? numberText(props.defaultValue, locale.value.locale, props.format)
        : undefined,
    min: props.min,
    max: props.max,
    step: props.step,
    formatOptions: props.format,
    disabled: props.disabled,
    readOnly: props.readOnly,
    required: props.required,
    name: props.formValue === "data" ? undefined : props.name,
  }),
);

// Written here rather than inline: a Vue template expression cannot carry an
// object type annotation, and the handler's details argument needs one.
function onValueChange(details: { value: string; valueAsNumber: number }) {
  controlledText.report(details.value, details.valueAsNumber, locale.value.locale, props.format);
  const next = details.value === "" ? null : details.valueAsNumber;
  emit("update:modelValue", next);
  emit("valueChange", next);
}
</script>

<template>
  <Field.Root
    :class="rootClass"
    :invalid="isInvalid"
    :ids="{ control: fieldId }"
    v-bind="rootProps"
  >
    <Field.Label v-if="label" class="field__label">
      {{ label }}
      <span v-if="required" class="field__required" aria-hidden="true" />
    </Field.Label>
    <NumberInput.Root
      :ids="{ input: fieldId }"
      v-bind="numberInputProps"
      @value-change="onValueChange"
    >
      <NumberInput.Control class="number-field__group">
        <NumberInput.DecrementTrigger class="number-field__stepper" aria-label="Decrease">
          <Icon :name="glyph('minus')" :size="CONTROL_ICON_SIZE[size]" />
        </NumberInput.DecrementTrigger>
        <NumberFieldInput class="field__control number-field__input" :placeholder="placeholder" />
        <NumberInput.IncrementTrigger class="number-field__stepper" aria-label="Increase">
          <Icon :name="glyph('plus')" :size="CONTROL_ICON_SIZE[size]" />
        </NumberInput.IncrementTrigger>
      </NumberInput.Control>
      <!-- The field keeps `required`; the number goes in its own entry. -->
      <NumberInput.Context v-if="formValue === 'data' && name" v-slot="api">
        <input
          type="hidden"
          :name="name"
          :value="numberFormValue(api.valueAsNumber)"
          :disabled="disabled"
        />
      </NumberInput.Context>
    </NumberInput.Root>
    <Field.HelperText v-if="helperText && !isInvalid" class="field__description">
      {{ helperText }}
    </Field.HelperText>
    <!--
      Ark's ErrorText renders only while the Field is invalid, and `as-child`
      hands its props to whatever replaces it — here the shared FieldError, so
      the message keeps its icon and its aria-describedby wiring.
    -->
    <Field.ErrorText v-if="isInvalid && errorMessage" as-child>
      <FieldError :message="errorMessage" />
    </Field.ErrorText>
  </Field.Root>
</template>

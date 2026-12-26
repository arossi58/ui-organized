<script setup lang="ts">
import { computed, useAttrs, onMounted } from "vue";
import { Editable as ArkEditable, useEditableContext } from "@ark-ui/vue";
import { clsx } from "clsx";
import { OMIT_ARIA, editableStyles, visuallyHiddenStyle } from "@ui-organized/core";
import { definedOnly } from "../../props.js";
import { MachineReset, machineReset } from "../../formReset.js";
import Button from "../Button/Button.vue";
import FieldError from "../FieldError/FieldError.vue";
import type { EditableProps } from "./Editable.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/Editable/Editable.css";
import { trackFocusModality } from "@ui-organized/core/focus-modality";

// Text fields read pointer vs keyboard for a quiet focus state on click.
onMounted(() => trackFocusModality());

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts
// an absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — see ../../props.ts. `showControls` is not forwarded, so
// the cast to `false` is exactly the default React declares.
const props = withDefaults(defineProps<EditableProps>(), {
  size: "md",
  autoResize: undefined,
  required: undefined,
  disabled: undefined,
  readOnly: undefined,
});
const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
  valueCommit: [value: string];
}>();

const attrs = useAttrs();

const isInvalid = computed(() => !!props.error);
const errorMessage = computed(() => (typeof props.error === "string" ? props.error : undefined));
const rootClass = computed(() =>
  clsx(editableStyles({ size: props.size }), attrs.class as string),
);

const rootProps = computed(() =>
  definedOnly({
    modelValue: props.modelValue,
    defaultValue: props.defaultValue,
    placeholder: props.placeholder,
    activationMode: props.activationMode,
    submitMode: props.submitMode,
    autoResize: props.autoResize,
    maxLength: props.maxLength,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    name: props.name,
  }),
);

// Written here rather than inline: a Vue template expression cannot carry an
// object type annotation, and the handlers' details argument needs one.
function onValueChange(details: { value: string }) {
  emit("update:modelValue", details.value);
  emit("valueChange", details.value);
}
function onValueCommit(details: { value: string }) {
  emit("valueCommit", details.value);
}

/**
 * The preview's props, less the value. zag hands the preview its text as
 * `children`, and `@zag-js/vue` turns a string `children` into `innerHTML`, so
 * Ark's own Preview part parses the value as HTML: a value such as
 * `<img src=x onerror=…>` would run, on the server and in the browser. The
 * template renders the text itself instead, escaped like any interpolation,
 * which is what React and Svelte already do.
 */
function previewProps(editable: { getPreviewProps(): object }): Record<string, unknown> {
  const props: Record<string, unknown> = { ...editable.getPreviewProps() };
  delete props.innerHTML;
  return props;
}
// A form reset brings back the starting text, the value at mount if
// controlled, and reports it as an edit would.
const start = props.modelValue ?? props.defaultValue ?? "";
const reset = machineReset(useEditableContext, (api) => {
  if (api.value !== start) api.setValue(start);
});
</script>

<template>
  <ArkEditable.Root
    :class="rootClass"
    :invalid="isInvalid"
    v-bind="rootProps"
    @value-change="onValueChange"
    @value-commit="onValueCommit"
  >
    <MachineReset v-bind="reset" />
    <ArkEditable.Label v-if="label" class="field__label">
      {{ label }}
      <span v-if="required" class="field__required" aria-hidden="true" />
    </ArkEditable.Label>
    <ArkEditable.Area class="editable__area">
      <!-- Not Ark's Preview part, which sets the value as innerHTML: see `previewProps`. -->
      <ArkEditable.Context v-slot="editable">
        <span class="editable__preview" v-bind="previewProps(editable)">{{
          editable.valueText
        }}</span>
      </ArkEditable.Context>
      <!--
        zag points the input at the label part whether or not one is rendered.
        An object, not `:aria-labelledby="label ? undefined : …"`: Vue passes an
        explicit undefined through and it would drop the label's id too.
      -->
      <!--
        The input is the form's value, and Ark hides it while the preview
        shows, so an empty required one blocked the submit with no message.
        Visually hidden instead, the browser can focus it, and that focus opens
        it for typing, with the message on it.
      -->
      <ArkEditable.Context v-slot="api">
        <ArkEditable.Input
          class="editable__input"
          v-bind="{
            ...(label ? {} : { 'aria-labelledby': OMIT_ARIA }),
            ...(api.editing
              ? {}
              : {
                  hidden: false,
                  tabindex: -1,
                  'aria-hidden': 'true',
                  style: { ...visuallyHiddenStyle, visibility: 'visible' },
                  onFocus: () => api.edit(),
                }),
          }"
        />
      </ArkEditable.Context>
    </ArkEditable.Area>
    <!--
      Ark keeps the edit trigger and the submit/cancel pair mounted in opposite
      states, so the row swaps without any local state here.

      Each trigger *is* the library Button, projected through Ark's `as-child`
      so it inherits every interactive token instead of restating them.
    -->
    <ArkEditable.Control v-if="showControls" class="editable__control">
      <ArkEditable.EditTrigger as-child>
        <Button intent="ghost" :size="size" type="button">Edit</Button>
      </ArkEditable.EditTrigger>
      <!--
        Named "Save" by its text. zag labels it "submit", which replaces the name
        and fails WCAG 2.5.3 (label in name): a voice-control user saying "Save"
        reached nothing.
      -->
      <ArkEditable.SubmitTrigger as-child :aria-label="OMIT_ARIA">
        <Button intent="secondary" :size="size" type="button">Save</Button>
      </ArkEditable.SubmitTrigger>
      <ArkEditable.CancelTrigger as-child>
        <Button intent="ghost" :size="size" type="button">Cancel</Button>
      </ArkEditable.CancelTrigger>
    </ArkEditable.Control>
    <span v-if="helperText && !isInvalid" class="field__description">{{ helperText }}</span>
    <FieldError v-if="isInvalid && errorMessage" :message="errorMessage" />
  </ArkEditable.Root>
</template>

<!-- A chat composer. React's PromptInput renders the same markup. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from "vue";
import { clsx } from "clsx";
import {
  PROMPT_INPUT_DEFAULTS,
  canSubmitPrompt,
  isPromptBusy,
  isPromptSubmitKey,
  pressFocusesPrompt,
  promptInputStyles,
} from "@ui-organized/core";
import { autosize, type Autosize } from "@ui-organized/core/chat";
import { trackFocusModality } from "@ui-organized/core/focus-modality";
import Button from "../Button/Button.vue";
import { glyph } from "../../icons/glyph.js";
import type { PromptInputProps } from "./PromptInput.types.js";
import "@ui-organized/core/components/PromptInput/PromptInput.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<PromptInputProps>(), {
  modelValue: undefined,
  defaultValue: "",
  status: "ready",
  label: PROMPT_INPUT_DEFAULTS.label,
  submitLabel: PROMPT_INPUT_DEFAULTS.submitLabel,
  stopLabel: PROMPT_INPUT_DEFAULTS.stopLabel,
  disabled: false,
});
const emit = defineEmits<{
  "update:modelValue": [value: string];
  submit: [value: string];
  stop: [];
}>();
const slots = defineSlots<{ attachments?: () => unknown; tools?: () => unknown }>();
const attrs = useAttrs();

const SEND = glyph("arrow-up");
const STOP = glyph("stop");
const textarea = ref<HTMLTextAreaElement>();
const inner = ref(props.defaultValue);
const value = computed(() => props.modelValue ?? inner.value);
const busy = computed(() => isPromptBusy(props.status));
// Nothing to send: the button looks disabled, but with `aria-disabled` rather
// than `disabled`, so a reader on Stop keeps their focus when the reply ends
// and it turns back into an empty Send. `submit` ignores the press.
const empty = computed(
  () => !props.disabled && !busy.value && !canSubmitPrompt(value.value, props.status),
);
let sizer: Autosize | null = null;

// Text fields read pointer vs keyboard for a quiet focus state on click.
onMounted(() => trackFocusModality());
onMounted(() => {
  sizer = autosize(textarea.value!);
});
onBeforeUnmount(() => {
  sizer?.destroy();
  sizer = null;
});
// A value set from code (cleared after sending, or `v-model`) fires no `input`
// event: measure it once it's in the DOM.
watch([value, () => props.maxRows], () => sizer?.update(), { flush: "post" });

function setValue(next: string) {
  inner.value = next;
  emit("update:modelValue", next);
}

function submit() {
  if (!canSubmitPrompt(value.value, props.status, props.disabled)) return;
  emit("submit", value.value);
  setValue("");
}

function handleKeyDown(event: KeyboardEvent) {
  if (!isPromptSubmitKey(event)) return;
  // Enter never adds a line here, even when there's nothing it can send.
  event.preventDefault();
  submit();
}

function handleMouseDown(event: MouseEvent) {
  if (event.defaultPrevented || props.disabled || !pressFocusesPrompt(event.target)) return;
  event.preventDefault();
  textarea.value?.focus();
}

function handleClick() {
  if (busy.value) emit("stop");
}

const rootClass = computed(() => clsx(promptInputStyles(), attrs.class as string | undefined));
const rootStyle = computed(() =>
  props.maxRows === undefined ? undefined : { "--prompt-input-max-rows": props.maxRows },
);
</script>

<template>
  <form
    :class="rootClass"
    :data-status="status"
    :data-disabled="disabled || undefined"
    :style="rootStyle"
    v-bind="{ ...$attrs, class: undefined }"
    @submit.prevent="submit"
    @mousedown="handleMouseDown"
  >
    <div v-if="slots.attachments" class="prompt-input__attachments">
      <slot name="attachments" />
    </div>
    <textarea
      ref="textarea"
      class="prompt-input__textarea"
      :aria-label="label"
      :placeholder="placeholder"
      :name="name"
      rows="1"
      enterkeyhint="send"
      :disabled="disabled"
      :value="value"
      @input="setValue(($event.target as HTMLTextAreaElement).value)"
      @keydown="handleKeyDown"
    />
    <div class="prompt-input__footer">
      <div v-if="slots.tools" class="prompt-input__tools"><slot name="tools" /></div>
      <!-- One button that changes role, so focus stays on it when sending turns it into Stop. -->
      <Button
        class="prompt-input__submit"
        :type="busy ? 'button' : 'submit'"
        size="sm"
        :icon="busy ? STOP : SEND"
        :aria-label="busy ? stopLabel : submitLabel"
        :disabled="disabled"
        :aria-disabled="empty || undefined"
        :data-disabled="empty || undefined"
        @click="handleClick"
      />
    </div>
  </form>
</template>

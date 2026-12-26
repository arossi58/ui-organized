<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useId } from "vue";
import { clsx } from "clsx";
import { CONTROL_ICON_SIZE, clipboardStyles, clipboardTriggerLabel } from "@ui-organized/core";
import { createCopyStatus, type CopyCallbacks } from "@ui-organized/core/clipboard";
import Button from "../Button/Button.vue";
import Icon from "../Icon/Icon.vue";
import type { ClipboardProps } from "./Clipboard.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/Clipboard/Clipboard.css";
import { glyph } from "../../icons/glyph.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ClipboardProps>(), {
  variant: "input",
  size: "md",
  copyLabel: "Copy",
  copiedLabel: "Copied",
});
const emit = defineEmits<{
  /** `true` each time a copy succeeds. */
  statusChange: [copied: boolean];
  /** The reason a copy failed, such as a browser refusing clipboard access. */
  copyError: [error: unknown];
}>();

const attrs = useAttrs();
const iconSize = computed(() => CONTROL_ICON_SIZE[props.size]);
const rootClass = computed(() =>
  clsx(clipboardStyles({ size: props.size, variant: props.variant }), attrs.class as string),
);

/**
 * The copy is this component's own, not Ark's Clipboard machine: that machine
 * enters its copied state on every press without waiting for the write, so a
 * refused copy read "Copied" and its rejection went unhandled. See
 * `@ui-organized/core/clipboard`. The markup is still Ark's, part for part.
 */
const id = `clip:${useId()}`;
const copied = ref(false);
const status = createCopyStatus((next) => (copied.value = next));
onBeforeUnmount(() => status.destroy());

const callbacks = (): CopyCallbacks => ({
  timeout: props.timeout,
  onStatusChange: (value) => emit("statusChange", value),
  onCopyError: (error) => emit("copyError", error),
});
// Started from the press itself: the clipboard needs its user activation.
function copy(event: MouseEvent) {
  void status.copy(props.value, callbacks(), (event.currentTarget as Element).ownerDocument);
}
function selectAll(event: FocusEvent) {
  (event.currentTarget as HTMLInputElement).select();
}

// zag's `data-*` spelling: present and empty when true, absent when false.
const flag = computed(() => (copied.value ? "" : undefined));
// The trigger's accessible name is its visible label. See `clipboardTriggerLabel`.
const triggerLabel = computed(() =>
  clipboardTriggerLabel(copied.value, props.copyLabel, props.copiedLabel),
);
</script>

<template>
  <div data-scope="clipboard" data-part="root" :id="id" :class="rootClass" :data-copied="flag">
    <label
      v-if="label"
      data-scope="clipboard"
      data-part="label"
      :for="`${id}:input`"
      :id="`${id}:label`"
      class="field__label"
      :data-copied="flag"
      >{{ label }}</label
    >
    <div data-scope="clipboard" data-part="control" class="clipboard__control" :data-copied="flag">
      <!-- Focusing the value box selects it, so a keyboard user can copy it. -->
      <input
        v-if="variant === 'input'"
        data-scope="clipboard"
        data-part="input"
        readonly
        data-readonly="true"
        :id="`${id}:input`"
        class="clipboard__input"
        :value="value"
        :data-copied="flag"
        @focus="selectAll"
        @copy="status.copied(callbacks())"
      />
      <!-- The trigger *is* the library Button, so it inherits every interactive token. -->
      <Button
        intent="secondary"
        :size="size"
        type="button"
        data-scope="clipboard"
        data-part="trigger"
        :aria-label="triggerLabel"
        :data-copied="flag"
        @click="copy"
      >
        <!--
          Both the glyph and the word swap, each in its own indicator, as Ark
          renders them; `.clipboard__indicator` selects the glyph alone.
        -->
        <div data-scope="clipboard" data-part="indicator" class="clipboard__indicator">
          <Icon :name="glyph(copied ? 'check' : 'copy')" :size="iconSize" />
        </div>
        <div data-scope="clipboard" data-part="indicator">
          {{ copied ? copiedLabel : copyLabel }}
        </div>
      </Button>
    </div>
    <span v-if="helperText" class="field__description">{{ helperText }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Menu as ArkMenu } from "@ark-ui/vue";
import { definedOnly } from "../../props.js";
import type { ContextMenuRadioGroupProps } from "./ContextMenu.types.js";

const props = defineProps<ContextMenuRadioGroupProps>();
const emit = defineEmits<{ "update:modelValue": [value: string]; valueChange: [value: string] }>();
/**
 * `modelValue`, not `value`, as in `MenuRadioGroup`.
 *
 * Ark's Vue radio group is `v-model`-shaped: it reads `modelValue` and hands
 * back a plain string on `update:modelValue`. Passing `value`, as this did,
 * never reached Ark, so no item ever showed as chosen (#378).
 */
const groupProps = computed(() => definedOnly({ modelValue: props.modelValue }));

function onValueChange(value: string) {
  emit("update:modelValue", value);
  emit("valueChange", value);
}
</script>

<template>
  <ArkMenu.RadioItemGroup v-bind="groupProps" @update:model-value="onValueChange">
    <slot />
  </ArkMenu.RadioItemGroup>
</template>

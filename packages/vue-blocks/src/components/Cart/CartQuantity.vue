<!--
  A line's quantity. The field holds what is being typed, which may be empty
  or out of range for a moment, and reports only a quantity the line may take.
  It returns to the line's own quantity when that changes, and when focus
  leaves it holding something that isn't one.
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { NumberField } from "@ui-organized/vue";
import { cartLineMax, cartQuantity } from "@ui-organized/blocks-core";
import type { CartLine } from "../../types.js";

const props = defineProps<{ line: CartLine; label: string }>();
const emit = defineEmits<{ quantityChange: [id: string, quantity: number] }>();

const max = computed(() => cartLineMax(props.line));
const draft = ref<number | null>(props.line.quantity);
watch(
  () => props.line.quantity,
  (quantity) => {
    draft.value = quantity;
  },
);

function onValueChange(value: number | null) {
  draft.value = value;
  const quantity = cartQuantity(value, max.value);
  if (quantity != null && quantity !== props.line.quantity) {
    emit("quantityChange", props.line.id, quantity);
  }
}
function onLeave() {
  if (cartQuantity(draft.value, max.value) == null) draft.value = props.line.quantity;
}
</script>

<template>
  <!-- Not a control: it hears the field inside it lose focus. -->
  <div class="block-cart__quantity" @focusout="onLeave">
    <NumberField
      :label="label"
      size="sm"
      :min="1"
      :max="max"
      :model-value="draft"
      @value-change="onValueChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@ui-organized/vue";
import { Cart } from "@ui-organized/vue-blocks";
import type { BlockCartLineData } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The remove button's and the steppers' glyphs resolve through the stub icon set.
import "./vueIcons.js";
// `slots`, `trigger` and `held` are the fixture's to read, never the block's:
// see blockCart.ts. `trigger` is the drawer trigger's text, and `held` plays
// the caller: it applies each change to the lines and says so in the status.
const props = defineProps<{
  slots?: ParitySlots;
  trigger?: string;
  held?: boolean;
  lines: BlockCartLineData[];
  statusLabel?: string;
}>();

const state = ref({ lines: props.lines, statusLabel: props.statusLabel });
const shown = computed(() =>
  props.held ? state.value : { lines: props.lines, statusLabel: props.statusLabel },
);

function onLineQuantityChange(id: string, quantity: number) {
  if (!props.held) return;
  state.value = {
    lines: state.value.lines.map((line) => (line.id === id ? { ...line, quantity } : line)),
    statusLabel: `${id}: ${quantity}`,
  };
}
function onLineRemove(id: string) {
  if (!props.held) return;
  state.value = {
    lines: state.value.lines.filter((line) => line.id !== id),
    statusLabel: `${id} removed`,
  };
}
</script>

<template>
  <Cart
    v-bind="$attrs as any"
    :lines="shown.lines"
    :status-label="shown.statusLabel"
    @line-quantity-change="onLineQuantityChange"
    @line-remove="onLineRemove"
  >
    <template v-if="trigger !== undefined" #trigger
      ><Button intent="secondary">{{ trigger }}</Button></template
    >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.note !== undefined" #note
      ><ParitySlot name="note" :text="slots.note"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
  </Cart>
</template>

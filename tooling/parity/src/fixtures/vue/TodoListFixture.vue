<script setup lang="ts">
import { computed, ref } from "vue";
import { TodoList } from "@ui-organized/vue-blocks";
import type { BlockTodoItemData } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The remove button's trash glyph and the checkbox's check resolve through the stub icon set.
import "./vueIcons.js";
// `slots`, `held` and `removable` are the fixture's to read, never the
// block's: see blockTodoList.ts. `held` plays the caller, applying each
// change and saying so in the status; `removable` passes an item-remove
// listener that does nothing, which draws the remove buttons.
const props = defineProps<{
  slots?: ParitySlots;
  held?: boolean;
  removable?: boolean;
  items: BlockTodoItemData[];
  statusLabel?: string;
}>();

const state = ref({ items: props.items, statusLabel: props.statusLabel });
const shown = computed(() =>
  props.held ? state.value : { items: props.items, statusLabel: props.statusLabel },
);
function onCheck(id: string, completed: boolean) {
  if (!props.held) return;
  state.value = {
    items: state.value.items.map((item) => (item.id === id ? { ...item, completed } : item)),
    statusLabel: `${id}: ${completed ? "done" : "not done"}`,
  };
}
function onAdd(label: string) {
  if (!props.held) return;
  state.value = {
    items: [...state.value.items, { id: `new-${state.value.items.length}`, label }],
    statusLabel: `${label} added`,
  };
}
function onRemove(id: string) {
  state.value = {
    items: state.value.items.filter((item) => item.id !== id),
    statusLabel: `${id} removed`,
  };
}
function onClear() {
  if (!props.held) return;
  state.value = {
    items: state.value.items.filter((item) => !item.completed),
    statusLabel: "Cleared",
  };
}
const ignore = () => {};
</script>

<template>
  <TodoList
    v-bind="$attrs as any"
    :items="shown.items"
    :status-label="shown.statusLabel"
    :on-item-remove="held ? onRemove : removable ? ignore : undefined"
    @item-checked-change="onCheck"
    @item-add="onAdd"
    @clear-completed="onClear"
  >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
    <template v-if="slots?.emptyFiltered !== undefined" #empty-filtered
      ><ParitySlot name="emptyFiltered" :text="slots.emptyFiltered"
    /></template>
  </TodoList>
</template>

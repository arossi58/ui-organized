<script setup lang="ts">
import { computed, ref } from "vue";
import { ResourcePage } from "@ui-organized/vue-blocks";
import type { BlockResourcePanel } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The search's icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots`, `opener` and `rows` are the fixture's to read, never the block's:
// see blockResourcePage.ts. React's `bulkActions` is the `bulk-actions` slot, its
// `edit.content` the `edit-content` slot, and its two callbacks the
// `editSubmit` and `removeConfirm` events, which nothing here listens to but
// a `rows` case's confirmed delete.
const props = defineProps<{
  slots?: ParitySlots;
  opener?: "edit" | "delete";
  rows?: string[];
  panel?: BlockResourcePanel;
}>();

// With `opener` or `rows` the fixture holds `panel`, and its buttons open it.
const holds = computed(() => props.opener != null || props.rows != null);
const held = ref<BlockResourcePanel>("none");
const panel = computed(() => (holds.value ? held.value : props.panel));
function onPanelChange(next: BlockResourcePanel) {
  if (holds.value) held.value = next;
}

// With `rows`, the rows the page still has, and the one a delete was opened from.
const shown = ref(props.rows ?? []);
let pending: string | null = null;
function openDelete(id: string) {
  pending = id;
  held.value = "delete";
}
function onRemoveConfirm() {
  if (props.rows) shown.value = shown.value.filter((id) => id !== pending);
}
</script>

<template>
  <ResourcePage
    v-bind="$attrs as any"
    :panel="panel"
    @panel-change="onPanelChange"
    @remove-confirm="onRemoveConfirm"
  >
    <template v-if="opener" #actions
      ><button type="button" class="parity-opener" @click="held = opener!">Open</button></template
    >
    <template v-else-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.toolbar !== undefined" #toolbar
      ><ParitySlot name="toolbar" :text="slots.toolbar"
    /></template>
    <template v-if="rows" #table
      ><div class="parity-rows">
        <button
          v-for="id in shown"
          :key="id"
          type="button"
          class="parity-row"
          :name="`delete-${id}`"
          @click="openDelete(id)"
        >
          Delete {{ id }}
        </button>
      </div></template
    >
    <template v-else-if="slots?.table !== undefined" #table
      ><ParitySlot name="table" :text="slots.table"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template v-if="slots?.bulkActions !== undefined" #bulk-actions
      ><ParitySlot name="bulkActions" :text="slots.bulkActions"
    /></template>
    <template v-if="slots?.loading !== undefined" #loading
      ><ParitySlot name="loading" :text="slots.loading"
    /></template>
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
    <template v-if="slots?.error !== undefined" #error
      ><ParitySlot name="error" :text="slots.error"
    /></template>
    <template v-if="slots?.editContent !== undefined" #edit-content
      ><ParitySlot name="editContent" :text="slots.editContent"
    /></template>
  </ResourcePage>
</template>

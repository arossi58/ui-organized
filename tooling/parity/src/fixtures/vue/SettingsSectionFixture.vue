<script setup lang="ts">
import { computed, ref } from "vue";
import { SettingsSection } from "@ui-organized/vue-blocks";
import type { BlockSettingsStatus } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots`, `respond` and `input` are the fixture's to read, never the block's:
// see blockSettingsSection.ts. React's `children` is the default slot.
const props = defineProps<{
  slots?: ParitySlots;
  respond?: "saving" | "saved" | "error";
  input?: string;
  status?: BlockSettingsStatus;
}>();

// `respond` plays the caller: the status the block is told once it saves, and
// `idle` once it resets.
const answered = ref<BlockSettingsStatus>();
const status = computed(() => answered.value ?? props.status);
function onSave() {
  if (props.respond) answered.value = props.respond;
}
function onReset() {
  if (props.respond) answered.value = "idle";
}
</script>

<template>
  <SettingsSection
    v-bind="$attrs as any"
    :status="status"
    @settings-save="onSave"
    @settings-reset="onReset"
  >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="input !== undefined" #default
      ><input class="parity-input" :aria-label="input"
    /></template>
    <template v-else-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </SettingsSection>
</template>

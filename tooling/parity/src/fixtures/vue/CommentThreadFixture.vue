<script setup lang="ts">
import { CommentThread } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see
// blockCommentThread.ts. React's `signedOut` is the `signed-out` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <CommentThread v-bind="$attrs as any">
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
    <template v-if="slots?.signedOut !== undefined" #signed-out
      ><ParitySlot name="signedOut" :text="slots.signedOut"
    /></template>
  </CommentThread>
</template>

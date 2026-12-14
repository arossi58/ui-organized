<script setup lang="ts">
import { ChatPanel } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityChatMessage } from "../../../browser/fixtures/blockChatPanel.js";
import ParitySlot from "./ParitySlot.vue";
// The back button's and the composer's glyphs resolve through the stub icon set.
import "./vueIcons.js";
// `slots` and `frame` are the fixture's to read, never the block's: see
// blockChatPanel.ts. A message's `content` and `actions` are its per-item
// slots' text, drawn by the scoped `message-content` and `message-actions`
// for the messages that have them; the messages reach the block with them on.
// `frame: "narrow"` mounts the block in a 30rem frame.
defineProps<{ slots?: ParitySlots; frame?: "narrow"; messages: ParityChatMessage[] }>();
</script>

<template>
  <div v-if="frame === 'narrow'" class="parity-frame" style="max-inline-size: 30rem">
    <ChatPanel v-bind="$attrs as any" :messages="messages">
      <template v-if="slots?.listActions !== undefined" #list-actions
        ><ParitySlot name="listActions" :text="slots.listActions"
      /></template>
      <template v-if="slots?.listHeader !== undefined" #list-header
        ><ParitySlot name="listHeader" :text="slots.listHeader"
      /></template>
      <template v-if="slots?.emptyConversations !== undefined" #empty-conversations
        ><ParitySlot name="emptyConversations" :text="slots.emptyConversations"
      /></template>
      <template v-if="slots?.threadActions !== undefined" #thread-actions
        ><ParitySlot name="threadActions" :text="slots.threadActions"
      /></template>
      <template v-if="slots?.emptyMessages !== undefined" #empty-messages
        ><ParitySlot name="emptyMessages" :text="slots.emptyMessages"
      /></template>
      <template v-if="slots?.composerTools !== undefined" #composer-tools
        ><ParitySlot name="composerTools" :text="slots.composerTools"
      /></template>
      <template v-if="slots?.aside !== undefined" #aside
        ><ParitySlot name="aside" :text="slots.aside"
      /></template>
      <template #message-content="{ message }"
        ><ParitySlot
          v-if="(message as ParityChatMessage).content !== undefined"
          name="item-content"
          :text="(message as ParityChatMessage).content!"
      /></template>
      <template #message-actions="{ message }"
        ><ParitySlot
          v-if="(message as ParityChatMessage).actions !== undefined"
          name="item-actions"
          :text="(message as ParityChatMessage).actions!"
      /></template>
    </ChatPanel>
  </div>
  <ChatPanel v-else v-bind="$attrs as any" :messages="messages">
    <template v-if="slots?.listActions !== undefined" #list-actions
      ><ParitySlot name="listActions" :text="slots.listActions"
    /></template>
    <template v-if="slots?.listHeader !== undefined" #list-header
      ><ParitySlot name="listHeader" :text="slots.listHeader"
    /></template>
    <template v-if="slots?.emptyConversations !== undefined" #empty-conversations
      ><ParitySlot name="emptyConversations" :text="slots.emptyConversations"
    /></template>
    <template v-if="slots?.threadActions !== undefined" #thread-actions
      ><ParitySlot name="threadActions" :text="slots.threadActions"
    /></template>
    <template v-if="slots?.emptyMessages !== undefined" #empty-messages
      ><ParitySlot name="emptyMessages" :text="slots.emptyMessages"
    /></template>
    <template v-if="slots?.composerTools !== undefined" #composer-tools
      ><ParitySlot name="composerTools" :text="slots.composerTools"
    /></template>
    <template v-if="slots?.aside !== undefined" #aside
      ><ParitySlot name="aside" :text="slots.aside"
    /></template>
    <template #message-content="{ message }"
      ><ParitySlot
        v-if="(message as ParityChatMessage).content !== undefined"
        name="item-content"
        :text="(message as ParityChatMessage).content!"
    /></template>
    <template #message-actions="{ message }"
      ><ParitySlot
        v-if="(message as ParityChatMessage).actions !== undefined"
        name="item-actions"
        :text="(message as ParityChatMessage).actions!"
    /></template>
  </ChatPanel>
</template>

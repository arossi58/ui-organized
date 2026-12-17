<script setup lang="ts">
import { Bubble, Message, MessageGroup } from "@ui-organized/vue";
// Two fixed Messages; see cases/MessageGroup.tsx.
defineProps<{ avatar?: boolean; header?: boolean }>();
</script>

<template>
  <MessageGroup v-bind="$attrs as any">
    <template v-if="avatar" #avatar><span class="parity-avatar">VR</span></template>
    <template v-if="header" #header><span>Vinny, 10:41</span></template>
    <Message><Bubble>Hi there.</Bubble></Message>
    <Message><Bubble>How can I help?</Bubble></Message>
  </MessageGroup>
</template>

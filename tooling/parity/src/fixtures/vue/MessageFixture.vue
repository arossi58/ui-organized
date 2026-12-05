<script setup lang="ts">
import { Bubble, Message } from "@ui-organized/vue";
// `avatar`, `header`, `footer` and `second` stand for slot content; see cases/Message.tsx.
defineProps<{
  avatar?: boolean;
  header?: boolean;
  footer?: boolean;
  second?: boolean;
  bubbleVariant?: "neutral" | "brand" | "outline" | "ghost" | "error";
}>();
</script>

<template>
  <Message v-bind="$attrs as any">
    <template v-if="avatar" #avatar><span class="parity-avatar">JL</span></template>
    <template v-if="header" #header><span>Jordan, 10:41</span></template>
    <Bubble :variant="bubbleVariant">Hi there.</Bubble>
    <Bubble v-if="second" :variant="bubbleVariant">How can I help?</Bubble>
    <template v-if="footer" #footer><button type="button">Copy</button></template>
  </Message>
</template>

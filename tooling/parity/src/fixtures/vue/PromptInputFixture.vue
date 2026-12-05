<script setup lang="ts">
import { PromptInput } from "@ui-organized/vue";
// `tools` and `attachments` stand for slot content, and `value` is where the
// text starts; see cases/PromptInput.tsx.
defineProps<{ tools?: boolean; attachments?: boolean; value?: string }>();
</script>

<template>
  <PromptInput v-bind="$attrs as any" :default-value="value">
    <template v-if="attachments" #attachments><span>report.pdf</span></template>
    <template v-if="tools" #tools><button type="button">Attach</button></template>
  </PromptInput>
</template>

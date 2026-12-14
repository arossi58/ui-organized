<!-- A task's detail: its description, then its action (a link with an `href`, a button without). -->
<script setup lang="ts">
import { Button } from "@ui-organized/vue";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockLinkAs, OnboardingChecklistTask } from "../../types.js";

defineProps<{ task: OnboardingChecklistTask; completed: boolean; linkAs?: BlockLinkAs }>();
const emit = defineEmits<{ action: [] }>();
</script>

<template>
  <div
    v-if="task.description != null"
    class="block-onboarding-checklist__task-description text-default-body-small"
  >
    {{ task.description }}
  </div>
  <div v-if="task.actionLabel != null" class="block-onboarding-checklist__task-action">
    <BlockLink
      v-if="task.href != null"
      :link="{ label: task.actionLabel, href: task.href, to: task.to }"
      :link-as="linkAs"
      :intent="completed ? 'secondary' : 'primary'"
      size="sm"
    />
    <Button
      v-else
      :intent="completed ? 'secondary' : 'primary'"
      size="sm"
      @click="emit('action')"
      >{{ task.actionLabel }}</Button
    >
  </div>
</template>

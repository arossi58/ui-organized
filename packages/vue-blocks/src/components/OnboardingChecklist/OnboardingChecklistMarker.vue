<!-- A task's state: its own Checkbox when the reader may tick it, or a mark and hidden words. -->
<script setup lang="ts">
import { Checkbox, Icon, internalGlyph as glyph } from "@ui-organized/vue";
import type { OnboardingChecklistTask } from "../../types.js";

defineProps<{
  task: OnboardingChecklistTask;
  completed: boolean;
  completedLabel: string;
  incompleteLabel: string;
}>();
const emit = defineEmits<{ checkedChange: [completed: boolean] }>();
</script>

<template>
  <div class="block-onboarding-checklist__marker">
    <Checkbox
      v-if="task.checkable"
      class="block-onboarding-checklist__checkbox"
      :checked="completed"
      :aria-label="task.title"
      @checked-change="emit('checkedChange', $event)"
    />
    <template v-else>
      <span v-if="completed" class="block-onboarding-checklist__check" aria-hidden="true"
        ><Icon :name="glyph('check')" :size="14"
      /></span>
      <span v-else class="block-onboarding-checklist__dot" aria-hidden="true" />
      <span class="block-onboarding-checklist__state">{{
        completed ? completedLabel : incompleteLabel
      }}</span>
    </template>
  </div>
</template>

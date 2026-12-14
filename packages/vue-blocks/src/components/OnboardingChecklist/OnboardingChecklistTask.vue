<!-- One task: its state, its title, and (when shown) its description and action. -->
<script setup lang="ts">
import { computed } from "vue";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@ui-organized/vue";
import type { BlockHeadingLevel } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import OnboardingChecklistDetail from "./OnboardingChecklistDetail.vue";
import OnboardingChecklistMarker from "./OnboardingChecklistMarker.vue";
import type { BlockLinkAs, OnboardingChecklistTask } from "../../types.js";

const props = defineProps<{
  task: OnboardingChecklistTask;
  level: BlockHeadingLevel;
  accordion: boolean;
  open: boolean;
  completedLabel: string;
  incompleteLabel: string;
  linkAs?: BlockLinkAs;
}>();
const emit = defineEmits<{
  openChange: [open: boolean];
  action: [];
  checkedChange: [completed: boolean];
}>();

const completed = computed(() => props.task.completed === true);
const hasDetail = computed(() => props.task.description != null || props.task.actionLabel != null);
const titleClass = "block-onboarding-checklist__task-title text-emphasis-body-medium";
</script>

<template>
  <li class="block-onboarding-checklist__task" :data-completed="completed ? '' : undefined">
    <Collapsible
      v-if="accordion && hasDetail"
      class="block-onboarding-checklist__task-inner"
      :open="open"
      @open-change="emit('openChange', $event)"
    >
      <OnboardingChecklistMarker
        :task="task"
        :completed="completed"
        :completed-label="completedLabel"
        :incomplete-label="incompleteLabel"
        @checked-change="emit('checkedChange', $event)"
      />
      <div class="block-onboarding-checklist__task-main">
        <BlockHost :tag="`h${level}`" :class="titleClass"
          ><CollapsibleTrigger as-child
            ><button type="button" class="block-onboarding-checklist__task-toggle">
              {{ task.title }}
            </button></CollapsibleTrigger
          ></BlockHost
        >
        <CollapsibleContent class="block-onboarding-checklist__task-panel">
          <div class="block-onboarding-checklist__task-body">
            <OnboardingChecklistDetail
              :task="task"
              :completed="completed"
              :link-as="linkAs"
              @action="emit('action')"
            />
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
    <div v-else class="block-onboarding-checklist__task-inner">
      <OnboardingChecklistMarker
        :task="task"
        :completed="completed"
        :completed-label="completedLabel"
        :incomplete-label="incompleteLabel"
        @checked-change="emit('checkedChange', $event)"
      />
      <div class="block-onboarding-checklist__task-main">
        <BlockHost :tag="`h${level}`" :class="titleClass">{{ task.title }}</BlockHost>
        <div v-if="hasDetail" class="block-onboarding-checklist__task-body">
          <OnboardingChecklistDetail
            :task="task"
            :completed="completed"
            :link-as="linkAs"
            @action="emit('action')"
          />
        </div>
      </div>
    </div>
  </li>
</template>

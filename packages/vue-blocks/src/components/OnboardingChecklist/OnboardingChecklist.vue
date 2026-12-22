<!--
  The steps to get started, in a card: a title, a progress bar, and the tasks
  in order, each ticked off by the page (or by the reader, for a `checkable`
  one). Slots: `complete` (in place of the tasks once every one is done) and
  `footer`.

  The header folds the steps away (`collapsible`, `v-model:open`), and a close
  button emits `dismiss` so the page can stop rendering it. By default only
  the first unfinished task shows its description and action; the rest show
  their titles, which open one at a time. A task without an `href` reports
  its action through `taskAction`; a checkable one its box through
  `taskCheckedChange`.

  It holds no progress of its own: every task's `completed` is the page's.
  React's OnboardingChecklist renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { Card, Collapsible, CollapsibleContent, Progress } from "@ui-organized/vue";
import {
  ONBOARDING_CHECKLIST_LABELS,
  blockHeadingLevelBelow,
  blockOnboardingChecklistStyles,
  firstIncompleteTask,
  formatOnboardingProgress,
  onboardingComplete,
  onboardingOpenTask,
  onboardingProgress,
  type OnboardingOpenChoice,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import OnboardingChecklistHeader from "./OnboardingChecklistHeader.vue";
import OnboardingChecklistTask from "./OnboardingChecklistTask.vue";
import type {
  OnboardingChecklistProps,
  OnboardingChecklistTask as OnboardingChecklistTaskData,
} from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["complete", "footer"]);
// `open` defaults to undefined (not held) and the two Booleans that default
// on to true: Vue casts an absent Boolean prop to false.
const props = withDefaults(defineProps<OnboardingChecklistProps>(), {
  headingLevel: 3,
  completedLabel: ONBOARDING_CHECKLIST_LABELS.completed,
  incompleteLabel: ONBOARDING_CHECKLIST_LABELS.incomplete,
  collapsible: true,
  open: undefined,
  defaultOpen: true,
  toggleLabel: ONBOARDING_CHECKLIST_LABELS.toggle,
  expandFirstIncomplete: true,
  as: "section",
});
const emit = defineEmits<{
  taskAction: [id: string];
  taskCheckedChange: [id: string, completed: boolean];
  "update:open": [open: boolean];
  openChange: [open: boolean];
  dismiss: [];
}>();
const slots = defineSlots<{ complete?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const progress = computed(() => onboardingProgress(props.tasks));
const done = computed(() => onboardingComplete(props.tasks));
const choice = ref<OnboardingOpenChoice | null>(null);
const openTask = computed(() =>
  props.expandFirstIncomplete ? onboardingOpenTask(props.tasks, choice.value) : null,
);
const taskLevel = computed(() => blockHeadingLevelBelow(props.headingLevel));

const headerProps = computed(() => ({
  titleId,
  title: props.title,
  headingLevel: props.headingLevel,
  description: props.description,
  collapsible: props.collapsible,
  toggleLabel: props.toggleLabel,
  dismissLabel: props.dismissLabel,
}));
const progressProps = computed(() => ({
  size: "sm" as const,
  variant: done.value ? ("success" as const) : ("default" as const),
  value: progress.value.percent,
  label: formatOnboardingProgress(props.progressLabel, progress.value),
}));
const taskProps = (task: OnboardingChecklistTaskData) => ({
  task,
  level: taskLevel.value,
  accordion: props.expandFirstIncomplete,
  open: openTask.value === task.id,
  completedLabel: props.completedLabel,
  incompleteLabel: props.incompleteLabel,
  linkAs: props.linkAs,
});

function chooseTask(id: string, next: boolean) {
  choice.value = { id: next ? id : null, anchor: firstIncompleteTask(props.tasks)?.id };
}
function changeOpen(next: boolean) {
  emit("update:open", next);
  emit("openChange", next);
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockOnboardingChecklistStyles({ complete: done.value, collapsible: props.collapsible }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <Card padding="none" class="block-onboarding-checklist__card">
      <!-- `defaultOpen` only when `open` is not held: zag's first render reads
           `defaultOpen` when both are given. -->
      <Collapsible
        v-if="collapsible"
        class="block-onboarding-checklist__collapsible"
        :open="open"
        :default-open="open === undefined ? defaultOpen : undefined"
        @open-change="changeOpen"
      >
        <OnboardingChecklistHeader v-bind="headerProps" @dismiss="emit('dismiss')" />
        <div class="block-onboarding-checklist__progress">
          <Progress v-bind="progressProps" />
        </div>
        <CollapsibleContent class="block-onboarding-checklist__panel">
          <div class="block-onboarding-checklist__body">
            <div v-if="done && slots.complete" class="block-onboarding-checklist__complete">
              <slot name="complete" />
            </div>
            <ol v-else-if="tasks.length > 0" class="block-onboarding-checklist__tasks">
              <OnboardingChecklistTask
                v-for="task in tasks"
                :key="task.id"
                v-bind="taskProps(task)"
                @open-change="chooseTask(task.id, $event)"
                @action="emit('taskAction', task.id)"
                @checked-change="emit('taskCheckedChange', task.id, $event)"
              />
            </ol>
            <div v-if="slots.footer" class="block-onboarding-checklist__footer">
              <slot name="footer" />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
      <template v-else>
        <OnboardingChecklistHeader v-bind="headerProps" @dismiss="emit('dismiss')" />
        <div class="block-onboarding-checklist__progress">
          <Progress v-bind="progressProps" />
        </div>
        <div class="block-onboarding-checklist__body">
          <div v-if="done && slots.complete" class="block-onboarding-checklist__complete">
            <slot name="complete" />
          </div>
          <ol v-else-if="tasks.length > 0" class="block-onboarding-checklist__tasks">
            <OnboardingChecklistTask
              v-for="task in tasks"
              :key="task.id"
              v-bind="taskProps(task)"
              @open-change="chooseTask(task.id, $event)"
              @action="emit('taskAction', task.id)"
              @checked-change="emit('taskCheckedChange', task.id, $event)"
            />
          </ol>
          <div v-if="slots.footer" class="block-onboarding-checklist__footer">
            <slot name="footer" />
          </div>
        </div>
      </template>
    </Card>
  </BlockHost>
</template>

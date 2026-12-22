<!--
  A form split into steps: an indicator of where the reader is, the current
  step's fields under its title, and buttons to go back and forwards. Slots:
  `actions`, `footer`, and `step-content`, scoped with `{ step, index }`, for
  the current step's fields; without it each step's own `content` is drawn, as
  React draws it.

  The content is a real form, so Enter in a field is the forward button. Only
  the current step is rendered. After each change focus moves to the new
  step's title, and a polite live region says which step it is. React's
  Wizard renders the same markup.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from "vue";
import { Button, Steps } from "@ui-organized/vue";
import {
  blockWizardStyles,
  wizardCanGoTo,
  wizardIndex,
  wizardNext,
  wizardPrevious,
  wizardStepLabel,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import { ItemContent } from "../../internal/content.js";
import Section from "../Section/Section.vue";
import type { WizardProps, WizardStep } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<WizardProps>(), {
  headingLevel: 2,
  layout: "stacked",
  align: "start",
  completing: false,
  linear: true,
  stepLabel: "Step {current} of {total}",
  optionalLabel: "Optional",
  as: "section",
});
const emit = defineEmits<{
  "update:step": [step: string];
  stepChange: [step: string];
  wizardComplete: [];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    footer?: () => unknown;
    "step-content"?: (scope: { step: WizardStep; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "footer", "step-content"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const stepLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);

const ownStep = ref<string | undefined>(props.defaultStep);
const index = computed(() => wizardIndex(props.steps, props.step ?? ownStep.value));
const current = computed<WizardStep | undefined>(() => props.steps[index.value]);
const currentId = computed(() => current.value?.id);
const previous = computed(() => wizardPrevious(props.steps, currentId.value));
const next = computed(() => wizardNext(props.steps, currentId.value));

// A `validateStep` promise that hasn't answered yet.
const pending = ref(false);
const busy = computed(() => pending.value || props.completing);

// A late answer is dropped once the wizard has gone.
let mounted = true;
onBeforeUnmount(() => {
  mounted = false;
});

function goTo(id: string) {
  if (id === currentId.value) return;
  if (props.step === undefined) ownStep.value = id;
  emit("update:step", id);
  emit("stepChange", id);
}

/** Ask `validateStep` whether the current step may be left, then run `then`. */
function leave(direction: "next" | "complete", then: () => void) {
  const asked = currentId.value;
  if (busy.value || asked === undefined) return;
  const answer = props.validateStep ? props.validateStep(asked, direction) : true;
  if (typeof answer === "boolean") {
    if (answer) then();
    return;
  }
  pending.value = true;
  answer
    .catch(() => false)
    .then((ok) => {
      if (!mounted) return;
      pending.value = false;
      // The step it was asked about may no longer be the current one.
      if (ok && currentId.value === asked) then();
    });
}

function forward() {
  const to = next.value;
  if (to != null) leave("next", () => goTo(to));
  else leave("complete", () => emit("wizardComplete"));
}

function back() {
  if (!busy.value && previous.value != null) goTo(previous.value);
}

/** A click on the indicator: back at once, forwards only past `validateStep`. */
function jump(to: number) {
  const target = props.steps[to]?.id;
  if (
    busy.value ||
    target === undefined ||
    !wizardCanGoTo(props.steps, currentId.value, target, props.linear)
  )
    return;
  if (to < index.value) goTo(target);
  else leave("next", () => goTo(target));
}

// Said, and focused, after a change, never on the first render: the region
// starts empty, so a server render and the first client render agree.
const announcement = ref("");
const form = ref<HTMLFormElement | null>(null);
watch(
  currentId,
  () => {
    const title = current.value?.title;
    if (title === undefined) return;
    announcement.value = `${wizardStepLabel(props.stepLabel, index.value + 1, props.steps.length)}: ${title}`;
    form.value?.querySelector<HTMLElement>(".block-wizard__step-title")?.focus();
  },
  { flush: "post" },
);

// Steps has no way to say a step can't be reached, so the indicator's steps
// that go nowhere are marked here, once mounted: the current one never is (it
// is the selected tab), and in a linear wizard nor is any step ahead.
const indicator = ref<HTMLDivElement | null>(null);
function markUnreachable() {
  const triggers = indicator.value?.querySelectorAll(".steps__trigger") ?? [];
  triggers.forEach((trigger, at) => {
    if (props.linear && at > index.value) trigger.setAttribute("aria-disabled", "true");
    else trigger.removeAttribute("aria-disabled");
  });
}
onMounted(markUnreachable);
watch([() => props.linear, index, () => props.steps.length], markUnreachable, { flush: "post" });

const indicatorSteps = computed(() =>
  props.steps.map((entry) => ({
    title: entry.title,
    description: entry.optional ? props.optionalLabel : undefined,
  })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockWizardStyles({ layout: props.layout, align: props.align, linear: props.linear }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-wizard__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div v-if="current != null" class="block-wizard__body">
        <div ref="indicator" class="block-wizard__steps">
          <Steps :steps="indicatorSteps" :step="index" :show-content="false" @step-change="jump" />
        </div>
        <form ref="form" class="block-wizard__form" novalidate @submit.prevent="forward">
          <div class="block-wizard__step">
            <BlockHost
              :tag="`h${stepLevel}`"
              tabindex="-1"
              class="block-wizard__step-title text-strong-heading-small"
              >{{ current.title }}</BlockHost
            >
            <p
              v-if="current.description != null"
              class="block-wizard__step-description text-default-body-medium"
            >
              {{ current.description }}
            </p>
          </div>
          <div :key="current.id" class="block-wizard__content">
            <slot v-if="slots['step-content']" name="step-content" :step="current" :index="index" />
            <ItemContent v-else :content="current.content" />
          </div>
          <div class="block-wizard__footer">
            <div v-if="slots.footer" class="block-wizard__extra"><slot name="footer" /></div>
            <div class="block-wizard__buttons">
              <Button
                v-if="previous != null"
                type="button"
                intent="secondary"
                :disabled="busy"
                @click="back"
                >{{ backLabel }}</Button
              >
              <Button type="submit" intent="primary" :loading="busy">{{
                next != null ? nextLabel : completeLabel
              }}</Button>
            </div>
          </div>
        </form>
        <p class="block-wizard__status" role="status">{{ announcement }}</p>
      </div>
    </div>
  </Section>
</template>

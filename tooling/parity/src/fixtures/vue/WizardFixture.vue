<script setup lang="ts">
import { computed } from "vue";
import { Wizard } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityWizardStep, WizardCaseProps } from "../../../browser/fixtures/blockWizard.js";
import ParitySlot from "./ParitySlot.vue";
// The indicator's tick is a system glyph, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` and `validate` are the fixture's to read, never the block's: see
// blockWizard.ts. Each step's `content` stays on it, and is what
// `#step-content` draws. With `asData` there is no `#step-content`, and the
// block draws the string itself.
const props = defineProps<{
  slots?: ParitySlots;
  steps: ParityWizardStep[];
  validate?: WizardCaseProps["validate"];
  asData?: boolean;
}>();

/** The case's `validate` as the function it names. */
const validateStep = computed(() => {
  if (props.validate === "pass") return () => true;
  if (props.validate === "fail") return () => false;
  if (props.validate === "pending") return () => new Promise<boolean>(() => {});
  return undefined;
});
</script>

<template>
  <Wizard v-bind="$attrs as any" :steps="steps" :validate-step="validateStep">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template v-if="!asData" #step-content="{ step }"
      ><ParitySlot name="item-content" :text="(step as ParityWizardStep).content"
    /></template>
  </Wizard>
</template>

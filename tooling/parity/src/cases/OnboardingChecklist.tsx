import type { ComponentType } from "react";
import { OnboardingChecklist as ROnboardingChecklist } from "@ui-organized/react-blocks";
import OnboardingChecklistFixture from "../fixtures/OnboardingChecklistFixture.svelte";
import VueOnboardingChecklistFixture from "../fixtures/vue/OnboardingChecklistFixture.vue";
// Icons are system glyphs, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { ONBOARDING_CHECKLIST_CASES } from "../../browser/fixtures/blockOnboardingChecklist.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Steps to get started. No case passes a callback. `slots` (`complete`,
 * `footer`): see blockOnboardingChecklist.ts. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "OnboardingChecklist",
  react: ({ slots, as, ...p }) => (
    <ROnboardingChecklist {...(p as any)} render={hostElement(as)} {...slotProps(slots)} />
  ),
  svelte: OnboardingChecklistFixture as unknown as ComponentType<any>,
  vue: VueOnboardingChecklistFixture as unknown as ComponentType<any>,
  cases: ONBOARDING_CHECKLIST_CASES,
};

export default spec;

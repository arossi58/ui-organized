import type { ComponentType } from "react";
import { Wizard as RWizard } from "@ui-organized/react-blocks";
import WizardFixture from "../fixtures/WizardFixture.svelte";
import VueWizardFixture from "../fixtures/vue/WizardFixture.vue";
// The indicator's tick is a system glyph, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import type { ParityWizardStep, WizardCaseProps } from "../../browser/fixtures/blockWizard.js";
import { WIZARD_CASES } from "../../browser/fixtures/blockWizard.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A case's `validate` as the function it names: see blockWizard.ts. */
function validateStep(validate: WizardCaseProps["validate"]) {
  if (validate === "pass") return () => true;
  if (validate === "fail") return () => false;
  if (validate === "pending") return () => new Promise<boolean>(() => {});
  return undefined;
}

/**
 * A form split into steps. `slots`, each step's `content` as the
 * `item-content` slot (or, with `asData`, the string itself), and `validate`
 * as `validateStep`: see blockWizard.ts.
 */
const spec: ParitySpec = {
  component: "Wizard",
  react: ({ slots, steps, validate, asData, ...p }) => (
    <RWizard
      {...(p as any)}
      {...slotProps(slots)}
      validateStep={validateStep(validate)}
      steps={(steps as ParityWizardStep[]).map(({ content, ...step }) => ({
        ...step,
        content: asData ? content : paritySlot("item-content", content),
      }))}
    />
  ),
  svelte: WizardFixture as unknown as ComponentType<any>,
  vue: VueWizardFixture as unknown as ComponentType<any>,
  cases: WIZARD_CASES,
};

export default spec;

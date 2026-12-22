import { Component } from "@angular/core";
import {
  UioWizard,
  UioWizardActions,
  UioWizardFooter,
  UioWizardStepContent,
} from "@ui-organized/angular-blocks";
// The indicator's tick is a system glyph, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `footer`): see block-slots.ts. Each step's `content`
 * string is the `item-content` slot, drawn by the step-content template for
 * the current step; with `asData` there is no template, and the block draws
 * the string itself. `validate` is the fixture's, and names what `validateStep`
 * answers: see blockWizard.ts. `step` is bound one way where a case sets it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioWizard, UioWizardActions, UioWizardFooter, UioWizardStepContent],
  template: `
    <section
      uioWizard
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [steps]="p['steps']"
      [layout]="p['layout'] ?? 'stacked'"
      [align]="p['align'] ?? 'start'"
      [step]="p['step']"
      [defaultStep]="p['defaultStep']"
      [linear]="p['linear'] ?? true"
      [completing]="p['completing'] ?? false"
      [backLabel]="p['backLabel']"
      [nextLabel]="p['nextLabel']"
      [completeLabel]="p['completeLabel']"
      [stepLabel]="p['stepLabel'] ?? 'Step {current} of {total}'"
      [optionalLabel]="p['optionalLabel'] ?? 'Optional'"
      [validateStep]="validateStep"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (!p["asData"]) {
        <ng-template uioWizardStepContent let-step>
          <div class="parity-slot" data-slot="item-content">{{ $any(step).content }}</div>
        </ng-template>
      }
      @if (s["actions"] != null) {
        <div uioWizardActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioWizardFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class WizardFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly validateStep = validateStepOf(this.p["validate"]);
}

/** A case's `validate` as the function it names. */
function validateStepOf(validate: unknown): (() => boolean | Promise<boolean>) | undefined {
  if (validate === "pass") return () => true;
  if (validate === "fail") return () => false;
  if (validate === "pending") return () => new Promise<boolean>(() => {});
  return undefined;
}

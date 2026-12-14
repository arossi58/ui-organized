import { Component } from "@angular/core";
import {
  UioOnboardingChecklist,
  UioOnboardingChecklistComplete,
  UioOnboardingChecklistFooter,
} from "@ui-organized/angular-blocks";
// The check, chevron and close glyphs resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`complete`, `footer`): see block-slots.ts. `as` is the host
 * element: the attribute goes on another host (its one case has no slots).
 * `open` is bound only when the case gives it, as the block keeps its own
 * otherwise. `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioOnboardingChecklist, UioOnboardingChecklistComplete, UioOnboardingChecklistFooter],
  template: `
    @if (p["as"] === "div") {
      <div
        uioOnboardingChecklist
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 3"
        [description]="p['description']"
        [tasks]="p['tasks']"
        [progressLabel]="p['progressLabel']"
        [completedLabel]="p['completedLabel'] ?? 'Completed'"
        [incompleteLabel]="p['incompleteLabel'] ?? 'Not completed'"
        [collapsible]="p['collapsible'] ?? true"
        [open]="p['open']"
        [defaultOpen]="p['defaultOpen'] ?? true"
        [toggleLabel]="p['toggleLabel'] ?? 'Show steps'"
        [dismissLabel]="p['dismissLabel']"
        [expandFirstIncomplete]="p['expandFirstIncomplete'] ?? true"
      ></div>
    } @else {
      <section
        uioOnboardingChecklist
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 3"
        [description]="p['description']"
        [tasks]="p['tasks']"
        [progressLabel]="p['progressLabel']"
        [completedLabel]="p['completedLabel'] ?? 'Completed'"
        [incompleteLabel]="p['incompleteLabel'] ?? 'Not completed'"
        [collapsible]="p['collapsible'] ?? true"
        [open]="p['open']"
        [defaultOpen]="p['defaultOpen'] ?? true"
        [toggleLabel]="p['toggleLabel'] ?? 'Show steps'"
        [dismissLabel]="p['dismissLabel']"
        [expandFirstIncomplete]="p['expandFirstIncomplete'] ?? true"
      >
        @if (s["complete"] != null) {
          <div uioOnboardingChecklistComplete class="parity-slot" data-slot="complete">
            {{ s["complete"] }}
          </div>
        }
        @if (s["footer"] != null) {
          <div uioOnboardingChecklistFooter class="parity-slot" data-slot="footer">
            {{ s["footer"] }}
          </div>
        }
      </section>
    }
  `,
})
export class OnboardingChecklistFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}

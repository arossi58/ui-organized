import { Component } from "@angular/core";
import {
  UioCareers,
  UioCareersActions,
  UioCareersFooter,
  UioCareersNoJobs,
} from "@ui-organized/angular-blocks";
// The blocks icons are names or glyphs, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noJobs`, `footer`): see block-slots.ts. `department` is
 * bound one way where a case sets it, as React's controlled prop without its
 * callback.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCareers, UioCareersActions, UioCareersFooter, UioCareersNoJobs],
  template: `
    <section
      uioCareers
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [jobs]="p['jobs']"
      [departments]="p['departments']"
      [otherLabel]="p['otherLabel']"
      [align]="p['align'] ?? 'start'"
      [filter]="p['filter'] ?? 'tabs'"
      [allLabel]="p['allLabel']"
      [department]="p['department']"
      [defaultDepartment]="p['defaultDepartment'] ?? null"
      [filterLabel]="p['filterLabel'] ?? 'Department'"
      [resultsLabel]="p['resultsLabel'] ?? 'Results: {count}'"
      [openingsLabel]="p['openingsLabel'] ?? 'Openings: {count}'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioCareersActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["noJobs"] != null) {
        <div uioCareersNoJobs class="parity-slot" data-slot="noJobs">{{ s["noJobs"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioCareersFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class CareersFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}

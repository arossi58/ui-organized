import { Component } from "@angular/core";
import {
  UioServiceStatus,
  UioServiceStatusActions,
  UioServiceStatusFooter,
  UioServiceStatusNoIncidents,
} from "@ui-organized/angular-blocks";
// The state glyphs resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noIncidents`, `footer`): see block-slots.ts.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioServiceStatus,
    UioServiceStatusActions,
    UioServiceStatusFooter,
    UioServiceStatusNoIncidents,
  ],
  template: `
    <section
      uioServiceStatus
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [overall]="p['overall']"
      [services]="p['services']"
      [servicesTitle]="p['servicesTitle']"
      [stateLabels]="p['stateLabels']"
      [noDataLabel]="p['noDataLabel']"
      [incidents]="p['incidents']"
      [incidentsTitle]="p['incidentsTitle']"
      [maintenance]="p['maintenance']"
      [maintenanceTitle]="p['maintenanceTitle']"
      [legend]="p['legend']"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioServiceStatusActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["noIncidents"] != null) {
        <div uioServiceStatusNoIncidents class="parity-slot" data-slot="noIncidents">
          {{ s["noIncidents"] }}
        </div>
      }
      @if (s["footer"] != null) {
        <div uioServiceStatusFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class ServiceStatusFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}

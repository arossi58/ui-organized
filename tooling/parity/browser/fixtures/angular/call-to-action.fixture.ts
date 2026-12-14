import { Component } from "@angular/core";
import {
  UioCallToAction,
  UioCallToActionActions,
  UioCallToActionForm,
  UioCallToActionMedia,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `slots`: see block-slots.ts. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCallToAction, UioCallToActionActions, UioCallToActionForm, UioCallToActionMedia],
  template: `
    <section
      uioCallToAction
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [align]="p['align'] ?? 'center'"
      [variant]="p['variant'] ?? 'plain'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioCallToActionActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["form"] != null) {
        <div uioCallToActionForm class="parity-slot" data-slot="form">{{ s["form"] }}</div>
      }
      @if (s["media"] != null) {
        <div uioCallToActionMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
      }
    </section>
  `,
})
export class CallToActionFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}

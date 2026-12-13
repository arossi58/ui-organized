import { Component } from "@angular/core";
import { UioPricing, UioPricingActions, UioPricingFooter } from "@ui-organized/angular-blocks";
// Each feature's check is a glyph, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. `period` is bound one way where a case sets it,
 * as React's controlled `period` without `onPeriodChange`.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioPricing, UioPricingActions, UioPricingFooter],
  template: `
    <section
      uioPricing
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [tiers]="p['tiers']"
      [periods]="p['periods']"
      [period]="p['period']"
      [defaultPeriod]="p['defaultPeriod']"
      [periodLabel]="p['periodLabel'] ?? 'Billing period'"
      [align]="p['align'] ?? 'center'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioPricingActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioPricingFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class PricingFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
